import {swiftBasicsFolder, swiftBasicsQuestions} from './default-swift-basics.mjs?v=swift-basics';
import {swiftOptionalFolder, swiftOptionalQuestions} from './default-swift-optional.mjs?v=swift-optional';
import {swiftFunctionsFolder, swiftFunctionsQuestions} from './default-swift-functions.mjs?v=swift-functions';
import {informationVol9Folder, informationVol9Questions} from './default-information-vol9.mjs';
import {javaInheritanceFolder, javaInheritanceQuestions} from './default-java-inheritance.mjs?v=java-inheritance-chapter';
import {javaClassesFolder, javaClassesQuestions} from './default-java-classes.mjs?v=java-classes-chapter';
import {javaObjectOrientedFolder, javaObjectOrientedQuestions} from './default-java-object-oriented.mjs?v=java-object-oriented-answer-key';
import {javaLoopsFolder, javaLoopsQuestions} from './default-java-loops.mjs?v=java-loops-chapter';
import {javaOperatorsFolder, javaOperatorsQuestions} from './default-java-operators.mjs?v=java-branching-chapter';
import {javaDataFolder, javaDataQuestions} from './default-java-data.mjs?v=java-data-chapter';
import {december8Catalog} from './default-dec08-catalog.mjs?v=20261208-backup-2';
import {defaultStudyData} from './default-study-data.mjs?v=20261203-volume-extraction';
import {defaultVol1Content, defaultVol7, defaultVolumes} from './default-volumes.mjs';
import {defaultFirstTerm} from './default-first-term.mjs';
import {defaultAndroid} from './default-android.mjs';
import {previousAndroidItems} from './previous-android.mjs';
import {defaultDatabase, defaultDatabaseFunctions} from './default-database.mjs';
import {databaseReviewCollection} from './default-database-review.mjs';
import {mockTestCollection} from './default-mock-test.mjs?v=20261206-mixed-mock-test';
import {defaultDatabasePrediction} from './default-database-prediction.mjs';
import {canUpgradeExamImages, examQuestionKey, normalizeExamImages} from './exam-import.mjs';

export const STORAGE_KEY = 'shiken-note.v1';
export const MAX_QUESTIONS = 1000;
export const MAX_FOLDERS = 100;
export const FOLDER_NAME_LENGTH = 40;
export const CHOICE_LABELS = ['ア', 'イ', 'ウ', 'エ'];
export const CHECKBOX_CHOICE_LABELS = [...CHOICE_LABELS, 'オ', 'カ', 'キ'];
export const ANDROID_DEFAULT_VERSION = 3;
const MAX_CHOICE_LENGTH = 1600;
const MAX_HISTORY = 100;
const volumeCollections = defaultVolumes.map(([name, entries]) => [`default-${name}`, name, entries]);
const vol1Content = new Map(defaultVol1Content.map(({source, ...content}) =>
  [examQuestionKey(source), content]
));
const vol7Collection = [['default-vol7', 'vol7', defaultVol7]];
const firstTermCollection = [['default-first-term', '前期', defaultFirstTerm]];
const databaseFolderName = 'データベース';
const [databaseCollection, databaseFunctionsCollection] = [defaultDatabase, defaultDatabaseFunctions]
  .map(items => [['default-database', databaseFolderName, items.map(
    ({title, question, answer, multipleChoice}) => ['', title, databaseFolderName, question, answer, multipleChoice]
  )]]);
const databasePredictionFolderId = 'default-database-prediction';
const databasePredictionFolderName = 'データベース予想問題';
const databasePredictionCollection = [[
  databasePredictionFolderId,
  databasePredictionFolderName,
  defaultDatabasePrediction.map(
    ({title, subject, question, answer, multipleChoice}) => ['', title, subject, question, answer, multipleChoice]
  )
]];
const formerVolumeContent = new Map(volumeCollections.flatMap(([baseId, , entries]) =>
  entries.flatMap((entry, index) => entry[5] ? [[`${baseId}-${index + 1}`, entry]] : [])));
const defaultChoiceStems = new Set(
  [...defaultAndroid.items, ...previousAndroidItems, ...defaultDatabase, ...defaultDatabaseFunctions]
    .map(item => normalizeAndroidText(item.question))
);

const legacyExamples = [
  ['math-1', '数学', '一次方程式の基本', '次の方程式を解きなさい。\n3x − 7 = 11', '両辺に7を足すと 3x = 18。両辺を3で割るので、x = 6。', 'done'],
  ['math-2', '数学', '連立方程式（加減法）', '加減法を使い、次の連立方程式を解きなさい。\n2x + y = 7\nx − y = 2', '式を辺々足すと 3x = 9 なので x = 3。x − y = 2 に代入して y = 1。', 'weak'],
  ['english-1', '英語', '現在完了形（継続）', '次の日本語を英語にしなさい。\n「私は3年間ずっと東京に住んでいます。」', 'I have lived in Tokyo for three years.\n期間を表すときは for を使います。', 'weak'],
  ['science-1', '理科', '密度の計算', '質量が54 g、体積が20 cm³の物体の密度を求めなさい。', '密度 = 質量 ÷ 体積 = 54 ÷ 20 = 2.7 g/cm³。', 'done'],
  ['math-3', '数学', '一次関数の傾き', '2点 (1, 3) と (4, 9) を通る直線の傾きを求めなさい。', 'yの増加量 ÷ xの増加量 = (9 − 3) ÷ (4 − 1) = 2。', 'new'],
  ['english-2', '英語', '比較級を使った文', '次の文を完成させなさい。\nThis book is ( interesting ) than that one.', 'more interesting が入ります。interesting の比較級には more を付けます。', 'done'],
  ['science-2', '理科', '光の反射と入射角', '平面鏡に光が入射角35°で当たりました。反射角は何度ですか。', '反射の法則により入射角と反射角は等しいので、35°です。', 'new'],
  ['math-4', '数学', '確率の求め方', 'さいころを1回投げたとき、偶数の目が出る確率を求めなさい。', '偶数の目は2、4、6の3通り。3 ÷ 6 = 1/2。', 'new']
];

const extractedVolumePattern = /^vol[2-5]$/u;
const extractedVolumeQuestions = new Map(defaultStudyData.questions
  .filter(item => item.question && /^default-vol[2-5]$/u.test(item.folderId))
  .map(item => [examQuestionKey(item.source), item]));

const swiftUnits = [
  [swiftBasicsFolder, swiftBasicsQuestions, 'swiftBasicsAdded'],
  [swiftOptionalFolder, swiftOptionalQuestions, 'swiftOptionalAdded'],
  [swiftFunctionsFolder, swiftFunctionsQuestions, 'swiftFunctionsAdded']
];
const swiftFolderOrder = new Map(swiftUnits.map(([folder], index) => [folder.id, index]));
const swiftQuestionOrder = new Map(swiftUnits.flatMap(([folder, questions], index) =>
  questions.map(question => [question.id, {folderId: folder.id, index}])
));
const defaultFolderNames = [
  ...december8Catalog.folders.map(folder => folder.name),
  ...swiftUnits.map(([folder]) => folder.name)
];
const defaultFolderPositions = new Map(defaultFolderNames.map((name, index) => [name, index]));
const defaultQuestionIds = new Set(december8Catalog.questions.map(item => item.id));

