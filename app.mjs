import {
  STORAGE_KEY, MAX_QUESTIONS, MAX_FOLDERS, CHOICE_LABELS, CHECKBOX_CHOICE_LABELS, ANDROID_DEFAULT_VERSION,
  initialState, normalizeState, normalizeMultipleChoice, foldersInDisplayOrder,
  updateDefaultQuestions, questionOrigin, questionDuplicateKey,
  statusOf, setStatus, recordAttempt, resetLearningProgress, sourceURL, extractQuestions
} from './model.mjs?v=learning-progress-reset';
import {extractReferenceLinks, extractHTMLLinks} from './problem-links.mjs';
import {
  examImportRequest, parseExamPage, examImageMarker, normalizeExamImages, examQuestionKey
} from './exam-import.mjs';
import {completeExamQuiz} from './exam-quiz-corrections.mjs?v=20261206-image-rows';
import {MAX_QUESTION_FILE_BYTES, readQuestionFile} from './question-file.mjs';
import {MAX_IMPORT_URLS, parseImportURLs, loadImportPages, collectImportCandidates} from './batch-import.mjs';
import {readStudyAccount, StudyAccount} from './account-sync.mjs';
import {initializeGoogleLogin} from './google-login.mjs';
import {firebaseSettings} from './firebase-settings.mjs';
import {listMaterials, addMaterial, readMaterial, materialPreviewType, removeMaterial, restoreMaterial} from './materials.mjs?v=java-chapters-2-6-slides';
import {defaultMaterials} from './default-materials.mjs?v=java-chapters-2-6-slides';
import {learningBackup, createBackup, readBackup} from './backup.mjs?v=java-chapters-2-6-slides';
import {mockTestDisplayOrder, mockTestFolderId, mockTestFolderName} from './default-mock-test.mjs?v=20261206-mixed-mock-test';

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const markup = (value = '') => String(value).replace(/[&<>"']/gu, char =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[char]
);
function problemContent(text, images) {
  if (!images?.length) return markup(text);
  const byNumber = new Map(images.map(image => [image.number, image]));
  const parts = [];
  let end = 0;
  for (const match of text.matchAll(examImageMarker)) {
    const image = byNumber.get(Number(match[1]));
    if (!image) continue;
    parts.push(markup(text.slice(end, match.index)),
      `<img class="exam-image" src="${markup(image.url)}" alt="${markup(image.alt || `画像${image.number}`)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`);
    end = match.index + match[0].length;
  }
  return parts.join('') + markup(text.slice(end));
}
const icon = (name, extra = '') => `<span class="icon ${extra}" aria-hidden="true">${name}</span>`;
const dateFormat = new Intl.DateTimeFormat('ja-JP', {timeZone: 'Asia/Tokyo', month: 'long', day: 'numeric', weekday: 'short'});
const dateTimeFormat = new Intl.DateTimeFormat('ja-JP', {timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit'});
const questionTitleOrder = new Intl.Collator('ja', {numeric: true, sensitivity: 'base'});
const mockTestPositions = new Map(mockTestDisplayOrder.map((number, index) => [`${mockTestFolderId}-${number}`, index]));
const categoryNames = {home: 'ダッシュボード', all: '問題一覧', weak: '苦手な問題', done: 'できた問題', data: 'データ管理', detail: '学習記録', folders: 'フォルダ', folder: 'フォルダ', materials: '資料'};
const statusLabels = {new: '未分類', weak: '苦手', done: 'できた'};
const view = $('#view');
const dialog = $('#import-dialog');
const importForm = $('#import-form');
const folderDialog = $('#folder-dialog');
const folderForm = $('#folder-form');
const managementDialog = $('#management-dialog');
const moveDialog = $('#move-items-dialog');
const materialPreviewDialog = $('#material-preview');
let state = initialState();
let storageFailed = false;
let account = null;
let googleLogin = null;
let googleLoginError = '';
let googleLoginBusy = false;
let ready = false;
let viewName = 'home';
let sortingFolders = false;
let returnView = 'home';
let folderId = null;
let activeId = null;
let gradedChoice = null;
let reviewingWeakQuestion = false;
let examPractice = null;
let practiceOrder = [];
let practiceKind = null;
const practiceChoiceOrders = new Map();
let filter = 'all';
let search = '';
let subject = '';
let sortOrder = 'original';
let toastTimeout;
let importMethod = 'url';
let candidates = null;
let candidateSource = '';
let importRequest = null;
let pendingBatch = null;
let editId = null;
let editingFolderId = null;
let managementTarget = null;
let movingItemIds = new Set();
let materialOperation = false;
let materialPreview = null;
let backupBusy = false;
let backupStatus = {message: '', error: false};
let preparedBackup = null;

function updateSaveIndicator() {
  const warning = $('#save-error');
  const status = account?.status;
  const conflict = status === 'conflict';
  const failed = status === 'error';
  const pending = status === 'queued' || status === 'saving';
  warning.hidden = !conflict && !failed && !storageFailed;
  warning.textContent = conflict
    ? 'ログイン状態または学習データが更新されました。必要に応じてバックアップを書き出し、データ管理から読み直してください。'
    : failed ? 'アカウントに保存できませんでした。データ管理から再試行できます。'
      : 'ブラウザに保存できません。データ管理からバックアップを書き出してください。';
  $('#save-text').textContent = account
    ? pending ? 'アカウントに保存中' : conflict || failed ? 'アカウントに未保存' : 'アカウントに自動保存'
    : storageFailed ? '自動保存できません' : 'このブラウザに自動保存';
  const retry = $('#retry-account-save');
  const reload = $('#reload-account');
  if (retry) retry.hidden = !failed;
  if (reload) reload.hidden = !conflict;
}

function load() {
  let stored;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
    if (stored) state = normalizeState(JSON.parse(stored));
  } catch {
    storageFailed = true;
  }
  const updated = updateDefaultQuestions(state);
  if (!storageFailed && (!stored || updated)) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      storageFailed = true;
    }
  }
  if (!state.december8CatalogApplied) {
    toast('保存上限に達しているため、初期フォルダを追加できませんでした。');
  }
  updateSaveIndicator();
}

function change(mutator) {
  if (account) {
    const result = mutator(state);
    account.queue();
    return result;
  }
  if (!storageFailed) {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) state = normalizeState(JSON.parse(stored));
    } catch {
      storageFailed = true;
    }
  }
  updateDefaultQuestions(state);
  const result = mutator(state);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageFailed = false;
  } catch {
    storageFailed = true;
  }
  updateSaveIndicator();
  return result;
}

function toast(message) {
  const node = $('#toast');
  clearTimeout(toastTimeout);
  node.textContent = message;
  node.hidden = false;
  toastTimeout = setTimeout(() => { node.hidden = true; }, 3200);
}

function subjects() {
  return [...new Set(state.questions.map(question => question.subject))].sort((a, b) => a.localeCompare(b, 'ja'));
}

function folderName(id) {
  return state.folders.find(item => item.id === id)?.name || 'フォルダ一覧';
}

function orderedFolders(current = state) {
  return foldersInDisplayOrder(current);
}

function childFolders(parentId, folders = orderedFolders()) {
  return folders.filter(folder => (folder.parentId ?? null) === parentId);
}

function toggleFolderSorting() {
  if (viewName !== 'folders' && viewName !== 'folder') return;
  sortingFolders = !sortingFolders;
  render();
  $('[data-action="sort-folders"]', view)?.focus({preventScroll: true});
}

function moveFolderPosition(id, direction) {
  if (!sortingFolders || (direction !== -1 && direction !== 1)) return;
  const parentId = viewName === 'folder' ? folderId : null;
  const moved = change(current => {
    const folders = orderedFolders(current);
    const siblings = childFolders(parentId, folders);
    const position = siblings.findIndex(folder => folder.id === id);
    const sibling = position + direction;
    if (position < 0 || sibling < 0 || sibling >= siblings.length) return false;

    const from = folders.indexOf(siblings[position]);
    const to = folders.indexOf(siblings[sibling]);
    [folders[from], folders[to]] = [folders[to], folders[from]];
    current.folders = folders;
    current.customFolderOrder = true;
    return true;
  });
  if (!moved) return;
  render();
  const buttons = $$('[data-action="move-folder-position"]', view)
    .filter(button => button.dataset.id === id && !button.disabled);
  (buttons.find(button => Number(button.dataset.direction) === direction) || buttons[0])
    ?.focus({preventScroll: true});
}

function counts(questions = state.questions) {
  const result = {all: questions.length, new: 0, weak: 0, done: 0};
  for (const question of questions) result[statusOf(question)]++;
  return result;
}

function updateNavigation() {
  const total = counts();
  const badge = $('#weak-badge');
  badge.textContent = total.weak;
  badge.hidden = total.weak === 0;
  $('#breadcrumb').textContent = viewName === 'folder' ? folderName(folderId)
    : viewName === 'materials' && folderId !== null ? folderName(folderId) + 'の資料'
      : categoryNames[viewName];
  for (const node of $$('.sidebar nav [data-view], .data-button')) {
    if (node.dataset.view === viewName || (viewName === 'folder' && node.dataset.view === 'folders')) node.setAttribute('aria-current', 'page');
    else node.removeAttribute('aria-current');
  }
}

function go(name, nextFolderId = null, listFilters = {}) {
  if (!['home', 'all', 'weak', 'done', 'data', 'folders', 'folder', 'materials'].includes(name)) return;
  if (name === 'folder' && !state.folders.some(item => item.id === nextFolderId)) {
    return go('folders');
  }
  if (name === 'materials' && nextFolderId !== null && !state.folders.some(item => item.id === nextFolderId)) {
    return go('materials');
  }
  resetExamPractice();
  if (name !== viewName || nextFolderId !== folderId) sortingFolders = false;
  viewName = name;
  folderId = nextFolderId;
  practiceOrder = [];
  practiceKind = null;
  practiceChoiceOrders.clear();
  filter = listFilters.filter ?? (['weak', 'done'].includes(name) ? name : 'all');
  search = listFilters.search ?? '';
  subject = listFilters.subject ?? '';
  render();
  focusHeading();
}

function returnToList() {
  go(returnView, folderId, {filter, search, subject});
}

function focusHeading() {
  window.scrollTo(0, 0);
  $('h1', view)?.focus({preventScroll: true});
}

function markOpened(id, fromSource = false) {
  return updateQuestion(id, (question, current) => {
    current.lastId = id;
    question.openedAt = new Date().toISOString();
    if (fromSource) question.sourceOpenedAt = question.openedAt;
  });
}

function openQuestion(id, {resume = false, practice = null, previous = false} = {}) {
  const found = markOpened(id);
  if (!found) {
    render();
    return toast('問題が見つかりませんでした。');
  }
  if (viewName !== 'detail') {
    returnView = viewName;
    // Keep the visible order when answering changes a question's status.
    const questions = resume
      ? sortQuestions(questionsInFolder(found.folderId))
      : filteredQuestions(listEntries());
    practiceOrder = practice?.order ?? questions.filter(question => question.kind === 'question').map(question => question.id);
    practiceKind = practice?.kind ?? null;
  }
  activeId = id;
  gradedChoice = null;
  reviewingWeakQuestion = previous && statusOf(found) === 'weak';
  viewName = 'detail';
  resetExamPractice();
  render();
  focusHeading();
}

function isExamQuestion(question) {
  return question.kind === 'question' && Boolean(examQuestionKey(question.source));
}

function resetExamPractice() {
  examPractice?.controller.abort();
  examPractice = null;
}

function activeExamPractice(question) {
  return examPractice?.id === question.id && examPractice.source === question.source ? examPractice : null;
}

async function loadExamPractice(question, retry = false) {
  const controller = new AbortController();
  const request = {id: question.id, source: question.source, controller, loading: true};
  examPractice = request;
  if (retry) $('#question-panel', view).innerHTML = questionPanelContent(question);
  try {
    const {items} = await readImportURL(question.source, controller.signal);
    request.item = items[0];
  } catch {
    request.failed = true;
  } finally {
    request.loading = false;
    if (examPractice !== request || viewName !== 'detail' || activeId !== question.id) return;
    const current = state.questions.find(item => item.id === question.id);
    if (!current || !activeExamPractice(current)) return;
    const panel = $('#question-panel', view);
    if (!panel) return;
    panel.innerHTML = questionPanelContent(current);
    if (retry) $('[data-action="answer-choice"], [data-action="retry-exam-page"], .detail-source', panel)?.focus();
  }
}

function adjacentQuestionId(direction) {
  const current = practiceOrder.indexOf(activeId);
  if (current === -1) return;
  const available = new Set(state.questions.filter(question => question.kind === 'question' &&
    (practiceKind !== 'folder' || question.folderId === folderId)
  ).map(question => question.id));
  for (let index = current + direction; index >= 0 && index < practiceOrder.length; index += direction) {
    if (available.has(practiceOrder[index])) return practiceOrder[index];
  }
}

function startFolderQuiz() {
  if (viewName !== 'folder') return;
  const order = filteredQuestions(listEntries()).filter(question => question.kind === 'question').map(question => question.id);
  if (!order.length) return;
  shuffle(order);
  openQuestion(order[0], {practice: {kind: 'folder', order}});
}

function shuffle(items) {
  for (let index = items.length - 1; index > 0; index--) {
    const next = Math.floor(Math.random() * (index + 1));
    [items[index], items[next]] = [items[next], items[index]];
  }
  return items;
}

function statusChip(status) {
  const symbol = status === 'weak' ? icon('star', 'filled') : status === 'done' ? icon('check') : '';
  return `<span class="chip ${status}">${symbol}${statusLabels[status]}</span>`;
}

function starButton(question) {
  return `<button type="button" class="icon-button star-button" data-action="star" data-id="${markup(question.id)}"
    aria-pressed="${question.starred}" aria-label="${markup(question.title)}の苦手マーク" title="${question.starred ? '苦手から外す' : '苦手に登録'}">
    ${icon('star', question.starred ? 'filled' : '')}</button>`;
}

function statusActions(question) {
  const completed = statusOf(question) === 'done';
  return `<span class="status-actions">
    ${starButton(question)}
    <button type="button" class="icon-button done-button" data-action="done" data-id="${markup(question.id)}"
      aria-pressed="${completed}" aria-label="${markup(question.title)}のできたマーク" title="${completed ? 'できたから外す' : 'できたに登録'}">
      <span class="done-indicator" aria-hidden="true"></span>
    </button>
  </span>`;
}

