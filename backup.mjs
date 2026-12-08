import {normalizeState, removeLegacyDefaultQuestions} from './model.mjs?v=java-object-oriented-answer-key';
import {listMaterials, readMaterial, maxMaterialSize} from './materials.mjs?v=20261208-first-term-vol14';

const maxStudySize = 12 * 1024 * 1024;
const maxArchiveSize = 100 * 1024 * 1024;
const maxFiles = 2000;
const learningPath = 'shiken-note.json';
const manifestPath = 'materials.json';
const zipOptions = {useWebWorkers: false};
const materialId = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/u;

function invalidBackup() {
  return new Error('試験ノートのバックアップ（ZIPまたはJSON）を選んでください。');
}

function archiveTooLarge() {
  return new Error('ZIPの上限は100MB・資料2,000件です。');
}

function materialPath({id, name}) {
  const basename = name.replace(/[<>:"|?*]/gu, '_').replace(/[. ]+$/u, '') || '資料';
  const reserved = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/iu.test(basename);
  return 'materials/' + id + '/' + (reserved ? '_' + basename : basename);
}

function validateMaterial(file) {
  if (typeof file?.id !== 'string' || !materialId.test(file.id) ||
      typeof file.name !== 'string' || !file.name.trim() || Array.from(file.name).length > 180 ||
      /[\u0000-\u001f\u007f/\\]/u.test(file.name) ||
      !Number.isSafeInteger(file.date) || file.date < 0 || file.date > 8640000000000000 ||
      !Number.isSafeInteger(file.size) || file.size < 1 || file.size > maxMaterialSize ||
      (file.folderId !== null && (typeof file.folderId !== 'string' || !file.folderId ||
        file.folderId.length > 100 || /[\u0000-\u001f\u007f]/u.test(file.folderId)))) {
    throw invalidBackup();
  }
  return {id: file.id, name: file.name, folderId: file.folderId, date: file.date, size: file.size};
}

async function readLearning(blob) {
  if (blob.size > maxStudySize) throw new Error('学習データのサイズが12MBを超えています。');
  try {
    const study = normalizeState(JSON.parse(await blob.text()));
    removeLegacyDefaultQuestions(study);
    return study;
  } catch {
    throw invalidBackup();
  }
}

export function learningBackup(state) {
  return new Blob([JSON.stringify(state, null, 2)], {type: 'application/json'});
}

export async function createBackup(state, account, onProgress) {
  const learning = learningBackup(state);
  if (learning.size > maxStudySize) throw new Error('学習データのサイズが12MBを超えています。');
  const files = (await listMaterials(account)).map(validateMaterial);
  const manifest = new Blob([JSON.stringify({version: 1, files})]);
  if (files.length > maxFiles || files.reduce((total, file) => total + file.size, learning.size + manifest.size) > maxArchiveSize) {
    throw archiveTooLarge();
  }
  const {ZipWriter, BlobReader, BlobWriter} = await import('./zip-library.mjs');
  const writer = new ZipWriter(new BlobWriter('application/zip'), {...zipOptions, level: 0});
  await writer.add(learningPath, new BlobReader(learning));
  await writer.add(manifestPath, new BlobReader(manifest));
  for (const [index, file] of files.entries()) {
    onProgress(index + 1, files.length);
    const contents = await readMaterial(account, file.id);
    if (contents.size !== file.size) throw new Error('資料の一覧が更新されました。もう一度書き出してください。');
    await writer.add(materialPath(file), new BlobReader(contents));
  }
  const zip = await writer.close();
  if (zip.size > maxArchiveSize) throw archiveTooLarge();
  return zip;
}

export async function readBackup(file) {
  const signature = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  if (signature[0] !== 80 || signature[1] !== 75 || signature[2] !== 3 || signature[3] !== 4) {
    return {study: await readLearning(file), materials: null};
  }
  if (file.size > maxArchiveSize) throw archiveTooLarge();
  const {ZipReader, BlobReader, BlobWriter} = await import('./zip-library.mjs');
  const reader = new ZipReader(new BlobReader(file), zipOptions);
  try {
    const entries = new Map();
    for await (const entry of reader.getEntriesGenerator()) {
      if (entries.size >= maxFiles + 2) throw archiveTooLarge();
      if (entry.directory || entry.encrypted || entry.compressionMethod !== 0 ||
          entry.compressedSize !== entry.uncompressedSize || entries.has(entry.filename)) throw invalidBackup();
      entries.set(entry.filename, entry);
    }
    const readEntry = async (path, sizeLimit) => {
      const entry = entries.get(path);
      if (!entry || !Number.isSafeInteger(entry.uncompressedSize) ||
          entry.uncompressedSize < 1 || entry.uncompressedSize > sizeLimit) throw invalidBackup();
      const contents = await entry.getData(new BlobWriter('application/octet-stream'), {checkSignature: true});
      if (contents.size !== entry.uncompressedSize) throw invalidBackup();
      return contents;
    };
    const study = await readLearning(await readEntry(learningPath, maxStudySize));
    const manifest = JSON.parse(await (await readEntry(manifestPath, maxStudySize)).text());
    if (manifest?.version !== 1 || !Array.isArray(manifest.files) || manifest.files.length !== entries.size - 2) {
      throw invalidBackup();
    }
    const usedIds = new Set();
    const materials = [];
    let totalSize = 0;
    for (const item of manifest.files) {
      const metadata = validateMaterial(item);
      if (usedIds.has(metadata.id)) throw invalidBackup();
      usedIds.add(metadata.id);
      totalSize += metadata.size;
      if (totalSize > file.size) throw invalidBackup();
      const contents = await readEntry(materialPath(metadata), metadata.size);
      if (contents.size !== metadata.size) throw invalidBackup();
      materials.push({metadata, contents});
    }
    return {study, materials};
  } catch {
    throw invalidBackup();
  } finally {
    await reader.close();
  }
}
