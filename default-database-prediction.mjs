export const defaultDatabasePrediction = [
  {
    title: "問01 · dept表の列名やデータ型を確認するコマンドは？",
    subject: "SELECT・WHERE・ORDER BY",
    question: "dept表の列名やデータ型を確認するコマンドは？",
    multipleChoice: {
      choices: [
        "SELECT dept;",
        "DESC dept;",
        "SHOW dept;",
        "LIST dept;"
      ],
      correctIndex: 1
    },
    answer: "DESC は表の定義を確認する。"
  },
  {
    title: "問02 · emp表からenameとjobの2列だけを取り出すSQLは？",
    subject: "SELECT・WHERE・ORDER BY",
    question: "emp表からenameとjobの2列だけを取り出すSQLは？",
    multipleChoice: {
      choices: [
        "SELECT ename, job FROM emp;",
        "SELECT * ename, job FROM emp;",
        "SELECT ename AND job FROM emp;",
        "SELECT ename, job WHERE emp;"
      ],
      correctIndex: 0
    },
    answer: "SELECT に列名、FROM に表名を書く。"
  },
  {
    title: "問03 · emp表でsalが2500以上の行を抽出する条件は？",
    subject: "SELECT・WHERE・ORDER BY",
    question: "emp表でsalが2500以上の行を抽出する条件は？",
    multipleChoice: {
      choices: [
        "WHERE sal > 2500",
        "WHERE sal <= 2500",
        "WHERE sal >= 2500",
        "WHERE sal = 2500"
      ],
      correctIndex: 2
    },
    answer: "以上は >= を使う。"
  },
  {
    title: "問04 · commに値が入っている従業員だけを表示する条件は？",
    subject: "SELECT・WHERE・ORDER BY",
    question: "commに値が入っている従業員だけを表示する条件は？",
    multipleChoice: {
      choices: [
        "WHERE comm <> NULL",
        "WHERE comm IS NOT NULL",
        "WHERE comm = 0",
        "WHERE comm NOT NULL"
      ],
      correctIndex: 1
    },
    answer: "NULL判定には IS NOT NULL を使う。"
  },
  {
    title: "問05 · enameが'A'で終わる行を検索するLIKE条件は？",
    subject: "SELECT・WHERE・ORDER BY",
    question: "enameが'A'で終わる行を検索するLIKE条件は？",
    multipleChoice: {
      choices: [
        "WHERE ename LIKE 'A%'",
        "WHERE ename LIKE '%A'",
        "WHERE ename LIKE '_A%'",
        "WHERE ename LIKE 'A*'"
      ],
      correctIndex: 1
    },
    answer: "% は任意の0文字以上。前に置けば末尾がAの文字列。"
  },
  {
    title: "問06 · jobが'CLERK'または'ANALYST'の行を抽出するSQLは？",
    subject: "SELECT・WHERE・ORDER BY",
    question: "jobが'CLERK'または'ANALYST'の行を抽出するSQLは？",
    multipleChoice: {
      choices: [
        "WHERE job IN ('CLERK', 'ANALYST')",
        "WHERE job IN ('CLERK' AND 'ANALYST')",
        "WHERE job = ('CLERK', 'ANALYST')",
        "WHERE job BETWEEN 'CLERK' OR 'ANALYST'"
      ],
      correctIndex: 0
    },
    answer: "IN の候補はカンマで区切る。"
  },
  {
    title: "問07 · salが1500以上3000以下の行を抽出する条件は？",
    subject: "SELECT・WHERE・ORDER BY",
    question: "salが1500以上3000以下の行を抽出する条件は？",
    multipleChoice: {
      choices: [
        "WHERE sal > 1500 AND sal < 3000",
        "WHERE sal BETWEEN 1500 AND 3000",
        "WHERE sal >= 1500 OR sal <= 3000",
        "WHERE sal IN (1500, 3000)"
      ],
      correctIndex: 1
    },
    answer: "BETWEEN は両端の値を含む。"
  },
  {
    title: "問08 · salの高い順に並べ、6位〜8位の3行を表示する末尾の句は？",
    subject: "SELECT・WHERE・ORDER BY",
    question: "salの高い順に並べ、6位〜8位の3行を表示する末尾の句は？",
    multipleChoice: {
      choices: [
        "ORDER BY sal ASC LIMIT 3 OFFSET 5",
        "ORDER BY sal DESC LIMIT 6 OFFSET 3",
        "ORDER BY sal DESC LIMIT 3 OFFSET 5",
        "LIMIT 3 OFFSET 5 ORDER BY sal DESC"
      ],
      correctIndex: 2
    },
    answer: "DESCで降順、OFFSET 5で先頭5件を飛ばしLIMIT 3。"
  },
  {
    title: "問09 · LOWER('DataBASE')の結果は？",
    subject: "文字関数",
    question: "LOWER('DataBASE')の結果は？",
    multipleChoice: {
      choices: [
        "database",
        "DATABASE",
        "DataBASE",
        "dataBASE"
      ],
      correctIndex: 0
    },
    answer: "LOWER はすべて小文字にする。"
  },
  {
    title: "問10 · UPPER('Sql Test')の結果は？",
    subject: "文字関数",
    question: "UPPER('Sql Test')の結果は？",
    multipleChoice: {
      choices: [
        "Sql test",
        "SQL TEST",
        "sql test",
        "SQL Test"
      ],
      correctIndex: 1
    },
    answer: "UPPER は英字をすべて大文字にする。"
  },
  {
    title: "問11 · CONCAT('SQL', '-', '2026')の結果は？",
    subject: "文字関数",
    question: "CONCAT('SQL', '-', '2026')の結果は？",
    multipleChoice: {
      choices: [
        "SQL2026",
        "SQL-2026",
        "SQL - 2026",
        "SQL,2026"
      ],
      correctIndex: 1
    },
    answer: "CONCAT は指定した文字列を順に連結する。"
  },
  {
    title: "問12 · LPAD('DOG', 6, '0')の結果は？",
    subject: "文字関数",
    question: "LPAD('DOG', 6, '0')の結果は？",
    multipleChoice: {
      choices: [
        "DOG000",
        "000DOG",
        "00DOG0",
        "DOG00"
      ],
      correctIndex: 1
    },
    answer: "LPAD は左側を埋め、全体を6文字にする。"
  },
  {
    title: "問13 · RPAD('AB', 5, '-')の結果は？",
    subject: "文字関数",
    question: "RPAD('AB', 5, '-')の結果は？",
    multipleChoice: {
      choices: [
        "---AB",
        "AB---",
        "--AB-",
        "AB--"
      ],
      correctIndex: 1
    },
    answer: "RPAD は右側を埋める。"
  },
  {
    title: "問14 · REPLACE('BANANA', 'A', 'O')の結果は？",
    subject: "文字関数",
    question: "REPLACE('BANANA', 'A', 'O')の結果は？",
    multipleChoice: {
      choices: [
        "BONONO",
        "BANONO",
        "BONANA",
        "BANANA"
      ],
      correctIndex: 0
    },
    answer: "すべてのAをOに置き換える。"
  },
  {
    title: "問15 · SUBSTR('Database', 2, 4)の結果は？",
    subject: "文字関数",
    question: "SUBSTR('Database', 2, 4)の結果は？",
    multipleChoice: {
      choices: [
        "Data",
        "atab",
        "taba",
        "abas"
      ],
      correctIndex: 1
    },
    answer: "2文字目から4文字を取り出す。"
  },
  {
    title: "問16 · INSTR('PROGRAM', 'G')の結果は？",
    subject: "文字関数",
    question: "INSTR('PROGRAM', 'G')の結果は？",
    multipleChoice: {
      choices: [
        "3",
        "4",
        "5",
        "0"
      ],
      correctIndex: 1
    },
    answer: "P=1,R=2,O=3,G=4 なので正解は4。"
  },
  {
    title: "問17 · ROUND(78.456, 1) の結果は？",
    subject: "数値関数",
    question: "ROUND(78.456, 1) の結果は？",
    multipleChoice: {
      choices: [
        "78.4",
        "78.5",
        "78",
        "79"
      ],
      correctIndex: 1
    },
    answer: "小数第1位まで四捨五入する。"
  },
  {
    title: "問18 · TRUNCATE(78.456, 2) の結果は？",
    subject: "数値関数",
    question: "TRUNCATE(78.456, 2) の結果は？",
    multipleChoice: {
      choices: [
        "78.46",
        "78.45",
        "78.40",
        "79.00"
      ],
      correctIndex: 1
    },
    answer: "小数第3位以降を切り捨てる。"
  },
  {
    title: "問19 · ROUND(346, -2) の結果は？",
    subject: "数値関数",
    question: "ROUND(346, -2) の結果は？",
    multipleChoice: {
      choices: [
        "300",
        "340",
        "350",
        "400"
      ],
      correctIndex: 0
    },
    answer: "-2 は百の位に丸める指定。346は300になる。"
  },
  {
    title: "問20 · TRUNCATE(987, -1) の結果は？",
    subject: "数値関数",
    question: "TRUNCATE(987, -1) の結果は？",
    multipleChoice: {
      choices: [
        "990",
        "900",
        "980",
        "987"
      ],
      correctIndex: 2
    },
    answer: "-1 は十の位で切り捨て、1の位を0にする。"
  },
  {
    title: "問21 · MOD(23, 5) の結果は？",
    subject: "数値関数",
    question: "MOD(23, 5) の結果は？",
    multipleChoice: {
      choices: [
        "3",
        "4",
        "5",
        "0"
      ],
      correctIndex: 0
    },
    answer: "23÷5は商4、余り3。"
  },
  {
    title: "問22 · ABS(-125) の結果は？",
    subject: "数値関数",
    question: "ABS(-125) の結果は？",
    multipleChoice: {
      choices: [
        "-125",
        "0",
        "125",
        "1"
      ],
      correctIndex: 2
    },
    answer: "ABS は絶対値を返す。"
  },
  {
    title: "問23 · salを4で割り、小数部分を切り捨てるSQLは？",
    subject: "数値関数",
    question: "salを4で割り、小数部分を切り捨てるSQLは？",
    multipleChoice: {
      choices: [
        "SELECT ROUND(sal / 4, 0) FROM emp;",
        "SELECT TRUNCATE(sal / 4, 0) FROM emp;",
        "SELECT ABS(sal / 4) FROM emp;",
        "SELECT MOD(sal, 4) FROM emp;"
      ],
      correctIndex: 1
    },
    answer: "TRUNCATE(値, 0)で整数部分まで残して切り捨てる。"
  },
  {
    title: "問24 · 現在の日付だけを取得する関数は？",
    subject: "日付・時間関数",
    question: "現在の日付だけを取得する関数は？",
    multipleChoice: {
      choices: [
        "NOW()",
        "CURTIME()",
        "CURDATE()",
        "WEEKDAY()"
      ],
      correctIndex: 2
    },
    answer: "CURDATE は現在の日付を返す。"
  },
  {
    title: "問25 · 現在の時刻だけを取得する関数は？",
    subject: "日付・時間関数",
    question: "現在の時刻だけを取得する関数は？",
    multipleChoice: {
      choices: [
        "CURTIME()",
        "CURDATE()",
        "LAST_DAY()",
        "DATE()"
      ],
      correctIndex: 0
    },
    answer: "CURTIME は現在の時刻を返す。"
  },
  {
    title: "問26 · YEAR('2024-11-09')の結果は？",
    subject: "日付・時間関数",
    question: "YEAR('2024-11-09')の結果は？",
    multipleChoice: {
      choices: [
        "11",
        "09",
        "2024",
        "20241109"
      ],
      correctIndex: 2
    },
    answer: "YEAR は年だけを取り出す。"
  },
  {
    title: "問27 · MONTH('2026-03-17')の結果は？",
    subject: "日付・時間関数",
    question: "MONTH('2026-03-17')の結果は？",
    multipleChoice: {
      choices: [
        "2026",
        "3",
        "17",
        "03-17"
      ],
      correctIndex: 1
    },
    answer: "MONTH は月を数値で返す。"
  },
  {
    title: "問28 · WEEKDAY('2026-11-30')の結果は？（月曜=0）",
    subject: "日付・時間関数",
    question: "WEEKDAY('2026-11-30')の結果は？（月曜=0）",
    multipleChoice: {
      choices: [
        "0",
        "1",
        "6",
        "7"
      ],
      correctIndex: 0
    },
    answer: "2026年11月30日は月曜日なので0。"
  },
  {
    title: "問29 · DATE_ADD('2026-04-10', INTERVAL 7 DAY)の結果は？",
    subject: "日付・時間関数",
    question: "DATE_ADD('2026-04-10', INTERVAL 7 DAY)の結果は？",
    multipleChoice: {
      choices: [
        "2026-04-03",
        "2026-04-17",
        "2026-05-10",
        "2026-04-07"
      ],
      correctIndex: 1
    },
    answer: "DATE_ADD は指定期間を足す。"
  },
  {
    title: "問30 · LAST_DAY('2026-02-10')の結果は？",
    subject: "日付・時間関数",
    question: "LAST_DAY('2026-02-10')の結果は？",
    multipleChoice: {
      choices: [
        "2026-02-10",
        "2026-02-27",
        "2026-02-28",
        "2026-03-01"
      ],
      correctIndex: 2
    },
    answer: "2026年2月の月末は28日。"
  }
];