export function foldersInDisplayOrder({folders, customFolderOrder}) {
  if (customFolderOrder) return [...folders];

  const position = ({name}) => defaultFolderPositions.get(name) ?? defaultFolderPositions.size;
  return [...folders].sort((a, b) => position(a) - position(b) || a.name.localeCompare(b.name, 'ja'));
}

export function initialState() {
  const state = {
    ...stateFromCatalog(december8Catalog, true),
    databaseReviewInSqlApplied: true,
    informationSupplementApplied: true
  };
  restoreVolumeQuestionContent(state);
  addJavaChapters(state);
  addSwiftUnits(state);
  addInformationVol9(state);
  return state;
}

function placeDatabaseReviewInSql(state) {
  if (state.databaseReviewInSqlApplied) return false;

  const [reviewId, reviewName] = databaseReviewCollection[0];
  const sqlId = 'category-sql';
  const findFolder = (id, name) => state.folders.find(folder => folder.id === id) ??
    state.folders.find(folder => folder.name.normalize('NFKC').toLowerCase() === name.normalize('NFKC').toLowerCase());
  const sql = findFolder(sqlId, 'SQL');
  const review = findFolder(reviewId, reviewName);
  const foldersById = new Map(state.folders.map(folder => [folder.id, folder]));
  for (let parent = sql; parent; parent = foldersById.get(parent.parentId)) {
    if (parent === review) return false;
  }

  const defaults = {folders: [], questions: []};
  addDefaultCollections(defaults, databaseReviewCollection, 'defaultDatabaseReviewAdded');
  const reviewFolder = review ?? defaults.folders[0];
  const existingIds = new Set(state.questions.map(item => item.id));
  const existingKeys = new Set(state.questions.map(item => collectionQuestionKey(reviewId, item)).filter(Boolean));
  const questions = defaults.questions
    .filter(item => !existingIds.has(item.id) && !existingKeys.has(collectionQuestionKey(reviewId, item)))
    .map(item => ({...item, folderId: reviewFolder.id, origin: 'default'}));
  const folders = [
    ...(!sql ? [{id: sqlId, name: 'SQL'}] : []),
    ...(!review ? [reviewFolder] : [])
  ];
  if (state.folders.length + folders.length > MAX_FOLDERS ||
      state.questions.length + questions.length > MAX_QUESTIONS) return false;

  reviewFolder.parentId = sql?.id ?? sqlId;
  state.folders.push(...folders);
  state.questions.push(...questions);
  state.databaseReviewInSqlApplied = true;
  return true;
}

function stateFromCatalog(catalog, published) {
  return normalizeState({
    version: 1,
    customFolderOrder: published,
    december8CatalogApplied: published,
    defaultDatabaseReviewAdded: published,
    defaultMockTestAdded: published,
    decemberCatalogApplied: true,
    defaultVolumesAdded: true,
    defaultVolumeContentAdded: true,
    defaultVolumeLinksRestored: true,
    defaultVol1BackupContentAdded: true,
    defaultVol2To5ContentAdded: true,
    defaultVol7Added: true,
    defaultFirstTermAdded: true,
    defaultAndroidVersion: ANDROID_DEFAULT_VERSION,
    androidArchiveRemoved: true,
    defaultDatabaseAdded: true,
    defaultDatabaseFunctionsAdded: true,
    defaultDatabasePredictionAdded: true,
    defaultDatabasePredictionRenamed: true,
    defaultDatabasePredictionArranged: true,
    legacyDefaultsRemoved: true,
    folders: catalog.folders,
    questions: catalog.questions.map(item => ({...item, origin: 'default'}))
  });
}

const catalogQuestionFields = ['kind', 'question', 'source', 'folderId', 'subject', 'title', 'answer',
  'multipleChoice', 'examImages', 'responseFormat'];

