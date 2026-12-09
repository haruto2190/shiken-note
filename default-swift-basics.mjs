export const swiftBasicsFolder = {id: 'default-swift-basics', name: '単元1 型と制御構文など'};

const output = '次のコードの出力はどれですか。';
const swiftCode = code => '\n\n```swift\n' + code + '\n```';
const starter = `let names = ["電子太郎", "電子花子", "山田一郎", "佐藤みなみ", "グエン・アン"]
let scores = [82, 55, 91, 60, 72]
var passers: [String] = []`;

const questions = [
  {
    title: 'sorted() と元の配列',
    question: output + swiftCode(`let scores = [82, 55, 91]
let ranking = scores.sorted()
print(scores)`),
    multipleChoice: {
      choices: ['[82, 55, 91]', 'エラー', '[55, 82, 91]', '[91, 82, 55]'],
      correctIndices: [0]
    },
    answer: 'sorted() は並べ替えた新しい配列を返します。ranking には [55, 82, 91] が入り、print(scores) は元の順番の [82, 55, 91] を表示します。'
  },
  {
    title: 'continue と break',
    question: output + swiftCode(`let scores = [82, 55, 91, 60, 72]
var counted = 0
for score in scores {
    if score == 60 { continue }
    if score > 90 { break }
    counted += 1
}
print(counted)`),
    multipleChoice: {
      choices: ['4', '2', '3', '5'],
      correctIndices: [1]
    },
    answer: '82 と 55 を数えたあと、91 で break が実行されてループが終了します。60 と 72 には到達しないので、counted は 2 です。'
  },
  {
    title: 'Int と Double の加算',
    question: '次のコードは最後の行でコンパイルエラーになります。その理由として正しいものはどれですか。' + swiftCode(`var total = 0
let scores = [82, 55, 91]
for score in scores {
    total += score
}
let average = total / scores.count
let target = 75.5
print(average + target)`),
    multipleChoice: {
      choices: [
        'scores を let で宣言しているから',
        'average は Int、target は Double で、Swift には暗黙の型変換が無いから',
        'print は引数を1つしか受け取れないから',
        'average を let で宣言しているから'
      ],
      correctIndices: [1]
    },
    answer: 'total と scores.count が Int なので、整数除算で求めた average も Int です。target は Double で、この加算で Swift は Int を自動変換しません。小数部分も含めた平均が必要なら、除算の前に Double(total) / Double(scores.count) とします。'
  },
  {
    title: '点数が60点以上の人を配列に集める',
    question: '次のコードの続きを書いてください（5行くらい）。names と scores は同じ並びで用意されています。60点以上だった人の名前だけを、names の並び順のまま passers に集めてください。'
      + swiftCode(starter + '\n// ここから書く')
      + '\n\n自己採点では、スペルの間違い、インデントの崩れ、閉じ括弧の数は気にしなくてかまいません。',
    answer: '解答例' + swiftCode(starter + `

for index in names.indices {
    if scores[index] >= 60 {
        passers.append(names[index])
    }
}`) + '\n\n同じ添字の点数と名前を対応させ、60点ちょうどの人も含めて順に追加します。passers は ["電子太郎", "山田一郎", "佐藤みなみ", "グエン・アン"] になります。',
    responseFormat: 'code'
  }
];

export const swiftBasicsQuestions = questions.map((item, index) => ({
  ...item,
  id: `${swiftBasicsFolder.id}-${index + 1}`,
  title: `問${index + 1}　${item.title}`,
  subject: 'Swift',
  origin: 'default'
}));