function sourceAttributes(question) {
  return `href="${markup(question.source)}" target="_blank" rel="noopener noreferrer" data-open-source="${markup(question.id)}"`;
}

function subjectChip(name) {
  const style = {'英語': 'english', '理科': 'science'}[name] ?? '';
  return `<span class="subject-chip ${style === 'english' || style === 'science' ? style : ''}">${markup(name)}</span>`;
}

function resumeContent() {
  const last = state.questions.find(question => question.id === state.lastId);
  return `
    <div class="hero-eyebrow">${icon('history')} 前回の続き</div>
    <h2 id="resume-title">${last ? markup(last.title) : '学習を始めよう'}</h2>
    <p>${last ? `${markup(last.subject)} · ${dateTimeFormat.format(new Date(last.openedAt || Date.now()))} に開きました` : '開いた問題はここから再開できます。'}</p>
    ${last
      ? `<button type="button" class="button primary" data-action="resume" data-id="${markup(last.id)}">${icon('auto_stories')}${last.question || isExamQuestion(last) ? '続きを解く' : 'メモ・履歴を開く'}</button>`
      : `<button type="button" class="button primary" data-view="all">${icon('auto_stories')} 問題一覧を開く</button>`}`;
}

function dashboard() {
  return `
    <div class="intro">
      <div><h1 tabindex="-1">学習ダッシュボード</h1><p>問題を解いて、苦手なところを復習しよう。</p></div>
      <span class="today">${icon('calendar_today')}${dateFormat.format(new Date())}</span>
    </div>
    <section class="hero" aria-labelledby="resume-title">
      <img class="hero-art" src="./study-notebook.webp" alt="" width="768" height="512">
      <div class="hero-content">${resumeContent()}</div>
    </section>
    <div id="stats" class="stats" aria-label="学習状況"></div>
    ${listLayout(true)}
  `;
}

function updateStats() {
  const container = $('#stats');
  if (!container) return;
  const values = counts();
  container.innerHTML = [
    ['all', 'book', '問題とサイト'], ['weak', 'star', '苦手な問題'], ['done', 'check_circle', 'できた問題']
  ].map(([type, symbol, label]) => `<button type="button" class="stat" data-view="${type}">
    ${icon(symbol, `stat-icon ${type}`)}
    <span><span class="stat-label">${label}</span><strong>${values[type]}<small>件</small></strong></span>
  </button>`).join('');
}

function listLayout(isHome) {
  const descriptions = {
    all: '問題やサイトを、科目や学習状況で絞り込めます。',
    weak: '星を付けた問題やサイトを、ここから復習できます。',
    done: '「できた」と記録した問題やサイトです。'
  };
  const inFolder = viewName === 'folder';
  const parentId = inFolder ? state.folders.find(folder => folder.id === folderId)?.parentId : null;
  const children = inFolder ? childFolders(folderId) : [];
  return `
    ${inFolder ? parentId
      ? `<button type="button" class="button secondary back" data-action="open-folder" data-id="${markup(parentId)}">${markup(folderName(parentId))}へ戻る</button>`
      : '<button type="button" class="button secondary back" data-view="folders">フォルダ一覧</button>' : ''}
    ${isHome ? '' : `<div class="intro${inFolder ? ' folder-intro' : ''}">
      <div><h1 tabindex="-1">${inFolder ? markup(folderName(folderId)) : categoryNames[viewName]}</h1>
        ${descriptions[viewName] ? `<p>${descriptions[viewName]}</p>` : ''}</div>
      ${inFolder ? `<div class="folder-actions">
        <button type="button" class="button primary" data-action="start-folder-quiz" disabled>ランダム出題</button>
        <button type="button" class="button secondary" data-action="folder-materials">${icon('book')}資料</button>
        <button type="button" class="button secondary" data-action="rename-folder">${icon('edit')}名前を変更</button>
        <button type="button" class="button secondary" data-action="new-folder">${icon('add')}サブフォルダを作成</button>
        <button type="button" class="button danger" data-action="delete-folder">${icon('delete')}フォルダを削除</button>
      </div>` : ''}
    </div>`}
    ${children.length ? `<section class="folder-children" aria-label="サブフォルダ">
      <div class="list-head"><h2>サブフォルダ</h2>${folderSortButton(children)}</div>
      ${folderCards(children)}
    </section>` : ''}
    <section aria-label="問題を探す">
      <div class="list-head">
        ${isHome ? '<h2>問題一覧</h2>' : '<span></span>'}
        <div class="list-controls">
          <div class="search">${icon('search')}<input id="search" type="search" placeholder="問題を検索" aria-label="問題を検索" value="${markup(search)}"></div>
          <div class="select-box">
            <select id="subject" aria-label="科目で絞り込む">
              <option value="">全科目</option>
              ${subjects().map(value => `<option value="${markup(value)}"${subject === value ? ' selected' : ''}>${markup(value)}</option>`).join('')}
            </select>${icon('expand_more')}
          </div>
          <div class="select-box">
            <select id="sort-order" aria-label="問題の並び順">
              ${[['original', '元の順番'], ['ascending', '名前の昇順'], ['descending', '名前の降順']].map(([value, label]) =>
                `<option value="${value}"${sortOrder === value ? ' selected' : ''}>${label}</option>`).join('')}
            </select>${icon('expand_more')}
          </div>
        </div>
      </div>
      ${isHome || viewName === 'all' || inFolder ? '<div id="filters" class="filters" role="group" aria-label="学習状況で絞り込む"></div>' : ''}
      <div class="question-toolbar" id="question-selection" hidden>
        <label class="selection-toggle"><input type="checkbox" id="select-all-questions">表示中の問題・サイトをすべて選択</label>
        <div class="question-selection-actions">
          <span id="question-selection-count" class="selection-count" role="status"></span>
          <button type="button" class="button secondary" data-action="move-selected-items" aria-haspopup="dialog" disabled>選択した項目を移動</button>
          <button type="button" class="button danger" data-action="delete-selected-questions" aria-haspopup="dialog" disabled>選択した問題を削除</button>
        </div>
      </div>
      <div id="list-results"></div>
    </section>
  `;
}

function isMockTestFolder(id) {
  return id === mockTestFolderId || state.folders.some(folder =>
    folder.id === id && folder.name === mockTestFolderName);
}

function questionsInFolder(id) {
  const questions = state.questions.filter(question => question.folderId === id);
  if (!isMockTestFolder(id)) return questions;
  const position = question => mockTestPositions.get(question.id) ?? mockTestPositions.size;
  return questions.sort((a, b) => position(a) - position(b));
}

function listEntries() {
  return viewName === 'folder' ? questionsInFolder(folderId) : state.questions;
}

function sortQuestions(questions) {
  if (sortOrder === 'original') return questions;
  const direction = sortOrder === 'descending' ? -1 : 1;
  return [...questions].sort((a, b) => direction * questionTitleOrder.compare(a.title, b.title));
}

function searchKeyword() {
  return search.trim().normalize('NFKC').toLocaleLowerCase('ja');
}

function filteredQuestions(entries, keyword = searchKeyword()) {
  return sortQuestions(entries.filter(question =>
    (filter === 'all' || statusOf(question) === filter) &&
    (!subject || question.subject === subject) &&
    (!keyword || [question.title, question.question, question.note, question.subject].some(
      value => value.normalize('NFKC').toLocaleLowerCase('ja').includes(keyword)
    ))
  ));
}

function updateList() {
  const target = $('#list-results');
  if (!target) return;
  const selected = new Set($$('[data-select-question]:checked', target).map(input => input.value));
  const entries = listEntries();
  const filterBar = $('#filters');
  if (filterBar) {
    const total = counts(entries);
    filterBar.innerHTML = [['all', 'すべて'], ['weak', '苦手'], ['done', 'できた'], ['new', '未分類']].map(([value, label]) =>
      `<button type="button" class="filter" data-filter="${value}" aria-pressed="${filter === value}">${label}<span class="filter-count">${total[value]}</span></button>`
    ).join('');
  }
  const keyword = searchKeyword();
  const questions = filteredQuestions(entries, keyword);
  const hasQuestions = questions.some(question => question.kind === 'question');
  const folderQuiz = $('[data-action="start-folder-quiz"]', view);
  if (folderQuiz) folderQuiz.disabled = !hasQuestions;
  $('#question-selection', view).hidden = !questions.length;
  if (!questions.length) {
    const message = keyword || subject ? '条件に合う項目がありません。'
      : filter === 'weak' ? '苦手に登録された問題はありません。'
        : filter === 'done' ? '「できた」と記録した問題はまだありません。'
          : filter === 'new' ? '未分類の問題はありません。' : 'まだ問題やサイトがありません。';
    target.innerHTML = `<div class="empty"><p>${message}</p>${!entries.length && filter === 'all'
      ? '<button type="button" class="button primary" data-action="import">問題を追加</button>' : ''}</div>`;
    return;
  }
  target.innerHTML = `<ul class="question-list">${questions.map(question => {
    const metadata = [
      question.demo ? 'サンプル' : '',
      question.kind === 'site' ? 'サイト' : '',
      question.multipleChoice?.correctIndices ? 'チェックボックス式' : question.multipleChoice ? '4択' : '',
      question.examImages?.length ? '画像あり' : '',
      question.folderId !== null && viewName !== 'folder' ? folderName(question.folderId) : '',
      question.history.length ? `履歴 ${question.history.length}回` : '',
      question.note ? 'メモあり' : ''
    ].filter(Boolean).join(' · ');
    const id = markup(question.id);
    const title = markup(question.title);
    const opensSource = question.source && !question.multipleChoice && !question.examImages?.length && !isExamQuestion(question);
    const label = `
      ${subjectChip(question.subject)}
      <span class="q-info"><span class="q-title">${title}${opensSource ? icon('open_in_new') : ''}</span>
        ${metadata ? `<span class="q-meta">${markup(metadata)}</span>` : ''}
        ${question.source ? `<span class="opened-label" ${question.sourceOpenedAt ? '' : 'hidden'}>開いた</span>` : ''}</span>`;
    return `<li class="question-row">
      <label class="question-select selection-toggle">
        <input type="checkbox" data-select-question data-kind="${question.kind}" value="${id}" aria-label="${title}を選択"${selected.has(question.id) ? ' checked' : ''}>
      </label>
      ${opensSource
        ? `<a class="question-link external-question" ${sourceAttributes(question)} aria-label="${title}（新しいタブ）">${label}</a>`
        : `<button type="button" class="question-link" data-action="open" data-id="${id}">${label}</button>`}
      ${statusActions(question)}
      <button type="button" class="icon-button manage-item-button" data-action="manage-item" data-id="${id}" aria-haspopup="dialog"
        aria-label="${title}のメモ・編集・削除" title="メモ・編集・削除">${icon('more_horiz')}</button>
    </li>`;
  }).join('')}</ul>`;
  updateQuestionSelection();
}

function updateQuestionSelection() {
  const choices = $$('[data-select-question]', view);
  const selected = choices.filter(input => input.checked);
  const count = selected.length;
  const selectAll = $('#select-all-questions', view);
  selectAll.checked = count === choices.length;
  selectAll.indeterminate = count > 0 && count < choices.length;
  $('#question-selection-count', view).textContent = `${count}件選択中`;
  $('[data-action="move-selected-items"]', view).disabled = !count;
  $('[data-action="delete-selected-questions"]', view).disabled = !selected.some(input => input.dataset.kind === 'question');
}

function folderSortButton(folders) {
  return folders.length > 1 || sortingFolders ? `<button type="button" class="button secondary" data-action="sort-folders"
    aria-pressed="${sortingFolders}">${sortingFolders ? '完了' : '並び替え'}</button>` : '';
}

function folderCards(folders) {
  const totals = new Map();
  for (const item of state.questions) totals.set(item.folderId, (totals.get(item.folderId) || 0) + 1);
  const counts = new Map();
  for (const item of state.folders) counts.set(item.parentId, (counts.get(item.parentId) || 0) + 1);
  const cards = folders.map(({id, name}, index) => `<li class="folder-tile">
    <button type="button" class="folder-card" data-action="open-folder" data-id="${markup(id)}">
      ${icon('folder', 'stat-icon')}<span><strong>${markup(name)}</strong><small>${counts.has(id) ? `${counts.get(id)} フォルダ · ` : ''}${totals.get(id) || 0} 件</small></span>
    </button>
    ${sortingFolders ? `<div class="folder-order-controls">
      <button type="button" class="button secondary" data-action="move-folder-position" data-id="${markup(id)}" data-direction="-1"
        aria-label="${markup(name)}を上へ移動" ${index === 0 ? 'disabled' : ''}>上へ</button>
      <button type="button" class="button secondary" data-action="move-folder-position" data-id="${markup(id)}" data-direction="1"
        aria-label="${markup(name)}を下へ移動" ${index === folders.length - 1 ? 'disabled' : ''}>下へ</button>
    </div>` : `<button type="button" class="button danger folder-delete-button"
      data-action="delete-folder" data-id="${markup(id)}" aria-haspopup="dialog"
      aria-label="${markup(name)}を削除">削除</button>`}
  </li>`).join('');
  return cards ? `<ul class="folder-grid${sortingFolders ? ' folder-grid-sorting' : ''}">${cards}</ul>`
    : '<p class="empty">フォルダはまだありません。</p>';
}

function foldersPage() {
  const folders = childFolders(null);
  return `
    <div class="intro">
      <div><h1 tabindex="-1">フォルダ</h1><p>名前を付けたフォルダに、問題やサイトをまとめられます。</p></div>
      <div class="folder-actions">
        ${folderSortButton(folders)}
        <button type="button" class="button secondary" data-view="materials">${icon('book')}資料を開く</button>
        <button type="button" class="button primary" data-action="new-folder">${icon('add')}フォルダを作成</button>
      </div>
    </div>
    ${folderCards(folders)}`;
}

