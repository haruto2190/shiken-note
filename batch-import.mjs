import {MAX_QUESTIONS, sourceURL} from './model.mjs';

export const MAX_IMPORT_URLS = 50;
const parallelRequests = 3;

export function parseImportURLs(value) {
  const urls = [];
  const issues = [];
  for (const [index, line] of value.split(/\r?\n/u).entries()) {
    const text = line.trim();
    if (!text) continue;
    const url = text.length <= 2048 ? sourceURL(text) : '';
    if (url && url.length <= 2048) urls.push(url);
    else issues.push({label: `${index + 1}行目`, message: 'http または https のURLを1行に1つ入力してください。'});
  }
  return {urls, issues};
}

export async function loadImportPages(urls, signal, load, progress) {
  const results = new Array(urls.length);
  let next = 0;
  let completed = 0;

  async function consume() {
    while (next < urls.length && !signal.aborted) {
      const index = next++;
      const url = urls[index];
      try {
        results[index] = {url, page: await load(url, signal)};
      } catch (error) {
        const message = error instanceof TypeError ? 'ブラウザから読み取れません。' : error?.message || 'ページを読み込めませんでした。';
        results[index] = {url, message};
      }
      if (!signal.aborted) progress(++completed, urls.length);
    }
  }

  await Promise.all(Array.from({length: Math.min(urls.length, parallelRequests)}, consume));
  return results;
}

export function collectImportCandidates(pages, issues) {
  const items = [];
  const blocked = issues.filter(issue => issue.url);
  const multiple = pages.length + blocked.length > 1;
  for (const page of pages) {
    const label = page.title || page.source.replace(/^https?:\/\//u, '');
    for (const entry of page.items) {
      const group = multiple ? [label.slice(0, 80), entry.group].filter(Boolean).join(' / ') : entry.group;
      items.push({...entry, source: entry.source || page.source, group});
    }
  }
  for (const {url} of blocked) {
    items.push({
      title: url.replace(/^https?:\/\//u, '').slice(0, 100),
      source: url,
      group: 'リンクのみ',
      question: '',
      answer: '',
      linkOnly: true
    });
  }
  return {items: items.slice(0, MAX_QUESTIONS), omitted: Math.max(0, items.length - MAX_QUESTIONS)};
}
