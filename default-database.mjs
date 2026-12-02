export const defaultDatabase = [
  {
    title: '問1 · 表の列と型を確認する',
    question: 'MySQL で、emp 表にどんな列があるか（列の定義・型）を確認するコマンドはどれ？',
    multipleChoice: {
      choices: ['DESC emp;', 'SHOW emp;', 'SELECT def emp;', 'LIST emp;'],
      correctIndex: 0
    },
    answer: 'DESC は DESCRIBE の短い形です。DESC emp; を実行すると、emp 表の列名やデータ型、NULL を許すかどうかなどが分かります。MySQL では SHOW COLUMNS FROM emp; でも列の情報を確認できます。'
  },
  {
    title: '問2 · SQLの構文エラー',
    question: '次のうち、MySQL で構文エラー（ERROR 1064）になる SQL はどれ？',
    multipleChoice: {
      choices: [
        'SELECT * FROM emp;',
        'SELECT sal, ename FROM emp;',
        'SELECT ename, sal FORM emp;',
        'SELECT ename FROM emp;'
      ],
      correctIndex: 2
    },
    answer: '表を指定するキーワードは FROM です。3つ目の選択肢は FORM と書いているため、構文エラーになります。SELECT sal, ename FROM emp; は、給与と名前の列をその順に表示する正しい書き方です。'
  },
  {
    title: '問3 · NULLの行だけを選ぶ',
    question: 'comm が NULL の行だけを取り出す条件はどれ？',
    multipleChoice: {
      choices: ['WHERE comm = NULL', 'WHERE comm IS NULL', 'WHERE comm == NULL', "WHERE comm = ''"],
      correctIndex: 1
    },
    answer: 'NULL は値が入っていないことを表します。NULL かどうかは IS NULL で調べます。comm = NULL の結果は「不明」になり、WHERE で必要な真（TRUE）にはなりません。'
  },
  {
    title: '問4 · 入社日で絞り込む',
    question: '入社日 hiredate が「1982年1月1日以降」の行を正しく絞れる条件はどれ？',
    multipleChoice: {
      choices: [
        'WHERE hiredate >= 1982-01-01',
        'WHERE hiredate >= 82-01-01',
        "WHERE hiredate LIKE '1982'",
        "WHERE hiredate >= '1982-01-01'"
      ],
      correctIndex: 3
    },
    answer: '「以降」には指定日も含むので >= を使います。日付は「年-月-日」をシングルクォートで囲みます。囲まない 1982-01-01 は、MySQL では 1982 − 1 − 1 という引き算として解釈されます。'
  },
  {
    title: '問5 · BETWEENの範囲',
    question: 'WHERE sal BETWEEN 1000 AND 1999 と同じ意味になる条件はどれ？',
    multipleChoice: {
      choices: [
        'sal >= 1000 AND sal <= 1999',
        'sal > 1000 AND sal < 1999',
        'sal >= 1000 OR sal <= 1999',
        'sal = 1000 AND sal <= 1999'
      ],
      correctIndex: 0
    },
    answer: 'BETWEEN は下限と上限を両方含みます。1000 と 1999 も対象になるので、1000 以上（>=）と 1999 以下（<=）を AND で結びます。'
  },
  {
    title: '問6 · INで複数の候補を指定する',
    question: "job が 'CLERK' か 'MANAGER' の行を、IN 演算子で選ぶにはどれ？",
    multipleChoice: {
      choices: [
        "WHERE job IN ('CLERK' OR 'MANAGER')",
        "WHERE job = ('CLERK','MANAGER')",
        "WHERE job IN ('CLERK','MANAGER')",
        "WHERE job IN 'CLERK','MANAGER'"
      ],
      correctIndex: 2
    },
    answer: "IN のあとにかっこを書き、候補をコンマで区切ります。job IN ('CLERK','MANAGER') は job の値が候補のどちらかと一致するときに成り立ちます。"
  },
  {
    title: '問7 · LIKEで先頭の文字を指定する',
    question: 'ename が「S で始まる」を LIKE で表すとどれ？',
    multipleChoice: {
      choices: ["WHERE ename LIKE 'S_'", "WHERE ename LIKE 'S%'", "WHERE ename LIKE '%S'", "WHERE ename LIKE 'S*'"],
      correctIndex: 1
    },
    answer: "LIKE の % は任意の文字が0文字以上続くことを表します。'S%' は先頭が S の文字列です。'S_' の _ は任意のちょうど1文字を表すので、2文字の名前だけに当てはまります。"
  },
  {
    title: '問8 · DISTINCTで重複を除く',
    question: 'emp 表の job 列を、同じ値を重複させずに表示する SQL はどれ？',
    multipleChoice: {
      choices: [
        'SELECT UNIQUE job FROM emp;',
        'SELECT job DISTINCT FROM emp;',
        'SELECT DISTINCT(job) ALL FROM emp;',
        'SELECT DISTINCT job FROM emp;'
      ],
      correctIndex: 3
    },
    answer: 'DISTINCT は SELECT の直後に書きます。SELECT DISTINCT job FROM emp; は結果の重複を除くので、CLERK の社員が何人いても、結果には CLERK が1行だけ出ます。'
  },
  {
    title: '問9 · ORDER BYを書く位置',
    question: 'LIMIT などを使わない基本の SELECT 文で、ORDER BY 句を書く位置はどれ？',
    multipleChoice: {
      choices: ['SELECT 文のいちばん最後', 'FROM の前', 'WHERE の前', 'SELECT の直後'],
      correctIndex: 0
    },
    answer: '基本の書き順は SELECT → FROM → WHERE → ORDER BY です。並べ替えの ORDER BY は WHERE より後に書きます。MySQL で LIMIT を指定する場合は、ORDER BY のさらに後ろに書きます。'
  },
  {
    title: '問10 · 給与が高い順の上位5件',
    question: '給与 sal の高い順に上位5件を取り出すには、SQL の末尾をどう書く？',
    multipleChoice: {
      choices: [
        '... ORDER BY sal LIMIT 5',
        '... LIMIT 5 ORDER BY sal DESC',
        '... ORDER BY sal DESC LIMIT 5',
        '... ORDER BY sal ASC LIMIT 5'
      ],
      correctIndex: 2
    },
    answer: 'ORDER BY sal DESC で給与が高い順に並べ、その後の LIMIT 5 で先頭から最大5件を取り出します。ASC と、昇順・降順を指定しない場合は、給与が低い順になります。'
  },
  {
    title: '問11 · NULLを足すとどうなるか',
    question: 'SELECT sal + comm で、comm が NULL の行の結果はどうなる？',
    multipleChoice: {
      choices: ['sal の値のまま', 'NULL', '0', 'エラーになる'],
      correctIndex: 1
    },
    answer: '足し算の片方が NULL なら、結果も NULL になります。たとえば 1200 + NULL は NULL です。comm が NULL のときだけ0に置き換えて足すなら、sal + COALESCE(comm, 0) と書きます。'
  },
  {
    title: '問12 · SUBSTRで文字を切り出す',
    question: "SUBSTR('Oracle Taro', 3, 6) の結果はどれ？（先頭を1文字目として数える）",
    multipleChoice: {
      choices: ["'racle '", "'cle Ta'", "'acle Ta'", "'acle T'"],
      correctIndex: 3
    },
    answer: "3文字目の a から6文字を取り出します。順番に a、c、l、e、空白、T です。空白も1文字として数えるので、結果は 'acle T' です。"
  },
  {
    title: '問13 · REPLACEで文字を置き換える',
    question: "REPLACE('ALLEN', 'A', 'U') の結果はどれ？",
    multipleChoice: {
      choices: ["'ULLEN'", "'ALLEN'", "'ULLUN'", "'ALLUN'"],
      correctIndex: 0
    },
    answer: "REPLACE(元の文字列, 探す文字, 置き換える文字) の順です。'ALLEN' の中の A をすべて U に変えます。A は先頭の1文字だけなので、結果は 'ULLEN' です。"
  }
];