function sameValue(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function updateDefaultQuestions(state) {
  const catalogUpdated = applyDecember8Catalog(state);
  const databaseReviewUpdated = placeDatabaseReviewInSql(state);
  const javaChapterAdded = addJavaChapters(state);
  const swiftUnitsAdded = addSwiftUnits(state);
  const informationVol9Added = addInformationVol9(state);
  const javaObjectOrientedQuestionsCorrected = correctJavaObjectOrientedQuestions(state);
  const duplicatesMerged = mergeDuplicateChildQuestions(state);
  const supplementAdded = addInformationSupplement(state);
  const volumeContentRestored = restoreVolumeQuestionContent(state);
  return catalogUpdated || databaseReviewUpdated || duplicatesMerged || supplementAdded || volumeContentRestored ||
    javaChapterAdded || swiftUnitsAdded || informationVol9Added || javaObjectOrientedQuestionsCorrected;
}

const javaObjectOrientedCorrections = [
  [2, '従業員の情報を表す Employee クラスがある。正しくカプセル化されるように修正するにはどうすればよいか。', [0, 1]],
  [11, '外部に必要な操作だけを公開し、フィールドや実装の詳細を隠す方法を選びなさい。', [0, 1, 2]],
  [12, '現在の Java のインタフェースに関する説明として、誤っているものを選びなさい。', [1, 3]]
];

function correctJavaObjectOrientedQuestions(state) {
  let changed = false;
  for (const [number, previousPrompt, previousIndices] of javaObjectOrientedCorrections) {
    const id = `${javaObjectOrientedFolder.id}-${number}`;
    const revised = javaObjectOrientedQuestions.find(item => item.id === id);
    const current = state.questions.find(item => item.id === id && item.origin === 'default');
    const promptLength = revised.question.split('\n\n', 1)[0].length;
    const previousQuestion = previousPrompt + revised.question.slice(promptLength);
    if (current?.question !== previousQuestion ||
        !sameValue(current.multipleChoice, {...revised.multipleChoice, correctIndices: previousIndices})) continue;

    current.question = revised.question;
    current.answer = revised.answer;
    current.multipleChoice = structuredClone(revised.multipleChoice);
    changed = true;
  }
  return changed;
}

function addJavaChapters(state) {
  if (!state.december8CatalogApplied) return false;
  const parent = state.folders.find(folder => folder.id === 'fb9ac03f-8dbf-42d6-b020-1f9da57c6448') ??
    state.folders.find(folder => !folder.parentId && folder.name === '資格対策');
  if (!parent) return false;
  const dataAdded = addChapter(state, parent, javaDataFolder, javaDataQuestions, 'javaDataChapterAdded');
  const operatorsAdded = addChapter(state, parent, javaOperatorsFolder, javaOperatorsQuestions.slice(0, 8), 'javaOperatorsChapterAdded');
  const branchingAdded = addChapter(state, parent, javaOperatorsFolder, javaOperatorsQuestions.slice(8), 'javaBranchingAdded');
  const loopsAdded = addChapter(state, parent, javaLoopsFolder, javaLoopsQuestions, 'javaLoopsChapterAdded');
  const objectOrientedAdded = addChapter(state, parent, javaObjectOrientedFolder, javaObjectOrientedQuestions, 'javaObjectOrientedChapterAdded');
  const classesAdded = addChapter(state, parent, javaClassesFolder, javaClassesQuestions, 'javaClassesChapterAdded');
  const inheritanceAdded = addChapter(state, parent, javaInheritanceFolder, javaInheritanceQuestions, 'javaInheritanceChapterAdded');
  return dataAdded || operatorsAdded || branchingAdded || loopsAdded || objectOrientedAdded || classesAdded || inheritanceAdded;
}

function addSwiftUnits(state) {
  if (!state.december8CatalogApplied) return false;
  const parent = state.folders.find(folder => !folder.parentId && folder.id === 'category-swift') ??
    state.folders.find(folder => !folder.parentId && folder.name.normalize('NFKC').toLowerCase() === 'swift');
  if (!parent) return false;
  const added = swiftUnits.map(([folder, questions, flag]) => addChapter(state, parent, folder, questions, flag));
  const reordered = updateSwiftUnitOrder(state, parent.id);
  return reordered || added.some(Boolean);
}

function addInformationVol9(state) {
  if (!state.december8CatalogApplied) return false;
  const parent = state.folders.find(folder => folder.id === 'category-information') ??
    state.folders.find(folder => !folder.parentId && folder.name === '情報概論');
  if (!parent) return false;
  return addChapter(state, parent, informationVol9Folder, informationVol9Questions, 'informationVol9Added');
}

function updateSwiftUnitOrder(state, parentId) {
  if (state.swiftUnitNumberOrderApplied || !swiftUnits.every(([, , flag]) => state[flag])) return false;

  const folders = state.folders.filter(folder => folder.parentId === parentId && swiftFolderOrder.has(folder.id));
  const previousOrder = [swiftFunctionsFolder.id, swiftBasicsFolder.id, swiftOptionalFolder.id]
    .filter(id => folders.some(folder => folder.id === id));
  // Update the former default; a different saved order may have been chosen by the learner.
  if (folders.every((folder, index) => folder.id === previousOrder[index])) {
    const positions = folders.map(folder => state.folders.indexOf(folder));
    folders.sort((a, b) => swiftFolderOrder.get(a.id) - swiftFolderOrder.get(b.id));
    positions.forEach((position, index) => { state.folders[position] = folders[index]; });
  }

  const positions = [];
  const questions = state.questions.filter((question, position) => {
    const unit = swiftQuestionOrder.get(question.id);
    if (!unit || unit.folderId !== question.folderId) return false;
    positions.push(position);
    return true;
  });
  questions.sort((a, b) => swiftQuestionOrder.get(a.id).index - swiftQuestionOrder.get(b.id).index);
  positions.forEach((position, index) => { state.questions[position] = questions[index]; });
  state.swiftUnitNumberOrderApplied = true;
  return true;
}

function addChapter(state, parent, chapter, questions, flag) {
  if (state[flag]) return false;
  const existing = state.folders.find(folder => folder.id === chapter.id) ??
    state.folders.find(folder => folder.parentId === parent.id &&
      folder.name.normalize('NFKC') === chapter.name.normalize('NFKC'));
  const folder = existing ?? {...chapter, parentId: parent.id};
  const ids = new Set(state.questions.map(item => item.id));
  const keys = new Set(state.questions.filter(item => item.folderId === folder.id).map(questionDuplicateKey));
  const additions = questions.filter(item => !ids.has(item.id) &&
    !keys.has(questionDuplicateKey({...item, kind: 'question'})));
  if ((!existing && state.folders.length >= MAX_FOLDERS) ||
      state.questions.length + additions.length > MAX_QUESTIONS) return false;

  if (!existing) state.folders.push(folder);
  for (const item of additions) state.questions.push(defaultQuestion(item.id, folder.id, structuredClone(item)));
  state[flag] = true;
  return true;
}

function addInformationSupplement(state) {
  if (state.informationSupplementApplied || !state.december8CatalogApplied) return false;

  const folderIds = new Set(state.folders.filter(folder => folder.parentId).map(folder => folder.id));
  const itemIds = new Set(state.questions.map(item => item.id));
  const questions = [];
  for (const item of december8Catalog.questions) {
    if (!item.id.startsWith('supplement-') || !folderIds.has(item.folderId) || itemIds.has(item.id)) continue;
    const existing = state.questions.filter(question => question.folderId === item.folderId);
    const targetSize = december8Catalog.questions.filter(question => question.folderId === item.folderId).length;
    const addedCount = questions.filter(question => question.folderId === item.folderId).length;
    const key = questionDuplicateKey(item);
    if (existing.length + addedCount >= targetSize ||
        existing.some(question => questionDuplicateKey(question) === key)) continue;
    questions.push(defaultQuestion(item.id, item.folderId, {...structuredClone(item), origin: 'default'}));
  }
  if (state.questions.length + questions.length > MAX_QUESTIONS) return false;
  state.questions.push(...questions);
  state.informationSupplementApplied = true;
  return true;
}

export function questionDuplicateKey(item) {
  const exam = examQuestionKey(item.source);
  if (exam) return JSON.stringify(['exam', exam]);
  if (item.kind !== 'question' || !item.question.trim()) return null;
  const text = value => value.normalize('NFC').replace(/\s+/gu, ' ').trim();
  const choices = item.multipleChoice?.choices.map(text).sort() ?? [];
  return JSON.stringify(['question', text(item.question), choices]);
}

function mergeDuplicateChildQuestions(state) {
  const childFolders = new Set(state.folders.filter(folder => folder.parentId).map(folder => folder.id));
  const groups = new Map();
  for (const item of state.questions) {
    if (!childFolders.has(item.folderId)) continue;
    const key = questionDuplicateKey(item);
    if (!key) continue;
    const groupKey = JSON.stringify([item.folderId, key]);
    if (!groups.has(groupKey)) groups.set(groupKey, []);
    groups.get(groupKey).push(item);
  }

  const removed = new Map();
  for (const copies of groups.values()) {
    if (copies.length < 2) continue;
    const primary = copies.find(item => defaultQuestionIds.has(item.id) && item.kind === 'question') ??
      copies.find(item => item.kind === 'question' && item.question.trim()) ??
      copies.find(item => item.kind === 'question') ?? copies[0];
    for (const copy of copies) {
      if (copy !== primary && mergeChildQuestionProgress(primary, copy)) removed.set(copy.id, primary.id);
    }
  }
  if (!removed.size) return false;
  state.questions = state.questions.filter(item => !removed.has(item.id));
  state.lastId = removed.get(state.lastId) ?? state.lastId;
  return true;
}

function mergeChildQuestionProgress(item, copy) {
  const note = [...new Set([item.note, copy.note].filter(Boolean))].join('\n\n');
  const draft = [...new Set([item.draft, copy.draft].filter(Boolean))].join('\n\n');
  if (note.length > 12000 || draft.length > 8000) return false;

  if (!item.question.trim() && copy.question.trim()) {
    item.question = copy.question;
    item.answer = copy.answer;
    if (copy.examImages?.length) item.examImages = copy.examImages;
    if (copy.multipleChoice) item.multipleChoice = copy.multipleChoice;
  } else if (!item.answer && copy.answer && item.question === copy.question) {
    item.answer = copy.answer;
    if (copy.examImages?.length) item.examImages = copy.examImages;
  }

  const attempts = new Map([...item.history, ...copy.history].map(attempt => [
    JSON.stringify([attempt.date, attempt.outcome, attempt.response, attempt.choiceLabel]), attempt
  ]));
  const history = [...attempts.values()].sort((a, b) => Date.parse(a.date) - Date.parse(b.date)).slice(-MAX_HISTORY);
  const newest = (a, b) => a && (!b || Date.parse(a) >= Date.parse(b)) ? a : b;
  Object.assign(item, {note, draft, history,
    openedAt: newest(item.openedAt, copy.openedAt),
    sourceOpenedAt: newest(item.sourceOpenedAt, copy.sourceOpenedAt)});
  if (statusOf(item) === 'new') setStatus(item, statusOf(copy));
  return true;
}

function applyDecember8Catalog(state) {
  if (state.december8CatalogApplied) return false;

  const previous = stateFromCatalog(defaultStudyData, false);
  updatePreviousDefaultQuestions(previous);
  const published = stateFromCatalog(december8Catalog, true);
  const previousQuestions = new Map(previous.questions.map(item => [item.id, item]));
  const currentQuestions = new Map(state.questions.map(item => [item.id, item]));
  const publishedQuestions = new Map(published.questions.map(item => [item.id, item]));

  const questions = published.questions.map(item => {
    const current = currentQuestions.get(item.id);
    if (!current) return item;
    const original = previousQuestions.get(item.id);
    if (!original || current.origin === 'personal') return current;
    const updated = {...current};
    for (const field of catalogQuestionFields) {
      if (sameValue(current[field], original[field])) {
        if (item[field] === undefined) delete updated[field];
        else updated[field] = item[field];
      }
    }
    return updated;
  });
  for (const item of state.questions) {
    if (publishedQuestions.has(item.id)) continue;
    const original = previousQuestions.get(item.id);
    const hasProgress = item.note || item.draft || item.history.length || item.starred ||
      item.completed || item.openedAt || item.sourceOpenedAt;
    if (!original || item.origin === 'personal' || hasProgress ||
        catalogQuestionFields.some(field => !sameValue(item[field], original[field]))) questions.push(item);
  }

  const currentFolders = new Map(state.folders.map(folder => [folder.id, folder]));
  const previousFolders = new Map(previous.folders.map(folder => [folder.id, folder]));
  const publishedFolderIds = new Set(published.folders.map(folder => folder.id));
  const occupiedFolders = new Set(questions.map(item => item.folderId));
  const parents = new Set(state.folders.map(folder => folder.parentId));
  const folders = published.folders.map(folder => {
    const current = currentFolders.get(folder.id);
    if (!current) return folder;
    const original = previousFolders.get(folder.id);
    return {...folder, name: current.name === original?.name ? folder.name : current.name,
      ...((current.parentId ?? null) !== (original?.parentId ?? null) ? {parentId: current.parentId} : {})};
  });
  for (const folder of state.folders) {
    if (publishedFolderIds.has(folder.id)) continue;
    if (previousFolders.get(folder.id)?.name !== folder.name || occupiedFolders.has(folder.id) ||
        parents.has(folder.id) || folder.parentId) folders.push(folder);
  }
  if (folders.length > MAX_FOLDERS || questions.length > MAX_QUESTIONS) return false;

  Object.assign(state, normalizeState({...published, folders, questions, lastId: state.lastId}));
  return true;
}

function volumeName(name) {
  return name.normalize('NFKC').trim().toLowerCase().replace(/^vol[.\s]+(?=\d+$)/u, 'vol');
}

function volumeLinkKey(folderId, source) {
  const {hostname, port, pathname} = new URL(source);
  return JSON.stringify([folderId, hostname.replace(/^www\./u, ''), port, pathname.replace(/^\/s(?=\/kakomon\/)/u, '')]);
}

function collectionQuestionKey(folderId, {source, question, multipleChoice}) {
  if (source) return volumeLinkKey(folderId, source);
  if (!multipleChoice) return null;
  return JSON.stringify([folderId, question.trim(), [...multipleChoice.choices].sort()]);
}

function claimId(base, used) {
  let id = base;
  for (let suffix = 2; used.has(id); suffix++) id = `${base}-${suffix}`;
  used.add(id);
  return id;
}

function isUnchangedExample(item, [, subject, title, question, answer, outcome]) {
  const exampleHistory = outcome === 'new' ? 0 : 1;
  return item.kind === 'question' && item.subject === subject && item.title === title &&
    item.question === question && item.answer === answer && !item.source && item.folderId === null &&
    !item.note && !item.draft && statusOf(item) === outcome &&
    item.history.length === exampleHistory && item.history.every(attempt =>
      attempt.outcome === outcome && attempt.date === '2026-01-01T00:00:00.000Z' && !attempt.response);
}

export function removeLegacyDefaultQuestions(state) {
  if (state.legacyDefaultsRemoved) return false;
  state.questions = state.questions.flatMap(item => {
    const example = item.demo && legacyExamples.find(([id]) => item.id === id);
    if (!example) return [item];
    return isUnchangedExample(item, example) ? [] : [{...item, demo: false}];
  });
  if (!state.questions.some(item => item.id === state.lastId)) state.lastId = null;
  state.legacyDefaultsRemoved = true;
  return true;
}

function updatePreviousDefaultQuestions(state) {
  const legacyUpdated = applyLegacyDefaults(state);
  const catalogUpdated = applyDecemberCatalog(state);
  const reviewAdded = addDefaultCollections(state, databaseReviewCollection, 'defaultDatabaseReviewAdded');
  const volumeContentAdded = applyDefaultVol2To5Content(state);
  const mockTestAdded = addDefaultCollections(state, mockTestCollection, 'defaultMockTestAdded');
  return legacyUpdated || catalogUpdated || reviewAdded || volumeContentAdded || mockTestAdded;
}

function applyLegacyDefaults(state) {
  const fresh = !state.questions.length && !state.folders.length &&
    !state.defaultVolumesAdded && !state.defaultFirstTermAdded && !state.defaultAndroidVersion;
  const removed = removeLegacyDefaultQuestions(state);
  const volumes = addDefaultVolumes(state);
  const links = restoreDefaultVolumeLinks(state);
  const vol1 = state.defaultVolumesAdded && applyDefaultVol1Content(state);
  const firstTerm = addDefaultCollections(state, firstTermCollection, 'defaultFirstTermAdded');
  const archive = removeAndroidArchive(state);
  const android = addDefaultAndroid(state, fresh);
  const vol7 = addDefaultCollections(state, vol7Collection, 'defaultVol7Added');
  const database = addDefaultCollections(state, databaseCollection, 'defaultDatabaseAdded');
  const functions = state.defaultDatabaseAdded && addDefaultCollections(
    state, databaseFunctionsCollection, 'defaultDatabaseFunctionsAdded', {extendFrom: defaultDatabase.length}
  );
  const predictionRenamed = renameDatabasePredictionFolder(state);
  const prediction = addDefaultCollections(state, databasePredictionCollection, 'defaultDatabasePredictionAdded');
  const predictionArranged = state.defaultDatabasePredictionAdded && updateDatabasePredictionQuestions(state);
  return volumes || links || vol1 || firstTerm || archive || android || vol7 || database || functions ||
    predictionRenamed || prediction || predictionArranged || removed;
}

function decemberFolderGroup(name) {
  if (name.startsWith('前期')) return '前期';
  return ['vol6', 'vol7'].includes(name) ? name : '';
}

function decemberQuestionKey(group, source) {
  return JSON.stringify([group, examQuestionKey(source) || source]);
}

function applyDecemberCatalog(state) {
  if (state.decemberCatalogApplied) return false;

  const previous = {folders: [], questions: [], lastId: null, legacyDefaultsRemoved: true};
  applyLegacyDefaults(previous);
  const previousFolders = new Map(previous.folders.map(folder => [folder.id, folder.name]));
  const oldFirstTerm = state.folders.find(folder => folder.id === 'default-first-term' && folder.name === '前期');
  const legacyItems = new Map();
  const groupForCurrentFolder = new Map(state.folders.map(folder =>
    [folder.id, decemberFolderGroup(previousFolders.get(folder.id) || folder.name)]
  ));
  const currentById = new Map(state.questions.map(item => [item.id, item]));
  for (const item of previous.questions) {
    const group = decemberFolderGroup(previousFolders.get(item.folderId) || '');
    if (!group || !item.source) continue;
    const key = decemberQuestionKey(group, item.source);
    legacyItems.set(key, item);
  }

  const newFolders = [];
  const folderIds = new Set(state.folders.map(folder => folder.id));
  const destinationFolders = new Map();
  for (const folder of defaultStudyData.folders) {
    const group = decemberFolderGroup(folder.name);
    if (!group) continue;
    const current = state.folders.find(item => item.id === folder.id) ||
      state.folders.find(item => item.name === folder.name);
    const id = current?.id ?? claimId(folder.id, folderIds);
    if (!current) newFolders.push({id, name: folder.name});
    destinationFolders.set(folder.id, {id, group});
  }

  const applied = [];
  const replaced = new Set();
  const usedIds = new Set(currentById.keys());
  const oldFirstTermIds = new Set(state.folders.filter(folder => folder.name === '前期' || folder.id === 'default-first-term')
    .map(folder => folder.id));
  for (const entry of defaultStudyData.questions) {
    const destination = destinationFolders.get(entry.folderId);
    if (!destination) continue;
    const existing = currentById.get(entry.id);
    if (existing) {
      applied.push(existing);
      replaced.add(existing.id);
      continue;
    }
    const legacy = legacyItems.get(decemberQuestionKey(destination.group, entry.source));
    const previousItem = legacy && (
      currentById.get(legacy.id) || state.questions.find(item =>
        item.origin !== 'personal' && oldFirstTermIds.has(item.folderId) && destination.group === '前期' &&
        item.source === legacy.source && item.question === legacy.question && item.answer === legacy.answer
      )
    );
    if (previousItem && previousItem.kind === 'question' &&
        groupForCurrentFolder.get(previousItem.folderId) === destination.group &&
        (destination.group !== '前期' || oldFirstTermIds.has(previousItem.folderId)) &&
        examQuestionKey(previousItem.source) === examQuestionKey(entry.source) && !replaced.has(previousItem.id)) {
      const updated = {...previousItem, folderId: destination.id};
      for (const field of ['source', 'title', 'subject', 'question', 'answer', 'multipleChoice', 'examImages']) {
        if (JSON.stringify(previousItem[field]) === JSON.stringify(legacy[field])) {
          if (entry[field] === undefined) delete updated[field];
          else updated[field] = structuredClone(entry[field]);
        }
      }
      applied.push(updated);
      replaced.add(previousItem.id);
      continue;
    }

    const {id, folderId, ...content} = entry;
    applied.push(defaultQuestion(claimId(id, usedIds), destination.id, {...structuredClone(content), origin: 'default'}));
  }

  const rest = state.questions.filter(item => !replaced.has(item.id));
  const questions = [...applied, ...rest];
  const keepOldFolder = oldFirstTerm && questions.some(item => item.folderId === oldFirstTerm.id);
  const folders = [...state.folders.filter(folder => folder !== oldFirstTerm || keepOldFolder), ...newFolders];
  if (questions.length > MAX_QUESTIONS || folders.length > MAX_FOLDERS) return false;
  state.questions = questions;
  state.folders = folders;
  state.decemberCatalogApplied = true;
  return true;
}

function renameDatabasePredictionFolder(state) {
  if (state.defaultDatabasePredictionRenamed) return false;

  const folder = state.folders.find(({id, name}) =>
    name === 'データベースよそう問題' && (
      id === databasePredictionFolderId ||
      state.questions.some(item => item.folderId === id && item.id.startsWith(`${databasePredictionFolderId}-`))
    )
  );
  if (folder && state.folders.some(item => item.name === databasePredictionFolderName)) return false;
  if (folder) folder.name = databasePredictionFolderName;

  state.defaultDatabasePredictionRenamed = true;
  return true;
}

function updateDatabasePredictionQuestions(state) {
  if (state.defaultDatabasePredictionArranged) return false;

  const idPrefix = `${databasePredictionFolderId}-`;
  for (const item of state.questions) {
    if (item.kind !== 'question' || item.origin === 'personal' || !item.id.startsWith(idPrefix)) continue;
    const number = /^(\d+)(?:-\d+)?$/u.exec(item.id.slice(idPrefix.length));
    const replacement = number && defaultDatabasePrediction[Number(number[1]) - 1];
    if (replacement) {
      Object.assign(item, {
        ...replacement,
        multipleChoice: normalizeMultipleChoice(replacement.multipleChoice)
      });
    }
  }

  state.defaultDatabasePredictionArranged = true;
  return true;
}

export function addDefaultVolumes(state) {
  const collections = volumeCollections.map(([id, name, entries]) => [
    id, name, entries.map(entry => entry[5] ? [entry[0], ...entry[5]] : entry)
  ]);
  return addDefaultCollections(state, collections, 'defaultVolumesAdded');
}

function restoreDefaultVolumeLinks(state) {
  if (state.defaultVolumeLinksRestored) return false;
  for (const item of state.questions) {
    const entry = formerVolumeContent.get(item.id);
    if (!entry) continue;
    const [source, title, subject, question, answer, [linkTitle, linkSubject]] = entry;
    if (item.kind === 'question' && item.source === source && item.title === title &&
        item.subject === subject && item.question === question && item.answer === answer && !item.multipleChoice) {
      Object.assign(item, {title: linkTitle, subject: linkSubject, question: '', answer: ''});
    }
  }
  state.defaultVolumeLinksRestored = true;
  // Older tabs use this flag to decide whether to add the former question bodies.
  state.defaultVolumeContentAdded = true;
  return true;
}

function applyDefaultVol1Content(state) {
  if (state.defaultVol1BackupContentAdded) return false;

  const folders = new Set(state.folders.filter(folder =>
    folder.id === 'default-vol1' || volumeName(folder.name) === 'vol1'
  ).map(folder => folder.id));
  for (const item of state.questions) {
    if (!folders.has(item.folderId)) continue;
    const content = vol1Content.get(examQuestionKey(item.source));
    if (content && canUpgradeExamImages(item, content)) {
      Object.assign(item, content);
      const images = normalizeExamImages(item);
      if (images.length) item.examImages = images;
      else delete item.examImages;
    }
  }

  state.defaultVol1BackupContentAdded = true;
  return true;
}

function applyDefaultVol2To5Content(state) {
  if (state.defaultVol2To5ContentAdded) return false;
  restoreVolumeQuestionContent(state);
  state.defaultVol2To5ContentAdded = true;
  return true;
}

function restoreVolumeQuestionContent(state) {
  let updated = false;
  const folders = new Set(state.folders.filter(folder =>
    extractedVolumePattern.test(volumeName(folder.name))
  ).map(folder => folder.id));
  for (const item of state.questions) {
    if (!folders.has(item.folderId) && !/^default-vol[2-5]-\d+$/u.test(item.id)) continue;
    const content = extractedVolumeQuestions.get(examQuestionKey(item.source));
    if (!content || !canUpgradeExamImages(item, content)) continue;
    const images = normalizeExamImages({...item, question: content.question, answer: content.answer,
      examImages: content.examImages});
    if (item.question === content.question && item.answer === content.answer && !images.length) continue;
    item.question = content.question;
    item.answer = content.answer;
    if (images.length) item.examImages = images;
    updated = true;
  }

  return updated;
}

function addDefaultCollections(state, collections, flag, {extendFrom = 0} = {}) {
  if (state[flag]) return false;

  const folderIds = new Set(state.folders.map(folder => folder.id));
  const questionIds = new Set(state.questions.map(question => question.id));
  const existingQuestions = new Set(state.questions.filter(item => item.folderId !== null)
    .map(item => collectionQuestionKey(item.folderId, item)).filter(Boolean));
  const folders = [];
  const questions = [];

  for (const [baseId, name, entries] of collections) {
    const existing = state.folders.find(folder => folder.name === name) ||
      state.folders.find(folder => folder.id === baseId || volumeName(folder.name) === name);
    // Extend folders already present without recreating one a user removed.
    if (!existing && extendFrom) continue;
    const folder = existing || {id: claimId(baseId, folderIds), name};
    if (!existing) folders.push(folder);

    for (const [index, [source, title, subject, question = '', answer = '', choice, examImages]] of entries.entries()) {
      const content = {source, title, subject, question, answer};
      if (choice) content.multipleChoice = normalizeMultipleChoice(choice);
      if (examImages?.length) {
        const images = normalizeExamImages({...content, examImages});
        if (images.length) content.examImages = images;
      }
      const key = collectionQuestionKey(folder.id, content);
      if (key && existingQuestions.has(key)) continue;
      if (key) existingQuestions.add(key);
      const id = claimId(`${baseId}-${extendFrom + index + 1}`, questionIds);
      questions.push(defaultQuestion(id, folder.id, content));
    }
  }

  if (state.folders.length + folders.length > MAX_FOLDERS || state.questions.length + questions.length > MAX_QUESTIONS) {
    return false;
  }
  state.folders.push(...folders);
  const insertAt = extendFrom && questions.length
    ? state.questions.findLastIndex(item => item.folderId === questions[0].folderId) + 1
    : 0;
  state.questions.splice(insertAt, 0, ...questions);
  state[flag] = true;
  return true;
}

function defaultQuestion(id, folderId, content) {
  return {
    id, folderId, kind: 'question', source: '', ...content,
    note: '', draft: '', history: [], starred: false, completed: false, demo: false,
    openedAt: null, sourceOpenedAt: null
  };
}

function normalizeAndroidText(text) {
  return text.normalize('NFKC').replace(/\s+/gu, '');
}

export function questionOrigin(item) {
  if (item.origin) return item.origin;
  return item.demo || item.id.startsWith('default-') ||
    (item.multipleChoice && defaultChoiceStems.has(normalizeAndroidText(item.question))) ? 'default' : 'personal';
}

export function isPersonalMultipleChoice(item) {
  return item.kind === 'question' && Boolean(item.multipleChoice) && questionOrigin(item) === 'personal';
}

function androidChoicesKey(choices) {
  return JSON.stringify(choices.map(normalizeAndroidText).sort());
}

function androidCatalog(items) {
  return items.map((entry, index) => ({
    entry, title: `問${index + 1} · ${entry.title}`, stem: normalizeAndroidText(entry.question),
    prompt: normalizeAndroidText(entry.question.split('\n\n', 1)[0]),
    choicesKey: androidChoicesKey(entry.multipleChoice.choices),
    copies: []
  }));
}

function removeAndroidArchive(state) {
  if (state.androidArchiveRemoved) return false;
  const archiveIds = new Set(state.folders.filter(folder =>
    /^default-android-previous(?:-\d+)?$/u.test(folder.id) || folder.name === 'android（旧版）'
  ).map(folder => folder.id));
  if (archiveIds.size) {
    const previous = androidCatalog(previousAndroidItems);
    const retired = new Set();
    const retiredFolders = new Set(state.folders.filter(folder =>
      /^default-android-previous(?:-\d+)?$/u.test(folder.id)
    ).map(folder => folder.id));
    for (const item of state.questions) {
      if (!archiveIds.has(item.folderId) || item.kind !== 'question') continue;
      if (!/^default-android-\d/u.test(item.id) && !findAndroidQuestion(previous, item, true)) continue;
      retired.add(item.id);
      retiredFolders.add(item.folderId);
    }
    state.folders = state.folders.filter(folder => !retiredFolders.has(folder.id));
    state.questions = state.questions.filter(item => !retired.has(item.id)).map(item =>
      retiredFolders.has(item.folderId) ? {...item, folderId: null} : item
    );
    if (retired.has(state.lastId)) state.lastId = null;
  }
  state.androidArchiveRemoved = true;
  return true;
}

function addDefaultAndroid(state, placeFirst) {
  if (state.defaultAndroidVersion === ANDROID_DEFAULT_VERSION) return false;
  const {folderName, subject, items} = defaultAndroid;
  const matchingFolders = state.folders.filter(item => item.name.normalize('NFKC').toLowerCase() === folderName ||
    item.id === 'default-android');
  const [folder] = matchingFolders;
  if (!folder && state.defaultAndroidVersion > 0) {
    state.defaultAndroidVersion = ANDROID_DEFAULT_VERSION;
    return true;
  }
  if (!folder && state.folders.length >= MAX_FOLDERS) return false;
  const folderIds = new Set(state.folders.map(item => item.id));
  const folderId = folder?.id ?? claimId('default-android', folderIds);
  const folders = new Set(matchingFolders.map(item => item.id));
  const usedIds = new Set(state.questions.map(item => item.id));
  const matchedIds = new Map();
  const catalog = androidCatalog(items);
  const previous = androidCatalog(previousAndroidItems);
  const replacedIds = new Set();
  for (const item of state.questions) {
    if (item.kind !== 'question' || !folders.has(item.folderId)) continue;
    const candidate = findAndroidQuestion(catalog, item);
    if (candidate) {
      candidate.copies.push(item);
      continue;
    }
    if (findAndroidQuestion(previous, item, true)) replacedIds.add(item.id);
  }

  const ordered = catalog.map(({entry, title, copies}, index) => {
    if (copies.length) return mergeAndroidCopies(folderId, entry, title, copies, matchedIds, replacedIds);
    const id = claimId(`default-android-v${ANDROID_DEFAULT_VERSION}-${index + 1}`, usedIds);
    return defaultQuestion(id, folderId, {...entry, title, subject, multipleChoice: normalizeMultipleChoice(entry.multipleChoice)});
  });
  if (state.questions.length + ordered.length - replacedIds.size > MAX_QUESTIONS) return false;
  if (!folder) state.folders.push({id: folderId, name: folderName});
  const first = state.questions.findIndex(item => replacedIds.has(item.id));
  state.questions = state.questions.filter(item => !replacedIds.has(item.id));
  const insertAt = placeFirst ? 0 : first < 0 ? state.questions.length : first;
  state.questions.splice(insertAt, 0, ...ordered);
  state.lastId = matchedIds.get(state.lastId) ?? (replacedIds.has(state.lastId) ? null : state.lastId);
  state.defaultAndroidVersion = ANDROID_DEFAULT_VERSION;
  return true;
}

function findAndroidQuestion(catalog, item, previous = false) {
  const text = normalizeAndroidText(item.question);
  const choicesKey = item.multipleChoice ? androidChoicesKey(item.multipleChoice.choices) : null;
  const byStem = catalog.find(problem => problem.stem === text && (!choicesKey || problem.choicesKey === choicesKey));
  if (byStem) return byStem;
  if (choicesKey) {
    const prompt = normalizeAndroidText(item.question.split('\n\n', 1)[0]);
    const byPrompt = catalog.find(problem => (previous || prompt === text) &&
      problem.prompt === prompt && problem.choicesKey === choicesKey);
    if (byPrompt) return byPrompt;
  }

  const pasted = catalog.find(({entry, stem}) => text.startsWith(stem) &&
    entry.multipleChoice.choices.every(choice => text.slice(stem.length).includes(normalizeAndroidText(choice))));
  if (pasted) return pasted;
  if (!previous) return null;

  const title = normalizeAndroidText(item.title);
  return catalog.find(problem => title === normalizeAndroidText(problem.entry.title) ||
    title === normalizeAndroidText(problem.title));
}

function mergeAndroidCopies(folderId, entry, title, copies, matchedIds, replacedIds) {
  const primary = copies.find(copy => !/^default-android-(?:v\d+-)?\d/u.test(copy.id)) ?? copies[0];
  let notes = new Set();
  let drafts = new Set();
  let merged = {...primary, folderId, title};
  for (const copy of [primary, ...copies.filter(item => item !== primary)]) {
    const nextNotes = new Set([...notes, copy.note].filter(Boolean));
    const nextDrafts = new Set([...drafts, copy.draft].filter(Boolean));
    const note = [...nextNotes].join('\n\n');
    const draft = [...nextDrafts].join('\n\n');
    if (note.length > 12000 || draft.length > 8000) continue;
    notes = nextNotes;
    drafts = nextDrafts;
    const attempts = new Map([...merged.history, ...copy.history].map(attempt => [
      JSON.stringify([attempt.date, attempt.outcome, attempt.response]), attempt
    ]));
    const history = [...attempts.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-MAX_HISTORY);
    const openedAt = merged.openedAt && (!copy.openedAt || merged.openedAt >= copy.openedAt) ? merged.openedAt : copy.openedAt;
    const status = statusOf(merged) === 'new' ? statusOf(copy) : statusOf(merged);
    merged = {...merged, note, draft, history, openedAt};
    setStatus(merged, status);
    matchedIds.set(copy.id, primary.id);
    replacedIds.add(copy.id);
  }
  return {...merged, question: entry.question, answer: entry.answer, multipleChoice: normalizeMultipleChoice(entry.multipleChoice)};
}

export function statusOf(question) {
  if (question.starred) return 'weak';
  if (question.completed ?? (question.history.at(-1)?.outcome === 'done')) return 'done';
  return 'new';
}

export function setStatus(question, status) {
  question.starred = status === 'weak';
  question.completed = status === 'done';
}

export function recordAttempt(question, outcome, date, response = question.draft, choiceLabel) {
  const attempt = {outcome, date, response};
  if (choiceLabel) attempt.choiceLabel = choiceLabel;
  question.history = [...question.history, attempt].slice(-MAX_HISTORY);
  setStatus(question, outcome);
  question.draft = '';
}

export function resetLearningProgress(state) {
  for (const question of state.questions) {
    question.completed = false;
    question.history = [];
    question.openedAt = null;
    question.sourceOpenedAt = null;
  }
  state.lastId = null;
}

export function sourceURL(value) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return '';
    return url.href;
  } catch {
    return '';
  }
}

