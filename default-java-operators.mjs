export const javaOperatorsFolder = {id: 'default-java-operators', name: '第３章 演算子と分岐'};

const prompt = '次のプログラムをコンパイル、実行したときの結果として、正しいものを選びなさい。';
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
    ['3', '-4', '-4.5'], 1, '括弧を先に計算すると 9 × 2 ÷ (-4) です。Java の整数除算は 0 に向かって丸めるため、結果は -4 になります。']
];

export const javaOperatorsQuestions = questions.map(([title, lines, outputs, correctIndex, answer], index) => {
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
    question: prompt + '\n\n```java\n' + code + '\n```',
    answer,
    multipleChoice: {
      choices: [...outputs.map(output => output + 'が表示される'), 'コンパイルエラーが発生する', '実行時に例外がスローされる'],
      correctIndices: [correctIndex]
    },
    origin: 'default'
  };
});
