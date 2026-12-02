import {studyAuthorization} from './account-sync.mjs';
import {defaultMaterials} from './default-materials.mjs';

const endpoint = '/api/study-materials';
export const maxMaterialSize = 20 * 1024 * 1024;

function openLibrary() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('shiken-note-materials', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files', {keyPath: 'id'});
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function localFile(mode, operation) {
  const library = await openLibrary();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = library.transaction('files', mode);
      const request = operation(transaction.objectStore('files'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    library.close();
  }
}

async function accountFile(account, path = '', {signal, allowExisting, ...options} = {}) {
  const key = typeof account === 'string' ? account : account.key;
  const headers = await studyAuthorization({...options.headers, 'X-Study-Account': key}, account.getToken);
  const timeout = AbortSignal.timeout(90000);
  const requestSignal = signal && typeof AbortSignal.any === 'function'
    ? AbortSignal.any([signal, timeout]) : signal ?? timeout;
  const response = await fetch(endpoint + path, {
    credentials: 'same-origin',
    cache: 'no-store',
    signal: requestSignal,
    ...options,
    headers
  });
  if ([401, 412].includes(response.status)) {
    throw new Error('ログイン状態が変わりました。ページを開き直してください。');
  }
  if (response.status === 413) throw new Error('ファイルが20MBを超えています。');
  if (!response.ok && !(allowExisting && response.status === 409)) throw new Error('資料を処理できませんでした。');
  return response;
}

export async function listMaterials(account) {
  const files = [];
  if (account) {
    let cursor = '';
    do {
      const path = cursor ? '?' + new URLSearchParams({cursor}) : '';
      const page = await (await accountFile(account, path)).json();
      files.push(...page.files);
      cursor = page.cursor;
    } while (cursor);
  } else {
    const stored = await localFile('readonly', store => store.getAll());
    files.push(...stored.map(({id, name, size, date, folderId = null}) => ({id, name, size, date, folderId})));
  }
  return files.sort((a, b) => b.date - a.date || a.name.localeCompare(b.name, 'ja'));
}

export async function addMaterial(account, file, folderId = null) {
  if (!file.size) throw new Error('空のファイルは追加できません。');
  if (file.size > maxMaterialSize) throw new Error('ファイルが20MBを超えています。');
  const id = crypto.randomUUID();
  const name = Array.from(file.name.replace(/[\u0000-\u001f\u007f/\\]/gu, '_').trim()).slice(0, 180).join('') || '資料';
  await writeMaterial(account, file, {id, name, folderId, date: Date.now()}, false);
}

export function restoreMaterial(account, file, metadata) {
  return writeMaterial(account, file, metadata, true);
}

async function writeMaterial(account, file, {id, name, folderId, date}, allowExisting) {
  if (account) {
    const headers = {'Content-Type': 'application/octet-stream', 'X-Material-Name': encodeURIComponent(name)};
    if (folderId !== null) headers['X-Material-Folder'] = encodeURIComponent(folderId);
    if (allowExisting) headers['X-Material-Date'] = String(date);
    const response = await accountFile(account, '/' + id, {
      method: 'PUT',
      headers,
      body: file,
      allowExisting
    });
    return response.status !== 409;
  }
  try {
    await localFile('readwrite', store => store.add({id, name, size: file.size, date, folderId, file}));
    return true;
  } catch (error) {
    if (allowExisting && error?.name === 'ConstraintError') return false;
    throw error;
  }
}

export async function readMaterial(account, id, signal) {
  const shared = defaultMaterials.find(file => file.id === id);
  if (shared) {
    const response = await fetch(shared.url, {signal});
    if (!response.ok) throw new Error('共通資料を読み込めませんでした。');
    return response.blob();
  }
  if (account) return (await accountFile(account, '/' + id, {signal})).blob();
  const item = await localFile('readonly', store => store.get(id));
  if (!item) throw new Error('資料が見つかりませんでした。');
  return item.file;
}

export async function materialPreviewType(file) {
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const text = String.fromCharCode(...head);
  if (/^%PDF-[12]\.\d/u.test(text)) return 'application/pdf';
  if (head[0] === 0x89 && text.slice(1, 8) === 'PNG\r\n\x1a\n') return 'image/png';
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'image/jpeg';
  if (text.startsWith('GIF87a') || text.startsWith('GIF89a')) return 'image/gif';
  if (text.startsWith('RIFF') && text.slice(8, 12) === 'WEBP') return 'image/webp';
  if (text.slice(4, 8) === 'ftyp' && ['avif', 'avis'].includes(text.slice(8, 12))) return 'image/avif';
  if (text.startsWith('BM')) return 'image/bmp';
  return '';
}

export async function removeMaterial(account, id) {
  if (account) await accountFile(account, '/' + id, {method: 'DELETE'});
  else await localFile('readwrite', store => store.delete(id));
}
