export const databaseReviewFolderName = 'データベース２';

const exercises = [
  [1, '表の列構成（設計図）を確認する MySQL のコマンドは？', [
    'SELECT STRUCTURE FROM emp;', 'SHOW emp;', 'DESC emp;', 'LIST COLUMNS emp;'
  ], 2, 'DESC は DESCRIBE の短縮形です。emp 表の列名、データ型、NULL を許すかどうかなどを確認できます。'],
  [2, 'SELECT ename, sal + comm FROM emp; で、comm が NULL の SMITH の「sal + comm」はどうなる？', [
    '0', '800', 'NULL', 'エラーになる'
  ], 2, 'NULL は値が不明であることを表します。加算では片方が NULL なら結果も NULL です。手当が未入力のときに 0 として足したい場合は sal + COALESCE(comm, 0) と書けます。'],
  [3, '列見出しに「EMP-NO」のようにハイフンや空白を含めたい。別名の囲み方で正しいのは？（標準SQL）', [
    "'EMP-NO'（シングルクォート）", '囲まなくてよい', '(EMP-NO)（丸カッコ）', '"EMP-NO"（ダブルクォート）'
  ], 3, '標準SQLでは列の別名などの識別子をダブルクォートで囲めます。例は SELECT empno AS "EMP-NO" FROM emp です。MySQL の既定の識別子引用符はバッククォートです。'],
  [4, 'emp 表（全14行）に対し SELECT DISTINCT job FROM emp; の結果は何行？（job は5種類）', [
    '4行', '1行', '14行', '5行'
  ], 3, 'DISTINCT は結果から重複を取り除きます。この文では job の値だけが対象なので、5種類が1行ずつ返ります。'],
  [5, 'WHERE 句で「1982年1月1日以後」を正しく書いているのは？', [
    "hiredate >= '1982-01-01'", "hiredate => '1982-01-01'", 'hiredate >= 1982-01-01', 'hiredate >= 82/1/1'
  ], 0, '「以後」には当日が含まれるので >= を使います。MySQL では YYYY-MM-DD 形式をシングルクォートで囲んで日付と比較できます。'],
  [6, "It's wonderful!! の ' を標準SQL流にエスケープして文字列にするには？", [
    "'It s wonderful!!'（空白にする）", "'It''s wonderful!!'（' を2つ重ねる）", "'It's wonderful!!'", '"It\'s wonderful!!"'
  ], 1, "文字列全体を ' で囲み、文字列に含める ' は '' と2つ続けます。SQL が読み取った値の中にはアポストロフィが1つ入ります。"],
  [7, 'comm が NULL の行だけを選ぶ条件は？', [
    'WHERE comm <> NULL', 'WHERE comm IS NULL', 'WHERE comm = NULL', 'WHERE comm == NULL'
  ], 1, 'NULL かどうかは IS NULL で判定します。= NULL や <> NULL の比較結果は不明となり、WHERE で選ばれません。'],
  [8, '「job が SALESMAN でない」を論理演算子で正しく書いたのは？', [
    "WHERE job = NOT 'SALESMAN'", "WHERE job NOT 'SALESMAN'", "WHERE NOT 'SALESMAN'", "WHERE NOT job = 'SALESMAN'"
  ], 3, "NOT は条件の真偽を反転します。この式は WHERE NOT (job = 'SALESMAN') と同じ意味です。job が NULL の行は、この条件では選ばれません。"],
  [9, "WHERE job='MANAGER' OR job='PRESIDENT' AND sal>=2500 で、先に評価されるのは？", [
    '左から順に評価', "AND（job='PRESIDENT' AND sal>=2500 が先にまとまる）", '() がないのでエラー', 'OR が先'
  ], 1, '条件式では AND が OR より強く結び付きます。給与が2500以上という条件は PRESIDENT にかかり、MANAGER は給与に関係なく選ばれます。'],
  [10, 'sal が 3000〜3999 を BETWEEN で正しく書いたのは？', [
    'WHERE sal BETWEEN 3000 AND 3999', 'WHERE sal BETWEEN 3000 TO 3999',
    'WHERE sal BETWEEN 3999 AND 3000', 'WHERE sal = 3000 AND <= 3999'
  ], 0, 'BETWEEN 下限 AND 上限 の形で書きます。この条件は sal >= 3000 AND sal <= 3999 と同じで、両端を含みます。'],
  [11, "job が 'SALESMAN' または 'CLERK' を IN で正しく書いたのは？", [
    "WHERE job IN ('SALESMAN' OR 'CLERK')", "WHERE job = IN ('SALESMAN','CLERK')",
    "WHERE job IN 'SALESMAN','CLERK'", "WHERE job IN ('SALESMAN','CLERK')"
  ], 3, 'IN では、候補をカンマで区切って丸カッコに入れます。job が候補のどれかと一致する行が選ばれます。'],
  [12, "ename が 'S' から始まる行を LIKE で探すパターンは？", [
    "WHERE ename LIKE 'S%'", "WHERE ename = 'S%'", "WHERE ename LIKE '%S'", "WHERE ename LIKE 'S_'"
  ], 0, 'LIKE の % は0文字以上の任意の文字列に一致します。S% は「Sで始まる」、%S は「Sで終わる」、S_ は「Sの後ろにちょうど1文字」です。'],
  [13, 'sal の高い順（降順）に並べる正しい書き方は？', [
    'ORDER BY sal DESC', 'SORT BY sal DESC', 'ORDER BY DESC sal', 'ORDER BY sal ASC'
  ], 0, 'ORDER BY の後ろに並べ替えの基準となる列を書き、その後ろに降順を表す DESC を書きます。ASC は昇順です。'],
  [14, 'sal の多い順で「7番目〜10番目」の4件を取り出すには？', [
    'ORDER BY sal DESC LIMIT 7 OFFSET 10', 'ORDER BY sal DESC LIMIT 6 OFFSET 4',
    'ORDER BY sal DESC LIMIT 4 OFFSET 6', 'ORDER BY sal DESC LIMIT 10 OFFSET 7'
  ], 2, '降順で並べた後、OFFSET 6 で最初の6件を飛ばし、LIMIT 4 で7番目から4件を取り出します。同じ給与の人の順番も固定するなら、第2の並べ替えの基準に社員番号などを指定します。'],
  [15, 'first_name と last_name をつないで1列にする関数は？（MySQL）', [
    'MERGE(first_name, last_name)', 'first_name + last_name',
    'CONCAT(first_name, last_name)', 'JOIN(first_name, last_name)'
  ], 2, "CONCAT は引数を順番に連結します。名前の間に空白を入れるには CONCAT(first_name, ' ', last_name) と書けます。"],
  [16, 'sal を8桁に、足りない分の左側を 0 で埋める（例 00000800）関数は？', [
    "RPAD(sal, 8, '0')", "TRIM(sal, 8, '0')", "PAD(sal, 8, '0')", "LPAD(sal, 8, '0')"
  ], 3, "LPAD は指定した長さまで左側を埋めます。800 の場合、左に '0' が5つ付いて 00000800 になります。RPAD は右側を埋めます。"],
  [17, "REPLACE(ename, 'A', 'U') は 'ALLEN' をどう変換する？", [
    'ALLUN', 'ALLEN', 'ULLEN', 'ULLUN'
  ], 2, 'REPLACE は第2引数に一致する部分をすべて第3引数に置き換えます。ALLEN では先頭の A だけが U に変わります。'],
  [18, "MySQL 8.4（utf8mb4）で SELECT LENGTH('阿部太郎'), CHAR_LENGTH('阿部太郎') の結果は？", [
    '8 と 4', '4 と 12', '4 と 4', '12 と 4'
  ], 3, 'LENGTH はバイト数、CHAR_LENGTH は文字数を返します。この4文字は utf8mb4 でそれぞれ3バイトなので、順に12バイトと4文字です。'],
  [19, 'SELECT ROUND(254.567, 2) の結果は？', [
    '254.56', '254.6', '255', '254.57'
  ], 3, '第2引数の 2 は小数第2位まで残す指定です。小数第3位が 7 なので、第2位を繰り上げて 254.57 になります。'],
  [21, 'WEEKDAY() が「月曜日」に対して返す値は？', [
    '7', '6', '0', '1'
  ], 2, 'MySQL の WEEKDAY(日付) は月曜日を0、火曜日を1と数え、日曜日は6を返します。'],
  [22, '今日の「5日後」を求める正しい式は？', [
    'DATE_ADD(CURDATE(), 5 DAY)', 'DATE_ADD(CURDATE(), DAY 5)',
    'DATE_ADD(CURDATE(), INTERVAL 5 DAY)', 'CURDATE() + 5'
  ], 2, 'CURDATE() は今日の日付を返します。DATE_ADD で INTERVAL 5 DAY を加えると、月や年をまたいでも正しい5日後の日付になります。']
];

export const databaseReviewCollection = [[
  'default-database-review',
  databaseReviewFolderName,
  exercises.map(([number, question, choices, correctIndex, answer]) => [
    '', `演習${number}`, 'データベース', `【演習${number}】${question}`, answer, {choices, correctIndex}
  ])
]];