export const defaultDatabaseFunctions = [
  {
    title: '問14 · 数値関数 ROUND',
    question: 'MySQL で SELECT ROUND(123.456, 2); を実行した結果はどれ？',
    multipleChoice: {
      choices: ['123.45', '123.46', '123.5', '120'],
      correctIndex: 1
    },
    answer: 'ROUND(数値, 2) は小数第2位まで残す四捨五入です。小数第3位の 6 を見て、その手前の 5 を 1 つ上げるので 123.46 になります。'
  },
  {
    title: '問15 · 数値関数 TRUNCATE',
    question: 'MySQL で SELECT TRUNCATE(-12.987, 1); を実行した結果はどれ？',
    multipleChoice: {
      choices: ['-13.0', '-12.99', '-12.98', '-12.9'],
      correctIndex: 3
    },
    answer: 'TRUNCATE(数値, 1) は小数第1位まで残し、それより後ろの数字を切り捨てます。負の数でも残す位置は同じです。-12.987 の小数第2位以降を取り除くと -12.9 になります。'
  },
  {
    title: '問16 · 数値関数 FLOOR と CEIL',
    question: 'MySQL で SELECT FLOOR(-3.2), CEIL(-3.2); を実行すると、左と右の列に何が表示される？',
    multipleChoice: {
      choices: ['-4 と -3', '-3 と -4', '-3 と -3', '-4 と -4'],
      correctIndex: 0
    },
    answer: '-3.2 は数直線で -4 と -3 の間にあります。FLOOR は「元の数以下で最大の整数」なので -4、CEIL は「元の数以上で最小の整数」なので -3 です。'
  },
  {
    title: '問17 · 数値関数 MOD',
    question: 'MySQL で SELECT MOD(17, 5); を実行した結果はどれ？',
    multipleChoice: {
      choices: ['3', '3.4', '2', '12'],
      correctIndex: 2
    },
    answer: 'MOD は割り算の余りを求める関数です。17 を 5 で割ると商は 3。17 = 5 × 3 + 2 なので、余りは 2 です。'
  },
  {
    title: '問18 · 数値関数 ABS',
    question: 'MySQL で SELECT ABS(-12); を実行した結果はどれ？',
    multipleChoice: {
      choices: ['12', '-12', '0', '144'],
      correctIndex: 0
    },
    answer: 'ABS は数値の絶対値、つまり 0 からの距離を返します。-12 は 0 から 12 離れているので、結果は 12 です。'
  },
  {
    title: '問19 · 日付関数 MONTH',
    question: "MySQL で SELECT MONTH('1982-07-15'); を実行した結果はどれ？",
    multipleChoice: {
      choices: ['1982', '15', "'1982-07'", '7'],
      correctIndex: 3
    },
    answer: 'MONTH は日付から月の部分を整数で取り出します。1982-07-15 は 1982年7月15日なので、結果は 7 です。年を取り出す関数は YEAR、日を取り出す関数は DAY です。'
  },
  {
    title: '問20 · 日付関数 DATE_ADD',
    question: "MySQL で SELECT DATE_ADD('2024-02-28', INTERVAL 2 DAY); を実行した結果はどれ？",
    multipleChoice: {
      choices: ["'2024-02-29'", "'2024-03-01'", "'2024-03-02'", "'2024-02-26'"],
      correctIndex: 1
    },
    answer: 'DATE_ADD は日付を指定した分だけ進めます。2024年はうるう年なので、2月28日の1日後は2月29日、その翌日は3月1日です。'
  },
  {
    title: '問21 · 日付関数 DATE_SUB',
    question: "MySQL で SELECT DATE_SUB('2024-03-01', INTERVAL 1 DAY); を実行した結果はどれ？",
    multipleChoice: {
      choices: ["'2024-03-02'", "'2024-02-28'", "'2024-02-29'", "'2024-03-01'"],
      correctIndex: 2
    },
    answer: 'DATE_SUB は日付を指定した分だけ戻します。2024年の2月は29日まであるので、3月1日の1日前は2月29日です。'
  },
  {
    title: '問22 · 日付関数 DATEDIFF',
    question: "MySQL で SELECT DATEDIFF('2024-03-10', '2024-03-07'); を実行した結果はどれ？",
    multipleChoice: {
      choices: ['3', '-3', '4', '2'],
      correctIndex: 0
    },
    answer: 'DATEDIFF は「第1引数の日付 − 第2引数の日付」を日数で返します。3月7日から3月10日までは3日差です。引数を逆にすると -3 になります。'
  },
  {
    title: '問23 · 日付関数 DATE_FORMAT',
    question: "MySQL で SELECT DATE_FORMAT('2024-07-05', '%Y/%m/%d'); を実行した結果はどれ？",
    multipleChoice: {
      choices: ["'24/7/5'", "'05/07/2024'", "'2024-07-05'", "'2024/07/05'"],
      correctIndex: 3
    },
    answer: 'DATE_FORMAT は日付を指定した表示形式の文字列にします。%Y は西暦4桁、%m は月2桁、%d は日2桁です。区切りには書いたとおり / が入り、2024/07/05 になります。'
  }
];
