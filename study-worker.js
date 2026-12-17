const root = new URL(self.registration.scope);
const protectedRoot = new URL('_study/', root).pathname;
const sessionPattern = /^[a-f0-9]{32}$/u;
const sessionDuration = 8 * 60 * 60 * 1000;
const vaultFile = 'study-aa545bd70667fbb1.vault';
const securityHeaders = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer'};
let dbPromise;
let encryptedPromise;
let openedVault;

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

function sessions() {
  dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('shiken-note.invites.v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('sessions', {keyPath: 'id'});
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch(error => {
    dbPromise = undefined;
    throw error;
  });
  return dbPromise;
}

async function readSession(id) {
  const db = await sessions();
  return new Promise((resolve, reject) => {
    const request = db.transaction('sessions').objectStore('sessions').get(id);
    request.onsuccess = () => {
      const session = request.result;
      resolve(session?.vaultFile === vaultFile && session.expires > Date.now() ? session : null);
    };
    request.onerror = () => reject(request.error);
  });
}

async function changeSessions(write) {
  const db = await sessions();
  return new Promise((resolve, reject) => {
    const txn = db.transaction('sessions', 'readwrite');
    write(txn.objectStore('sessions'));
    txn.oncomplete = () => resolve();
    txn.onabort = () => reject(txn.error);
  });
}

function rememberSession(record) {
  return changeSessions(store => {
    store.put(record);
    const request = store.openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      if (cursor.value.vaultFile !== vaultFile || cursor.value.expires <= Date.now()) cursor.delete();
      cursor.continue();
    };
  });
}

function encryptedVault() {
  encryptedPromise ??= fetch(new URL(vaultFile, root), {cache: 'no-cache'}).then(async response => {
    if (!response.ok) throw new Error('Vault unavailable');
    const file = new Uint8Array(await response.arrayBuffer());
    const signature = new TextDecoder().decode(file.subarray(0, 8));
    if (signature !== 'SHIKEN01' || file.length < 53) throw new Error('Invalid vault');
    return {salt: file.subarray(8, 24), iv: file.subarray(24, 36), contents: file.subarray(36)};
  }).catch(error => {
    encryptedPromise = undefined;
    throw error;
  });
  return encryptedPromise;
}

async function openVault(key, encrypted) {
  const compressed = await crypto.subtle.decrypt({name: 'AES-GCM', iv: encrypted.iv}, key, encrypted.contents);
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const files = await new Response(stream).arrayBuffer();
  const size = new DataView(files).getUint32(0);
  if (size > files.byteLength - 4) throw new Error('Invalid vault index');
  const index = JSON.parse(new TextDecoder().decode(new Uint8Array(files, 4, size)));
  return {index: new Map(index), files, start: 4 + size};
}

async function unlock(code) {
  if (typeof code !== 'string' || !/^[A-Za-z0-9_-]{24}$/u.test(code)) return {status: 'invalid'};
  const encrypted = await encryptedVault();
  const password = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    {name: 'PBKDF2', hash: 'SHA-256', salt: encrypted.salt, iterations: 600_000},
    password, {name: 'AES-GCM', length: 256}, false, ['decrypt']
  );
  let vault;
  try {
    vault = await openVault(key, encrypted);
  } catch (error) {
    if (error.name === 'OperationError') return {status: 'invalid'};
    throw error;
  }
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte =>
    byte.toString(16).padStart(2, '0')).join('');
  await rememberSession({id, key, vaultFile, expires: Date.now() + sessionDuration});
  openedVault = {id, promise: Promise.resolve(vault)};
  return {status: 'ok', session: id};
}

function protectedPath(url) {
  const target = new URL(url);
  if (target.origin !== root.origin || !target.pathname.startsWith(protectedRoot)) return null;
  const path = target.pathname.slice(protectedRoot.length);
  const slash = path.indexOf('/');
  const id = path.slice(0, slash);
  if (slash < 0 || !sessionPattern.test(id)) return null;
  return {id, file: decodeURIComponent(path.slice(slash + 1)) || 'index.html'};
}

async function lock(url) {
  const target = protectedPath(url);
  if (!target) return {status: 'error'};
  await changeSessions(store => store.delete(target.id));
  if (openedVault?.id === target.id) openedVault = undefined;
  return {status: 'ok'};
}

self.addEventListener('message', event => {
  const port = event.ports[0];
  if (!port || !event.source?.url) return;
  const {action, code} = event.data ?? {};
  const url = new URL(event.source.url);
  let operation;
  if (action === 'unlock' && url.origin === root.origin && url.pathname === root.pathname) {
    operation = unlock(code);
  } else if (action === 'lock') operation = lock(url);
  else return;
  event.waitUntil(operation.then(result => port.postMessage(result), () => port.postMessage({status: 'error'})));
});

function unlockedFiles({id, key}) {
  if (openedVault?.id !== id) {
    const promise = encryptedVault().then(encrypted => openVault(key, encrypted));
    openedVault = {id, promise};
    promise.catch(() => {
      if (openedVault?.promise === promise) openedVault = undefined;
    });
  }
  return openedVault.promise;
}

function fileResponse(request, {type, offset, length}, vault) {
  const headers = new Headers({...securityHeaders, 'Content-Type': type, 'Accept-Ranges': 'bytes'});
  let start = 0;
  let end = length - 1;
  const range = request.headers.get('Range');
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/u.exec(range);
    if (match && (match[1] || match[2])) {
      start = match[1] ? Number(match[1]) : Math.max(0, length - Number(match[2]));
      if (match[1] && match[2]) end = Math.min(end, Number(match[2]));
    }
    if (!match || (!match[1] && !match[2]) || start > end) {
      headers.set('Content-Range', 'bytes */' + length);
      return new Response(null, {status: 416, headers});
    }
    headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + length);
  }
  headers.set('Content-Length', String(end - start + 1));
  const fileStart = vault.start + offset;
  const body = request.method === 'HEAD' ? null : new Uint8Array(vault.files, fileStart + start, end - start + 1);
  return new Response(body, {status: range ? 206 : 200, headers});
}

async function serve(request, path) {
  const session = await readSession(path.id);
  if (!session) {
    return request.mode === 'navigate' ? Response.redirect(root.href)
      : new Response('Invite session required', {status: 401, headers: securityHeaders});
  }
  const vault = await unlockedFiles(session);
  const file = vault.index.get(path.file);
  if (!file) return new Response('Not found', {status: 404, headers: securityHeaders});
  return fileResponse(request, file, vault);
}

self.addEventListener('fetch', event => {
  const {request} = event;
  if (!['GET', 'HEAD'].includes(request.method)) return;
  let path;
  try { path = protectedPath(request.url); } catch { return; }
  if (path) event.respondWith(serve(request, path).catch(() =>
    new Response('Unable to read the study vault', {status: 503, headers: securityHeaders})));
});