function materialsPage() {
  const inFolder = folderId !== null;
  const title = inFolder ? folderName(folderId) + 'の資料' : '資料';
  return `
    ${inFolder ? `<button type="button" class="button secondary back" data-action="open-folder" data-id="${markup(folderId)}">フォルダに戻る</button>` : ''}
    <div class="intro">
      <div><h1 tabindex="-1">${markup(title)}</h1>
        <p>PDFや画像などをまとめて追加できます。1ファイル20MBまで。</p>
        <p>追加した資料はこのブラウザに保存されます。別の端末に移すときはバックアップを使えます。</p>
      </div>
      <button type="button" class="button primary" data-action="pick-material" disabled>${icon('upload')}資料を追加</button>
      <input id="material-files" type="file" multiple hidden>
    </div>
    <p id="material-status" class="form-message" role="status" hidden></p>
    <div id="material-list" aria-busy="true"><p class="empty">資料を読み込んでいます。</p></div>`;
}

function materialIdentity(file) {
  return JSON.stringify([file.name.normalize('NFC').replace(/\s+\.pdf$/iu, '.pdf'), file.size]);
}

function materialsInScope(library, scope) {
  const personal = library.filter(file => scope === undefined || file.folderId === scope);
  const existing = new Set(personal.map(materialIdentity));
  const foldersById = new Map(state.folders.map(folder => [folder.id, folder]));
  const shared = defaultMaterials.flatMap(file => {
    if (existing.has(materialIdentity(file))) return [];
    const primary = foldersById.get(file.folderId) ??
      state.folders.find(item => file.folderParentName
        ? foldersById.get(item.parentId)?.name === file.folderParentName &&
          item.name.normalize('NFKC') === file.folderName.normalize('NFKC')
        : item.name === file.folderName);
    const folderIds = [...new Set([primary?.id, ...(file.relatedFolderIds ?? [])])]
      .filter(id => foldersById.has(id));
    if (scope !== undefined && !folderIds.includes(scope)) return [];
    return [{...file, folderId: scope ?? primary?.id ?? null, folderIds}];
  });
  return {personal, files: [...shared, ...personal]};
}

function materialPreviewButton(file) {
  return `<button type="button" class="material-name" data-action="preview-material" data-id="${markup(file.id)}"
    data-name="${markup(file.name)}" aria-haspopup="dialog">${markup(file.name)}</button>`;
}

async function refreshQuestionMaterials() {
  const container = $('#question-material-list', view);
  const question = state.questions.find(item => item.id === activeId);
  if (!container || !question || container.getAttribute('aria-busy') === 'true') return;
  const owner = account;
  container.setAttribute('aria-busy', 'true');
  container.innerHTML = '<p class="field-help" role="status">資料を読み込んでいます。</p>';
  let library = [];
  let warning = '';
  try {
    library = await listMaterials(owner);
  } catch {
    warning = `<p class="field-help" role="status">追加した資料を読み込めませんでした。</p>
      <button type="button" class="button secondary" data-action="reload-question-materials">再読み込み</button>`;
  }
  if (!container.isConnected) return;
  container.setAttribute('aria-busy', 'false');
  if (account !== owner) return refreshQuestionMaterials();
  const {files} = materialsInScope(library, question.folderId);
  const folders = new Map(state.folders.map(folder => [folder.id, folder.name]));
  container.innerHTML = warning + (files.length ? `<ul class="question-material-list">${files.map(file => {
    const category = folders.get(file.folderId) || (file.url ? '共通資料' : '');
    return `<li class="material-info">${materialPreviewButton(file)}${category ? `<small>${markup(category)}</small>` : ''}</li>`;
  }).join('')}</ul>` : warning ? '' : '<p class="field-help">この問題に対応する資料はまだありません。</p>');
}

async function refreshMaterials(selection = new Set()) {
  const container = $('#material-list', view);
  if (!container) return;
  const currentFolder = folderId;
  container.setAttribute('aria-busy', 'true');
  updateMaterialButtons();
  try {
    let library = [];
    let warning = '';
    try {
      library = await listMaterials(account);
    } catch {
      warning = '<p class="empty">追加した資料を読み込めませんでした。<br><button type="button" class="button secondary" data-action="reload-materials">再読み込み</button></p>';
    }
    if (!container.isConnected) return;
    const {personal, files} = materialsInScope(library, currentFolder ?? undefined);
    const folderNames = new Map(state.folders.map(folder => [folder.id, folder.name]));
    const toolbar = personal.length ? `<div class="material-toolbar">
        <label class="material-select selection-toggle"><input type="checkbox" id="select-all-materials">追加した資料をすべて選択</label>
        <div class="material-actions">
          <span id="material-selection-count" class="selection-count" role="status"></span>
          <button type="button" class="button danger" data-action="delete-selected-materials" disabled>選択した資料を削除</button>
        </div>
      </div>` : '';
    container.innerHTML = warning + (files.length ? `${toolbar}
      <ul class="material-list">${files.map(file => {
      const isShared = Boolean(file.url);
      const size = file.size >= 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : file.size >= 1024 ? `${(file.size / 1024).toFixed(1)} KB` : `${file.size} B`;
      const location = currentFolder === null
        ? (file.folderIds ?? [file.folderId]).map(id => folderNames.get(id)).filter(Boolean).join('、')
        : '';
      return `<li class="material-row">
        <div class="material-heading">
          ${isShared ? '' : `<label class="material-select selection-toggle">
            <input type="checkbox" data-select-material value="${markup(file.id)}"
              aria-label="${markup(file.name)}を選択"${selection.has(file.id) ? ' checked' : ''}>
          </label>`}
          <div class="material-info">
            ${materialPreviewButton(file)}
            <small>${size} · ${isShared ? '共通資料' : dateTimeFormat.format(file.date)}${location ? ' · ' + markup(location) : ''}</small>
          </div>
        </div>
        <div class="material-actions">
          <button type="button" class="button secondary" data-action="download-material" data-id="${markup(file.id)}" data-name="${markup(file.name)}"
            aria-label="${markup(file.name)}をダウンロード">ダウンロード</button>
          ${isShared ? '' : `<button type="button" class="button danger" data-action="delete-material" data-id="${markup(file.id)}" data-name="${markup(file.name)}"
            aria-label="${markup(file.name)}を削除">削除</button>`}
        </div>
      </li>`;
    }).join('')}</ul>` : warning ? '' : '<p class="empty">資料はまだありません。</p>');
  } finally {
    container.setAttribute('aria-busy', 'false');
    if (container.isConnected) updateMaterialButtons();
  }
}

function updateMaterialButtons() {
  const busy = backupBusy || materialOperation || $('#material-list', view)?.getAttribute('aria-busy') === 'true';
  for (const button of $$('[data-action="pick-material"], [data-action="preview-material"], [data-action="download-material"], [data-action="delete-material"], [data-action="reload-materials"]', view)) {
    button.disabled = busy;
  }
  const selectAll = $('#select-all-materials', view);
  if (!selectAll) return;
  const choices = $$('[data-select-material]', view);
  const count = choices.filter(input => input.checked).length;
  for (const input of choices) input.disabled = busy;
  selectAll.disabled = busy;
  selectAll.checked = count === choices.length;
  selectAll.indeterminate = count > 0 && count < choices.length;
  $('#material-selection-count', view).textContent = `${count}件選択中`;
  $('[data-action="delete-selected-materials"]', view).disabled = busy || count === 0;
}

async function withMaterialOperation(progress, operation) {
  if (materialOperation) return;
  materialOperation = true;
  updateMaterialButtons();
  const status = $('#material-status', view);
  status.classList.remove('error');
  status.hidden = false;
  status.textContent = progress;
  try {
    status.textContent = await operation();
    status.hidden = !status.textContent;
  } catch (error) {
    status.classList.add('error');
    status.textContent = error.message || '資料を処理できませんでした。';
  } finally {
    materialOperation = false;
    updateMaterialButtons();
    if (status.isConnected && document.activeElement === document.body) {
      $('[data-action="pick-material"]', view)?.focus();
    }
  }
}

function uploadMaterials(input) {
  const files = [...input.files];
  input.value = '';
  if (!files.length) return;
  const storage = account;
  const targetFolder = folderId;
  return withMaterialOperation('資料を保存しています。', async () => {
    const failures = [];
    for (const file of files) {
      try {
        await addMaterial(storage, file, targetFolder);
      } catch (error) {
        failures.push(`${file.name}（${error.message || '保存に失敗しました。'}）`);
      }
    }
    await refreshMaterials();
    const count = files.length - failures.length;
    const summary = count ? `${count}件の資料を追加しました。` : '';
    if (failures.length) throw new Error(summary + '追加できなかったファイル：' + failures.join('、'));
    return summary;
  });
}

function downloadMaterial(id, name) {
  return withMaterialOperation('資料を読み込んでいます。', async () => {
    const contents = await readMaterial(account, id);
    const url = URL.createObjectURL(contents);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    return '';
  });
}

function releaseMaterialPreview() {
  const preview = materialPreview;
  if (!preview) return;
  materialPreview = null;
  preview.controller.abort();
  $('#material-preview-content').replaceChildren();
  for (const link of $$('.dialog-actions a', materialPreviewDialog)) {
    link.hidden = true;
    link.removeAttribute('href');
  }
  if (preview.url) {
    if (preview.linkUsed) setTimeout(() => URL.revokeObjectURL(preview.url), 30000);
    else URL.revokeObjectURL(preview.url);
  }
}

async function openMaterialPreview(id, name) {
  if (materialPreviewDialog.open) return;
  releaseMaterialPreview();
  const preview = {controller: new AbortController(), url: null, linkUsed: false};
  materialPreview = preview;
  const output = $('#material-preview-content');
  const status = $('#material-preview-status');
  const download = $('#material-preview-download');
  const external = $('#material-preview-external');
  const {signal} = preview.controller;
  $('#material-preview-title').textContent = name;
  status.textContent = '資料を読み込んでいます。';
  status.hidden = false;
  materialPreviewDialog.showModal();
  try {
    const contents = await readMaterial(account, id, signal);
    const type = await materialPreviewType(contents);
    if (!materialPreviewDialog.open || signal.aborted) return;
    preview.url = URL.createObjectURL(contents.slice(0, contents.size, type || 'application/octet-stream'));
    download.href = preview.url;
    download.download = name;
    download.hidden = false;
    if (type === 'application/pdf') {
      external.href = preview.url;
      external.hidden = false;
      try {
        const {showPDFPreview} = await import('./pdf-preview.mjs');
        await showPDFPreview(contents, output, signal);
      } catch (error) {
        if (signal.aborted) return;
        output.replaceChildren();
        status.textContent = error.name === 'PasswordException'
          ? 'パスワード付きPDFは「別タブで開く」から開けます。'
          : 'PDFを表示できませんでした。「別タブで開く」から確認できます。';
        return;
      }
    } else if (type.startsWith('image/')) {
      const image = document.createElement('img');
      image.alt = name;
      image.addEventListener('error', () => {
        if (signal.aborted) return;
        image.remove();
        status.textContent = '画像を表示できませんでした。';
        status.hidden = false;
      }, {once: true});
      image.src = preview.url;
      output.append(image);
    } else {
      status.textContent = 'この形式はプレビューできません。ダウンロードして開いてください。';
      return;
    }
    status.hidden = true;
  } catch (error) {
    if (!signal.aborted) status.textContent = error.message || '資料を読み込めませんでした。';
  }
}

function deleteMaterials(ids, name) {
  if (!ids.length || materialOperation || backupBusy) return;
  const question = name === undefined ? `選択した資料${ids.length}件を削除しますか？` : `「${name}」を削除しますか？`;
  if (!window.confirm(question)) return;
  const storage = account;
  const list = $('#material-list', view);
  const selection = new Set($$('[data-select-material]:checked', list).map(input => input.value));
  return withMaterialOperation('資料を削除しています。', async () => {
    let removed = 0;
    const groupSize = 6;
    for (let start = 0; start < ids.length; start += groupSize) {
      const batch = ids.slice(start, start + groupSize);
      const results = await Promise.allSettled(batch.map(id => removeMaterial(storage, id)));
      for (const [index, result] of results.entries()) {
        if (result.status === 'fulfilled') {
          removed++;
          selection.delete(batch[index]);
        }
      }
    }
    await refreshMaterials(list === $('#material-list', view) ? selection : undefined);
    const summary = removed ? `資料を${removed}件削除しました。` : '';
    if (removed !== ids.length) throw new Error(summary + `${ids.length - removed}件を削除できませんでした。`);
    return summary;
  });
}

function attemptHistory(question) {
  return `<ul class="history-list">${[...question.history].reverse().map(attempt => {
    const heading = `${statusChip(attempt.outcome)}<time datetime="${markup(attempt.date)}">${dateTimeFormat.format(new Date(attempt.date))}</time>`;
    const response = question.responseFormat === 'code'
      ? `<pre class="problem-code"><code>${markup(attempt.response)}</code></pre>`
      : `<p class="problem-text">${markup(attempt.response)}</p>`;
    return `<li class="history-item">${attempt.response
      ? `<details><summary>${heading}</summary>${response}</details>`
      : heading}</li>`;
  }).join('')}</ul>`;
}

function examContent(question) {
  return !question.multipleChoice && activeExamPractice(question)?.item || question;
}

function choiceQuiz(question, content = examContent(question)) {
  const quiz = question.multipleChoice
    ? {...question.multipleChoice, body: question.question, explanation: question.answer,
      labels: question.multipleChoice.correctIndices
        ? CHECKBOX_CHOICE_LABELS.slice(0, question.multipleChoice.choices.length) : CHOICE_LABELS}
    : isExamQuestion(question) ? completeExamQuiz(content) : null;

  if (!quiz || (!quiz.correctIndices && quiz.choices.length !== 4) ||
      (!practiceKind && !isMockTestFolder(question.folderId))) return quiz;
  // Keep the same option order when revisiting a question in this round.
  if (!practiceChoiceOrders.has(question.id)) {
    practiceChoiceOrders.set(question.id, shuffle(quiz.choices.map((_, index) => index)));
  }
  const order = practiceChoiceOrders.get(question.id);
  const originalLabels = order.map(index => quiz.labels[index]);
  return {
    ...quiz,
    choices: order.map(index => quiz.choices[index]),
    ...(quiz.correctIndices
      ? {correctIndices: order.flatMap((index, position) => quiz.correctIndices.includes(index) ? [position] : [])}
      : {correctIndex: order.indexOf(quiz.correctIndex)}),
    // Buttons for a shared table keep the labels printed in the table.
    labels: quiz.sharedChoices || quiz.choiceTable ? originalLabels : quiz.labels,
    originalLabels
  };
}

