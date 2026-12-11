export const javaInheritanceFolder = {id: 'default-java-inheritance', name: '第７章'};

const run = '次のプログラムをコンパイル、実行したときの結果として、正しいものを選びなさい。';
const fillOutput = output => '次のプログラムを実行し、指定の結果を表示したい。SubClass クラスの3行目に挿入するコードを選びなさい。\n\n【実行結果】\n' + output;
const letters = ['A', 'B', 'C', 'D'];
const compileError = 'コンパイルエラーが発生する';
const displayOrder = ['「A」と表示される', '「B」と表示される', '「A」「B」と表示される', '「B」「A」と表示される'];

const questions = [
  ['クラスを継承する構文',
    'A クラスを継承した B クラスを定義しているコードとして、正しいものを選びなさい。',
    letters, [1], 'クラスを継承する宣言は class 子クラス extends 親クラス の順です。implements はインタフェースを実装するときに使います。',
    `// A
public class A extends B {
    // any code
}

// B
public class B extends A {
    // any code
}

// C
public class A implements B {
    // any code
}

// D
public class B implements A {
    // any code
}`],
  ['継承されるメソッド',
    '次のクラスがあるとき、Sample クラスのインスタンスが持つメソッドの組み合わせを選びなさい。対象は methodA、methodB、methodC とします。',
    ['methodAのみ', 'methodBのみ', 'methodCのみ', 'methodAとmethodB', 'methodAとmethodC', 'methodBとmethodC', 'どのメソッドも持たない'],
    [4], 'Sample の継承元をたどると C、A の順なので、methodC と methodA が使えます。B は別の継承系列にあります。',
    `public class A {
    public void methodA() {
        System.out.println("A");
    }
}

public class B extends A {
    public void methodB() {
        System.out.println("B");
    }
}

public class C extends A {
    public void methodC() {
        System.out.println("C");
    }
}

public class Sample extends C {
    // no more code
}`],
  ['親子クラスの同名フィールド', run,
    ['SubClassの2行目でコンパイルエラーが発生する', 'Mainクラスの4行目の実行中に例外がスローされる', '0が表示される', '10が表示される'],
    [2], 'setNum(10) は SuperClass が宣言した num を変更します。getNum() が参照する SubClass の num は別のフィールドで、int の初期値である 0 のままです。',
    `public class SuperClass {
    private int num;
    public void setNum(int num) {
        this.num = num;
    }
}

public class SubClass extends SuperClass {
    private int num;
    public int getNum() {
        return this.num;
    }
}

public class Main {
    public static void main(String[] args) {
        SubClass sub = new SubClass();
        sub.setNum(10);
        System.out.println(sub.getNum());
    }
}`],
  ['継承されない要素',
    'サブクラスのインスタンスが継承元のスーパークラスから引き継げないものを選びなさい。',
    ['publicなメソッド', 'privateなインスタンスフィールド', 'コンストラクタ', 'finalなフィールド'],
    [1, 2], 'private なフィールドとコンストラクタはサブクラスに継承されません。final は再代入を制限する修飾子で、フィールドのアクセス修飾子が許す範囲で継承できます。'],
  ['コンストラクタの実行順序', run,
    displayOrder, [2], 'B() が暗黙に super() を呼ぶので、A() が A を表示してから、B() が B を次の行に表示します。',
    `public class A {
    public A() {
        System.out.println("A");
    }
}

public class B extends A {
    public B() {
        System.out.println("B");
    }
}

public class Main {
    public static void main(String[] args) {
        B b = new B();
    }
}`],
  ['引数なしの親コンストラクタがない場合', run,
    [compileError, '実行時に例外がスローされる', '「nulltest」と表示される', '「test」と表示される'],
    [0], 'SubClass のデフォルトコンストラクタは super() を呼びます。SuperClass には String を受け取るコンストラクタしかないため、コンパイルエラーになります。',
    `public class SuperClass {
    public SuperClass(String val) {
        System.out.println(val);
    }
}

public class SubClass extends SuperClass {
    public void test() {
        System.out.println("test");
    }
}

public class Sample {
    public static void main(String[] args) {
        SubClass sub = new SubClass();
        sub.test();
    }
}`],
  ['this によるコンストラクタ呼び出し', fillOutput('A\nB'),
    ['SubClass("B");', 'this("B");', 'super("B");', 'SuperClass("B");'],
    [1], 'this("B") は同じクラスの SubClass(String) を呼びます。そこで暗黙に呼ばれる SuperClass() が A を表示し、その後で SubClass(String) が B を表示します。',
    `public class SuperClass {
    public SuperClass() {
        System.out.println("A");
    }
    public SuperClass(String val) {
        System.out.println(val);
    }
}

public class SubClass extends SuperClass {
    public SubClass() {
        // insert code here
    }
    public SubClass(String val) {
        System.out.println(val);
    }
}

public class Main {
    public static void main(String[] args) {
        new SubClass();
    }
}`],
  ['this と super の併用', run,
    [...displayOrder, compileError], [4], '1つのコンストラクタで明示的に呼び出せるコンストラクタは1つです。B() は super("A") と this("B") の両方を書いているため、コンパイルエラーになります。',
    `public class A {
    public A(String val) {
        System.out.println(val);
    }
}

public class B extends A {
    public B() {
        super("A");
        this("B");
    }
    public B(String val) {
        super(val);
    }
}

public class Main {
    public static void main(String[] args) {
        new B();
    }
}`],
  ['継承したメソッドの再定義',
    'サブクラスでスーパークラスのメソッドを再定義することを何と呼ぶか。正しいものを選びなさい。',
    ['カプセル化', 'ポリモーフィズム', 'オーバーロード', 'オーバーライド'],
    [3], '継承したインスタンスメソッドを同じシグネチャで再定義することをオーバーライドと呼びます。同名で仮引数の型の並びが異なるメソッドを定義することはオーバーロードです。'],
  ['オーバーライドのアクセス範囲と戻り値',
    '次の A クラスの hello メソッドをオーバーライドしたメソッド定義として、正しいものを選びなさい。',
    letters, [0], 'A は引数と戻り値型が一致し、アクセス範囲を protected から public に広げています。B は void を String に変更し、C は引数が異なり、D はアクセス範囲を狭めています。',
    `public class A {
    protected void hello() {
        System.out.println("hello");
    }
}

// A
public void hello() {
    System.out.println("B");
}

// B
public String hello() {
    return "B";
}

// C
public void hello(String val) {
    System.out.println(val);
}

// D
void hello() {
    System.out.println("B");
}`],
  ['オーバーライドと例外の宣言',
    '次の A クラスの hello メソッドをオーバーライドしたメソッド定義として、誤っているものを選びなさい。',
    letters, [0], '親の hello() が宣言する例外は非検査例外です。オーバーライド時に新たな検査例外 Exception を宣言する A はコンパイルエラーになります。',
    `public class A {
    public void hello()
            throws RuntimeException, ArrayIndexOutOfBoundsException {
        System.out.println("A");
    }
}

// A
public void hello() throws Exception {
    // any code
}

// B
public void hello() {
    // any code
}

// C
public void hello() throws NullPointerException {
    // any code
}

// D
public void hello() throws RuntimeException {
    // any code
}`],
  ['親クラスのメソッドの呼び出し', fillOutput('super\nsub'),
    ['sample();', 'this.sample();', 'super.sample();', 'SuperClass.sample();'],
    [2], 'super.sample() は親クラスの実装を呼び、super を表示します。続けて子クラス側が sub を表示します。sample() と this.sample() は子クラスの同じメソッドを再帰呼び出しします。',
    `public class SuperClass {
    public void sample() {
        System.out.println("super");
    }
}

public class SubClass extends SuperClass {
    public void sample() {
        // insert code here
        System.out.println("sub");
    }
}

public class Main {
    public static void main(String[] args) {
        SubClass sub = new SubClass();
        sub.sample();
    }
}`],
  ['インタフェースのフィールドの修飾子',
    'インタフェースに定義するフィールドの修飾子として、正しいものを選びなさい。',
    ['protected', 'static', 'final', 'abstract', 'public', 'native', 'synchronized'],
    [1, 2, 4], 'インタフェースのフィールドは、修飾子を省略しても public static final として扱われます。宣言時に初期値が必要です。'],
  ['インタフェースのメソッドの修飾子',
    'インタフェースに定義する抽象メソッドの修飾子として、正しいものを選びなさい。',
    ['protected', 'final', 'abstract', 'public', 'native', 'synchronized'],
    [2, 3], 'インタフェースの抽象メソッドは、修飾子を省略しても public abstract として扱われます。具象クラスがそのメソッドを実装するときは public を指定します。'],
  ['インタフェースの継承と実装',
    'Java 7 のインタフェースの特徴として、正しいものを選びなさい。',
    ['クラスは1つだけインタフェースを実現できる', 'インタフェースは、ほかのインタフェースを継承できる',
      'インタフェースは、単一継承のみ可能である', 'クラスはインタフェースを多重実現できる',
      'インタフェースには、抽象メソッドが定義できる', 'インタフェースには、具象メソッドが定義できる'],
    [1, 3, 4], 'インタフェースは複数のインタフェースを継承でき、クラスも複数のインタフェースを実装できます。インタフェースに抽象メソッドを定義でき、Java 8 からは本体を持つ default メソッドなども定義できます。'],
  ['抽象クラスの特徴',
    '抽象クラスに関する説明として、正しいものを選びなさい。',
    ['すべてのメソッドは実装済みでなければならない', '抽象メソッドを持つことができる',
      '実現しているインタフェースのメソッドを実装する必要はない', 'インスタンスを生成できる',
      '抽象メソッドは、暗黙的にabstractで修飾される'],
    [1, 2], '抽象クラスは抽象メソッドを持つことができ、インタフェースの抽象メソッドの実装を具象サブクラスに任せられます。抽象クラスで新たに抽象メソッドを宣言するときは abstract を明記します。'],
  ['ダウンキャストと実際の型', run,
    ['Mainクラスの3行目でコンパイルエラーが発生する', 'Mainクラスの4行目でコンパイルエラーが発生する',
      'Mainクラスの5行目でコンパイルエラーが発生する', 'Mainクラスの4行目で例外がスローされる',
      'Mainクラスの5行目で例外がスローされる', '正常に終了する'],
    [4], 'C も A を実装しているため、A から C へのキャストはコンパイルできます。a が参照している実体は B なので、5行目で ClassCastException が発生します。',
    `public interface A {
    // any code
}

public class B implements A {
    // any code
}

public class C extends B {
    // any code
}

public class Main {
    public static void main(String[] args) {
        B b = new B();
        A a = b;
        C c = (C) a;
    }
}`],
  ['パッケージの役割',
    'パッケージに関する説明として、正しいものを選びなさい。',
    ['名前空間を提供する', 'パッケージ名にはドメイン名を逆にしたものを使用しなければならない',
      'アクセス制御を提供する', 'クラスの分類を可能にする', 'パッケージ宣言はソースファイルの1行目に記述する'],
    [0, 2, 3], 'パッケージはクラスを分類し、名前空間やパッケージ単位のアクセス制御を提供します。逆ドメイン名は命名規則の慣例です。package 宣言の前にはコメントや空行を置けます。'],
  ['インポート宣言を省略できる場合',
    'インポート宣言に関する説明として、正しいものを選びなさい。',
    ['java.langパッケージに所属するクラスは、インポート宣言を省略できる',
      '同じパッケージに所属するクラスは、インポート宣言を省略できる',
      '異なるパッケージに所属するクラスを利用する場合には、必ずインポート宣言をしなければならない',
      'インポート宣言は、ソースファイルの先頭行から列挙しなければならない',
      'インポート宣言では、利用したいクラスが所属するパッケージ名までを指定する'],
    [0, 1], 'java.lang に属するクラスや自分のクラスと同じパッケージにあるクラスは、通常は単純名で参照できます。別のパッケージのクラスも完全修飾名で参照できます。import 宣言は package 宣言があればその後に置き、java.util.List や java.util.* のように型名または * まで記述します。']
];

export const javaInheritanceQuestions = questions.map(([title, prompt, choices, correctIndices, answer, code], index) => {
  const number = index + 1;
  return {
    id: `${javaInheritanceFolder.id}-${number}`,
    title: `7-${number}　${title}`,
    subject: 'Java',
    question: code ? prompt + '\n\n```java\n' + code + '\n```' : prompt,
    answer,
    multipleChoice: {choices: [...choices], correctIndices},
    origin: 'default'
  };
});
