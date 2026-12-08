export const javaClassesFolder = {id: 'default-java-classes', name: '第６章'};

const run = '次のプログラムをコンパイル、実行したときの結果として、正しいものを選びなさい。';
const fillOutput = output => '次のプログラムを実行し、指定の結果を表示するには、空欄に何を入れればよいか。\n\n【実行結果】\n' + output;
const nothing = '何も表示されない';
const errors = ['コンパイルエラーが発生する', '実行時に例外がスローされる'];
const displays = (...values) => values.map(value => `「${value}」と表示される`);
const letters = ['A', 'B', 'C', 'D'];

const questions = [
  ['クラス名に使える識別子',
    'Java の構文上、クラス名として使用できるものを選びなさい。',
    ['Employeelist', '$Employeelist', '1Employeelist', 'Employee-List', '%EmployeeList'],
    [0, 1], '識別子は英字や $ で始められます。数字は先頭に置けず、ハイフンや % は識別子に使えません。'],
  ['クラスブロックの要素',
    'クラスブロック内に定義できる要素として正しいものを選びなさい。',
    ['フィールド', 'メソッド', 'コンストラクタ', 'パッケージ文'],
    [0, 1, 2], 'フィールド、メソッド、コンストラクタはクラス本体に記述できます。package 宣言はソースファイルの冒頭に置きます。'],
  ['クラス定義の書き方',
    'クラス定義の記述として正しいものを選びなさい。',
    letters, [3], 'クラスは class キーワード、クラス名、波括弧で囲んだ本体の順に記述します。',
    `// A
class ClassA(int a) {
    // クラス内の定義
}

// B
ClassA {
    // クラス内の定義
}

// C
class ClassA() {
    // クラス内の定義
}

// D
class ClassA {
    // クラス内の定義
}`],
  ['インスタンスの生成',
    '次のプログラムの3行目にインスタンスを生成するコードを記述したい。正しいものを選びなさい。',
    ['ClassA classA = new ClassA;', 'ClassA classA = new ClassA();', 'ClassA classA = create ClassA();', 'ClassA classA = create ClassA;'],
    [1], 'new ClassA() でインスタンスを生成し、その参照を変数 classA に代入します。引数がない場合も丸括弧が必要です。',
    `public class Ex6_4 {
    public static void main(String[] args) {
        // インスタンス生成のコード
    }
}
class ClassA {
    // クラス内の定義
}`],
  ['コンストラクタの定義',
    'コンストラクタの定義に関する説明として正しいものを選びなさい。',
    [
      'コンストラクタの戻り値型は void にする',
      'コンストラクタには、引数を定義できない',
      'コンストラクタ名は、クラス名と同じにする',
      'コンストラクタには、戻り値型を指定できる'
    ],
    [2], 'コンストラクタはクラスと同じ名前で宣言し、戻り値型の指定は省きます。引数は必要に応じて定義できます。'],
  ['インスタンスメソッドの呼び出し',
    '次のプログラムの4行目にメソッド呼び出しのコードを記述したい。正しいものを選びなさい。',
    ['classA.doMethod();', 'classA+doMethod();', 'classA doMethod();', 'classA: doMethod();'],
    [0], 'インスタンスメソッドは、参照変数とメソッド名をドットでつないで呼び出します。doMethod() に引数はありません。',
    `public class Ex6_6 {
    public static void main(String[] args) {
        ClassA classA = new ClassA();
        // メソッド呼び出しのコード
    }
}

class ClassA {
    void doMethod() {
        // メソッド内の処理
    }
}`],
  ['生成されるインスタンスの個数',
    '引数なしで生成できる Document クラスが定義済みとする。次のプログラムで Document のインスタンスはいくつ生成されるか。',
    ['1個', '2個', '3個', '4個'],
    [0], 'new Document() は一度だけ実行されます。doc1 には null が入り、doc2、doc3、doc4 は同じインスタンスを参照します。',
    `public class Ex6_7 {
    public static void main(String[] args) {
        Document doc1 = null;
        Document doc2 = new Document();
        Document doc3 = doc2;
        Document doc4 = doc3;
    }
}`],
  ['オーバーロードで一致させる要素',
    'メソッドをオーバーロードする場合に、一致させなければいけないメソッド定義の要素を選びなさい。',
    ['メソッド名、引数の数', 'メソッド名、引数の型と順番', 'メソッド名、戻り値型', 'メソッド名のみ'],
    [3], 'オーバーロードではメソッド名が共通です。仮引数の型の並びを変えて区別します。戻り値型は同じでも異なっていても構いません。'],
  ['メソッドのシグネチャ',
    'メソッドのシグネチャを構成する要素として正しいものを選びなさい。',
    ['引数の数', '引数の名前', 'アクセス修飾子', '引数の型', 'メソッド名', '戻り値の型', '引数の順番'],
    [0, 3, 4, 6], 'この設問の選択肢では、メソッド名と仮引数の型の並びでシグネチャを区別します。型の並びには引数の数と順番が含まれます。'],
  ['オーバーロード可能なメソッド',
    '次のクラスにメソッドをオーバーロードして定義する場合の記述として、正しいものを選びなさい。',
    letters, [1, 2], 'B は引数が0個、C は2個なので、既存の doMethod(int) と区別できます。A は戻り値型だけが異なり、D は別の名前です。',
    `public class ClassA {
    int doMethod(int a) {
        return 1;
    }
}

// A
String doMethod(int a) {
    return "abc";
}

// B
int doMethod() {
    return 1;
}

// C
int doMethod(int a, int b) {
    return 1;
}

// D
int didMethod(int a) {
    return 1;
}`],
  ['オーバーロードされたメソッドの選択', run,
    [nothing, ...displays('doMethod-A', 'doMethod-B'), ...errors],
    [2], '0 は int 型の引数なので、doMethod(int a) が選ばれ、doMethod-B と表示されます。',
    `public class Ex6_11 {
    public static void main(String[] args) {
        ClassA classA = new ClassA();
        classA.doMethod(0);
    }
}

class ClassA {
    public void doMethod() {
        System.out.println("doMethod-A");
    }
    public void doMethod(int a) {
        System.out.println("doMethod-B");
    }
}`],
  ['Account のコンストラクタ',
    '次のクラスに定義するコンストラクタとして、正しいものを選びなさい。',
    letters, [1], 'B の public Account() はクラスと同名で、戻り値型や static の指定がありません。A は void の付いたメソッドです。',
    `public class Account {
    private int balance;
}

// A
public void Account(int balance) {
    this.balance = balance;
}

// B
public Account() {
    this.balance = 0;
}

// C
public static Account() {
    this.balance = 0;
}

// D
public Constructor(int balance) {
    this.balance = balance;
}`],
  ['引数なしコンストラクタの有無', run,
    [nothing, ...displays('Santa Clara'), ...errors],
    [2], 'Station(String name) を宣言しているので、引数なしのデフォルトコンストラクタは生成されません。new Station() でコンパイルエラーになります。',
    `public class Ex6_13 {
    public static void main(String[] args) {
        Station s = new Station();
        s.setName("Santa Clara");
        s.printName();
    }
}

class Station {
    private String name;

    public Station(String name) {
        this.name = name;
    }
    public void setName(String name) {
        this.name = name;
    }
    public void printName() {
        System.out.println(name);
    }
}`],
  ['コンストラクタのオーバーロード', run,
    [nothing, ...displays('none', 'James'), ...errors],
    [2], 'new Document("James") は String 型の引数を取るコンストラクタを選びます。owner に James が入り、printOwner() でその値を表示します。',
    `public class Ex6_14 {
    public static void main(String[] args) {
        Document d = new Document("James");
        d.printOwner();
    }
}

class Document {
    private String owner;

    public Document() {
        this.owner = "none";
    }
    public Document(String owner) {
        this.owner = owner;
    }
    public void printOwner() {
        System.out.println(owner);
    }
}`],
  ['this() の役割',
    'this() の説明として正しいものを選びなさい。',
    [
      '自クラスのインスタンスを指示し、メソッドの呼び出しに利用する',
      '自クラスのコンストラクタを指示し、コンストラクタの呼び出しに利用する',
      '自クラスのインスタンスを指示し、フィールドの参照に利用する',
      '自クラスのコンストラクタを指示し、メソッドの呼び出しに利用する'
    ],
    [1], 'this(...) は同じクラスの別のコンストラクタを呼び出す構文です。空の丸括弧は引数なしのコンストラクタを指定します。'],
  ['別のコンストラクタへの委譲',
    '次のプログラムの13行目に挿入するコードとして正しいものを選びなさい。',
    ['this("none", 0);', 'Book("none", 0);', 'this("none");', 'Book("none");'],
    [0], 'this("none", 0) で Book(String title, int price) に処理を委譲します。タイトルが none、価格が 0 に初期化されます。',
    `public class Ex6_16 {
    public static void main(String[] args) {
        Book b = new Book();
        b.print();
    }
}

class Book {
    private String title;
    private int price;

    public Book() {
        // insert code here
    }
    public Book(String title, int price) {
        this.title = title;
        this.price = price;
    }
    public void print() {
        System.out.println(title + "," + price);
    }
}`],
  ['this でフィールドに代入',
    '次のプログラムを実行し、画面に「sample」と表示したい。15行目にあてはまるコードを選びなさい。',
    ['name = name;', 'this.name = name;', 'name = this.name;', 'String name = name;'],
    [1], 'this.name は現在のインスタンスのフィールドで、右辺の name は引数です。引数 sample がフィールドに保存されます。',
    `public class Ex6_17 {
    public static void main(String[] args) {
        Item item = new Item();
        item.setName("sample");
        System.out.println(item.getName());
    }
}

class Item {
    private String name;
    public String getName() {
        return name;
    }
    public void setName(String name) {
        // insert code here
    }
}`],
  ['アクセス修飾子と公開範囲',
    '同一モジュール内で、宣言元のトップレベルクラスにアクセスできるものとする。メンバーのアクセス修飾子とアクセス可能な範囲全体の組み合わせとして正しいものを選びなさい。',
    [
      'public ― すべてのクラスからアクセス可能',
      'private ― 同一パッケージ内のクラスと、サブクラスからアクセス可能',
      'public ― 同一パッケージ内のすべてのクラスからアクセス可能',
      'private ― 同一クラスからアクセス可能'
    ],
    [0, 3], '宣言元の型が参照可能なら、public はパッケージを越えてアクセスできます。private は宣言を含むトップレベルクラスの本体内にアクセスが限られます。'],
  ['private フィールドへのアクセス', run,
    [nothing, ...displays('a food', 'b food'), ...errors],
    [3], 'Food の name は private です。別のトップレベルクラス Ex6_19 から f.name で直接代入しようとするため、コンパイルエラーになります。',
    `public class Ex6_19 {
    public static void main(String[] args) {
        Food f = new Food("a food");
        f.name = "b food";
        f.print();
    }
}

class Food {
    private String name;

    public Food(String n) {
        name = n;
    }
    public void print() {
        System.out.println(name);
    }
}`],
  ['static フィールドの宣言', fillOutput('hoge'),
    ['void', 'static', 'final', 'public'],
    [1], 'ClassA.str はクラス名を使ったアクセスです。フィールドを static にすると、インスタンスを生成せずに str を参照できます。',
    `public class Ex6_20 {
    public static void main(String[] args) {
        System.out.println(ClassA.str);
    }
}

class ClassA {
    ［空欄］ String str = "hoge";
}`],
  ['static フィールドの参照', fillOutput('50'),
    ['ClassA.static.number', 'ClassA.number', 'classA.number', 'static.ClassA.number'],
    [1], 'static フィールドはクラス名とフィールド名をドットでつないで参照できます。ClassA.number は 50 です。',
    `public class Ex6_21 {
    public static void main(String[] args) {
        int n = ［空欄］;
        System.out.println(n);
    }
}

class ClassA {
    public static int number = 50;
}`],
  ['インスタンス間で共有される static フィールド', run,
    [nothing, '0が表示される', '1が表示される', ...errors],
    [2], 'count は Part クラスで共有されるフィールドです。p1.count への代入は共有値を 1 に変えるため、p2.count も 1 になります。',
    `public class Ex6_22 {
    public static void main(String[] args) {
        Part p1 = new Part();
        Part p2 = new Part();
        p1.count = 1;
        System.out.println(p2.count);
    }
}

class Part {
    public static int count = 0;
}`],
  ['static メソッドの宣言', fillOutput('do something'),
    ['public', 'this', 'super', 'static'],
    [3], 'ClassA.doMethod() はクラス名を使った呼び出しなので、doMethod を static メソッドとして宣言します。',
    `public class Ex6_23 {
    public static void main(String[] args) {
        ClassA.doMethod();
    }
}

class ClassA {
    ［空欄］ void doMethod() {
        System.out.println("do something");
    }
}`],
  ['参照変数を使った static メソッドの呼び出し', run,
    [nothing, ...displays('hoge'), ...errors],
    [1], 'Java ではクラスの static メソッドを参照変数経由でも呼び出せます。この呼び出しは ClassA.doMethod() と同じメソッドを選び、hoge を返します。',
    `public class Ex6_24 {
    public static void main(String[] args) {
        ClassA a = new ClassA();
        String str = a.doMethod();
        System.out.println(str);
    }
}

class ClassA {
    static String doMethod() {
        return "hoge";
    }
}`],
  ['static メソッドとインスタンスフィールド', run,
    [nothing, '0が表示される', ...errors],
    [2], 'number はインスタンスごとのフィールドです。static メソッドの getNumber() は対象のインスタンスを指定せずに number を参照しているため、コンパイルエラーになります。',
    `public class Ex6_25 {
    public static void main(String[] args) {
        int n = ClassA.getNumber();
        System.out.println(n);
    }
}

class ClassA {
    private int number = 0;

    public static int getNumber() {
        return number;
    }
}`],
  ['static メソッドによる共有カウンタの更新', run,
    ['0が表示される', '1が表示される', '2が表示される', ...errors],
    [2], '2回の incrementCount() が同じ static フィールド count を更新します。初期値の 0 に2回加算するので、2 が表示されます。',
    `public class Ex6_26 {
    public static void main(String[] args) {
        Counter c1 = new Counter();
        Counter c2 = new Counter();
        c1.incrementCount();
        c2.incrementCount();
        System.out.println(Counter.getCount());
    }
}

class Counter {
    static int count = 0;

    public static int getCount() {
        return count;
    }
    public static void incrementCount() {
        count++;
    }
}`]
];

export const javaClassesQuestions = questions.map(([title, prompt, choices, correctIndices, answer, code], index) => {
  const number = index + 1;
  return {
    id: `${javaClassesFolder.id}-${number}`,
    title: `6-${number}　${title}`,
    subject: 'Java',
    question: code ? prompt + '\n\n```java\n' + code + '\n```' : prompt,
    answer,
    multipleChoice: {choices: [...choices], correctIndices},
    origin: 'default'
  };
});
