import {examImageMarker, examQuestionKey, examQuizFromText} from './exam-import.mjs';

const choiceTables = new Map([
  ['itpassportsiken.com/kakomon/04_haru/q90.html', [
    '節：ディレクトリ ／ 葉：ディレクトリ又はファイル',
    '節：ディレクトリ ／ 葉：ファイル',
    '節：ファイル ／ 葉：ディレクトリ又はファイル',
    '節：ファイル ／ 葉：ディレクトリ'
  ]],
  ['fe-siken.com/kakomon/25_haru/q8.html', [
    'qの値：x÷yの余り ／ rの値：x÷yの商',
    'qの値：x÷yの商 ／ rの値：x÷yの余り',
    'qの値：y÷xの余り ／ rの値：y÷xの商',
    'qの値：y÷xの商 ／ rの値：y÷xの余り'
  ]],
  ['itpassportsiken.com/kakomon/30_haru/q54.html', [
    '要員の数：a ／ 訂正作業に掛かる1件当たりのコスト：b',
    '要員の数：a ／ 訂正作業に掛かる1件当たりのコスト：c',
    '要員の数：b ／ 訂正作業に掛かる1件当たりのコスト：d',
    '要員の数：d ／ 訂正作業に掛かる1件当たりのコスト：c'
  ]],
  ['itpassportsiken.com/kakomon/05_haru/q42.html', [
    '単体テスト：a ／ 結合テスト：b ／ システムテスト：c',
    '単体テスト：a ／ 結合テスト：c ／ システムテスト：b',
    '単体テスト：b ／ 結合テスト：a ／ システムテスト：c',
    '単体テスト：c ／ 結合テスト：b ／ システムテスト：a'
  ]],
  ['itpassportsiken.com/kakomon/23_aki/q74.html', [
    'カレントディレクトリ：a ／ 絶対パス：b ／ ルートディレクトリ：c',
    'カレントディレクトリ：a ／ 絶対パス：d ／ ルートディレクトリ：c',
    'カレントディレクトリ：c ／ 絶対パス：b ／ ルートディレクトリ：a',
    'カレントディレクトリ：c ／ 絶対パス：d ／ ルートディレクトリ：a'
  ]],
  ['itpassportsiken.com/kakomon/27_aki/q7.html', [
    'a：BCP ／ b：BCM', 'a：BCP ／ b：SCM',
    'a：BPR ／ b：BCM', 'a：BPR ／ b：SCM'
  ]],
  ['fe-siken.com/kakomon/03_menjo/q12.html', [
    '取出し：演算 ／ 解釈：制御', '取出し：記憶 ／ 解釈：制御',
    '取出し：制御 ／ 解釈：演算', '取出し：入力 ／ 解釈：演算'
  ]],
  ['itpassportsiken.com/kakomon/08_haru/q99.html', [
    'a：イメージスキャナー ／ b：bps', 'a：イメージスキャナー ／ b：dpi',
    'a：スクリーンリーダー ／ b：bps', 'a：スクリーンリーダー ／ b：dpi'
  ]]
]);

const vennQuestion = 'fe-siken.com/kakomon/18_haru/q7.html';
// Each image is sliced at the grid lines before displaying its rows.
const tableImageLayouts = new Map([
  ['itpassportsiken.com/kakomon/04_haru/q90.html', ['90a.png', 419, 156, [31, 62, 93, 124, 155]]],
  ['fe-siken.com/kakomon/25_haru/q8.html', ['08a.png', 234, 127, [25, 50, 75, 100, 125]]],
  ['itpassportsiken.com/kakomon/30_haru/q54.html', ['54a.png', 388, 143, [29, 57, 85, 113, 141]]],
  ['itpassportsiken.com/kakomon/05_haru/q42.html', ['42.png', 530, 170, [34, 67, 101, 134, 167]]],
  ['itpassportsiken.com/kakomon/23_aki/q74.html', ['74.png', 324, 146, [40, 66, 92, 118, 144]]],
  ['itpassportsiken.com/kakomon/27_aki/q7.html', ['07.png', 147, 139, [27, 55, 82, 110, 137]]],
  ['fe-siken.com/kakomon/03_menjo/q12.html', ['12.png', 161, 145, [29, 57, 86, 114, 143]]],
  ['itpassportsiken.com/kakomon/08_haru/q99.html', ['99.png', 349, 162, [31, 64, 96, 126, 160]]]
]);
const originalVennChoices = ['(A∩B∩C)∩B', '(A∪B)∩C', '(A∩B∩C)∪(A∩B∩C)', 'A∪B∪C'];
const correctedVennChoices = [
  '補集合(A∩B∩C)∩B', '(A∪B)∩補集合(C)',
  '(補集合(A)∩B∩C)∪(A∩B∩補集合(C))', '補集合(A∪B∪C)'
];
const middlewareQuestion = 'fe-siken.com/kakomon/13_aki/q45.html';
const middlewareExplanation = [
  'ミドルウェアは、OSとアプリケーションの間で、多数のアプリが共通して使う機能を提供するソフトウェアです。',
  '例えば、データベース管理システムは、データの検索・更新などの機能を共通のインタフェースで提供します。',
  '経理や人事の業務を行うソフトはアプリケーションです。ハードウェア資源の管理や仮想記憶のページ入替えは、OSの役割です。'
].join('\n');

export function completeExamQuiz(content) {
  const quiz = examQuizFromText(content);
  if (!quiz) return null;
  const key = examQuestionKey(content.source);
  const rows = choiceTables.get(key);
  if (rows && quiz.sharedChoices && quiz.labels.join('') === 'アイウエ') {
    const [filename, width, height, boundaries] = tableImageLayouts.get(key);
    const marker = /^［画像([1-9]\d?)］$/u.exec(quiz.sharedChoices);
    const path = new URL('img/' + filename, content.source).pathname.replace(/^\/s\//u, '/');
    const image = marker && content.examImages?.find(item =>
      item.number === Number(marker[1]) && new URL(item.url).pathname.replace(/^\/s\//u, '/') === path);
    if (image) quiz.choiceTable = {url: image.url, width, height, boundaries};
    quiz.choices = rows;
    quiz.sharedChoices = '';
    quiz.transcribedTable = true;
  }
  if (key === vennQuestion) {
    const hasOriginalChoices = quiz.choices.length === originalVennChoices.length &&
      quiz.choices.every((text, index) => text === originalVennChoices[index]);
    if (hasOriginalChoices) {
      quiz.body = quiz.body.replace('網掛け部分( )', '網掛け部分').replace('XはXの補集合', '補集合(X)はXの補集合');
      quiz.choices = correctedVennChoices;
    }
    if (!quiz.body.includes('補集合(X)') || !quiz.choices.every(text => text.includes('補集合('))) return null;
  }
  if (key === middlewareQuestion && (!quiz.explanation.trim() || quiz.explanation.includes('まだ作成されていません'))) {
    quiz.explanation = middlewareExplanation;
  }

  const questionText = [quiz.body, quiz.sharedChoices, ...quiz.choices].join('\n');
  const images = new Set(content.examImages?.map(image => image.number));
  if (!quiz.body.trim() ||
      questionText.includes('［図・数式は元ページ］') ||
      [...questionText.matchAll(examImageMarker)].some(match => !images.has(Number(match[1])))) return null;
  return quiz;
}