function previousWrongChoice(question, quiz) {
  const attempt = question.history.findLast(item =>
    item.outcome === 'weak' && quiz.labels.includes(item.response.split('　', 1)[0]));
  if (!attempt) return null;

  const [label, ...parts] = attempt.response.split('　');
  const choice = parts.join('　');
  const sourceLabels = quiz.originalLabels ?? quiz.labels;
  const historicalTableChoice = quiz.transcribedTable && !choice;
  const sourceLabel = attempt.choiceLabel ?? (quiz.sharedChoices || historicalTableChoice ? label : null);
  const matches = quiz.choices.flatMap((text, index) =>
    (text === choice || historicalTableChoice) && (!sourceLabel || sourceLabels[index] === sourceLabel) ? [index] : []);
  const index = matches.length === 1 && matches[0] !== quiz.correctIndex ? matches[0] : -1;
  return {index, label: quiz.labels[index] ?? label, choice: quiz.choices[index] ?? choice};
}

function choiceTableImage(table, labels) {
  const {url, width, height, boundaries} = table;
  const strip = (start, end, label = '') => {
    const stripHeight = end - start;
    return `<div class="choice-table-strip" data-row-label="${markup(label)}" style="aspect-ratio:${width}/${stripHeight}">
      <img src="${markup(url)}" alt="" style="top:${-100 * start / stripHeight}%" referrerpolicy="no-referrer">
    </div>`;
  };
  const rows = labels.map(label => {
    const index = CHOICE_LABELS.indexOf(label);
    return strip(boundaries[index], boundaries[index + 1], label);
  });
  return `<div class="choice-table-image" style="width:${width}px" aria-hidden="true">
    ${strip(0, boundaries[0])}${rows.join('')}${strip(boundaries.at(-1), height)}
  </div>`;
}

function checkboxPractice(question, quiz) {
  const selected = gradedChoice?.questionId === question.id ? gradedChoice.indices : null;
  const previous = reviewingWeakQuestion ? question.history.findLast(item => item.outcome === 'weak') : null;
  const revealed = selected !== null || reviewingWeakQuestion;
  const result = selected ? (selected.every(index => quiz.correctIndices.includes(index)) ? 'correct' : 'incorrect') : '';
  const option = index => quiz.labels[index] + '　' + quiz.choices[index];
  return `
    <div class="choice-practice">
      <fieldset class="choice-list"${revealed ? ' disabled' : ''}>
        <legend>${quiz.correctIndices.length}つ選択</legend>
        ${quiz.choices.map((choice, index) => {
          const style = selected && quiz.correctIndices.includes(index) ? ' correct'
            : selected?.includes(index) ? ' incorrect' : '';
          return `<label class="choice-option checkbox-option${style}">
            <input type="checkbox" data-quiz-checkbox value="${index}"${selected?.includes(index) ? ' checked' : ''}>
            <span><span class="choice-label">${markup(quiz.labels[index])}</span>　${markup(choice)}</span>
          </label>`;
        }).join('')}
      </fieldset>
      ${revealed ? `
        <div id="choice-feedback" class="choice-feedback ${result}" tabindex="-1">
          ${selected ? `<p><strong>${result === 'correct' ? '正解' : '不正解'}</strong></p>`
            : previous?.response ? `<p><strong>前回選んだ選択肢</strong></p><p class="problem-text">${markup(previous.response)}</p>` : ''}
          <p><strong>正解の選択肢</strong></p>
          <p class="problem-text">${markup(quiz.correctIndices.map(option).join('\n'))}</p>
          ${quiz.explanation ? `<p class="problem-text choice-explanation">${markup(quiz.explanation)}</p>` : ''}
        </div>
        <button type="button" class="button secondary choice-retry" data-action="retry-choice">もう一度解く</button>`
        : '<button type="button" class="button primary choice-retry" data-action="submit-checkboxes">解答する</button>'}
    </div>`;
}

function textWithCodeBlocks(body) {
  return body.split(/```(?:java|swift)?(?:\r?\n)?/gu).map((section, index) =>
    index % 2 ? `<pre class="problem-code"><code>${markup(section.replace(/\r?\n$/u, ''))}</code></pre>`
      : section.trim() ? `<p class="problem-text">${markup(section.trim())}</p>` : '').join('');
}

function choicePractice(question, quiz, images) {
  const {labels, choices, correctIndex, sharedChoices, explanation, originalLabels, choiceTable} = quiz;
  const selected = gradedChoice?.questionId === question.id ? gradedChoice.index : null;
  const graded = selected !== null;
  const revealed = graded || reviewingWeakQuestion;
  const result = graded ? (selected === correctIndex ? 'correct' : 'incorrect') : '';
  const wrong = reviewingWeakQuestion ? previousWrongChoice(question, quiz) : null;
  const incorrectIndex = graded ? selected : wrong?.index;
  return `
    <div class="choice-practice">
      <fieldset class="choice-list">
        <legend>選択肢</legend>
        ${choiceTable ? choiceTableImage(choiceTable, labels)
          : sharedChoices ? `<div class="problem-text shared-choices">${problemContent(sharedChoices, images)}</div>` : ''}
        ${choices.map((choice, index) => {
          const style = graded && index === correctIndex ? ' correct'
            : index === incorrectIndex ? ' incorrect' : '';
          return `<button type="button" class="choice-option${style}" data-action="answer-choice" data-index="${index}"${revealed ? ' disabled' : ''}
            ${choiceTable ? `aria-label="${markup(labels[index] + ' ' + choice)}"` : ''}>
            <span class="choice-label">${markup(labels[index])}</span>${choice ? `<span${choiceTable ? ' class="choice-table-text"' : ''}>${problemContent(choice, images)}</span>` : ''}
          </button>`;
        }).join('')}
      </fieldset>
      ${revealed ? `
        <div id="choice-feedback" class="choice-feedback ${result}" tabindex="-1">
          ${graded ? `<p><strong>${result === 'correct' ? '正解' : '不正解'}</strong> · 正解は ${markup(labels[correctIndex])}</p>
            ${choices[correctIndex] ? `<p class="problem-text">${problemContent(choices[correctIndex], images)}</p>` : ''}`
            : wrong ? `<p><strong>前回間違えた選択肢</strong> ${markup(wrong.label)}</p>
              ${wrong.choice ? `<p class="problem-text">${problemContent(wrong.choice, images)}</p>` : ''}` : ''}
          ${explanation && !question.multipleChoice && originalLabels?.some((label, index) => label !== labels[index])
            ? `<p class="field-help">解説は元の選択肢の記号を使用しています。元の記号 → 今回の記号 ${originalLabels.map((label, index) => markup(label + '→' + labels[index])).join('、')}</p>`
            : ''}
          ${explanation ? `<p class="problem-text choice-explanation">${problemContent(explanation, images)}</p>` : ''}
        </div>
        <button type="button" class="button secondary choice-retry" data-action="retry-choice">もう一度解く</button>` : ''}
    </div>`;
}

function questionPanelContent(question) {
  const request = activeExamPractice(question);
  const content = examContent(question);
  const quiz = request?.loading ? null : choiceQuiz(question, content);
  const needsSource = !request?.loading && !quiz && isExamQuestion(question);
  const body = quiz ? quiz.body : content.question;
  const previousId = adjacentQuestionId(-1);
  const nextId = adjacentQuestionId(1);
  return `
    <h2>${body ? '問題文' : question.kind === 'site' ? '登録したサイト' : '問題ページ'}</h2>
    ${body ? (quiz?.correctIndices || question.responseFormat === 'code') ? textWithCodeBlocks(body)
      : `<p class="problem-text">${problemContent(body, content.examImages)}</p>` : ''}
    ${question.source ? `<a class="button subtle detail-source" ${sourceAttributes(question)}>${icon('open_in_new')}元サイトを開く</a>` : ''}
    ${request?.failed ? '<p class="field-help" role="status">過去問を読み込めませんでした。</p><button type="button" class="button secondary" data-action="retry-exam-page">再読み込み</button>' : ''}
    ${question.responseFormat === 'code' ? `
      <div class="code-response">
        <label for="code-response">解答コード</label>
        <textarea id="code-response" rows="9" maxlength="8000" spellcheck="false" autocapitalize="off" autocorrect="off" aria-describedby="code-response-help">
${markup(question.draft)}</textarea>
        <p class="field-help" id="code-response-help">解答のコードを入力してください。下書きは自動保存されます。</p>
        <div class="result-actions" aria-label="自己採点" role="group">
          <button type="button" class="button primary" data-action="record-code-result" data-outcome="done">できた</button>
          <button type="button" class="button secondary" data-action="record-code-result" data-outcome="weak">苦手</button>
        </div>
      </div>` : ''}
    ${quiz ? (quiz.correctIndices ? checkboxPractice(question, quiz) : choicePractice(question, quiz, content.examImages))
      : needsSource ? '<p class="field-help">この問題は元サイトを開いてから解答してください。</p>'
      : !request?.loading && content.answer ? `<details class="answer-area"${reviewingWeakQuestion ? ' open' : ''}><summary>解答・解説を見る</summary>
        ${question.responseFormat === 'code' ? textWithCodeBlocks(content.answer)
          : `<p class="problem-text">${problemContent(content.answer, content.examImages)}</p>`}</details>`
      : !request?.loading && body && !request?.failed ? '<p class="field-help">解答・解説は未登録です。</p>' : ''}
    ${previousId || nextId ? `<nav class="result-actions question-next" aria-label="問題の移動">
      ${previousId ? '<button type="button" class="button secondary" data-action="previous-question">前の問題</button>' : ''}
      ${nextId ? '<button type="button" class="button primary" data-action="next-question">次の問題</button>' : ''}
    </nav>` : ''}
    ${!nextId && practiceOrder.includes(question.id)
      ? `<p class="field-help question-next">${practiceKind ? 'この回の最後の問題です。' : 'この一覧の最後の問題です。'}</p>` : ''}`;
}

function detail(question) {
  const position = practiceOrder.indexOf(question.id) + 1;
  return `
    <button type="button" class="button secondary back" data-action="back">${icon('arrow_back')} ${returnView === 'folder' ? markup(folderName(folderId)) : categoryNames[returnView]}へ戻る</button>
    <div class="intro detail-header">
      <div>${subjectChip(question.subject)}${question.folderId !== null ? `<span class="detail-folder">${icon('folder')}${markup(folderName(question.folderId))}</span>` : ''}
        ${position ? `<p>${practiceKind ? 'ランダム出題' : '出題'} ${position} / ${practiceOrder.length}</p>` : ''}
        <h1 tabindex="-1">${markup(question.title)}</h1></div>
      ${statusChip(statusOf(question))}${question.responseFormat === 'code' ? '' : statusActions(question)}
    </div>
    <div class="detail-layout">
      <section class="panel" id="question-panel">${questionPanelContent(question)}</section>
      <div class="stack">
        ${question.kind === 'question' ? `<details class="panel question-materials" id="question-materials">
          <summary>${icon('book')}資料を開く</summary>
          <div id="question-material-list"></div>
        </details>` : ''}
        <section class="panel">
          <h2><label for="note">メモ</label></h2>
          <textarea id="note" rows="5" maxlength="12000" placeholder="間違えた理由、次に気をつけることなど">
${markup(question.note)}</textarea>
          <p class="field-help">入力内容は自動で保存されます。</p>
        </section>
        ${question.history.length ? `<section class="panel"><h2>学習履歴</h2>${attemptHistory(question)}</section>` : ''}
      </div>
    </div>
    <div class="detail-bottom result-actions">
      <button type="button" class="button secondary" data-action="edit">${icon('edit')} ${question.kind === 'site' ? 'サイトを編集' : '問題を編集'}</button>
      <button type="button" class="button danger" data-action="delete">${icon('delete')} 削除</button>
    </div>`;
}

function dataPage() {
  const demos = state.questions.filter(question => question.demo).length;
  const hasProgress = state.lastId !== null || state.questions.some(question =>
    question.completed || question.history.length || question.openedAt || question.sourceOpenedAt);
  const disabled = googleLoginBusy ? 'disabled' : '';
  const accountControls = googleLogin?.uid ? `
    <p>${account ? '問題・フォルダ・メモ・進捗をアカウントに保存します。' : 'アカウントのデータを読み込めていません。'}</p>
    ${account ? '<button type="button" class="button secondary" data-action="import-browser-data">ブラウザの学習データを移す</button>' : `<button type="button" class="button secondary" data-action="reload-account" ${disabled}>学習データを読み直す</button>`}
    <button type="button" class="button secondary" data-action="signout-account" ${disabled}>ログアウト</button>
    ${account ? `
      <button id="retry-account-save" type="button" class="button secondary" data-action="retry-account-save" ${account.status === 'error' ? '' : 'hidden'}>保存を再試行</button>
      <button id="reload-account" type="button" class="button secondary" data-action="reload-account" ${account.status === 'conflict' ? '' : 'hidden'}>学習データを読み直す</button>` : ''}`
    : `<p>Googleでログインすると、別の端末でも自分の学習記録を開けます。</p>
      <button type="button" class="button primary" data-action="signin-account"
        ${!googleLogin || googleLoginBusy ? 'disabled' : ''}>Googleでログイン</button>`;
  return `
    <div class="intro"><div><h1 tabindex="-1">データ管理</h1><p>${account ? '学習データはアカウントに自動保存されます。' : '学習データはこのブラウザに自動保存されます。'}</p></div></div>
    <div class="data-panels">
      <section class="panel">
        <h2>試験ノートのアカウント</h2>
        ${accountControls}
        ${googleLoginError ? `<p class="form-message error" role="status">${markup(googleLoginError)}</p>` : ''}
      </section>
      <section class="panel">
        <h2>バックアップ</h2>
        <p>自分で追加した資料も移すときはZIP、問題・フォルダ・学習記録だけならJSONで書き出せます。</p>
        <div class="backup-actions">
          <button type="button" class="button primary" data-action="backup" data-backup-control>${icon('download')} 資料も含めて書き出す</button>
          <button type="button" class="button secondary" data-action="backup-json" data-backup-control>学習データのみ（JSON）</button>
          <button type="button" class="button secondary" data-action="restore" data-backup-control>${icon('upload')} 読み込む</button>
        </div>
        <input id="backup-file" type="file" accept=".json,.zip,application/json,application/zip" hidden>
        <p id="backup-status" class="form-message" role="status" hidden></p>
        <a class="button secondary" id="backup-download" hidden>ZIPを保存</a>
      </section>
      <section class="panel">
        <h2>学習記録のリセット</h2>
        <p>全問題の「できた」マーク、解答履歴、前回開いた記録を消します。</p>
        <p>${hasProgress ? 'リセットの直前に学習データをJSONで書き出します。' : 'リセットする学習記録はありません。'}</p>
        <button type="button" class="button danger" data-action="reset-learning-progress"
          ${hasProgress && (!googleLogin?.uid || account) ? '' : 'disabled'}>できた・履歴をすべてリセット</button>
      </section>
      ${demos ? `<section class="panel">
        <h2>サンプル問題</h2>
        <p>登録済みのサンプル問題は ${demos} 問です。サンプルに書いたメモや履歴も一緒に削除されます。</p>
        <button type="button" class="button secondary" data-action="clear-samples">${icon('delete')} サンプル問題を削除</button>
      </section>` : ''}
    </div>`;
}

function render() {
  if (viewName === 'folder' && !state.folders.some(item => item.id === folderId)) {
    return go('folders');
  }
  if (viewName === 'detail') {
    const question = state.questions.find(item => item.id === activeId);
    if (question) view.innerHTML = detail(question);
    else return returnToList();
  } else if (viewName === 'home') view.innerHTML = dashboard();
  else if (viewName === 'data') {
    view.innerHTML = dataPage();
    updateBackupPanel();
  }
  else if (viewName === 'folders') view.innerHTML = foldersPage();
  else if (viewName === 'materials') {
    if (folderId !== null && !state.folders.some(folder => folder.id === folderId)) return go('materials');
    view.innerHTML = materialsPage();
    refreshMaterials();
  }
  else view.innerHTML = listLayout(false);
  updateNavigation();
  updateStats();
  updateList();
}

function abortImport() {
  importRequest?.abort();
  importRequest = null;
  $('#import-submit').disabled = false;
}

function importMessage(message = '', error = false) {
  const target = $('#import-message');
  target.textContent = message;
  target.classList.toggle('error', error);
  target.hidden = !message;
}

function updateSourcePreview() {
  const link = $('#preview-source');
  const value = $('#source-url').value.trim();
  const url = /[\r\n]/u.test(value) ? '' : sourceURL(value);
  link.hidden = !url;
  if (url) link.href = url;
  else link.removeAttribute('href');
}

function updateFolderField() {
  const isNew = $('#import-folder').value === 'new';
  $('#new-folder-field').hidden = !isNew;
  $('#import-folder-name').disabled = !isNew;
}

function updateManualChoices() {
  const format = importMethod === 'manual' ? $('#manual-format').value : '';
  for (const [id, value] of [['#manual-choices', 'multiple'], ['#manual-checkbox-choices', 'checkbox']]) {
    const fieldset = $(id);
    fieldset.hidden = fieldset.disabled = format !== value;
  }
  $('#manual-answer-label').textContent = ['multiple', 'checkbox'].includes(format) ? '解説（任意）' : '解答・解説（任意）';
}

function switchMethod(method) {
  abortImport();
  importMethod = method;
  candidates = null;
  candidateSource = '';
  pendingBatch = null;
  for (const name of ['url', 'paste', 'manual', 'file', 'site']) {
    const active = name === method;
    const section = $(`#method-${name}`);
    section.hidden = !active;
    for (const field of $$('input, textarea, select', section)) field.disabled = !active;
    $(`[data-method="${name}"]`)?.setAttribute('aria-pressed', String(active));
  }
  const isDirect = method === 'manual' || method === 'site';
  $('#subject-field').hidden = !isDirect;
  $('#folder-field').hidden = !isDirect;
  updateFolderField();
  updateManualChoices();
  updateSourcePreview();
  $('#import-preview').hidden = true;
  $('#import-preview').innerHTML = '';
  $('#import-submit').textContent = editId ? '変更を保存'
    : {site: '保存してサイトを開く', manual: '問題を保存', file: '読み込む'}[method] || '問題を抽出';
  importMessage();
}