function string(value, length) {
  return typeof value === 'string' ? value.slice(0, length) : '';
}

export function normalizeMultipleChoice(value) {
  if (!Array.isArray(value?.choices) || value.choices.length < 2 ||
      value.choices.length > CHECKBOX_CHOICE_LABELS.length) return null;
  const choices = Array.from(value.choices, choice => string(choice, MAX_CHOICE_LENGTH).trim());
  if (!choices.every(Boolean)) return null;
  const validIndex = index => Number.isInteger(index) && index >= 0 && index < choices.length;
  if (Array.isArray(value.correctIndices)) {
    const indices = Array.from(value.correctIndices);
    if (!indices.length || new Set(indices).size !== indices.length || !indices.every(validIndex)) return null;
    return {choices, correctIndices: indices.sort((a, b) => a - b)};
  }
  return choices.length === CHOICE_LABELS.length && validIndex(value.correctIndex)
    ? {choices, correctIndex: value.correctIndex} : null;
}

function dateOrNull(value) {
  return typeof value === 'string' && value.length <= 30 && Number.isFinite(Date.parse(value)) ? value : null;
}

export function normalizeState(data) {
  if (data?.version !== 1 || !Array.isArray(data.questions) || data.questions.length > MAX_QUESTIONS) {
    throw new Error('試験ノートのバックアップファイルを選んでください。');
  }
  if (data.folders !== undefined && (!Array.isArray(data.folders) || data.folders.length > MAX_FOLDERS)) {
    throw new Error('フォルダデータの形式が正しくありません。');
  }
  const folderIds = new Set();
  const folders = (data.folders || []).map(item => {
    const id = string(item?.id, 100);
    const name = string(item?.name, FOLDER_NAME_LENGTH).trim();
    if (!id || folderIds.has(id) || !name) throw new Error('フォルダデータの形式が正しくありません。');
    folderIds.add(id);
    const parentId = string(item?.parentId, 100);
    return parentId ? {id, name, parentId} : {id, name};
  });
  const foldersById = new Map(folders.map(folder => [folder.id, folder]));
  for (const folder of folders) {
    if (!foldersById.has(folder.parentId)) delete folder.parentId;
    const ancestors = new Set([folder.id]);
    for (let parent = foldersById.get(folder.parentId); parent; parent = foldersById.get(parent.parentId)) {
      if (ancestors.has(parent.id)) {
        delete folder.parentId;
        break;
      }
      ancestors.add(parent.id);
    }
  }
  const ids = new Set();
  const questions = data.questions.map(item => {
    const id = string(item?.id, 100);
    const question = string(item?.question, 12000);
    const kind = item?.kind === 'site' ? 'site' : 'question';
    const source = sourceURL(string(item?.source, 2048));
    if (!id || ids.has(id) || (!source && (kind === 'site' || !question.trim()))) {
      throw new Error('問題データの形式が正しくありません。');
    }
    ids.add(id);
    const history = Array.isArray(item.history) ? item.history.slice(-MAX_HISTORY).flatMap(attempt => {
      const date = dateOrNull(attempt?.date);
      if (!date || !['done', 'weak'].includes(attempt?.outcome)) return [];
      const choiceLabel = typeof attempt.choiceLabel === 'string' && /^[ア-ヺ]$/u.test(attempt.choiceLabel)
        ? attempt.choiceLabel : null;
      return [{date, outcome: attempt.outcome, response: string(attempt.response, 8000),
        ...(choiceLabel ? {choiceLabel} : {})}];
    }) : [];
    const openedAt = dateOrNull(item.openedAt);
    const sourceOpenedAt = item.sourceOpenedAt === undefined && kind === 'site'
      ? openedAt
      : dateOrNull(item.sourceOpenedAt);
    const starred = item.starred === true;
    const completed = !starred && (typeof item.completed === 'boolean' ? item.completed : history.at(-1)?.outcome === 'done');
    const multipleChoice = kind === 'question' && question.trim() ? normalizeMultipleChoice(item.multipleChoice) : null;
    const answer = string(item.answer, 12000);
    const examImages = kind === 'question'
      ? normalizeExamImages({source, question, answer, multipleChoice, examImages: item.examImages}) : [];
    return {
      id, kind, question, history, source,
      ...(multipleChoice ? {multipleChoice} : {}),
      ...(examImages.length ? {examImages} : {}),
      ...(kind === 'question' && !multipleChoice && item.responseFormat === 'code' ? {responseFormat: 'code'} : {}),
      ...(['default', 'personal'].includes(item.origin) ? {origin: item.origin} : {}),
      folderId: folderIds.has(item.folderId) ? item.folderId : null,
      subject: string(item.subject, 32).trim() || '未分類',
      title: string(item.title, 100).trim() || (kind === 'site' ? '無題のサイト' : '無題の問題'),
      answer,
      note: string(item.note, 12000),
      draft: string(item.draft, 8000),
      starred,
      completed,
      openedAt,
      sourceOpenedAt: source ? sourceOpenedAt : null,
      demo: item.demo === true
    };
  });
  return {
    version: 1,
    javaDataChapterAdded: data.javaDataChapterAdded === true,
    javaOperatorsChapterAdded: data.javaOperatorsChapterAdded === true,
    javaBranchingAdded: data.javaBranchingAdded === true,
    javaLoopsChapterAdded: data.javaLoopsChapterAdded === true,
    javaObjectOrientedChapterAdded: data.javaObjectOrientedChapterAdded === true,
    javaClassesChapterAdded: data.javaClassesChapterAdded === true,
    javaInheritanceChapterAdded: data.javaInheritanceChapterAdded === true,
    swiftBasicsAdded: data.swiftBasicsAdded === true,
    swiftOptionalAdded: data.swiftOptionalAdded === true,
    swiftFunctionsAdded: data.swiftFunctionsAdded === true,
    swiftUnitNumberOrderApplied: data.swiftUnitNumberOrderApplied === true,
    informationVol9Added: data.informationVol9Added === true,
    informationSupplementApplied: data.informationSupplementApplied === true,
    databaseReviewInSqlApplied: data.databaseReviewInSqlApplied === true,
    december8CatalogApplied: data.december8CatalogApplied === true,
    decemberCatalogApplied: data.decemberCatalogApplied === true,
    customFolderOrder: data.customFolderOrder === true,
    defaultVolumesAdded: data.defaultVolumesAdded === true,
    defaultVolumeContentAdded: data.defaultVolumeContentAdded === true,
    defaultVolumeLinksRestored: data.defaultVolumeLinksRestored === true,
    defaultVol1BackupContentAdded: data.defaultVol1BackupContentAdded === true,
    defaultVol2To5ContentAdded: data.defaultVol2To5ContentAdded === true,
    defaultVol7Added: data.defaultVol7Added === true,
    defaultDatabaseAdded: data.defaultDatabaseAdded === true,
    defaultDatabaseReviewAdded: data.defaultDatabaseReviewAdded === true,
    defaultMockTestAdded: data.defaultMockTestAdded === true,
    defaultDatabaseFunctionsAdded: data.defaultDatabaseFunctionsAdded === true,
    defaultDatabasePredictionAdded: data.defaultDatabasePredictionAdded === true,
    defaultDatabasePredictionRenamed: data.defaultDatabasePredictionRenamed === true,
    defaultDatabasePredictionArranged: data.defaultDatabasePredictionArranged === true,
    defaultFirstTermAdded: data.defaultFirstTermAdded === true,
    defaultAndroidVersion: [2, ANDROID_DEFAULT_VERSION].includes(data.defaultAndroidVersion) ? data.defaultAndroidVersion
      : data.defaultAndroidVersion === 1 || data.defaultAndroidAdded === true ? 1 : 0,
    androidArchiveRemoved: data.androidArchiveRemoved === true,
    legacyDefaultsRemoved: data.legacyDefaultsRemoved === true,
    folders, questions, lastId: ids.has(data.lastId) ? data.lastId : null
  };
}

