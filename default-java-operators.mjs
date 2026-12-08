export const javaOperatorsFolder = {id: 'default-java-operators', name: '第３章 演算子と分岐'};

const prompt = '次のプログラムをコンパイル、実行したときの結果として、正しいものを選びなさい。';
const compileError = 'コンパイルエラーが発生する';
const runtimeError = '実行時に例外がスローされる';
const noOutput = '何も表示されない';
const letters = (...values) => values.map(value => `「${value}」と表示される`);
const questions = [
  ['整数同士の除算', ['System.out.println(5 / 2);'],
    ['2.5', '2'], 1, '5 と 2 はどちらも int 型です。整数同士の除算では小数部分が切り捨てられ、2 が表示されます。'],
  ['整数と浮動小数点数の乗算', ['System.out.println(2 * 3.0);'],
    ['6', '6.0'], 1, '3.0 は double 型なので、計算の前に 2 も double 型に変換されます。結果は double 型の 6.0 です。'],
  ['余りを求める演算子', ['System.out.println(10 % 3);'],
    ['1', '3'], 0, '% は割り算の余りを求めます。10 を 3 で割ると商は 3、余りは 1 です。'],
  ['複合代入演算子', ['int i = 2;', 'i *= 3;', 'System.out.println(i);'],
    ['2', '6'], 1, 'i *= 3 は i に 3 を掛け、その結果を i に代入します。2 × 3 で 6 が表示されます。'],
  ['デクリメント演算子', ['int i = 1;', 'i--;', 'System.out.println(i);'],
    ['1', '0'], 1, 'i-- は i の値を 1 減らします。この文の次に i を表示するので、0 が表示されます。'],
  ['文字列の連結', ['System.out.println(10 + "5");'],
    ['105', '15'], 0, '"5" は文字列なので、+ は文字列の連結になります。10 が文字列に変換され、105 が表示されます。'],
  ['演算子の優先順位', ['System.out.println(2 * 3 + 4 / 2);'],
    ['5', '7', '8'], 2, '* と / は + より優先されます。2 × 3 と 4 ÷ 2 を先に計算し、6 + 2 で 8 になります。'],
  ['負の結果になる整数除算', ['System.out.println((7 + 2) * 2 / (2 - 6));'],
    ['3', '-4', '-4.5'], 1, '括弧を先に計算すると 9 × 2 ÷ (-4) です。Java の整数除算は 0 に向かって丸めるため、結果は -4 になります。'],
  ['加算と文字列連結の順序', ['System.out.println(5 + 10 + "5");'],
    ['155', '20', '5105'], 0, '+ は左から順に評価されます。まず整数の 5 + 10 が 15 になり、その後に文字列 "5" をつなぐので 155 が表示されます。'],
  ['前置インクリメントと後置デクリメント', ['int a = 2;', 'int b = 5;', 'System.out.println(++a + b--);'],
    ['6', '7', '8'], 2, '++a は加算後の 3 を式に渡します。b-- は減算前の 5 を式に渡すため、3 + 5 で 8 が表示されます。'],
  ['if の条件式と代入', ['int a = 0;', 'if (a = 0)', '    System.out.println("A");'],
    [], 2, 'a = 0 は代入式で、式の型は int です。Java の if には真偽値が必要なため、コンパイルエラーになります。等しいか比較する場合は a == 0 と書きます。',
    [...letters('A'), noOutput, compileError, runtimeError]],
  ['波括弧を省略した if', ['if (false)', '    System.out.println("A");', '    System.out.println("B");', '    System.out.println("C");'],
    [], 1, '波括弧がないので、if の対象は直後の println("A") だけです。B と C は条件に関係なく、println により別々の行に表示されます。',
    [noOutput, ...letters('BC', 'ABC'), compileError, runtimeError]],
  ['if と else の分岐', ['int a = 0;', 'if (a == 1) {', '    System.out.print("A");', '} else {', '    System.out.print("B");', '}', 'System.out.println("C");'],
    [], 1, 'a == 1 は false なので else で B を改行せずに表示します。分岐の外で C と改行を出力するため、BC が1行に並びます。',
    [...letters('AC', 'BC', 'C'), compileError, runtimeError]],
  ['文字列リテラルの参照比較', ['String str1 = "sample";', 'String str2 = "sample";', 'if (str1 == str2) {', '    System.out.print("same");', '} else {', '    System.out.print("different");', '}'],
    [], 0, '同じ文字列リテラル "sample" は同じ String インスタンスを参照します。この例の == は true なので same が表示されます。文字列の内容を比較する場合は equals を使います。',
    [...letters('same', 'different'), noOutput, compileError]],
  ['else if で条件を順に判定', ['int a = 80;', 'if (a < 50) {', '    System.out.print("A");', '} else if (a < 70) {', '    System.out.print("B");', '} else {', '    System.out.print("C");', '}'],
    [], 2, '80 は 50 未満でも 70 未満でもないので、最後の else に入り、C が表示されます。',
    [...letters('A', 'B', 'C'), compileError, runtimeError]],
  ['論理積と論理和で分岐', ['int a = 80;', 'int b = 60;', 'if (a >= 80 && b >= 80) {', '    System.out.print("A");', '} else if (a >= 80 || b >= 80) {', '    System.out.print("B");', '} else {', '    System.out.print("C");', '}'],
    [], 1, '両方が 80 以上という最初の条件は false です。次の条件はどちらか一方が 80 以上なら成立し、a が 80 なので B が表示されます。',
    [...letters('A', 'B', 'C'), compileError, runtimeError]],
  ['論理和の短絡評価', ['int a = 0;', 'int b = 0;', 'if (++a > 0 || ++b > 0) {', '    System.out.print("a=" + a);', '    System.out.print(",b=" + b);', '}'],
    [], 3, '左辺の ++a > 0 が true になるので、|| の右辺は評価されません。a は 1 になり、b は 0 のままです。',
    [noOutput, ...letters('a=0,b=0', 'a=1,b=1', 'a=1,b=0', 'a=0,b=1')]],
  ['switch の case ラベル', ['int a = 1;', 'switch (a) {', '    // insert code here', '        System.out.println("A");', '        break;', '    // insert code here', '        System.out.println("B");', '        break;', '}'],
    [], 3, 'switch で値に対応するラベルは case 値: と書きます。a が 1 なので case 1 の A を表示し、break で switch を抜けます。',
    ['5行目 when 1:　8行目 when 2:', '5行目 else 1:　8行目 else 2:', '5行目 while 1:　8行目 while 2:', '5行目 case 1:　8行目 case 2:'],
    '次のプログラムの5行目と8行目に挿入するコードとして、正しいものを選びなさい。'],
  ['switch と double 型', ['double b = 1.5;', 'switch (b) {', '    case 1.0:', '        System.out.println("A");', '        break;', '    case 1.5:', '        System.out.println("B");', '        break;', '    case 2.0:', '        System.out.println("C");', '        break;', '}'],
    [], 3, 'プレビュー機能を使わない通常の Java では、double 型の値をこの switch 文の判定に使えません。そのためコンパイルエラーです。',
    [...letters('A', 'B', 'C'), compileError, runtimeError]],
  ['一致する case がないとき', ["char c = 'e';", 'switch (c) {', "    case 'a':", '        System.out.println("A");', "    case 'b':", '        System.out.println("B");', '    // insert code here', '        System.out.println("Z");', '}'],
    [], 2, "c は 'e' なので、どの case にも一致しません。default: を挿入すると、一致しない場合の処理として Z が表示されます。",
    ['end:', 'finally:', 'default:', 'exit:'],
    '次のプログラムを実行したときに「Z」が表示されるように、// insert code here に挿入するコードを選びなさい。'],
  ['break までのフォールスルー', ['int a = 1;', 'switch (a) {', '    case 1:', '        System.out.print("A");', '    case 2:', '        System.out.print("B");', '        break;', '    case 3:', '        System.out.print("C");', '        break;', '}'],
    [], 2, 'case 1 で A を表示した後、break がないので case 2 に進んで B を表示します。そこで break するため、結果は AB です。',
    [...letters('BC', 'B', 'AB'), compileError, runtimeError]],
  ['文字列を使った switch', ['String name = "cd";', 'switch (name) {', '    case "book":', '        System.out.print("本");', '        break;', '    case "game":', '        System.out.print("ゲーム");', '        break;', '    default:', '        System.out.print("その他");', '}'],
    [], 2, '文字列 "cd" は "book" とも "game" とも一致しないため、default が実行されて「その他」と表示されます。',
    [...letters('本', 'ゲーム', 'その他'), compileError, runtimeError]],
  ['default までのフォールスルー', ['int a = 1;', 'switch (a) {', '    case 1:', '        System.out.print("A");', '    case 2:', '        System.out.print("B");', '    default:', '        System.out.print("C");', '}'],
    [], 0, 'case 1 から実行が始まり、途中に break がないので case 2 と default の処理まで続きます。結果は ABC です。',
    [...letters('ABC', 'AB', 'A'), compileError, runtimeError]]
];

export const javaOperatorsQuestions = questions.map(([title, lines, outputs, correctIndex, answer, choices, questionPrompt = prompt], index) => {
  const number = index + 1;
  const code = [
    `public class Ex3_${number} {`,
    '    public static void main(String[] args) {',
    ...lines.map(line => '        ' + line),
    '    }',
    '}'
  ].join('\n');
  return {
    id: `${javaOperatorsFolder.id}-${number}`,
    title: `3-${number}　${title}`,
    subject: 'Java',
    question: questionPrompt + '\n\n```java\n' + code + '\n```',
    answer,
    multipleChoice: {
      choices: choices ?? [...outputs.map(output => output + 'が表示される'), compileError, runtimeError],
      correctIndices: [correctIndex]
    },
    origin: 'default'
  };
});