function openImport(question = null, method = 'url') {
  editId = question?.id ?? null;
  if (question) method = question.kind === 'site' ? 'site' : 'manual';
  const isSite = method === 'site';
  importForm.reset();
  $('#import-title').textContent = `${isSite ? 'サイト' : '問題'}を${question ? '編集' : '追加'}`;
  const description = $('.dialog-header p', dialog);
  description.hidden = Boolean(question);
  description.textContent = isSite ? '保存すると、このタブでサイトを開きます。' : 'URLやファイルから取り込むか、自分で入力できます。';
  $('.method-tabs', dialog).hidden = Boolean(question) || isSite;
  $('#known-subjects').innerHTML = subjects().map(value => `<option value="${markup(value)}"></option>`).join('');
  const selection = question ? question.folderId : folderId;
  $('#import-folder').innerHTML = [
    '<option value="">問題一覧に保存</option>',
    ...orderedFolders().map(item => `<option value="id:${markup(item.id)}">${markup(item.name)}</option>`),
    '<option value="new">＋ 新しいフォルダ</option>'
  ].join('');
  $('#import-folder').value = selection !== null ? `id:${selection}` : '';
  switchMethod(method);
  $('#manual-exam-image-help').hidden = !question?.examImages?.length;
  if (question) {
    if (isSite) {
      $('#site-title').value = question.title;
      $('#site-url').value = question.source;
    } else {
      $('#manual-title').value = question.title;
      $('#manual-question').value = question.question;
      $('#manual-answer').value = question.answer;
      $('#manual-url').value = question.source;
      if (question.multipleChoice?.correctIndices) {
        $('#manual-format').value = 'checkbox';
        $('#manual-checkbox-options').value = question.multipleChoice.choices.join('\n');
        $('#manual-checkbox-correct').value = question.multipleChoice.correctIndices.map(index => index + 1).join(', ');
        updateManualChoices();
      } else if (question.multipleChoice) {
        $('#manual-format').value = 'multiple';
        $$('[data-manual-choice]', dialog).forEach((field, index) => {
          field.value = question.multipleChoice.choices[index];
        });
        $('#manual-correct').value = String(question.multipleChoice.correctIndex);
        updateManualChoices();
      }
    }
    $('#import-subject').value = question.subject;
  }
  dialog.showModal();
  $(isSite ? '#site-title' : question ? '#manual-title' : '#source-url').focus();
}

function closeImport() {
  abortImport();
  dialog.close();
}

const blockTags = new Set(['ADDRESS', 'ARTICLE', 'ASIDE', 'BLOCKQUOTE', 'DD', 'DETAILS', 'DIV', 'DL', 'DT',
  'FIGCAPTION', 'FIGURE', 'FORM', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HR', 'LI', 'MAIN', 'OL', 'P', 'PRE',
  'SECTION', 'SUMMARY', 'TABLE', 'TR', 'UL']);

function pageContents(html, base, isExam) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const fragment = template.content;
  if (isExam) {
    const exam = parseExamPage(fragment, base);
    if (exam) return exam;
  }
  const referenceLinks = extractReferenceLinks(base, $$('script:not([src])', fragment).map(node => node.textContent));
  if (referenceLinks.length) return {items: referenceLinks};
  const title = $('title', fragment)?.textContent.trim().replace(/\s+/gu, ' ') || '';
  for (const node of $$('title, script, style, noscript, iframe, svg, nav, footer, aside, [hidden], [aria-hidden="true"]', fragment)) node.remove();
  const articles = $$('article', fragment);
  const root = $('main, [role="main"]', fragment) || (articles.length === 1 ? articles[0] : fragment);
  const parts = [];
  const walk = (node, isPreformatted) => {
    if (node.nodeType === Node.TEXT_NODE) {
      parts.push(isPreformatted ? node.nodeValue : node.nodeValue.replace(/\s+/gu, ' '));
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
    if (node.tagName === 'BR') {
      parts.push('\n');
      return;
    }
    const block = blockTags.has(node.tagName);
    if (block) parts.push('\n');
    if (node.tagName === 'LI' && node.parentElement?.tagName === 'OL' && !node.parentElement.closest('li')) {
      const start = Number(node.parentElement.getAttribute('start') || 1);
      let number = Number.isInteger(start) && start > 0 ? start : 1;
      for (let sibling = node.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
        if (sibling.tagName === 'LI') number++;
      }
      if (!/^\s*(?:第?\s*(?:問題|設問|問|Q)\s*\d|第\s*\d+\s*問|\d+[.)])/iu.test(node.textContent.normalize('NFKC'))) {
        parts.push(`${number}. `);
      }
    }
    for (const child of node.childNodes) walk(child, isPreformatted || node.tagName === 'PRE');
    if (block) parts.push('\n');
    if (node.tagName === 'TD' || node.tagName === 'TH') parts.push(' ');
  };
  walk(root, false);
  return {title, text: parts.join('').replace(/\n\s*\n/gu, '\n').trim(), links: extractHTMLLinks(root, base)};
}

