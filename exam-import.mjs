const exams = new Map([
  ['fe-siken.com', {route: '/api/fe-import', name: '基本情報技術者試験', headingPrefix: /^基本情報技術者\s*/u}],
  ['itpassportsiken.com', {route: '/api/ip-import', name: 'ITパスポート', headingPrefix: /^ITパスポート\s*/iu}]
]);
const archiveDirectory = /^\/kakomon\/(?:\d{2}_[a-z]{2,12}|sample(?:_b)?)\/$/u;
const examProblem = /^(q|a|b|pm)(\d{1,3})\.html$/u;
const sections = {q: '午前', a: '科目A', b: '科目B', pm: '午後'};
const yearName = /令和|平成|昭和|サンプル|模擬|予想/u;
const omittedImage = '［図・数式は元ページ］';
const examChoiceLine = /^([アイウエオカキクケコサシスセソタチツテト](?:・[アイウエオカキクケコサシスセソタチツテト])*)　/gmu;
const examCorrectLine = /^正解　([アイウエオカキクケコサシスセソタチツテト])(?:\n+|$)/u;
const maxImages = 40;
const examImagePath = /^\/(?:s\/)?kakomon\/(?:\d{2}_[a-z]{2,12}|sample(?:_b)?)\/img\/[\w.-]+\.(?:png|gif|jpe?g|webp|svg|avif)$/iu;
export const examImageMarker = /［画像([1-9]\d?)］/gu;

function examHost(url) {
  return url.hostname.replace(/^www\./u, '');
}

export function examImportRequest(source) {
  const url = new URL(source);
  const exam = exams.get(examHost(url));
  if (!exam || !['http:', 'https:'].includes(url.protocol) || url.port || url.username || url.password) return '';
  return exam.route + '?' + new URLSearchParams({path: url.pathname});
}

function compact(text) {
  return (text || '').trim().replace(/\s+/gu, ' ');
}

function examImageURL(value, source) {
  if (typeof value !== 'string' || !value.trim() || value.length > 1024) return '';
  try {
    const url = new URL(value, source);
    if (!exams.has(examHost(url)) || examHost(url) !== examHost(new URL(source)) ||
        url.protocol !== 'https:' || url.port || url.username || url.password ||
        !examImagePath.test(url.pathname)) return '';
    url.hash = '';
    return url.href;
  } catch {
    return '';
  }
}

export function normalizeExamImages({source, question, answer, multipleChoice, examImages}) {
  if (!Array.isArray(examImages) || !source) return [];
  const referenced = new Set([question, answer, ...(multipleChoice?.choices || [])]
    .flatMap(text => [...(text || '').matchAll(examImageMarker)].map(match => Number(match[1]))));
  const result = [];
  for (const image of examImages.slice(0, maxImages)) {
    const number = image?.number;
    if (!referenced.has(number)) continue;
    const url = examImageURL(image.url, source);
    if (!url) continue;
    referenced.delete(number);
    const alt = typeof image.alt === 'string' ? compact(image.alt).slice(0, 140) : '';
    result.push({number, url, alt});
  }
  return result;
}

// Match an older extraction only while its text and answer still match the source.
export function canUpgradeExamImages(existing, incoming) {
  if (existing.kind !== 'question' || existing.examImages?.length || existing.multipleChoice) return false;
  if (!existing.question && !existing.answer) return true;
  const legacyText = text => text.replace(examImageMarker, omittedImage).slice(0, 12000);
  return existing.question === legacyText(incoming.question) && existing.answer === legacyText(incoming.answer);
}

export function examQuestionKey(source) {
  const request = source && examImportRequest(source);
  if (!request) return '';
  const url = new URL(source);
  const path = url.pathname.replace(/^\/s(?=\/)/u, '');
  const file = path.lastIndexOf('/') + 1;
  return archiveDirectory.test(path.slice(0, file)) && examProblem.test(path.slice(file)) ? `${examHost(url)}${path}` : '';
}

// Keep the plain-text import and backup format. Its option labels delimit the quiz.
export function examQuizFromText({question, answer}) {
  const correct = examCorrectLine.exec(answer);
  if (!correct) return null;
  const sections = [...question.matchAll(examChoiceLine)];
  if (!sections.length) return null;
  const body = question.slice(0, sections[0].index).trim();
  const labels = [];
  const choices = [];
  let sharedChoices = '';
  for (const [index, match] of sections.entries()) {
    const text = question.slice(match.index + match[0].length, sections[index + 1]?.index).trim();
    const group = match[1].split('・');
    if (!text || text === omittedImage) return null;
    if (group.length > 1) {
      if (sections.length !== 1) return null;
      sharedChoices = text;
    }
    for (const label of group) {
      labels.push(label);
      choices.push(group.length === 1 ? text : '');
    }
  }
  const correctIndex = labels.indexOf(correct[1]);
  if (labels.length < 2 || new Set(labels).size !== labels.length || correctIndex < 0) return null;
  return {body, labels, choices, sharedChoices, correctIndex, explanation: answer.slice(correct[0].length)};
}

export function examQuestionNeedsPage(question) {
  return question.question.includes(omittedImage) || question.answer.includes(omittedImage) || !examQuizFromText(question);
}