const explicitQuestion = /^\s*(?:第\s*[0-9０-９]+\s*問|(?:設問|問題|問|[qQＱｑ])\s*[.．]?\s*[0-9０-９]+)(?=$|[\s.:：．、)）\-]|[^0-9０-９])/u;
const numberedQuestion = /^\s*[0-9０-９]{1,3}(?:[.．](?![0-9０-９])|[)）])/u;
const answerLine = /^\s*(?:正解|解答(?:・解説)?|答え|解説|Answer|A(?:[0-9０-９]+)?)[：:．.]\s*/iu;
const answerSection = /^\s*[【\[［]?(?:解答(?:・解説)?|答え|正解|解説|Answers)[】\]］]?\s*[：:]?\s*$/iu;
const headingPunctuation = /^[\s.:：．、)）\-]+/u;

function partition(lines, marker) {
  const blocks = [];
  for (const line of lines) {
    const match = marker.exec(line);
    if (match) {
      const number = Number(match[0].normalize('NFKC').match(/\d+/)?.[0]);
      const body = line.slice(match[0].length).replace(headingPunctuation, '');
      blocks.push({number, lines: body ? [body] : []});
    } else if (blocks.length) {
      blocks.at(-1).lines.push(line);
    }
  }
  return blocks;
}

function cleanBody(lines) {
  return lines.join('\n').trim().slice(0, 12000);
}