async function readPage(response, source, isExam = false) {
  const limit = 2 * 1024 * 1024;
  if (Number(response.headers.get('content-length')) > limit) throw new Error('ページが大きいため、必要な問題の本文を貼り付けてください。');
  const type = response.headers.get('content-type') || '';
  if (type && !/^(?:text\/(?:html|plain)|application\/xhtml\+xml)(?:;|$)/iu.test(type)) {
    throw new Error('HTMLやテキストのページを指定してください。');
  }
  const reader = response.body.getReader();
  const pieces = [];
  let size = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) {
        await reader.cancel();
        throw new Error('ページが大きいため、必要な問題の本文を貼り付けてください。');
      }
      pieces.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const part of pieces) {
    bytes.set(part, offset);
    offset += part.length;
  }
  const declared = /charset\s*=\s*["']?([\w-]+)/iu.exec(type)?.[1];
  const meta = /<meta[^>]+charset\s*=\s*["']?([\w-]+)/iu.exec(new TextDecoder().decode(bytes.subarray(0, 2048)))?.[1];
  let decoder;
  try {
    decoder = new TextDecoder(declared || meta || 'utf-8');
  } catch {
    decoder = new TextDecoder();
  }
  const content = decoder.decode(bytes);
  return !isExam && /^text\/plain/iu.test(type) ? {title: '', text: content, links: []} : pageContents(content, source, isExam);
}

function showBatchIssues(issues, omitted = 0) {
  if (!issues.length && !omitted) return;
  const failed = issues.filter(issue => issue.url).length;
  const invalid = issues.length - failed;
  const summary = [
    failed ? `読み込めなかったURLが${failed}件あります。必要なURLは「リンクのみ」で追加できます。` : '',
    invalid ? `URLの形式を確認してほしい行が${invalid}件あります。` : '',
    omitted ? `表示上限のため${omitted}問を省きました。URLや年度の組み合わせを分けて取り込めます。` : ''
  ].filter(Boolean).join(' ');
  importMessage(summary, true);
  if (issues.length) {
    $('#import-message').insertAdjacentHTML('beforeend', `<details class="batch-issues">
      <summary>読み込み結果の詳細</summary>
      <ul>${issues.map(issue => `<li>${markup(issue.url || issue.label)} · ${markup(issue.message)}</li>`).join('')}</ul>
    </details>`);
  }
}

function showExamYears(years, batch) {
  const preview = $('#import-preview');
  preview.hidden = false;
  pendingBatch = batch;
  const multipleExams = new Set(years.map(year => year.exam)).size > 1;
  const legend = (multipleExams ? '試験' : years[0].exam) + 'の年度・期';
  preview.innerHTML = `
    <fieldset class="exam-years">
      <legend>${markup(legend)}</legend>
      <p class="field-help">確認したい年度・期をまとめて選べます。</p>
      <div class="exam-year-options">${years.map(year => `<label class="exam-year-choice">
        <input type="checkbox" name="exam-year" value="${markup(year.source)}">
        <span>${multipleExams ? `<small class="exam-year-name">${markup(year.exam)}</small>` : ''}${markup(year.title)}</span>
      </label>`).join('')}</div>
    </fieldset>
    ${batch.pages.length || batch.issues.some(issue => issue.url)
      ? '<button type="button" class="button secondary exam-skip" data-action="review-batch">今ある候補を確認</button>' : ''}`;
  $('#method-url').hidden = true;
  $('#source-url').disabled = true;
  $('#import-submit').textContent = '選んだ年度を抽出';
  importMessage();
  showBatchIssues(batch.issues);
  $('input[name="exam-year"]', preview).focus();
}

function reviewBatch(batch) {
  pendingBatch = null;
  const {items, omitted} = collectImportCandidates(batch.pages, batch.issues);
  if (items.length) showCandidates(items, '');
  showBatchIssues(batch.issues, omitted);
}

function showCandidates(items, source) {
  candidates = items;
  candidateSource = source;
  const preview = $('#import-preview');
  preview.hidden = false;
  const groups = [...new Set(items.map(item => item.group).filter(Boolean))];
  preview.innerHTML = `
    <p class="field-help">見つかった ${items.length} 問から、追加する問題を選んでください。</p>
    ${groups.length ? `<label for="candidate-group">表示範囲</label>
      <select id="candidate-group"><option value="">全範囲</option>
      ${groups.map(group => `<option value="${markup(group)}">${markup(group)}</option>`).join('')}</select>` : ''}
    <div class="candidate-toolbar">
      <button class="button secondary" type="button" data-action="select-visible">表示中を選択</button>
      <button class="button secondary" type="button" data-action="unselect-all">すべて解除</button>
      <span id="candidate-count" role="status"></span>
    </div>
    <div class="import-results">${items.map((item, index) => `<div class="import-item" data-group="${markup(item.group || '')}">
      <label class="candidate-choice"><input type="checkbox" data-candidate="${index}" ${item.linkOnly ? '' : 'checked'}><span>
        ${item.question ? `${markup(item.question.slice(0, 160))}${item.question.length > 160 ? '…' : ''}`
          : `${markup(item.title)}${item.group ? `<small>${markup(item.group)}</small>` : ''}`}
      </span></label>
      ${item.examImages?.length ? `<details class="answer-area import-content-preview">
        <summary>問題文・画像を確認（画像${item.examImages.length}枚）</summary>
        <p class="problem-text">${problemContent(item.question, item.examImages)}</p>
        ${item.answer ? `<details class="answer-area"><summary>解答・解説を見る</summary><p class="problem-text">${problemContent(item.answer, item.examImages)}</p></details>` : ''}
      </details>` : ''}
      <label for="candidate-title-${index}">問題名</label>
      <input id="candidate-title-${index}" maxlength="100" value="${markup(item.title)}">
    </div>`).join('')}</div>`;
  $('#subject-field').hidden = false;
  $('#folder-field').hidden = false;
  updateCandidateCount();
  $('#import-submit').textContent = '選んだ問題を保存';
  const section = $(`#method-${importMethod}`);
  section.hidden = true;
  for (const field of $$('input, textarea', section)) field.disabled = true;
  importMessage();
  $('#import-subject').focus();
}

async function previewQuestionFile() {
  const file = $('#question-import-file').files[0];
  if (!file) return importMessage('4択の問題ファイルを選んでください。', true);
  if (file.size > MAX_QUESTION_FILE_BYTES) return importMessage('問題ファイルは2MBまでです。', true);
  const controller = new AbortController();
  importRequest = controller;
  $('#import-submit').disabled = true;
  try {
    const text = await file.text();
    if (importRequest !== controller) return;
    const result = readQuestionFile(text);
    const matchingFolder = state.folders.find(folder =>
      folder.name.normalize('NFKC').toLocaleLowerCase('ja') === result.folderName.normalize('NFKC').toLocaleLowerCase('ja'));
    $('#import-folder').value = matchingFolder ? `id:${matchingFolder.id}` : 'new';
    $('#import-folder-name').value = result.folderName;
    $('#import-subject').value = result.subject;
    updateFolderField();
    showCandidates(result.items, '');
  } catch (error) {
    if (importRequest === controller) {
      importMessage(error instanceof SyntaxError ? '問題ファイルのデータを読み込めませんでした。' : error.message, true);
    }
  } finally {
    if (importRequest === controller) {
      importRequest = null;
      $('#import-submit').disabled = false;
    }
  }
}

async function readImportURL(url, batchSignal) {
  const controller = new AbortController();
  const abort = () => controller.abort(batchSignal.reason);
  batchSignal.addEventListener('abort', abort, {once: true});
  const timer = setTimeout(() => controller.abort(new Error('ページの読み込みがタイムアウトしました。')), 12000);
  try {
    if (examImportRequest(url)) {
      throw new Error('この過去問は元サイトへのリンク、または本文の貼り付けで追加できます。');
    }
    const response = await fetch(url, {
      credentials: 'omit', redirect: 'follow', referrerPolicy: 'no-referrer', signal: controller.signal
    });
    if (!response.ok || !response.body) throw new Error('ページを読み込めませんでした。');
    const source = sourceURL(response.url) || url;
    const page = await readPage(response, source);
    if (page.years?.length) return {source, years: page.years};
    const numbered = page.text ? extractQuestions(page.text, page.title) : [];
    const items = page.items || (numbered.length ? numbered : page.links) || [];
    if (!items.length) throw new Error('番号付きの問題や問題リンクを見つけられませんでした。');
    return {source, title: page.title, items};
  } finally {
    clearTimeout(timer);
    batchSignal.removeEventListener('abort', abort);
  }
}

function pasteFallback(url, message) {
  switchMethod('paste');
  $('#paste-url').value = url;
  $('#source-text').focus();
  importMessage(`${message} 元のページから問題文をコピーして貼り付けてください。`, true);
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = ' 元のページを開く';
  $('#import-message').append(link);
}

async function runURLImport(urls, batch, allowPaste) {
  if (urls.length > MAX_IMPORT_URLS) return importMessage(`1回に追加するURL・年度を${MAX_IMPORT_URLS}件以下にしてください。`, true);
  const controller = new AbortController();
  importRequest = controller;
  $('#import-submit').disabled = true;
  const progress = (loaded, total) => importMessage(`ページを読み込んでいます（${loaded} / ${total}）…`);
  progress(0, urls.length);
  try {
    const results = await loadImportPages(urls, controller.signal, readImportURL, progress);
    if (importRequest !== controller) return;
    if (allowPaste && !results[0].page) return pasteFallback(results[0].url, results[0].message);

    const pages = [...batch.pages];
    const issues = [...batch.issues];
    const years = new Map();
    for (const {url, page, message} of results) {
      if (!page) issues.push({url, message});
      else if (page.years) {
        for (const year of page.years) years.set(year.source, year);
      } else {
        pages.push(page);
      }
    }
    for (const page of pages) years.delete(page.source);
    if (years.size) showExamYears([...years.values()], {pages, issues});
    else reviewBatch({pages, issues});
  } finally {
    if (importRequest === controller) {
      importRequest = null;
      $('#import-submit').disabled = false;
    }
  }
}

function updateCandidateCount() {
  const count = $('#candidate-count');
  if (count) count.textContent = `${$$('[data-candidate]:checked', dialog).length}問を選択`;
}

function validatedFolder(current, name, id = null) {
  if (!name) throw new Error('フォルダの名前を入力してください。');
  const key = name.normalize('NFKC').toLocaleLowerCase('ja');
  if (current.folders.some(item => item.id !== id && item.name.normalize('NFKC').toLocaleLowerCase('ja') === key)) {
    throw new Error('同じ名前のフォルダがあります。');
  }
  if (id === null && current.folders.length >= MAX_FOLDERS) {
    throw new Error('フォルダの作成上限に達しました。');
  }
  return {id: id ?? crypto.randomUUID(), name};
}

function childFolderQuestionKeys(current, folder, excludedId = null) {
  if (!folder?.parentId) return null;
  return new Set(current.questions.filter(item => item.folderId === folder.id && item.id !== excludedId)
    .map(questionDuplicateKey).filter(Boolean));
}

async function saveCandidates(items, source, subjectName, kind = 'question') {
  const selection = $('#import-folder').value;
  const newFolderName = $('#import-folder-name').value.trim();
  const result = change(current => {
    let newFolder;
    try {
      if (selection === 'new') newFolder = validatedFolder(current, newFolderName);
    } catch (error) {
      return {error: error.message};
    }
    const targetFolderId = newFolder?.id || (selection.startsWith('id:') ? selection.slice(3) : null);
    if (targetFolderId !== null && !newFolder && !current.folders.some(item => item.id === targetFolderId)) {
      return {error: '選んだフォルダが見つかりません。'};
    }
    const targetFolder = newFolder ?? current.folders.find(folder => folder.id === targetFolderId);
    const questionKeys = childFolderQuestionKeys(current, targetFolder, editId);
    if (editId) {
      const question = current.questions.find(item => item.id === editId);
      if (!question) return {error: '編集する項目が見つかりませんでした。'};
      const key = questionDuplicateKey({...question, ...items[0], source, multipleChoice: items[0].multipleChoice});
      if (questionKeys?.has(key)) return {error: '同じ問題が選んだフォルダにあります。'};
      if (question.source !== source) question.sourceOpenedAt = null;
      Object.assign(question, items[0], {origin: questionOrigin(question), subject: subjectName, source, folderId: targetFolderId});
      if (!items[0].multipleChoice) delete question.multipleChoice;
      else delete question.responseFormat;
      const images = normalizeExamImages(question);
      if (images.length) question.examImages = images;
      else delete question.examImages;
      if (newFolder) current.folders.push(newFolder);
      return {added: 1, edited: true};
    }
    let skipped = 0;
    let duplicates = 0;
    const created = [];
    const openedAt = kind === 'site' ? new Date().toISOString() : null;
    for (const {title, question, answer, source: specificSource, multipleChoice, examImages} of items) {
      const entry = {
        title, question, answer, subject: subjectName, kind, source: specificSource || source, folderId: targetFolderId,
        ...(multipleChoice ? {multipleChoice} : {})
      };
      const images = normalizeExamImages({...entry, examImages});
      if (images.length) entry.examImages = images;
      const key = questionDuplicateKey(entry);
      if (questionKeys?.has(key)) {
        duplicates++;
        continue;
      }
      if (current.questions.length + created.length >= MAX_QUESTIONS) {
        skipped++;
        continue;
      }
      if (key) questionKeys?.add(key);
      created.push({
        ...entry, id: crypto.randomUUID(), origin: 'personal',
        history: [], note: '', draft: '', demo: false, starred: false, completed: false, openedAt, sourceOpenedAt: openedAt
      });
    }
    if (created.length) {
      if (newFolder) current.folders.push(newFolder);
      current.questions.unshift(...created);
      if (kind === 'site') current.lastId = created[0].id;
    }
    return {added: created.length, skipped, duplicates, targetFolderId};
  });
  if (result.error) return importMessage(result.error, true);
  if (!result.added) {
    if (result.duplicates && !result.skipped) return importMessage('同じ問題が選んだフォルダにあります。', true);
    return importMessage(result.skipped
      ? '保存できる問題とサイトは合わせて最大1,000件です。'
      : '追加する問題が見つかりませんでした。', true);
  }
  closeImport();
  if (result.edited) {
    if (editId === activeId) gradedChoice = null;
    render();
    const editButton = viewName === 'detail'
      ? $('[data-action="edit"]', view)
      : $$('.manage-item-button', view).find(button => button.dataset.id === editId);
    (editButton || $('h1', view))?.focus({preventScroll: true});
    return toast(kind === 'site' ? 'サイトを更新しました。' : '問題を更新しました。');
  }
  if (result.targetFolderId !== null) go('folder', result.targetFolderId);
  else if (viewName === 'home') render();
  else go('all');
  if (kind === 'site') {
    if (account && !(await account.flush())) return toast('サイトを追加しました。データ管理で学習データの保存を確認してください。');
    if (storageFailed) return toast('ブラウザに保存できませんでした。データ管理からバックアップを書き出せます。');
    window.location.assign(source);
    return;
  }
  toast([
    result.added ? `${result.added}問を追加しました。` : '',
    result.skipped ? `上限により ${result.skipped}問は追加できませんでした。` : '',
    result.duplicates ? `重複する${result.duplicates}件はスキップしました。` : ''
  ].filter(Boolean).join(' '));
}

async function submitImport(event) {
  event.preventDefault();
  if (importRequest) return;
  const subjectName = $('#import-subject').value.trim() || '未分類';
  if (importMethod === 'site') {
    const title = $('#site-title').value.trim();
    const url = sourceURL($('#site-url').value.trim());
    if (!title || !url) return importMessage('サイトの名前と http または https のURLを入力してください。', true);
    return saveCandidates([{title, question: '', answer: ''}], url, subjectName, 'site');
  }
  if (importMethod === 'manual') {
    const title = $('#manual-title').value.trim();
    const question = $('#manual-question').value.trim();
    const rawURL = $('#manual-url').value.trim();
    const url = sourceURL(rawURL);
    if (rawURL && !url) return importMessage('出典URLには http または https のURLを入力してください。', true);
    if (!title || (!question && !url)) return importMessage('問題名と、問題文または出典URLを入力してください。', true);
    const item = {title, question, answer: $('#manual-answer').value.trim()};
    if ($('#manual-format').value === 'multiple') {
      if (!question) return importMessage('4択の問題文を入力してください。', true);
      const selected = $('#manual-correct').value;
      item.multipleChoice = normalizeMultipleChoice({
        choices: $$('[data-manual-choice]', dialog).map(field => field.value),
        correctIndex: selected === '' ? NaN : Number(selected)
      });
      if (!item.multipleChoice) return importMessage('選択肢4つを入力し、正解を選んでください。', true);
    } else if ($('#manual-format').value === 'checkbox') {
      if (!question) return importMessage('チェックボックス式の問題文を入力してください。', true);
      const choices = $('#manual-checkbox-options').value.trim().split(/\r?\n/u);
      const correct = $('#manual-checkbox-correct').value.normalize('NFKC').trim();
      const correctIndices = /^\d+(?:\s*[,、]\s*\d+)*$/u.test(correct)
        ? correct.split(/[,、]/u).map(value => Number(value) - 1) : [];
      item.multipleChoice = normalizeMultipleChoice({choices, correctIndices});
      if (!item.multipleChoice) {
        return importMessage('選択肢を2〜7個入力し、正解の行番号をカンマで区切って入力してください。', true);
      }
    }
    return saveCandidates([item], url, subjectName);
  }
  if (candidates) {
    const items = $$('[data-candidate]:checked', dialog).map(node => {
      const index = Number(node.dataset.candidate);
      return {...candidates[index], title: $(`#candidate-title-${index}`).value.trim()};
    });
    if (!items.length) return importMessage('追加する問題を1問以上選んでください。', true);
    if (items.some(item => !item.title)) return importMessage('追加する問題の名前を入力してください。', true);
    return saveCandidates(items, candidateSource, subjectName);
  }
  if (importMethod === 'file') return previewQuestionFile();
  if (importMethod === 'paste') {
    const content = $('#source-text').value.trim();
    const rawURL = $('#paste-url').value.trim();
    const url = sourceURL(rawURL);
    if (!content) return importMessage('コピーした問題の本文を貼り付けてください。', true);
    if (rawURL && !url) return importMessage('出典URLには http または https のURLを入力してください。', true);
    const items = extractQuestions(content);
    if (items.length) showCandidates(items, url);
    else if (content.length <= 12000) showCandidates([{title: content.split('\n')[0].slice(0, 100), question: content, answer: ''}], url);
    else importMessage('問題番号を付けるか、1問ずつ貼り付けてください。', true);
    return;
  }
  if (pendingBatch) {
    const years = $$('input[name="exam-year"]:checked', dialog).map(node => node.value);
    if (!years.length) return importMessage('抽出する年度・期を1つ以上選んでください。', true);
    return runURLImport(years, pendingBatch, false);
  }
  const {urls, issues} = parseImportURLs($('#source-url').value);
  if (!urls.length) {
    if (issues.length) showBatchIssues(issues);
    else importMessage('http または https のURLを入力してください。', true);
    return;
  }
  return runURLImport(urls, {pages: [], issues}, urls.length === 1 && issues.length === 0);
}

function updateQuestion(id, mutator) {
  return change(current => {
    const question = current.questions.find(item => item.id === id);
    if (!question) return null;
    mutator(question, current);
    return question;
  });
}

function toggleQuestionStatus(id, status) {
  const question = updateQuestion(id, item => {
    setStatus(item, statusOf(item) === status ? 'new' : status);
  });
  if (!question) return toast('問題が見つかりませんでした。');
  if (viewName === 'detail') {
    $('.detail-header .status-actions', view).outerHTML = statusActions(question);
    $('.detail-header .chip', view).outerHTML = statusChip(statusOf(question));
    if (reviewingWeakQuestion && statusOf(question) !== 'weak') {
      reviewingWeakQuestion = false;
      $('#question-panel', view).innerHTML = questionPanelContent(question);
    }
  } else {
    updateStats();
    updateList();
  }
  const selector = status === 'weak' ? '.star-button' : '.done-button';
  const next = $$(selector, view).find(node => node.dataset.id === id);
  (next || $('[data-filter][aria-pressed="true"]', view) || $('h1', view))?.focus({preventScroll: true});
  updateNavigation();
  const label = statusLabels[status];
  toast(statusOf(question) === status ? `「${label}」にしました。` : `「${label}」から外しました。`);
}

function recordCodeResult(outcome) {
  if (viewName !== 'detail' || !['done', 'weak'].includes(outcome)) return;
  const editor = $('#code-response', view);
  if (!editor) return;
  const question = updateQuestion(activeId, item => {
    if (item.responseFormat === 'code') recordAttempt(item, outcome, new Date().toISOString(), editor.value);
  });
  if (question?.responseFormat !== 'code') return;
  reviewingWeakQuestion = false;
  render();
  const solution = $('.answer-area', view);
  if (solution) solution.open = true;
  (solution?.querySelector('summary') ?? $('#code-response', view))?.focus({preventScroll: true});
  toast(`「${statusLabels[outcome]}」を記録しました。`);
}

function answerChoice(indices) {
  if (viewName !== 'detail' || reviewingWeakQuestion || gradedChoice?.questionId === activeId) return;
  const shown = state.questions.find(question => question.id === activeId);
  const displayed = shown && choiceQuiz(shown);
  if (!displayed || activeExamPractice(shown)?.loading ||
      indices.some(index => !Number.isInteger(index) || !displayed.labels[index])) return;
  const displayedCorrect = displayed.correctIndices ?? [displayed.correctIndex];
  if (indices.length !== displayedCorrect.length) {
    if (displayed.correctIndices) toast(`選択肢を${displayedCorrect.length}つ選んでください。`);
    return;
  }
  let recorded = false;
  const question = updateQuestion(activeId, item => {
    const quiz = choiceQuiz(item);
    const correct = quiz?.correctIndices ?? [quiz?.correctIndex];
    if (!quiz || item.source !== shown.source || Boolean(quiz.correctIndices) !== Boolean(displayed.correctIndices) ||
        correct.length !== displayedCorrect.length || correct.some((index, i) => index !== displayedCorrect[i]) ||
        quiz.sharedChoices !== displayed.sharedChoices || quiz.choices.length !== displayed.choices.length ||
        quiz.choices.some((choice, i) => choice !== displayed.choices[i] || quiz.labels[i] !== displayed.labels[i])) return;
    const outcome = indices.every(index => correct.includes(index)) ? 'done' : 'weak';
    const response = indices.map(index => [quiz.labels[index], quiz.choices[index]].filter(Boolean).join('　')).join('\n');
    const label = quiz.correctIndices ? undefined : (quiz.originalLabels ?? quiz.labels)[indices[0]];
    recordAttempt(item, outcome, new Date().toISOString(), response, label);
    recorded = true;
  });
  if (!question) return returnToList();
  if (recorded) gradedChoice = {questionId: question.id, index: indices[0], indices};
  render();
  if (recorded) {
    const feedback = $('#choice-feedback', view);
    feedback.focus({preventScroll: true});
    feedback.scrollIntoView?.({block: 'nearest'});
  } else toast('問題が更新されました。選択肢を確認してください。');
}

function deleteQuestions(predicate) {
  return change(current => {
    const before = current.questions.length;
    current.questions = current.questions.filter(question => !predicate(question));
    if (!current.questions.some(question => question.id === current.lastId)) current.lastId = null;
    return before - current.questions.length;
  });
}

function openManagement(kind, id, confirm = false) {
  const target = kind === 'folder'
    ? state.folders.find(folder => folder.id === id)
    : state.questions.find(question => question.id === id);
  if (!target) {
    if (managementDialog.open) managementDialog.close();
    return toast('項目が見つかりませんでした。');
  }
  managementTarget = {kind, id};
  const name = kind === 'folder' ? target.name : target.title;
  const title = confirm ? `「${name}」を削除しますか？` : '項目を管理';
  const description = confirm
    ? kind === 'folder'
      ? '中の問題やサイトは「問題一覧」に、ファイルはメニューの「資料」に残ります。メモや進捗も引き継がれます。' +
        (childFolders(id).length ? ' サブフォルダは一つ上の階層に移ります。' : '')
      : 'この項目のメモ、下書き、解き直し履歴も削除されます。'
    : name;
  showManagementDialog(title, description, confirm);
}

function openQuestionMove() {
  const ids = new Set($$('[data-select-question]:checked', view).map(input => input.value));
  const items = state.questions.filter(item => ids.has(item.id));
  if (!items.length) return;
  const destinations = orderedFolders().filter(folder => items.some(item => item.folderId !== folder.id));
  if (!destinations.length) return toast('移動先にできるフォルダがありません。');

  movingItemIds = ids;
  $('#move-items-description').textContent = `選択した${items.length}件の移動先を選んでください。`;
  $('#move-items-message').hidden = true;
  const select = $('#move-items-folder');
  select.innerHTML = '<option value="">フォルダを選択</option>' + destinations.map(({id, name}) =>
    `<option value="${markup(id)}">${markup(name)}</option>`
  ).join('');
  moveDialog.showModal();
  select.focus();
}

function submitQuestionMove(event) {
  event.preventDefault();
  if (!moveDialog.open) return;
  const destination = $('#move-items-folder').value;
  if (!destination) return;

  const result = change(current => {
    const folder = current.folders.find(item => item.id === destination);
    if (!folder) return null;
    const questionKeys = childFolderQuestionKeys(current, folder);
    let moved = 0;
    let duplicates = 0;
    for (const item of current.questions) {
      if (movingItemIds.has(item.id) && item.folderId !== destination) {
        const key = questionDuplicateKey(item);
        if (questionKeys?.has(key)) {
          duplicates++;
          continue;
        }
        if (key) questionKeys?.add(key);
        item.folderId = destination;
        moved++;
      }
    }
    return {name: folder.name, moved, duplicates};
  });
  if (!result) {
    const message = $('#move-items-message');
    message.textContent = '移動先のフォルダが見つかりません。画面を閉じて、選び直してください。';
    message.hidden = false;
    return;
  }
  moveDialog.close();
  const duplicateMessage = result.duplicates ? `移動先と重複する${result.duplicates}件は元のフォルダに残しました。` : '';
  if (!result.moved) {
    render();
    return toast(duplicateMessage || '移動する項目が見つかりませんでした。');
  }
  go('folder', destination);
  toast(`${result.moved}件を「${result.name}」へ移動しました。${duplicateMessage}`);
}

function openQuestionDeletion() {
  const ids = new Set($$('[data-select-question][data-kind="question"]:checked', view).map(input => input.value));
  if (!ids.size) return;
  managementTarget = {kind: 'question-batch', ids};
  showManagementDialog(`選択した問題${ids.size}件を削除しますか？`, '選んだ問題のメモ、下書き、解き直し履歴も削除されます。', true);
}

function showManagementDialog(title, description, confirm) {
  $('#management-title').textContent = title;
  $('#management-description').textContent = description;
  $('#management-options').hidden = confirm;
  $('#management-confirmation').hidden = !confirm;
  if (!managementDialog.open) managementDialog.showModal();
  $(confirm ? '#management-confirmation [data-action="close-management"]' : '[data-action="management-notes"]', managementDialog).focus();
}

function confirmDeletion() {
  if (!managementDialog.open || !managementTarget || $('#management-confirmation').hidden) return;
  const {kind, id, ids} = managementTarget;
  managementDialog.close();
  if (kind === 'question-batch') {
    const removed = deleteQuestions(question => question.kind === 'question' && ids.has(question.id));
    render();
    const selection = $('#question-selection:not([hidden]) #select-all-questions', view);
    (selection || $('h1', view))?.focus({preventScroll: true});
    return toast(removed ? `問題を${removed}件削除しました。` : '選択した問題が見つかりませんでした。');
  }
  if (kind === 'folder') {
    const removed = change(current => {
      const deleted = current.folders.find(folder => folder.id === id);
      if (!deleted) return null;
      for (const folder of childFolders(id, current.folders)) {
        if (deleted.parentId) folder.parentId = deleted.parentId;
        else delete folder.parentId;
      }
      current.folders = current.folders.filter(folder => folder.id !== id);
      for (const question of current.questions) {
        if (question.folderId === id) question.folderId = null;
      }
      return deleted;
    });
    if (removed?.parentId) go('folder', removed.parentId);
    else go('folders');
    return toast(removed ? 'フォルダを削除しました。' : 'フォルダが見つかりませんでした。');
  }

  const index = $$('.manage-item-button', view).findIndex(button => button.dataset.id === id);
  const removed = deleteQuestions(question => question.id === id);
  if (viewName === 'detail') returnToList();
  else {
    render();
    const buttons = $$('.manage-item-button', view);
    const next = index >= 0 ? buttons[Math.min(index, buttons.length - 1)] : null;
    (next || $('h1', view))?.focus({preventScroll: true});
  }
  toast(removed ? '削除しました。' : '項目が見つかりませんでした。');
}

function openFolderDialog(id = null) {
  editingFolderId = id;
  const isRename = id !== null;
  $('#folder-dialog-title').textContent = isRename ? 'フォルダの名前を変更' : 'フォルダを作成';
  $('#folder-submit').textContent = isRename ? '保存' : '作成';
  $('#folder-name').value = isRename ? folderName(id) : '';
  $('#folder-message').hidden = true;
  folderDialog.showModal();
  $('#folder-name').focus();
}

function submitFolder(event) {
  event.preventDefault();
  const name = $('#folder-name').value.trim();
  const result = change(current => {
    const existing = current.folders.find(item => item.id === editingFolderId);
    if (editingFolderId !== null && !existing) return {error: 'フォルダが見つかりませんでした。'};
    let folder;
    try {
      folder = validatedFolder(current, name, editingFolderId);
    } catch (error) {
      return {error: error.message};
    }
    if (existing) existing.name = folder.name;
    else {
      if (viewName === 'folder' && current.folders.some(item => item.id === folderId)) folder.parentId = folderId;
      current.folders.push(folder);
    }
    return {id: folder.id};
  });
  if (result.error) {
    $('#folder-message').textContent = result.error;
    $('#folder-message').hidden = false;
    return;
  }
  folderDialog.close();
  go('folder', result.id);
  toast(editingFolderId === null ? 'フォルダを作成しました。' : 'フォルダの名前を変更しました。');
}

function backupFilename(extension) {
  const date = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Tokyo'}).format(new Date());
  return `shiken-note-${date}.${extension}`;
}

function downloadLearningBackup(data, filename) {
  const href = URL.createObjectURL(learningBackup(data));
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function exportLearningBackup() {
  downloadLearningBackup(state, backupFilename('json'));
  toast('学習データを書き出しました。');
}

async function resetProgress() {
  if (backupBusy || googleLoginBusy || (googleLogin?.uid && !account)) {
    return toast('データ処理が終わってから、もう一度お試しください。');
  }
  if (account?.status === 'conflict') {
    return toast('学習データを読み直してから、もう一度お試しください。');
  }
  const target = account ? 'ログイン中のアカウント' : 'このブラウザ';
  if (!window.confirm(`${target}の「できた」マークと解答履歴、前回開いた記録をすべてリセットしますか？`)) return;
  change(current => {
    downloadLearningBackup(current, backupFilename('json').replace('.json', '-before-reset.json'));
    resetLearningProgress(current);
  });
  render();
  focusHeading();
  const saved = account ? await account.flush() : !storageFailed;
  toast(saved ? '「できた」マークと履歴をリセットしました。' : 'リセット結果を保存できませんでした。');
}

function updateBackupPanel() {
  const status = $('#backup-status', view);
  if (!status) return;
  status.textContent = backupStatus.message;
  status.classList.toggle('error', backupStatus.error);
  status.hidden = !backupStatus.message;
  for (const button of $$('[data-backup-control]', view)) button.disabled = backupBusy;
  const download = $('#backup-download', view);
  download.hidden = !preparedBackup;
  if (preparedBackup) {
    download.href = preparedBackup.url;
    download.download = preparedBackup.name;
  } else {
    download.removeAttribute('href');
  }
}

function setBackupStatus(message, error = false) {
  backupStatus = {message, error};
  updateBackupPanel();
}

async function runBackupTask(message, operation) {
  if (backupBusy) return;
  if (materialOperation) return toast('資料の処理が終わってから、もう一度お試しください。');
  backupBusy = true;
  setBackupStatus(message);
  try {
    await operation();
  } catch (error) {
    setBackupStatus(error.message || 'バックアップを処理できませんでした。', true);
  } finally {
    backupBusy = false;
    updateBackupPanel();
    updateMaterialButtons();
    if (preparedBackup && document.activeElement === document.body) $('#backup-download', view)?.focus();
  }
}

function exportBackup() {
  return runBackupTask('書き出しを準備しています。', async () => {
    if (preparedBackup) URL.revokeObjectURL(preparedBackup.url);
    preparedBackup = null;
    updateBackupPanel();
    const payload = await createBackup(state, account, (index, total) => {
      setBackupStatus(`資料を書き出しています（${index} / ${total}件）。`);
    });
    preparedBackup = {url: URL.createObjectURL(payload), name: backupFilename('zip')};
    setBackupStatus('書き出しの準備ができました。');
  });
}

function restoreBackup(input) {
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  return runBackupTask('バックアップを確認しています。', async () => {
    const {study, materials} = await readBackup(file);
    const replacement = `学習データをバックアップの ${study.questions.length} 件と ${study.folders.length} 個のフォルダに置き換えますか？`;
    const attachmentNotice = materials?.length ? `\n資料 ${materials.length} 件のうち、復元先にないファイルを追加します。` : '';
    if (!window.confirm(replacement + attachmentNotice)) {
      setBackupStatus('');
      return;
    }
    const storage = account;
    const existingIds = new Set(materials?.length ? (await listMaterials(storage)).map(item => item.id) : []);
    const folderIds = new Set(study.folders.map(folder => folder.id));
    change(current => {
      const hasAndroid = study.folders.some(folder => folder.name.normalize('NFKC').toLowerCase() === 'android');
      Object.assign(current, study, {
        swiftUnitNumberOrderApplied: true,
        december8CatalogApplied: true,
        databaseReviewInSqlApplied: true,
        decemberCatalogApplied: true,
        defaultVolumesAdded: true, defaultFirstTermAdded: true, defaultVolumeContentAdded: true,
        defaultVolumeLinksRestored: true, defaultVol7Added: true, defaultDatabaseAdded: true, defaultDatabaseFunctionsAdded: true,
        defaultAndroidVersion: hasAndroid ? study.defaultAndroidVersion : ANDROID_DEFAULT_VERSION
      });
      updateDefaultQuestions(current);
    });
    const saved = account ? await account.flush() : !storageFailed;
    if (!saved) throw new Error('学習データを保存できませんでした。データ管理で保存を確認し、もう一度読み込んでください。');
    let added = 0;
    const failures = [];
    for (const [index, {metadata, contents}] of (materials || []).entries()) {
      if (existingIds.has(metadata.id)) continue;
      setBackupStatus(`資料を復元しています（${index + 1} / ${materials.length}件）。`);
      try {
        const targetFolder = folderIds.has(metadata.folderId) ? metadata.folderId : null;
        if (await restoreMaterial(storage, contents, {...metadata, folderId: targetFolder})) added++;
      } catch {
        failures.push(metadata.name);
      }
    }
    const summary = materials ? `学習データと新しい資料 ${added} 件を保存しました。` : '学習データを復元しました。';
    if (failures.length) {
      setBackupStatus(summary + ' 保存できなかった資料：' + failures.join('、') + '。同じZIPを読み込むと再試行できます。', true);
    } else {
      setBackupStatus(summary);
      toast(summary);
    }
    render();
  });
}

async function importBrowserData() {
  if (!account || backupBusy) return;
  let browserData;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) browserData = normalizeState(JSON.parse(stored));
  } catch {
    return toast('ブラウザの学習データを読み込めませんでした。');
  }
  if (!browserData) return toast('移すブラウザのデータがありません。');
  if (!window.confirm('このブラウザの問題・フォルダ・メモ・進捗で、現在のアカウントの学習データを置き換えますか？')) return;
  updateDefaultQuestions(browserData);
  change(current => Object.assign(current, browserData));
  go('data');
  const saved = await account.flush();
  toast(saved ? 'ブラウザのデータをアカウントに保存しました。' : 'データを読み込みました。データ管理で保存を確認してください。');
}

