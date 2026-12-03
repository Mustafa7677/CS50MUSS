/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Exam Lab: Visual Debugger-дің мысал бағдарламалары (window.XLS). Әрқайсысы tools/examlab_verify.js-те g++ не javac-пен
   компиляцияланып, нәтижесі интерпретатордың нәтижесімен салыстырылады. Әр мысал бір ұғымды көрсетеді: [id, атауы, дағдысы, код, неге қарау керек]. */
(function (G) {
  "use strict";
  const XLS = {
   "cpp": [
    [
     "ptr",
     "Көрсеткіш пен массив",
     "ptr",
     "#include <iostream>\nusing namespace std;\n\nint main() {\n    int a[4] = {10, 20, 30, 40};\n    int* p = a;\n    p++;\n    *p = 25;\n    int* q = &a[3];\n    *q = *p + 1;\n    for (int i = 0; i < 4; i++) cout << a[i] << \" \";\n    cout << endl;\n    cout << q - p << endl;\n    return 0;\n}\n",
     "p++ көрсеткішті келесі элементке жылжытады. Стек тақтасында p қай элементті көрсетіп тұрғанына қара: *p = 25 сол элементті өзгертеді."
    ],
    [
     "ref",
     "Мәнмен және сілтемемен беру",
     "func",
     "#include <iostream>\nusing namespace std;\n\nvoid byValue(int x) {\n    x = x * 2;\n}\n\nvoid byRef(int& x) {\n    x = x * 2;\n}\n\nint main() {\n    int a = 5, b = 5;\n    byValue(a);\n    byRef(b);\n    cout << a << \" \" << b << endl;\n    return 0;\n}\n",
     "byValue көшірмемен жұмыс істейді: стекте x бөлек тұрады. byRef-те x - b-ның өзі, сондықтан b өзгереді."
    ],
    [
     "rec",
     "Рекурсия: факториал",
     "rec",
     "#include <iostream>\nusing namespace std;\n\nint fact(int n) {\n    if (n <= 1) return 1;\n    return n * fact(n - 1);\n}\n\nint main() {\n    cout << fact(4) << endl;\n    return 0;\n}\n",
     "Әр шақыру стекке жаңа жақтау қосады: n-нің төрт көшірмесі қатар тұрады. Жауаптар кері ретпен қайтады."
    ],
    [
     "virt",
     "Виртуал шақыру және деструктор",
     "inherit",
     "#include <iostream>\nusing namespace std;\n\nclass Animal {\npublic:\n    Animal() { cout << \"Animal()\" << endl; }\n    virtual void speak() { cout << \"...\" << endl; }\n    virtual ~Animal() { cout << \"~Animal()\" << endl; }\n};\n\nclass Dog : public Animal {\npublic:\n    Dog() { cout << \"Dog()\" << endl; }\n    void speak() { cout << \"Woof\" << endl; }\n    ~Dog() { cout << \"~Dog()\" << endl; }\n};\n\nint main() {\n    Animal* a = new Dog();\n    a->speak();\n    delete a;\n    return 0;\n}\n",
     "Алдымен Animal(), сосын Dog() конструкторы. a->speak() виртуал: нысан Dog. delete a - алдымен ~Dog(), сосын ~Animal() (деструктор virtual болғандықтан)."
    ],
    [
     "heap",
     "Үйіндідегі массив: new[] және delete[]",
     "mem",
     "#include <iostream>\nusing namespace std;\n\nint main() {\n    int n = 4;\n    int* sq = new int[n];\n    for (int i = 0; i < n; i++) sq[i] = i * i;\n    int sum = 0;\n    for (int i = 0; i < n; i++) sum += sq[i];\n    cout << sum << endl;\n    delete[] sq;\n    return 0;\n}\n",
     "new int[n] массивті үйіндіде жасайды, ал sq көрсеткіші стекте тұрады. delete[] жадты босатады: үйінді тақтасына қара."
    ],
    [
     "static",
     "static санауыш",
     "stat",
     "#include <iostream>\nusing namespace std;\n\nclass Counter {\npublic:\n    static int total;\n    int id;\n    Counter() {\n        total++;\n        id = total;\n    }\n};\n\nint Counter::total = 0;\n\nint main() {\n    Counter a;\n    Counter b;\n    Counter c;\n    cout << a.id << \" \" << c.id << \" \" << Counter::total << endl;\n    return 0;\n}\n",
     "total - класқа ортақ бір айнымалы, ал id - әр нысанның өзінікі."
    ]
   ],
   "java": [
    [
     "alias",
     "Бір массив, екі атау",
     "mem",
     "public class Main {\n    static void fill(int[] arr) {\n        arr[0] = 99;\n        arr = new int[3];\n        arr[1] = 7;\n    }\n\n    public static void main(String[] args) {\n        int[] a = {1, 2, 3};\n        int[] b = a;\n        b[2] = 30;\n        fill(a);\n        System.out.println(a[0] + \" \" + a[1] + \" \" + a[2]);\n    }\n}\n",
     "a мен b - бір массивке екі сілтеме. fill ішінде arr = new int[3] тек жергілікті сілтемені өзгертеді: a бұрынғы массивте қалады."
    ],
    [
     "str",
     "String: == және equals",
     "jstr",
     "public class Main {\n    public static void main(String[] args) {\n        String a = \"exam\";\n        String b = \"exam\";\n        String c = new String(\"exam\");\n        System.out.println(a == b);\n        System.out.println(a == c);\n        System.out.println(a.equals(c));\n    }\n}\n",
     "a мен b - пулдағы бір литерал. new String жаңа нысан жасайды: == адресті, equals мазмұнды салыстырады."
    ],
    [
     "rec",
     "Рекурсия: факториал",
     "rec",
     "public class Main {\n    static int fact(int n) {\n        if (n <= 1) return 1;\n        return n * fact(n - 1);\n    }\n\n    public static void main(String[] args) {\n        System.out.println(fact(4));\n    }\n}\n",
     "Әр шақыру стекке жаңа жақтау қосады: n-нің төрт көшірмесі қатар тұрады. Жауаптар кері ретпен қайтады."
    ],
    [
     "poly",
     "Полиморфизм: A obj = new B()",
     "inherit",
     "class A {\n    A() { System.out.println(\"A()\"); }\n    void show() { System.out.println(\"A.show\"); }\n}\n\nclass B extends A {\n    B() {\n        super();\n        System.out.println(\"B()\");\n    }\n    @Override\n    void show() { System.out.println(\"B.show\"); }\n}\n\npublic class Main {\n    public static void main(String[] args) {\n        A obj = new B();\n        obj.show();\n    }\n}\n",
     "new B() алдымен super() арқылы A() конструкторын шақырады. obj.show() - нысанның нақты типі (B) бойынша."
    ],
    [
     "static",
     "static санауыш",
     "stat",
     "class Counter {\n    static int total = 0;\n    int id;\n\n    Counter() {\n        total++;\n        id = total;\n    }\n}\n\npublic class Main {\n    public static void main(String[] args) {\n        Counter a = new Counter();\n        Counter b = new Counter();\n        Counter c = new Counter();\n        System.out.println(a.id + \" \" + c.id + \" \" + Counter.total);\n    }\n}\n",
     "total - класқа ортақ бір айнымалы, ал id - әр нысанның өзінікі."
    ],
    [
     "exc",
     "Ерекшелік: try, catch, finally",
     "exc",
     "public class Main {\n    static int divide(int a, int b) {\n        return a / b;\n    }\n\n    public static void main(String[] args) {\n        try {\n            System.out.println(divide(10, 2));\n            System.out.println(divide(1, 0));\n            System.out.println(\"after\");\n        } catch (ArithmeticException e) {\n            System.out.println(\"caught\");\n        } finally {\n            System.out.println(\"finally\");\n        }\n    }\n}\n",
     "divide(1, 0) ерекшелік лақтырады: «after» басылмайды, catch орындалады, ал finally әрқашан орындалады."
    ]
   ]
  };
  if (typeof module !== "undefined" && module.exports) module.exports = XLS;
  else G.XLS = XLS;
})(typeof window !== "undefined" ? window : globalThis);
