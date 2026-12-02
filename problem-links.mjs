import {sourceURL} from './model.mjs';

const referencePage = 'https://yuuki-furuta20.github.io/kakomon/kakomon.html';
const examRoots = new Map([
  ['ip', 'https://www.itpassportsiken.com/kakomon/'],
  ['fe', 'https://www.fe-siken.com/kakomon/']
]);
const seasons = new Map([
  ['haru', '春'], ['aki', '秋'], ['toku', '特別'], ['menjo', '免除'],
  ['sample', 'サンプル'], ['ad', 'アドバンスト'], ['yosou', '予想']
]);

function readDataLiteral(script) {
  const marker = /\bDATA\s*=\s*(?=\{)/u.exec(script);
  if (!marker) return null;
  const start = marker.index + marker[0].length;
  let depth = 0;
  let quoted = false;
  for (let index = start; index < script.length; index++) {
    const char = script[index];
    if (quoted) {
      if (char === '\\') index++;
      else if (char === '"') quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === '{') depth++;
    else if (char === '}' && --depth === 0) {
      try {
        return JSON.parse(script.slice(start, index + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function extractReferenceLinks(base, scripts) {
  if (!base) return [];
  const url = new URL(base);
  if (url.origin + url.pathname !== referencePage) return [];
  const data = scripts.map(readDataLiteral).find(value => value && typeof value === 'object' && !Array.isArray(value));
  if (!data) return [];

  const links = new Map();
  for (const [term, volumes] of Object.entries(data)) {
    if (!Array.isArray(volumes)) continue;
    for (const volume of volumes) {
      if (typeof volume?.v !== 'string' || !Array.isArray(volume.g)) continue;
      const group = `${term} / ${volume.v}`.slice(0, 80);
      for (const section of volume.g) {
        if (!Array.isArray(section?.i)) continue;
        for (const ref of section.i) {
          if (typeof ref !== 'string') continue;
          const match = /^(ip|fe):(\d{2})_([a-z]+)\/([qa])(\d{1,3})$/u.exec(ref);
          if (!match) continue;
          const [, exam, year, season, type, number] = match;
          const source = `${examRoots.get(exam)}${year}_${season}/${type}${number}.html`;
          const title = `${exam.toUpperCase()} ${year}${seasons.get(season) || ' ' + season} ${type === 'a' ? '科目A ' : ''}問${number}`;
          if (!links.has(source)) links.set(source, {title, source, group, question: '', answer: ''});
        }
      }
    }
  }
  return [...links.values()];
}

export function extractHTMLLinks(root, base) {
  const links = new Map();
  for (const anchor of root.querySelectorAll('a[href]')) {
    const title = anchor.textContent.trim().replace(/\s+/gu, ' ').slice(0, 100);
    if (!title) continue;
    let url;
    try {
      url = new URL(anchor.getAttribute('href'), base);
    } catch {
      continue;
    }
    const source = sourceURL(url.href);
    if (!source || source.length > 2048 || links.has(source)) continue;
    const questionPath = /\/(?:[qa]\d{1,3}\.(?:html?|php)|(?:question|problem)\/\d+)\/?$/iu.test(url.pathname);
    if (questionPath) links.set(source, {title, source, question: '', answer: ''});
    if (links.size === 500) break;
  }
  return [...links.values()];
}