async function changeGoogleLogin(signingIn) {
  if (!googleLogin || googleLoginBusy || backupBusy || materialOperation) return;
  googleLoginBusy = true;
  googleLoginError = '';
  render();
  try {
    if (account?.hasUnsavedChanges && !(await account.flush())) {
      throw new Error('学習データの保存を確認してからアカウントを切り替えてください。');
    }
    if (signingIn) await googleLogin.signIn();
    else await googleLogin.signOut();
    window.location.reload();
  } catch (error) {
    const messages = {
      'auth/popup-blocked': 'ブラウザでポップアップを許可して、もう一度お試しください。',
      'auth/unauthorized-domain': 'このサイトのドメインがFirebaseで承認されていません。',
      'auth/operation-not-allowed': 'FirebaseでGoogleログインを有効にしてください。',
      'auth/operation-not-supported-in-this-environment': 'ChromeやSafariで試験ノートを開き直してください。',
      'auth/network-request-failed': '通信を確認して、もう一度お試しください。'
    };
    if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(error.code)) {
      googleLoginError = error.code ? (messages[error.code] || 'Googleログインを完了できませんでした。') : error.message;
    }
  } finally {
    googleLoginBusy = false;
    render();
  }
}

function recordSourceClick(event) {
  const source = event.target.closest('[data-open-source]');
  if (!source) return;
  const saved = markOpened(source.dataset.openSource, true);
  if (!saved) return;
  const badge = $('.opened-label', source);
  if (badge) badge.hidden = false;
  const hero = $('.hero-content', view);
  if (hero) hero.innerHTML = resumeContent();
}

