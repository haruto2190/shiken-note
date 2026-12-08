export const javaObjectOrientedFolder = {id: 'default-java-object-oriented', name: '第５章 オブジェクト指向の概念'};

const runPrompt = '次のプログラムをコンパイル、実行したときの結果として、正しいものを選びなさい。';

const questions = [
  ['カプセル化',
    'カプセル化の説明として、最も適切なものを選びなさい。',
    [
      '同種の異なるインスタンスを同じ型で扱う',
      '公開すべきものと非公開にすべきものを区別して扱う',
      '関係するものをひとまとめにする',
      'クラスのフィールドを隠蔽し、ほかのクラスからは直接使えないようにする'
    ],
    [2], 'カプセル化では、関連するデータとそのデータを扱う処理をクラスなどの単位にまとめます。公開する操作を定め、内部の状態を保護できます。'],
  ['Employee クラスのカプセル化',
    '従業員の情報を表す Employee クラスがある。会社と従業員それぞれの責務に沿って、データと処理をまとめるための修正を選びなさい。',
    [
      'すべてのフィールドのアクセス修飾子を private にする',
      'フィールドにアクセスするための getter メソッドと setter メソッドを追加する',
      'corporateName と corporateAddress フィールドをほかのクラスに移動する',
      '名前を名乗って挨拶するメソッドを追加する',
      '給与計算メソッドを追加する'
    ],
    [2, 3], '会社名と所在地は会社に属するデータなので、Company などの会社を表すクラスに移します。名前を名乗って挨拶する処理は従業員の名前を使うので、Employee にまとめます。',
    `class Employee {
    String corporateName;
    String corporateAddress;
    int employeeNo;
    String name;
}`],
  ['カプセル化を支える原則',
    'カプセル化を維持するため、フィールドへの外部からの直接アクセスを制限する原則を選びなさい。',
    ['データ隠蔽', '情報隠蔽', '抽象化', 'データ抽象'],
    [0], 'データ隠蔽は、オブジェクトの内部データへの直接アクセスを制限する考え方です。Java ではフィールドに private を付け、必要な操作をメソッドで提供できます。'],
  ['データ隠蔽のアクセス修飾子',
    'フィールドをクラス変数にしたり再代入を禁止したりせず、アクセス範囲だけを制限してデータ隠蔽を実現したい。どの修飾子を使うか。',
    ['public final', 'public static', 'private', 'private static', 'private final'],
    [2], 'アクセス範囲を制限するのは private です。static はクラスに属するフィールドにし、final は再代入を制限します。'],
  ['データ隠蔽の説明',
    'データ隠蔽の説明として、最も適切なものを選びなさい。',
    [
      '関係するデータとそのデータを扱う処理をひとまとめにする',
      '属性の公開範囲を制限する',
      'getter や setter などのアクセサメソッドを提供する',
      '実装の詳細を隠蔽する'
    ],
    [1], 'データ隠蔽は属性の公開範囲を制限して内部状態を守る考え方です。アクセサメソッドは、必要なアクセスを管理する手段の一つです。'],
  ['共通部分の抽象化',
    '共通部分だけを抽出し、それ以外を無視して扱うことを何と呼ぶか。',
    ['抽象化', 'カプセル化', 'データ隠蔽', '情報隠蔽'],
    [0], '抽象化では、目的に必要な共通点に着目します。たとえば機種ごとの違いを省いて、複数の機種を共通の「再生できる機器」として扱えます。'],
  ['オーバーライドと動的ディスパッチ', runPrompt,
    [
      '「A」と表示される', '「B」と表示される',
      '「A」「B」と表示される', '「B」「A」と表示される',
      'B クラスでコンパイルエラーが発生する',
      'Main クラスでコンパイルエラーが発生する',
      '実行時に例外がスローされる'
    ],
    [1], '変数 a の宣言型は A ですが、参照先の実体は B です。オーバーライドされたインスタンスメソッドは実行時の型に従って選ばれるため、B の test() が呼ばれます。',
    `class A {
    public void test() {
        System.out.println("A");
    }
}

class B extends A {
    public void test() {
        System.out.println("B");
    }
}

class Main {
    public static void main(String[] args) {
        A a = new B();
        a.test();
    }
}`],
  ['オーバーロードと変数の宣言型', runPrompt,
    [
      '「Parent」と表示される', '「Child」と表示される',
      'Child クラスの2行目でコンパイルエラーが発生する',
      'Main5_8 クラスの3行目でコンパイルエラーが発生する',
      'Main5_8 クラスの4行目でコンパイルエラーが発生する',
      '実行時に例外がスローされる'
    ],
    [4], '参照変数 p の宣言型 Parent には、引数なしの method() だけがあります。method(String) は Child に追加された別のメソッドなので、p.method("Child") を呼ぶ行でコンパイルエラーになります。',
    `class Parent {
    public void method() {
        System.out.println("Parent");
    }
}

class Child extends Parent {
    public void method(String val) {
        System.out.println(val);
    }
}

class Main5_8 {
    public static void main(String[] args) {
        Parent p = new Child();
        p.method("Child");
    }
}`],
  ['ポリモーフィズムのメリット',
    '利用側が共通の型に依存し、その型が定める契約を保ったまま具体的なクラスの実装を変更する。ポリモーフィズムのメリットとして最も適切な説明を選びなさい。',
    [
      '変更されたクラスのサブクラスに変更の影響が及ばない',
      '変更されたクラスのスーパークラスに変更の影響が及ばない',
      '変更されたクラスを使うクラスに、変更の影響が及ばない',
      'インタフェースの変更が実現クラスに及ばない'
    ],
    [2], '利用側は共通の型を通して処理を呼び出せます。公開されている契約を守る実装に差し替える場合、呼び出し側のコードを変更せずに利用できます。'],
  ['情報隠蔽の説明',
    '情報隠蔽の説明として、最も適切なものを選びなさい。',
    [
      '公開すべきものと非公開にすべきものを区別して扱う',
      '関係するデータをひとまとめにして扱える',
      '外部からフィールドを直接操作できないようにすることができる',
      '異なる引数を受け取る同名のメソッドを複数定義できる'
    ],
    [0], '情報隠蔽では外部に公開する操作を決め、変更され得る内部構造や実装の詳細を隠します。フィールドへの直接アクセスを制限するのはその具体例です。'],
  ['情報隠蔽の実現方法',
    '情報隠蔽のため、利用側に公開する操作、クラスを配置するパッケージ、インスタンス生成のアクセス範囲を設計する。これらに対応する手段を選びなさい。',
    [
      'フィールドのアクセス修飾子を private にする',
      'getter や setter などのアクセサメソッドを提供する',
      '公開メソッドを集めたインタフェースを用意する',
      'protected で修飾したクラスを宣言する',
      'パッケージ宣言を追加する',
      'コンストラクタを protected にする'
    ],
    [2, 4, 5], '公開インタフェースで利用側に見せる操作を定め、パッケージ宣言でクラスの所属を決めます。パッケージプライベートの型やメンバーを使うと、パッケージの外からのアクセスを制限できます。protected のコンストラクタは、同じパッケージ内での生成や、別パッケージのサブクラスからの super 呼び出しを許します。'],
  ['インタフェースで宣言できるもの',
    'Java 7 のインタフェースに関する説明として、誤っているものを選びなさい。',
    [
      'インタフェースは型を定義するためのものである',
      'インタフェースには実装を定義できない',
      'インタフェースはインスタンス化できない',
      'インタフェースにはメソッド宣言だけが定義できる'
    ],
    [3], 'Java 7 のインタフェースには抽象メソッドや、暗黙に public static final となるフィールドを宣言できます。そのため「メソッド宣言だけが定義できる」が誤りです。インタフェースの default メソッドや static メソッドに本体を書けるようになったのは Java 8 からです。'],
  ['ポリモーフィズムを支える考え方',
    '異なる実装を共通の型で扱い、利用側に具体的な実装を公開しない設計に関係が深い用語を選びなさい。',
    ['抽象化', '情報隠蔽', 'データ隠蔽', 'カプセル化'],
    [0, 1], '共通の振る舞いに着目して型を定義するのが抽象化です。共通の操作だけを利用側に公開し、具体的な実装を隠すのが情報隠蔽です。'],
  ['has-a 関係',
    'A と B の2つのクラスがある。「A has-a B」の関係を表しているコードを選びなさい。',
    ['A', 'B', 'C', 'D'],
    [3], 'D では、A が B 型のインスタンスフィールド b を持ちます。B の参照を A の状態として保持できるので、A has-a B を表します。',
    `// A
class B {
    public void sample() {
        A a = new A();
    }
}

// B
class A {
    public void sample() {
        B b = new B();
    }
}

// C
class B {
    private A a;
}

// D
class A {
    private B b;
}`],
  ['is-a 関係',
    '次のインタフェースやクラスについて、is-a 関係を正しく表しているものを選びなさい。',
    ['A is-a B', 'C is-a A', 'B is-a A', 'D is-a B', 'B is-a D', 'B is-a C'],
    [1, 2], 'B は A を実装しているので A 型として扱えます。C は B を継承するので C も A 型として扱えます。D は A を直接実装しています。',
    `interface A {
    // any code
}

abstract class B implements A {
    // any code
}

class C extends B {
    // any code
}

class D implements A {
    // any code
}`],
  ['インタフェース型の配列', runPrompt,
    [
      'CdPlayer クラスでコンパイルエラーが発生する',
      'Mp3Player クラスでコンパイルエラーが発生する',
      'Main クラスでコンパイルエラーが発生する',
      'Main クラスの実行中に例外がスローされる',
      '「ABA」と表示される', '「AB」と表示される'
    ],
    [2], 'Mp3Player には play() がありますが、MusicPlayer を実装していません。MusicPlayer[] の要素に Mp3Player を代入できないため、Main の配列初期化でコンパイルエラーになります。',
    `interface MusicPlayer {
    String play();
}

class CdPlayer implements MusicPlayer {
    public String play() {
        return "A";
    }
}

class Mp3Player {
    public String play() {
        return "B";
    }
}

class Main {
    public static void main(String[] args) {
        MusicPlayer[] players = {new CdPlayer(), new Mp3Player(), new CdPlayer()};
        for (MusicPlayer player : players) {
            System.out.print(player.play());
        }
    }
}`],
  ['具象クラスと抽象クラス',
    '具象クラスと抽象クラスに関する説明として、正しいものを選びなさい。',
    [
      '具象クラスは、インスタンス化できない',
      '抽象クラスは、継承されることを前提としたクラスである',
      '抽象クラスは、インスタンス化できる',
      '具象クラスは、継承されることを前提としたクラスである'
    ],
    [1], '抽象クラスは共通の実装や抽象メソッドを定義し、サブクラスの土台になります。インスタンスを作るには、必要な抽象メソッドを実装した具象クラスを使います。']
];

export const javaObjectOrientedQuestions = questions.map(([title, prompt, choices, correctIndices, answer, code], index) => {
  const number = index + 1;
  return {
    id: `${javaObjectOrientedFolder.id}-${number}`,
    title: `5-${number}　${title}`,
    subject: 'Java',
    question: code ? prompt + '\n\n```java\n' + code + '\n```' : prompt,
    answer,
    multipleChoice: {choices, correctIndices},
    origin: 'default'
  };
});