export function extractQuestions(text, title = '') {
  const lines = text.slice(0, 120000).replace(/\r\n?/gu, '\n').split('\n');
  const explicit = lines.some(line => explicitQuestion.test(line));
  const marker = explicit ? explicitQuestion : numberedQuestion;
  const firstQuestion = lines.findIndex(line => marker.test(line));
  if (firstQuestion === -1) return [];

  const sectionIndex = lines.findIndex((line, index) => index > firstQuestion && answerSection.test(line) &&
    lines.slice(index + 1).some(next => explicitQuestion.test(next) || numberedQuestion.test(next)));
  const main = sectionIndex >= 0 ? lines.slice(firstQuestion, sectionIndex) : lines.slice(firstQuestion);
  const blocks = partition(main, marker);
  const answers = new Map();
  if (sectionIndex >= 0) {
    const answerRows = lines.slice(sectionIndex + 1);
    const answerMarker = answerRows.some(line => explicitQuestion.test(line)) ? explicitQuestion : numberedQuestion;
    for (const block of partition(answerRows, answerMarker)) {
      answers.set(block.number, cleanBody(block.lines));
    }
  }

  return blocks.flatMap(({number, lines: body}) => {
    const answerIndex = body.findIndex(line => answerLine.test(line) || answerSection.test(line));
    const question = cleanBody(answerIndex >= 0 ? body.slice(0, answerIndex) : body);
    const answer = answerIndex >= 0
      ? cleanBody([body[answerIndex].replace(answerLine, '').replace(answerSection, ''), ...body.slice(answerIndex + 1)])
      : answers.get(number) || '';
    if (!question) return [];
    return [{title: title ? `${title.slice(0, 80)} · 問${number}` : `問${number}`, question, answer}];
  }).slice(0, 200);
}