function extractText(element, imageText) {
  if (!element) return '';
  const copy = element.cloneNode(true);
  for (const node of copy.querySelectorAll('script, style, button')) node.remove();
  for (const node of copy.querySelectorAll('img, svg, math')) {
    if (!copy.contains(node)) continue;
    node.replaceWith(node.tagName === 'IMG' ? imageText(node) : omittedImage);
  }
  for (const node of copy.querySelectorAll('br')) node.replaceWith('\n');
  for (const list of copy.querySelectorAll('ol')) {
    const letterBase = list.type === 'a' ? 97 : list.type === 'A' ? 65 : 0;
    let number = list.start;
    for (const item of list.children) {
      if (item.tagName !== 'LI') continue;
      if (item.hasAttribute('value')) number = item.value;
      const label = letterBase && number >= 1 && number <= 26 ? String.fromCharCode(letterBase + number - 1) : String(number);
      item.prepend(label + '. ');
      number++;
    }
  }
  for (const node of copy.querySelectorAll('p, li, div, tr')) node.after('\n');
  return copy.textContent.split(/\r?\n/u).map(compact).filter(Boolean).join('\n');
}

function examYears(fragment, source, name) {
  const years = new Map();
  for (const anchor of fragment.querySelectorAll('a[href^="/kakomon/"]')) {
    const url = new URL(anchor.getAttribute('href'), source);
    if (!archiveDirectory.test(url.pathname) || url.origin !== source.origin) continue;
    const text = compact(anchor.textContent);
    const title = yearName.test(text) ? text : compact(anchor.getAttribute('title'));
    if (!yearName.test(title)) continue;
    const previous = years.get(url.href);
    if (!previous || previous.title.length > title.length) years.set(url.href, {title, source: url.href, exam: name});
  }
  return [...years.values()];
}

function examLinks(main, source, heading, isPassport) {
  const links = new Map();
  const categories = new Map();
  for (const element of main.querySelectorAll(isPassport ? 'th[colspan], a[href]' : 'a[href]')) {
    if (element.tagName === 'TH') {
      const category = /(?:ストラテジ|マネジメント|テクノロジ)系/u.exec(element.textContent)?.[0];
      if (category) categories.set(element.closest('table'), category);
      continue;
    }
    const file = element.getAttribute('href');
    const match = examProblem.exec(file);
    if (!match) continue;
    const section = isPassport ? '' : sections[match[1]];
    const group = isPassport ? categories.get(element.closest('table')) : section;
    const topic = compact(element.closest('td')?.nextElementSibling?.textContent);
    const destination = new URL(file, source).href;
    if (!links.has(destination)) {
      const title = [heading, section, `問${match[2]}`, topic].filter(Boolean).join(' ').slice(0, 100);
      links.set(destination, {title, group, source: destination, question: '', answer: ''});
    }
  }
  return [...links.values()];
}

function examQuestion(main, source, heading, name) {
  const images = new Map();
  const imageText = node => {
    const url = examImageURL(node.getAttribute('data-src'), source) || examImageURL(node.getAttribute('src'), source);
    if (!url) return omittedImage;
    if (images.has(url)) return `［画像${images.get(url).number}］`;
    if (images.size >= maxImages) return omittedImage;
    const suppliedAlt = compact(node.getAttribute('alt'));
    const alt = /\/image-size:/iu.test(suppliedAlt) ? '' : suppliedAlt;
    const number = images.size + 1;
    images.set(url, {number, url, alt});
    return `［画像${number}］`;
  };
  const question = extractText(main.querySelector('#mondai'), imageText);
  const choices = [...main.querySelectorAll('.selectList li')].flatMap(choice => {
    const label = [...choice.querySelectorAll('.selectBtn')].map(button => compact(button.textContent)).filter(Boolean).join('・');
    return label ? [label + '　' + extractText(choice, imageText)] : [];
  });
  const correct = extractText(main.querySelector('#answerChar'), imageText);
  const solution = extractText(main.querySelector('#kaisetsu'), imageText);
  const item = {
    title: heading.slice(0, 100) || name + 'の問題',
    source,
    question: [question, ...choices].filter(Boolean).join('\n').slice(0, 12000),
    answer: [correct ? '正解　' + correct : '', solution].filter(Boolean).join('\n\n').slice(0, 12000),
    examImages: [...images.values()]
  };
  item.examImages = normalizeExamImages(item);
  if (!item.examImages.length) delete item.examImages;
  return item;
}

export function parseExamPage(fragment, source) {
  const url = new URL(source);
  const exam = exams.get(examHost(url));
  if (!exam || url.protocol !== 'https:' || url.port) return null;
  if (url.pathname === '/') return {years: examYears(fragment, url, exam.name)};
  const main = fragment.querySelector('main');
  if (!main) return null;
  const isPassport = exam.route === '/api/ip-import';
  const heading = compact(main.querySelector('h2')?.textContent).replace(exam.headingPrefix, '');
  const title = isPassport ? [exam.name, heading].filter(Boolean).join(' ') : heading;
  if (archiveDirectory.test(url.pathname)) return {title, items: examLinks(main, source, title, isPassport)};
  if (!main.querySelector('#mondai')) return {title, items: []};
  return {title, items: [examQuestion(main, source, title, exam.name)]};
}