document.addEventListener('click', event => {
  if (!ready) return;
  recordSourceClick(event);
  const button = event.target.closest('button');
  if (!button) return;
  const {action, view: targetView, filter: targetFilter, id, method, name} = button.dataset;
  if (targetView) return go(targetView);
  if (targetFilter) {
    filter = targetFilter;
    updateList();
    $(`[data-filter="${targetFilter}"]`, view)?.focus();
    return;
  }
  if (method) {
    switchMethod(method);
    $(`#method-${method} input, #method-${method} textarea`)?.focus();
    return;
  }
  switch (action) {
    case 'start-folder-quiz': startFolderQuiz(); break;
    case 'open': openQuestion(id); break;
    case 'resume': openQuestion(id, {resume: true}); break;
    case 'previous-question':
    case 'next-question': {
      const previous = action === 'previous-question';
      const adjacentId = adjacentQuestionId(previous ? -1 : 1);
      if (adjacentId) openQuestion(adjacentId, {previous});
      break;
    }
    case 'back': returnToList(); break;
    case 'star': toggleQuestionStatus(id, 'weak'); break;
    case 'done': toggleQuestionStatus(id, 'done'); break;
    case 'record-code-result': recordCodeResult(button.dataset.outcome); break;
    case 'answer-choice': answerChoice([Number(button.dataset.index)]); break;
    case 'submit-checkboxes':
      answerChoice($$('[data-quiz-checkbox]:checked', view).map(input => Number(input.value)));
      break;
    case 'retry-exam-page': {
      const question = state.questions.find(item => item.id === activeId);
      if (viewName === 'detail' && question && activeExamPractice(question)?.failed) loadExamPractice(question, true);
      break;
    }
    case 'retry-choice':
      gradedChoice = null;
      reviewingWeakQuestion = false;
      render();
      $('[data-action="answer-choice"], [data-quiz-checkbox]', view)?.focus({preventScroll: true});
      break;
    case 'import': openImport(); break;
    case 'add-site': openImport(null, 'site'); break;
    case 'close-import': closeImport(); break;
    case 'open-folder': go('folder', id); break;
    case 'folder-materials': go('materials', folderId); break;
    case 'pick-material': $('#material-files')?.click(); break;
    case 'reload-materials': refreshMaterials(); break;
    case 'reload-question-materials': refreshQuestionMaterials(); break;
    case 'preview-material': openMaterialPreview(id, name); break;
    case 'download-material': downloadMaterial(id, name); break;
    case 'delete-material': deleteMaterials([id], name); break;
    case 'delete-selected-materials':
      deleteMaterials($$('[data-select-material]:checked', view).map(input => input.value));
      break;
    case 'new-folder': openFolderDialog(); break;
    case 'sort-folders': toggleFolderSorting(); break;
    case 'move-folder-position': moveFolderPosition(id, Number(button.dataset.direction)); break;
    case 'rename-folder': openFolderDialog(folderId); break;
    case 'delete-folder': openManagement('folder', id ?? folderId, true); break;
    case 'close-folder': folderDialog.close(); break;
    case 'manage-item': openManagement('item', id); break;
    case 'move-selected-items': openQuestionMove(); break;
    case 'close-move-items': moveDialog.close(); break;
    case 'delete-selected-questions': openQuestionDeletion(); break;
    case 'close-management': managementDialog.close(); break;
    case 'management-notes':
      if (managementTarget?.kind === 'item') {
        managementDialog.close();
        openQuestion(managementTarget.id);
      }
      break;
    case 'management-delete':
      if (managementTarget?.kind === 'item') openManagement('item', managementTarget.id, true);
      break;
    case 'confirm-delete': confirmDeletion(); break;
    case 'select-visible':
      for (const checkbox of $$('.import-item:not([hidden]) [data-candidate]', dialog)) checkbox.checked = true;
      updateCandidateCount();
      break;
    case 'unselect-all':
      for (const checkbox of $$('[data-candidate]', dialog)) checkbox.checked = false;
      updateCandidateCount();
      break;
    case 'review-batch':
      if (!importRequest && pendingBatch) reviewBatch(pendingBatch);
      break;
    case 'management-edit':
    case 'edit': {
      const editTarget = action === 'edit' ? activeId : managementTarget?.id;
      if (managementDialog.open) managementDialog.close();
      const question = state.questions.find(item => item.id === editTarget);
      if (question) openImport(question);
      else toast('編集する項目が見つかりませんでした。');
      break;
    }
    case 'delete': openManagement('item', activeId, true); break;
    case 'clear-samples':
      if (window.confirm('サンプル問題とそのメモ・履歴を削除しますか？')) {
        deleteQuestions(question => question.demo);
        render();
        focusHeading();
        toast('サンプル問題を削除しました。');
      }
      break;
    case 'backup': exportBackup(); break;
    case 'backup-json': exportLearningBackup(); break;
    case 'reset-learning-progress': resetProgress(); break;
    case 'restore': $('#backup-file')?.click(); break;
    case 'import-browser-data': importBrowserData(); break;
    case 'signin-account': changeGoogleLogin(true); break;
    case 'signout-account': changeGoogleLogin(false); break;
    case 'retry-account-save': account?.flush(); break;
    case 'reload-account':
      if (!account || window.confirm('未保存の変更をクリアして、アカウントの学習データを読み直しますか？')) {
        account = null;
        window.location.reload();
      }
      break;
  }
});

document.addEventListener('auxclick', event => {
  if (event.button === 1) recordSourceClick(event);
});

view.addEventListener('error', event => {
  const table = event.target.closest('.choice-table-image');
  if (table) table.hidden = true;
}, true);

view.addEventListener('input', event => {
  const {id, value} = event.target;
  if (id === 'search') {
    search = value;
    updateList();
  }
  if (id === 'code-response') {
    updateQuestion(activeId, question => {
      if (question.responseFormat === 'code') question.draft = value;
    });
  }
  if (id === 'note') {
    updateQuestion(activeId, question => { question.note = value; });
  }
});

view.addEventListener('toggle', event => {
  if (event.target.id === 'question-materials' && event.target.open && !$('#question-material-list', view)?.hasChildNodes()) {
    refreshQuestionMaterials();
  }
}, true);

view.addEventListener('change', event => {
  if (event.target.id === 'select-all-questions') {
    for (const input of $$('[data-select-question]', view)) input.checked = event.target.checked;
    updateQuestionSelection();
  } else if (event.target.hasAttribute('data-select-question')) {
    updateQuestionSelection();
  }
  if (event.target.id === 'subject') {
    subject = event.target.value;
    updateList();
  }
  if (event.target.id === 'sort-order') {
    sortOrder = event.target.value;
    updateList();
  }
  if (event.target.id === 'backup-file') restoreBackup(event.target);
  if (event.target.id === 'material-files') uploadMaterials(event.target);
  if (event.target.id === 'select-all-materials') {
    for (const input of $$('[data-select-material]', view)) input.checked = event.target.checked;
    updateMaterialButtons();
  } else if (event.target.hasAttribute('data-select-material')) {
    updateMaterialButtons();
  }
});

window.addEventListener('storage', event => {
  if (account || event.key !== STORAGE_KEY || !event.newValue || storageFailed) return;
  try {
    state = normalizeState(JSON.parse(event.newValue));
    updateDefaultQuestions(state);
  } catch {
    return;
  }
  if (['note', 'search', 'code-response'].includes(document.activeElement?.id)) {
    updateNavigation();
    return;
  }
  render();
});

window.addEventListener('beforeunload', event => {
  if (backupBusy || account?.hasUnsavedChanges) {
    event.preventDefault();
    event.returnValue = '';
  }
});

window.addEventListener('pageshow', event => {
  if (event.persisted) window.location.reload();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') account?.flush();
});

dialog.addEventListener('cancel', abortImport);
importForm.addEventListener('submit', submitImport);
importForm.addEventListener('change', event => {
  const target = event.target;
  if (target.id === 'manual-format') updateManualChoices();
  if (target.id === 'candidate-group') {
    for (const item of $$('.import-item', dialog)) item.hidden = Boolean(target.value) && item.dataset.group !== target.value;
  }
  if (target.hasAttribute('data-candidate')) updateCandidateCount();
});
$('#source-url').addEventListener('input', updateSourcePreview);
$('#import-folder').addEventListener('change', updateFolderField);
folderForm.addEventListener('submit', submitFolder);
$('#move-items-form').addEventListener('submit', submitQuestionMove);
materialPreviewDialog.addEventListener('close', () => {
  if (!materialPreviewDialog.open) releaseMaterialPreview();
});
materialPreviewDialog.addEventListener('click', event => {
  if (materialPreview && event.target.closest('.dialog-actions a[href]')) materialPreview.linkUsed = true;
});
load();
if (firebaseSettings) {
  try {
    googleLogin = await initializeGoogleLogin(firebaseSettings);
    const key = googleLogin.uid;
    googleLogin.onUserChanged(uid => {
      if (uid !== key && !googleLoginBusy) window.location.reload();
    });
    const signedIn = await readStudyAccount(googleLogin);
    if (signedIn) {
      state = signedIn.state ? normalizeState(signedIn.state) : initialState();
      const updated = updateDefaultQuestions(state);
      account = new StudyAccount(signedIn, () => state, updateSaveIndicator);
      storageFailed = false;
      if (signedIn.state && updated) account.queue();
    }
  } catch {
    googleLoginError = 'アカウントに接続できません。通信を確認して、ページを開き直してください。';
  }
} else {
  googleLoginError = 'Googleログインは準備中です。学習データはこのブラウザに保存できます。';
}
ready = true;
updateSaveIndicator();
render();
