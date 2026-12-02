import {FOLDER_NAME_LENGTH, normalizeMultipleChoice} from './model.mjs';

export const MAX_QUESTION_FILE_BYTES = 2 * 1024 * 1024;
const maxFileQuestions = 200;

function fragmentFor(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
}

function plainText(html) {
  if (typeof html !== 'string') return '';
  const fragment = fragmentFor(html);
  for (const node of fragment.querySelectorAll('script, style, template, noscript, iframe')) node.remove();
  for (const node of fragment.querySelectorAll('br')) node.replaceWith('\n');
  for (const node of fragment.querySelectorAll('p, div, pre, li, tr')) node.after('\n\n');
  return fragment.textContent.trim();
}

function questionSetFromHTML(text) {
  const fragment = fragmentFor(text);
  const embedded = fragment.querySelector('script#midterm-data[type="application/json"]');
  if (!embedded) throw new Error('このHTMLから4択の問題データを見つけられませんでした。');
  const {banks, mockIds} = JSON.parse(embedded.textContent);
  const bank = banks?.ja;
  const ids = mockIds === undefined ? Object.keys(bank ?? {}) : mockIds;
  if (!bank || typeof bank !== 'object' || Array.isArray(bank) || !Array.isArray(ids) || !ids.length ||
      ids.length > maxFileQuestions || new Set(ids).size !== ids.length) {
    throw new Error('日本語の問題一覧を読み込めませんでした。');
  }
  const items = ids.map(id => {
    const item = typeof id === 'string' && Object.hasOwn(bank, id) ? bank[id] : null;
    if (!item) throw new Error('問題一覧に読み込めない項目があります。');
    return {
      title: plainText(item.heading),
      question: [plainText(item.prompt), plainText(item.code)].filter(Boolean).join('\n\n'),
      answer: [plainText(item.explanation), plainText(item.source)].filter(Boolean).join('\n\n'),
      multipleChoice: {
        choices: Array.isArray(item.choices) ? item.choices.map(plainText) : null,
        correctIndex: item.answer
      }
    };
  });
  return {folderName: 'android', subject: 'Androidプログラミング1', items};
}

function requireText(value, maxLength) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) {
    throw new Error('問題ファイルに空欄か長すぎる項目があります。');
  }
  return value.trim();
}

export function readQuestionFile(text) {
  let raw;
  if (text.trimStart().startsWith('{')) {
    raw = JSON.parse(text);
    if (raw?.format !== 'shiken-note-questions' || raw.version !== 1) {
      throw new Error('試験ノート用の4択データを選んでください。');
    }
  } else {
    raw = questionSetFromHTML(text);
  }
  if (!Array.isArray(raw.items) || !raw.items.length || raw.items.length > maxFileQuestions) {
    throw new Error('1回に読み込める4択問題は1問から200問です。');
  }
  const items = raw.items.map(item => {
    const multipleChoice = normalizeMultipleChoice(item?.multipleChoice);
    if (!multipleChoice) throw new Error('選択肢4つと正解を読み込めない問題があります。');
    return {
      title: requireText(item.title, 100),
      question: requireText(item.question, 12000),
      answer: item.answer ? requireText(item.answer, 12000) : '',
      multipleChoice
    };
  });
  return {folderName: requireText(raw.folderName, FOLDER_NAME_LENGTH), subject: requireText(raw.subject, 32), items};
}
