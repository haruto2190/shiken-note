import {defaultMaterials} from './default-materials.mjs?v=20261208-remove-first-term-materials';

export const maxMaterialSize = 20 * 1024 * 1024;

function openLibrary(account) {
  const name = account ? 'shiken-note-materials.github.' + account.key : 'shiken-note-materials';
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files', {keyPath: 'id'});
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function localFile(account, mode, operation) {
  const library = await openLibrary(account);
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

export async function listMaterials(account) {
  const stored = await localFile(account, 'readonly', store => store.getAll());
  return stored.map(({id, name, size, date, folderId = null}) => ({id, name, size, date, folderId}))
    .sort((a, b) => b.date - a.date || a.name.localeCompare(b.name, 'ja'));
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
  try {
    await localFile(account, 'readwrite', store => store.add({id, name, size: file.size, date, folderId, file}));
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
  const item = await localFile(account, 'readonly', store => store.get(id));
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
  await localFile(account, 'readwrite', store => store.delete(id));
}
