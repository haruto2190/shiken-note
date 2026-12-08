export const javaLoopsFolder = {id: 'default-java-loops', name: '第４章 ループ文'};

const outputPrompt = '次のプログラムをコンパイル、実行したときの結果として、正しいものを選びなさい。';
const fillPrompt = '次のプログラムの空欄に挿入するコードとして、正しいものを選びなさい。';
const compileError = 'コンパイルエラーが発生する';
const runtimeError = '実行時に例外がスローされる';
const runtimeException = '実行時に例外が発生する';
const noOutput = '何も表示されない';
const infiniteLoop = '「LOOP」が無限に表示される';
const loopCounts = (...counts) => counts.map(count => `「LOOP」が${count}回表示される`);
const displays = (...values) => values.map(value => `「${value}」と表示される`);
const numberChoices = [noOutput, ...displays('0 1 2', '0 1 2 3'), compileError, runtimeError];

const questions = [
  ['while の条件式', [
    'int i = 0;',
    'while (［空欄］) {',
    '    System.out.println("LOOP.");',
    '    i++;',
    '}'
  ], ['i = 5', 'i = 1; i < 5', 'i < 5', 'i < 5; i = i + 1'], 2,
    'while の括弧には真偽値を返す条件式を書きます。i < 5 は i が 0 から 4 のときに成立するので、LOOP. が5回表示されます。', fillPrompt],
  ['while を抜けたときの変数', [
    'int i = 0;',
    'while (i < 5) {',
    '    i++;',
    '}',
    'System.out.println(i);'
  ], ['4が表示される', '5が表示される', '6が表示される', compileError, runtimeException], 1,
    'i が 4 のときも条件を満たすので、ループ本体で i は 5 になります。次の判定で i < 5 が false になり、ループの後で 5 が表示されます。'],
  ['while で値を倍にする', [
    'int i = 1;',
    'int j = 2;',
    'while (i < 10) {',
    '    i = j * i;',
    '}',
    'System.out.println("i=" + i + ", j=" + j);'
  ], ['「i=8, j=1」が表示される', '「i=16, j=2」が表示される', '「i=32, j=2」が表示される', compileError, runtimeError], 1,
    'i は 1 → 2 → 4 → 8 → 16 と変化します。16 になった時点で i < 10 が false になり、j は 2 のままです。'],
  ['2つの変数で判定する while', [
    'int i = 1;',
    'int j = 10;',
    'while (i < j) {',
    '    System.out.println("LOOP");',
    '    i *= 2;',
    '    j /= 2;',
    '}'
  ], [noOutput, ...loopCounts(1, 2, 3), compileError, runtimeException], 2,
    '(i, j) は (1, 10) → (2, 5) → (4, 2) と変化します。5 ÷ 2 は整数除算で 2 になり、4 < 2 が false になるまでに LOOP が2回表示されます。'],
  ['for の初期化・条件・更新', [
    'for (［空欄］) {',
    '    System.out.println("LOOP");',
    '}'
  ], ['int i = 0; i++; i < 5', 'int i = 0; i < 5; i++', 'i < 5; int i = 0; i++', 'i = 0; i < 5; i++'], 1,
    'for の括弧には初期化、条件式、更新式の順に書きます。int i = 0 で宣言と初期化を行い、i < 5 の間は処理のたびに i++ で 1 を加えます。', fillPrompt],
  ['for の条件式を省略する', [
    'for (int i = 0; ; i++) {',
    '    System.out.println("LOOP");',
    '}'
  ], [noOutput, ...loopCounts(1), infiniteLoop, compileError, runtimeException], 2,
    'for の条件式を省略すると条件は常に成立します。ループを抜ける処理がないので LOOP の表示が続きます。'],
  ['for で 0 から順に表示する', [
    'for (int i = 0; i < 3; i++) {',
    '    System.out.print(i + " ");',
    '}'
  ], numberChoices, 1,
    'i < 3 を満たすのは i が 0、1、2 のときです。print で各数字の後ろに空白を付け、同じ行に表示します。'],
  ['2ずつ増やす for の反復回数', [
    'for (int i = 0; i <= 6; i += 2) {',
    '    System.out.println("LOOP");',
    '}'
  ], [noOutput, ...loopCounts(3, 4), compileError, runtimeError], 2,
    'i は 0、2、4、6 の順に変化し、6 も i <= 6 を満たします。8 で終了するので LOOP は4回表示されます。'],
  ['最初から条件が成立しない for', [
    'for (int i = 0; i > 3; i++) {',
    '    System.out.println(i + " ");',
    '}'
  ], numberChoices, 0,
    'Java 25 では public のないこの main メソッドを起動できます。最初の判定で 0 > 3 が false になるので、ループ本体は一度も実行されません。',
    outputPrompt + ' Java 25で実行するものとします。'],
  ['continue で処理を飛ばす', [
    'for (int i = 0; i < 5; i++) {',
    '    if (i < 3) {',
    '        continue;',
    '    }',
    '    System.out.println("LOOP");',
    '}'
  ], [noOutput, ...loopCounts(2, 3, 4), compileError, runtimeError], 1,
    'i が 0、1、2 のときは continue で表示を飛ばして更新式へ進みます。i が 3 と 4 のときにだけ LOOP が表示されます。'],
  ['break で while を抜ける', [
    'int i = 0;',
    'while (true) {',
    '    System.out.println("LOOP");',
    '    i++;',
    '    if (i >= 5) {',
    '        break;',
    '    }',
    '}'
  ], [infiniteLoop, ...loopCounts(5, 6), compileError, runtimeError], 1,
    '各反復で LOOP を表示してから i を増やします。5回目の表示の直後に i が 5 になり、break でループを抜けます。'],
  ['拡張 for の書き方', [
    'int[] array = {0, 2, 4, 6};',
    'for (［空欄］) {',
    '    System.out.println(e + " ");',
    '}'
  ], ['int e : array', 'int e ; array', 'array : int e', 'e : array'], 0,
    '拡張 for はコロンの左に要素を受け取る変数の宣言、右に配列を書きます。この例では int e : array で 0、2、4、6 を順に取り出します。', fillPrompt],
  ['文字列配列を拡張 for で表示する', [
    'String[] array = {"A", "B", "C"};',
    'for (String e : array) {',
    '    System.out.print(e + " ");',
    '}'
  ], [noOutput, ...displays('A', 'A B C'), compileError, runtimeError], 2,
    '拡張 for は配列の先頭から A、B、C を順に取り出します。print なので改行せず、各文字の後ろに空白が付きます。'],
  ['do-while の構文', [
    'int i = 0;',
    'do (i < 3) {',
    '    System.out.print(i + " ");',
    '    i++;',
    '} while;'
  ], numberChoices, 3,
    'do の直後にループ本体を書き、条件は末尾の while (i < 3); に書きます。問題のコードは構文に従っていないため、コンパイルエラーになります。'],
  ['do-while の条件判定のタイミング', [
    'int i = 0;',
    'do {',
    '    System.out.print("LOOP");',
    '    i++;',
    '} while (i > 3);'
  ], [noOutput, ...loopCounts(1, 3), compileError, runtimeError], 1,
    'do-while は先に本体を実行します。LOOP を1回表示して i が 1 になった後、i > 3 が false になるので終了します。'],
  ['二重 for の反復回数', [
    'for (int i = 0; i < 2; i++) {',
    '    for (int j = 0; j <= 2; j++) {',
    '        System.out.println("LOOP");',
    '    }',
    '}'
  ], [noOutput, ...loopCounts(6, 9, 12)], 1,
    '外側は i が 0、1 の2回です。外側の各反復で内側が j = 0、1、2 の3回動くので、LOOP が合計6回表示されます。'],
  ['内側の反復回数が変わる二重 for', [
    'for (int i = 0; i < 3; i++) {',
    '    for (int j = 0; j < i; j++) {',
    '        System.out.println("LOOP");',
    '    }',
    '}'
  ], [noOutput, ...loopCounts(1, 2, 3)], 3,
    '外側の i が 0、1、2 のとき、内側の条件 j < i を満たす回数はそれぞれ0回、1回、2回です。合計で3回表示されます。'],
  ['内側のカウンターが増えない二重 for', [
    'for (int i = 0; i < 2; i++) {',
    '    for (int j = 0; j < 2; j += i) {',
    '        System.out.println("LOOP");',
    '    }',
    '}'
  ], [infiniteLoop, ...loopCounts(1, 3, 4)], 0,
    '外側の最初の反復では i が 0 です。内側で j += i を実行しても j は 0 のままなので j < 2 は常に成立し、LOOP の表示が続きます。'],
  ['while と for で積を表示する', [
    'int i = 0;',
    'while (i < 2) {',
    '    i++;',
    '    for (int j = 0; j < 2; j++) {',
    '        System.out.print(i * j + " ");',
    '    }',
    '}'
  ], [noOutput, ...displays('0 1 2 4', '0 1 0 1', '0 1 0 2', '0 1 0 2 0 3')], 3,
    'i を先に増やすため、内側の for では i が 1、2 の順になります。j は毎回 0、1 なので、積は 0、1、0、2 の順に表示されます。'],
  ['内側のカウンターを引き継ぐループ', [
    'int j = 0;',
    'for (int i = 0; i < 2; i++) {',
    '    while (j <= i) {',
    '        System.out.println("LOOP");',
    '        j++;',
    '    }',
    '}'
  ], [noOutput, ...loopCounts(1, 2, 3)], 2,
    'j は外側の for より前に初期化されます。i が 0 のときは j が 0、i が 1 のときは j が 1 から始まるので、どちらも1回ずつ表示します。']
];

export const javaLoopsQuestions = questions.map(([title, lines, choices, correctIndex, answer, prompt = outputPrompt], index) => {
  const number = index + 1;
  const mainModifier = number === 9 ? 'static' : 'public static';
  const code = [
    `public class Ex4_${number} {`,
    `    ${mainModifier} void main(String[] args) {`,
    ...lines.map(line => '        ' + line),
    '    }',
    '}'
  ].join('\n');

  return {
    id: `${javaLoopsFolder.id}-${number}`,
    title: `4-${number}　${title}`,
    subject: 'Java',
    question: prompt + '\n\n```java\n' + code + '\n```',
    answer,
    multipleChoice: {choices: [...choices], correctIndices: [correctIndex]},
    origin: 'default'
  };
});
