export const swiftOptionalFolder = {id: 'default-swift-optional', name: '単元2 Optional'};

const output = '次のコードの出力はどれですか。';
const swiftCode = code => '\n\n```swift\n' + code + '\n```';
const roster = 'let scoreOf = ["電子太郎": 82, "電子花子": 55]';
const starter = `let scoreOf = ["電子太郎": 82, "山田一郎": 91]
let name = "山田一郎"`;

const questions = [
  {
    title: '辞書の検索と if let',
    question: output + swiftCode(roster + String.raw`
if let score = scoreOf["山田一郎"] {
    print("あり \(score)")
} else {
    print("なし")
}`),
    multipleChoice: {
      choices: ['あり 0', 'あり nil', 'エラー', 'なし'],
      correctIndices: [3]
    },
    answer: '辞書に「山田一郎」のキーがないため、scoreOf["山田一郎"] は nil になります。if let が値を取り出せないので else に進み、「なし」と表示します。'
  },
  {
    title: 'nil のときに既定値を使う',
    question: output + swiftCode(roster + `
let point = scoreOf["鈴木"] ?? 0
print(point)`),
    multipleChoice: {
      choices: ['エラー', 'nil', 'Optional(0)', '0'],
      correctIndices: [3]
    },
    answer: '「鈴木」のキーがないため検索結果は nil です。?? は左辺が nil のときに右辺の 0 を使います。point は Int 型で、0 と表示されます。'
  },
  {
    title: 'if let で取り出した値のスコープ',
    question: '次のコードは最後の行でコンパイルエラーになります。その理由として正しいものはどれですか。' + swiftCode(`let scoreOf = ["電子太郎": 82]
if let score = scoreOf["電子太郎"] {
    print(score)
}
print(score + 10)`),
    multipleChoice: {
      choices: [
        'scoreOf を let で宣言しているから',
        'score が Optional のままなので、そのままでは足せないから',
        'エラーにならない。92 と表示される',
        'score は if let の波括弧の中だけで使える名前だから'
      ],
      correctIndices: [3]
    },
    answer: 'if let で取り出した score は、条件が成立したブロック内で使える Int 型の定数です。最後の行はそのブロックの外にあり、score を参照できません。'
  },
  {
    title: 'if let で名簿の検索結果を表示',
    question: '次のコードの続きを書いてください（5行くらい）。名簿 scoreOf に name の人がいれば「山田一郎は 91 点です」の形で表示し、いなければ「山田一郎は名簿にありません」の形で表示してください。if let を使います。'
      + swiftCode(starter + '\n// ここから書く')
      + '\n\n自己採点では、スペルの間違い、インデントの崩れ、閉じ括弧の数は気にしなくてかまいません。',
    answer: '解答例' + swiftCode(starter + String.raw`
if let score = scoreOf[name] {
    print("\(name)は \(score) 点です")
} else {
    print("\(name)は名簿にありません")
}`) + '\n\n辞書に name のキーがあれば、取り出した点数を表示します。キーがなければ else に進み、名簿に登録されていないことを表示します。',
    responseFormat: 'code'
  }
];

export const swiftOptionalQuestions = questions.map((item, index) => ({
  ...item,
  id: `${swiftOptionalFolder.id}-${index + 1}`,
  title: `問${index + 1}　${item.title}`,
  subject: 'Swift',
  origin: 'default'
}));
