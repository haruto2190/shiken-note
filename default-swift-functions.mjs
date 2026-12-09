export const swiftFunctionsFolder = {id: 'default-swift-functions', name: '単元3 関数'};

const output = '次のコードの出力はどれですか。';
const swiftCode = code => '\n\n```swift\n' + code + '\n```';

const questions = [
  {
    title: 'return と関数の終了',
    question: output + swiftCode(`func message(score: Int) -> String {
    if score >= 90 {
        return "すばらしい"
    }
    if score >= 60 {
        return "合格"
    }
    return "再テスト"
}
print(message(score: 95))`),
    multipleChoice: {
      choices: ['すばらしい → 合格（2行）', 'すばらしい', '合格', 'すばらしい → 合格 → 再テスト（3行）'],
      correctIndices: [1]
    },
    answer: '95 は最初の条件 score >= 90 を満たします。return で関数を終了して「すばらしい」を返し、print がその1行を表示します。'
  },
  {
    title: '関数の呼び出しと出力順',
    question: output + swiftCode(`func showLine() {
    print("-----")
}
print("開始")
showLine()
showLine()`),
    multipleChoice: {
      choices: ['開始 → -----（2行）', '----- → 開始 → ----- → -----（4行）', '開始（1行だけ）', '開始 → ----- → -----（3行）'],
      correctIndices: [3]
    },
    answer: '最初に「開始」が表示されます。showLine() は呼び出すたびに「-----」を1行出力するので、2回の呼び出しで合計3行になります。'
  },
  {
    title: '呼び出し時の引数ラベル',
    question: '次のコードは最後の行でコンパイルエラーになります。その理由として正しいものはどれですか。' + swiftCode(String.raw`func printScore(name: String, score: Int) {
    print("\(name)は \(score) 点です")
}
printScore("電子太郎", 82)`),
    multipleChoice: {
      choices: [
        '呼ぶときに name: と score: を書いていないから',
        '関数の中に return が無いから',
        '関数に -> が無いから',
        'エラーにならない。「電子太郎は 82 点です」と表示される'
      ],
      correctIndices: [0]
    },
    answer: 'この宣言では name と score が呼び出し時の引数ラベルになります。正しい呼び出しは printScore(name: "電子太郎", score: 82) です。'
  },
  {
    title: '点数から評価を返す関数',
    question: '点数を受け取って、80点以上なら「優」、そうでなければ「可」を返す関数を書いてください（6行くらい）。関数名は grade、引数のラベルは score です。\n\n次の1行で呼ぶと「優」と表示されます。'
      + swiftCode('print(grade(score: 85))')
      + '\n\n自己採点では、スペルの間違い、インデントの崩れ、閉じ括弧の数は気にしなくてかまいません。',
    answer: '解答例' + swiftCode(`func grade(score: Int) -> String {
    if score >= 80 {
        return "優"
    }
    return "可"
}`) + '\n\n80点も「優」です。79点以下の場合は「可」を返します。',
    responseFormat: 'code'
  }
];

export const swiftFunctionsQuestions = questions.map((item, index) => ({
  ...item,
  id: `${swiftFunctionsFolder.id}-${index + 1}`,
  title: `問${index + 1}　${item.title}`,
  subject: 'Swift',
  origin: 'default'
}));
