# © 2026 AO17 командасы. All Rights Reserved.
"""«Build a Bank» миссиясының мазмұны: 6 кезеңнің тапсырмасы, командалары, қателер ережесі, теориясы, кеңестері,
код шолуының тізімі, типтік қателер (эталонға салынатын патч) және теориядағы толық бағдарламалар.

Типтік қате - эталон кодына қолданылатын (ескі, жаңа) ауыстырулар. tools/bank_verify.py әрқайсысын g++ / javac-пен және
браузер интерпретаторымен іске қосып, кемінде бір тестте құлайтынын тексереді: тесттер осы қатені ұстауы керек.
Теориядағы бағдарламалар да нақты компилятормен іске қосылып, шығысы мұнда жазылғанмен салыстырылады.
"""

PROTOCOL = [
    "Кіріс: әр жолда бір команда, сөздер бос орынмен бөлінеді. Шот нөмірі - бүтін сан, иесінің аты - бос орынсыз бір сөз.",
    "Сома: цифрлар, нүкте және дәл екі цифр (0.05, 12.50, 1000.00), ұзындығы 4-тен 13 таңбаға дейін. Басқа пішім: ERROR invalid amount.",
    "Ақша бүтін тиынмен сақталады: 12.50 - бұл 1250 тиын. double қолданылмайды (неге екені 1-кезеңде).",
    "Шығыстағы сома екі ондық таңбамен, теріс болса алдында минус: 0.05, -12.50.",
    "Әр команда бір жол басады (STATEMENT пен SAVE бірнеше жол). Сәтсіз команда ештеңені өзгертпейді және ERROR <себеп> басады.",
    "Белгісіз команда: ERROR unknown command, жолдың қалғаны оқылып тасталады.",
]

STARTER = {
    "cpp": """#include <iostream>
#include <string>
#include <vector>
#include <stdexcept>
using namespace std;

// "12.50" -> 1250 тиын. Пішімі қате болса: throw invalid_argument("invalid amount");
long long parseMoney(string s) {
    // TODO
    return 0;
}

// 1250 -> "12.50", 5 -> "0.05", -1250 -> "-12.50"
string money(long long v) {
    // TODO
    return "";
}

class Account {
    // TODO: нөмір, иесі, қалдық және оларды өзгертетін әдістер
};

class Bank {
    // TODO: шоттардың тізімі, open(...), find(id)
};

int main() {
    Bank bank;
    string cmd;
    while (cin >> cmd) {
        try {
            if (cmd == "OPEN") {
                string owner, amount;
                cin >> owner >> amount;
                // TODO: OK id
            } else if (cmd == "DEPOSIT") {
                int id;
                string amount;
                cin >> id >> amount;
                // TODO: OK balance
            } else if (cmd == "BALANCE") {
                int id;
                cin >> id;
                // TODO: balance
            } else {
                string rest;
                getline(cin, rest);
                cout << "ERROR unknown command" << endl;
            }
        } catch (exception& e) {
            cout << "ERROR " << e.what() << endl;
        }
    }
    return 0;
}
""",
    "java": """import java.util.ArrayList;
import java.util.Scanner;

class Money {
    // "12.50" -> 1250 тиын. Пішімі қате болса: throw new IllegalArgumentException("invalid amount");
    static long parse(String s) {
        // TODO
        return 0;
    }

    // 1250 -> "12.50", 5 -> "0.05", -1250 -> "-12.50"
    static String format(long v) {
        // TODO
        return "";
    }
}

class Account {
    // TODO: нөмір, иесі, қалдық және оларды өзгертетін әдістер
}

class Bank {
    // TODO: шоттардың тізімі (ArrayList<Account>), add(...), find(id)
}

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        Bank bank = new Bank();
        while (in.hasNext()) {
            String cmd = in.next();
            try {
                if (cmd.equals("OPEN")) {
                    String owner = in.next();
                    String amount = in.next();
                    // TODO: OK id
                } else if (cmd.equals("DEPOSIT")) {
                    int id = in.nextInt();
                    String amount = in.next();
                    // TODO: OK balance
                } else if (cmd.equals("BALANCE")) {
                    int id = in.nextInt();
                    // TODO: balance
                } else {
                    in.nextLine();
                    System.out.println("ERROR unknown command");
                }
            } catch (RuntimeException e) {
                System.out.println("ERROR " + e.getMessage());
            }
        }
    }
}
""",
}

# Теориядағы толық бағдарламалар: tools/bank_verify.py екеуін де компиляциялап, шығысын out-пен салыстырады.
DEMOS = {
    "money": {
        "cpp": """#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    double a = 0.1 + 0.2;
    cout << setprecision(17) << a << endl;
    cout << (a == 0.3 ? "equal" : "not equal") << endl;
    cout << (long long)(0.29 * 100) << endl;
    long long t = 10 + 20;   // тиынмен: 0.10 + 0.20
    cout << t << " tiyn" << endl;
    return 0;
}
""",
        "java": """public class Main {
    public static void main(String[] args) {
        double a = 0.1 + 0.2;
        System.out.println(a);
        System.out.println(a == 0.3 ? "equal" : "not equal");
        System.out.println((long) (0.29 * 100));
        long t = 10 + 20;   // тиынмен: 0.10 + 0.20
        System.out.println(t + " tiyn");
    }
}
""",
        "out": {"cpp": "0.30000000000000004\nnot equal\n28\n30 tiyn\n", "java": "0.30000000000000004\nnot equal\n28\n30 tiyn\n"},
    },
    "copy": {
        "cpp": """#include <iostream>
#include <vector>
using namespace std;

struct Box {
    int value;
};

int main() {
    vector<Box> v(1);
    v[0].value = 10;
    Box copy = v[0];   // көшірме: жаңа қорап
    copy.value = 99;
    Box& ref = v[0];   // сілтеме: сол қораптың екінші аты
    ref.value += 5;
    cout << v[0].value << " " << copy.value << endl;
    return 0;
}
""",
        "java": """import java.util.ArrayList;

class Box {
    int value;
}

public class Main {
    public static void main(String[] args) {
        ArrayList<Box> v = new ArrayList<>();
        v.add(new Box());
        v.get(0).value = 10;
        Box same = v.get(0);   // сілтеме: сол нысан
        same.value = 99;
        System.out.println(v.get(0).value);
    }
}
""",
        "out": {"cpp": "15 99\n", "java": "99\n"},
    },
    "exc": {
        "cpp": """#include <iostream>
#include <stdexcept>
using namespace std;

long long balance = 100;

void withdraw(long long amount) {
    if (amount > balance) throw runtime_error("insufficient funds");
    balance -= amount;
    cout << "withdrawn " << amount << endl;
}

int main() {
    try {
        withdraw(30);
        withdraw(500);
        withdraw(10);   // орындалмайды: басқару catch-қа өтті
    } catch (exception& e) {
        cout << "ERROR " << e.what() << endl;
    }
    cout << "balance " << balance << endl;
    return 0;
}
""",
        "java": """public class Main {
    static long balance = 100;

    static void withdraw(long amount) {
        if (amount > balance) throw new IllegalStateException("insufficient funds");
        balance -= amount;
        System.out.println("withdrawn " + amount);
    }

    public static void main(String[] args) {
        try {
            withdraw(30);
            withdraw(500);
            withdraw(10);   // орындалмайды: басқару catch-қа өтті
        } catch (RuntimeException e) {
            System.out.println("ERROR " + e.getMessage());
        }
        System.out.println("balance " + balance);
    }
}
""",
        "out": {"cpp": "withdrawn 30\nERROR insufficient funds\nbalance 70\n", "java": "withdrawn 30\nERROR insufficient funds\nbalance 70\n"},
    },
    "slice": {
        "cpp": """#include <iostream>
#include <string>
#include <vector>
using namespace std;

class Account {
public:
    virtual ~Account() {}
    virtual string type() { return "CURRENT"; }
};

class Savings : public Account {
public:
    string type() { return "SAVINGS"; }
};

int main() {
    vector<Account> byValue;
    byValue.push_back(Savings());   // тек Account бөлігі көшіріледі
    vector<Account*> byPointer;
    byPointer.push_back(new Savings());
    cout << byValue[0].type() << endl;
    cout << byPointer[0]->type() << endl;
    delete byPointer[0];
    return 0;
}
""",
        "java": """import java.util.ArrayList;

class Account {
    String type() { return "CURRENT"; }
}

class Savings extends Account {
    @Override
    String type() { return "SAVINGS"; }
}

public class Main {
    public static void main(String[] args) {
        ArrayList<Account> list = new ArrayList<>();
        list.add(new Savings());   // тізімде нысанның сілтемесі
        System.out.println(list.get(0).type());
    }
}
""",
        "out": {"cpp": "CURRENT\nSAVINGS\n", "java": "SAVINGS\n"},
    },
    "file": {
        "cpp": """#include <iostream>
#include <fstream>
#include <string>
using namespace std;

int main() {
    ofstream out("bank.txt");
    out << "SNAPSHOT 2" << endl;
    out << "1 CURRENT Aru 100.00 0.00" << endl;
    out << "2 CREDIT Dana -20.00 300.00" << endl;
    out.close();

    ifstream in("bank.txt");
    if (!in) {
        cout << "cannot open bank.txt" << endl;
        return 1;
    }
    string word;
    int n;
    in >> word >> n;
    for (int i = 0; i < n; i++) {
        int id;
        string type, owner, balance, limit;
        in >> id >> type >> owner >> balance >> limit;
        cout << id << " " << type << " " << owner << " " << balance << endl;
    }
    return 0;
}
""",
        "java": """import java.io.File;
import java.io.FileNotFoundException;
import java.io.PrintWriter;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        try (PrintWriter out = new PrintWriter("bank.txt")) {
            out.println("SNAPSHOT 2");
            out.println("1 CURRENT Aru 100.00 0.00");
            out.println("2 CREDIT Dana -20.00 300.00");
        } catch (FileNotFoundException e) {
            System.out.println("cannot write bank.txt");
            return;
        }
        try (Scanner in = new Scanner(new File("bank.txt"))) {
            in.next();
            int n = in.nextInt();
            for (int i = 0; i < n; i++) {
                int id = in.nextInt();
                String type = in.next();
                String owner = in.next();
                String balance = in.next();
                in.next();   // limit
                System.out.println(id + " " + type + " " + owner + " " + balance);
            }
        } catch (FileNotFoundException e) {
            System.out.println("cannot open bank.txt");
        }
    }
}
""",
        "out": {"cpp": "1 CURRENT Aru 100.00\n2 CREDIT Dana -20.00\n", "java": "1 CURRENT Aru 100.00\n2 CREDIT Dana -20.00\n"},
    },
}

S1_DEP_CPP = ("long long v = parseMoney(amount);\n                if (v <= 0) throw invalid_argument(\"invalid amount\");\n                Account& a = bank.find(id);",
              "Account& a = bank.find(id);\n                long long v = parseMoney(amount);\n                if (v <= 0) throw invalid_argument(\"invalid amount\");")
S1_DEP_JAVA = ("long v = Money.parse(in.next());\n                    if (v <= 0) throw new IllegalArgumentException(\"invalid amount\");\n                    Account a = bank.find(id);",
               "String s = in.next();\n                    Account a = bank.find(id);\n                    long v = Money.parse(s);\n                    if (v <= 0) throw new IllegalArgumentException(\"invalid amount\");")

STAGES = [
    {
        "id": "s1", "title": "Шот ашу",
        "big": "OPEN, DEPOSIT, BALANCE: ақша тиынмен, шот - класс, шоттар - тізім.",
        "ticket": "Банк қағаз журналдан бас тартады. Бірінші нұсқаға үш команда жеткілікті: клиентке шот ашу, шотқа ақша салу және қалдықты көрсету. Шоттар 1-ден бастап ретімен нөмірленеді және ешқашан өшірілмейді.",
        "commands": [
            ("OPEN owner amount", "OK id", "Жаңа шот ашады. Бастапқы сома 0.00 болуы мүмкін. Нөмірлері: 1, 2, 3, ..."),
            ("DEPOSIT id amount", "OK balance", "Шотқа ақша салады, жаңа қалдықты басады. Сома 0-ден үлкен болуы керек."),
            ("BALANCE id", "balance", "Шоттың қалдығы (OK сөзінсіз)."),
        ],
        "errors": [
            "Алдымен сома: пішімі қате не 0.00 (DEPOSIT-та) болса - ERROR invalid amount.",
            "Сосын шот: ондай нөмір жоқ болса - ERROR no such account.",
            "Басқа сөзбен басталған жол - ERROR unknown command.",
        ],
        "learn": [
            ("Ақша - бүтін тиын", "Нақты сандар (double) екілік жүйеде сақталады, сондықтан 0.1 + 0.2 дәл 0.3 емес. Банкте бір тиынның қатесі де қате. Сондықтан соманы мәтін ретінде оқып, тиынға айналдырамыз: «12.50» - 1250. Төмендегі бағдарлама екі тілде де соны көрсетеді: (long long)(0.29 * 100) 29 емес, 28 береді.", "money"),
            ("Класс: дерек пен ереже бірге", "Account класы шоттың өрістерін (нөмір, иесі, қалдық) жасырады: оларды тек әдістер өзгертеді. Қалдықты сырттан тікелей өзгерту мүмкін болмаса, «теріс сома салынды» сияқты қате бір жерде ғана тексеріледі. Bank класы шоттардың тізімін ұстайды. Шот өшірілмейді, сондықтан нөмірі - тізімдегі орны + 1, ал find(id) шотты бірден табады.", None),
            ("Көшірме мен сілтеме", "C++-та vector-дағы шотты өзгерту үшін сілтеме (Account&) керек: Account a = ... - бұл көшірме, оған салынған ақша тізімдегі шотқа жетпейді. Java-да нысан айнымалысы әрқашан сілтеме, сондықтан онда бұл қате болмайды.", "copy"),
        ],
        "hints": [
            "Алдымен parseMoney (Java-да Money.parse) жаз: ұзындығы 4..13, соңынан үшінші таңба нүкте, қалғаны цифр. Цифрларды бір-бірлеп қосып, тиын жина: v = v * 10 + цифр.",
            "Шығыс үшін: v / 100 - теңге, v % 100 - тиын. Тиын 10-нан кіші болса, алдына 0 қос: 5 тиын - 0.05, 0.5 емес.",
            "find(id) шот жоқ болса ерекшелік лақтырсын. Сонда DEPOSIT пен BALANCE-тың барлық қатесі main-дегі бір catch-қа түседі.",
        ],
        "review": [
            "Ақша бүтін санмен сақталады (long long / long), double жоқ.",
            "Қалдықты тек Account әдістері өзгертеді; өрістер сырттан жабық.",
            "Шоттың бар-жоғы бір жерде тексеріледі: find(id).",
            "Сома шоттан бұрын тексеріледі.",
            "C++: тізімдегі шотқа сілтеме (Account&) арқылы жүгінесің, көшірмемен емес.",
        ],
        "wrongs": [
            {"id": "cents", "title": "0.05 орнына 0.5", "why": "Тиын 10-нан кіші болғанда алдына 0 қосылмаған: 5 тиын «0.5» болып басылады, ал оны оқыған адам 50 тиын деп түсінеді.",
             "cpp": [("    if (c < 10) cents = \"0\" + cents;\n", "")], "java": [("        if (c < 10) cents = \"0\" + cents;\n", "")]},
            {"id": "zero", "title": "Нөл сома қабылданады", "why": "DEPOSIT 1 0.00 сәтті болып кетеді. Пішімі дұрыс сома да ереже бойынша 0-ден үлкен болуы керек.",
             "cpp": [("                if (v <= 0) throw invalid_argument(\"invalid amount\");\n", "")],
             "java": [("                    if (v <= 0) throw new IllegalArgumentException(\"invalid amount\");\n", "")]},
            {"id": "order", "title": "Қателердің реті ауысқан", "why": "Шот сомадан бұрын тексерілген: DEPOSIT 5 1.5 «invalid amount» орнына «no such account» береді. Хаттамада реті белгіленген: алдымен сома.",
             "cpp": [S1_DEP_CPP], "java": [S1_DEP_JAVA]},
            {"id": "copy", "title": "Сілтеме орнына көшірме", "why": "Account a = bank.find(id) - көшірме. Ақша көшірмеге салынады, тізімдегі шот өзгермейді: DEPOSIT дұрыс жауап береді, бірақ кейінгі BALANCE ескі қалдықты көрсетеді.",
             "cpp": [("Account& a = bank.find(id);", "Account a = bank.find(id);")]},
        ],
    },
    {
        "id": "s2", "title": "Ақша шешу және ерекшеліктер",
        "big": "WITHDRAW: қаражат жетпесе - ерекшелік, ал қате болған команда ештеңені өзгертпейді.",
        "ticket": "Клиенттер ақша шеше алуы керек. Шоттағыдан артық шешуге болмайды: бұл жағдайда шот өзгермейді, жүйе себебін айтады. Банктің талабы: қатемен аяқталған команда ешбір қалдықты өзгертпейді.",
        "commands": [
            ("WITHDRAW id amount", "OK balance", "Шоттан ақша шешеді. Қалдық дәл 0.00-ге дейін түсе алады."),
        ],
        "errors": [
            "Сома: пішімі қате не 0.00 - ERROR invalid amount.",
            "Шот жоқ - ERROR no such account.",
            "Сома қалдықтан көп - ERROR insufficient funds, қалдық өзгермейді.",
        ],
        "learn": [
            ("Ерекшелік: қатені шыққан жерінен main-ге дейін жеткізу", "Қате терең әдісте анықталады (withdraw), ал хабар main-де басылады. throw әдісті сол жерде тоқтатады: одан кейінгі жолдар орындалмайды, басқару ең жақын catch-қа өтеді. Сондықтан тексеріс өзгерістен бұрын тұруы керек: алдымен тексер, сосын өзгерт.", "exc"),
            ("Қате - кодпен емес, түрмен", "C++: runtime_error, invalid_argument (<stdexcept>). Java: IllegalStateException, IllegalArgumentException. Хабардың мәтіні (what() / getMessage()) дәл шығыстағы себеп болсын: сонда main-де бір жол жеткілікті - ERROR және хабар. Қате коды (-1, false) қайтарсаң, әр шақырған жер оны тексеруі керек болар еді, ал біреуі ұмытылады.", None),
        ],
        "hints": [
            "withdraw-тың бірінші жолы - тексеріс: amount > balance болса, лақтыр. Сосын ғана balance -= amount.",
            "Қалдықтың дәл өзін шешуге болады: шарт > (үлкен), >= емес.",
            "WITHDRAW-тағы қателер реті DEPOSIT-тағыдай: сома, шот, сосын қаражат.",
        ],
        "review": [
            "Әр тексеріс өзгерістен бұрын: ERROR болған команда қалдықты өзгертпейді.",
            "Шекара дұрыс: қалдықтың дәл өзін шешуге болады.",
            "Қате хабарлары бір жерде басылады: main-дегі catch.",
        ],
        "wrongs": [
            {"id": "ge", "title": "> орнына >=", "why": "Қалдықтың дәл өзін шешуге тыйым салынып қалған: 50.00 бар шоттан 50.00 шешу ERROR береді.",
             "cpp": [("if (amount > balance) throw", "if (amount >= balance) throw")], "java": [("if (amount > balance) throw", "if (amount >= balance) throw")]},
            {"id": "nocheck", "title": "Тексеріс жоқ", "why": "Қаражат тексерілмейді: қалдық теріс болып кетеді, ал банк бұл шотқа кредит бермеген.",
             "both": [("        checkWithdraw(amount);\n        balance -= amount;", "        balance -= amount;")]},
            {"id": "after", "title": "Алдымен өзгерт, сосын тексер", "why": "Қалдық азайтылып барып тексеріледі: ERROR басылады, бірақ қалдық теріс күйінде қалады. Ерекшелік лақтырылған соң өзгерісті ешкім кері қайтармайды.",
             "cpp": [("        checkWithdraw(amount);\n        balance -= amount;", "        balance -= amount;\n        if (balance < 0) throw runtime_error(\"insufficient funds\");")],
             "java": [("        checkWithdraw(amount);\n        balance -= amount;", "        balance -= amount;\n        if (balance < 0) throw new IllegalStateException(\"insufficient funds\");")]},
        ],
    },
    {
        "id": "s3", "title": "Аударым: бәрі немесе ештеңе",
        "big": "TRANSFER және REPORT: екі шот бірге өзгереді, банктегі ақшаның жалпы сомасы сақталады.",
        "ticket": "Клиент ақшаны басқа шотқа аудара алуы керек. Аударым екі қадамнан тұрады: бір шоттан шешу және екіншісіне салу. Банк үшін ең қауіптісі - жарты аударым: ақша бір шоттан кетіп, екіншісіне жетпеуі не керісінше. REPORT банктегі барлық ақшаны санайды, ал аударым бұл соманы өзгертпеуі керек.",
        "commands": [
            ("TRANSFER from to amount", "OK fromBalance toBalance", "Ақшаны аударады; екі шоттың жаңа қалдығын басады, алдымен жіберушінікі."),
            ("REPORT", "ACCOUNTS n TOTAL sum", "Шоттар саны және барлық қалдықтың қосындысы."),
        ],
        "errors": [
            "Сома: ERROR invalid amount.",
            "Жіберуші шот, сосын алушы шот жоқ - ERROR no such account.",
            "Шоттың өзіне аудару - ERROR same account.",
            "Жіберушіде қаражат жетпейді - ERROR insufficient funds, екі шот та өзгермейді.",
        ],
        "learn": [
            ("Атомарлық: алдымен бәрін тексер", "Аударым не толық орындалады, не мүлдем орындалмайды. Ең қарапайым жолы - өзгертпес бұрын сәтсіз болуы мүмкін барлық шартты тексеру: шоттар бар, екеуі әр түрлі, қаражат жетеді. Сосын ғана шешу және салу. Тексеріс өтсе, кейінгі екі қадам сәтсіз бола алмайды.", None),
            ("Инвариант", "Инвариант - қандай команда келсе де бағдарлама бұзбайтын ереже. Бұл банкте: аударым REPORT-тағы жалпы соманы өзгертпейді, ал DEPOSIT пен WITHDRAW оны дәл сол сомаға өзгертеді. Тесттерің өтсе де, кодыңды осы ережемен тексер: аударымнан бұрын және кейін REPORT басып көр.", None),
        ],
        "hints": [
            "transfer әдісін Bank-қа жаз: екі шотты find арқылы ал, сосын from == to тексер.",
            "Жіберушінің қаражатын шешпес бұрын тексер (2-кезеңдегі тексерісті бөлек әдіс қыл: checkWithdraw). Сосын withdraw және deposit.",
            "Шығыс: екі шоттың аударымнан кейінгі қалдығы, алдымен жіберушінікі.",
        ],
        "review": [
            "Сәтсіз аударым екі шотты да өзгертпейді.",
            "Қателер реті: сома, жіберуші, алушы, бір шот, қаражат.",
            "REPORT аударымнан бұрын және кейін бірдей.",
        ],
        "wrongs": [
            {"id": "half", "title": "Жарты аударым", "why": "Алушыға ақша алдымен салынады, сосын жіберушіден шешіледі. Жіберушіде қаражат жетпесе, ерекшелік шығады, бірақ алушы ақшаны алып қалады: банкте ақша жоқтан пайда болды.",
             "both": [("        a.checkWithdraw(amount);   // алдымен тексеру: сәтсіз болса, ешбір шот өзгермейді\n        a.withdraw(amount);\n        b.deposit(amount);",
                       "        b.deposit(amount);\n        a.withdraw(amount);")]},
            {"id": "same", "title": "Өзіне аудару", "why": "from == to тексерілмейді: TRANSFER 1 1 5.00 қате орнына OK береді.",
             "cpp": [("        if (from == to) throw runtime_error(\"same account\");\n", "")], "java": [("        if (from == to) throw new IllegalArgumentException(\"same account\");\n", "")]},
            {"id": "order", "title": "«Бір шот» тым ерте тексерілген", "why": "TRANSFER 7 7 1.00: 7-шот жоқ, бірақ бағдарлама «same account» дейді. Хаттамада алдымен шоттардың бар-жоғы тексеріледі.",
             "cpp": [("        Account& a = find(from);\n        Account& b = find(to);\n        if (from == to) throw runtime_error(\"same account\");",
                      "        if (from == to) throw runtime_error(\"same account\");\n        Account& a = find(from);\n        Account& b = find(to);")],
             "java": [("        Account a = find(from);\n        Account b = find(to);\n        if (from == to) throw new IllegalArgumentException(\"same account\");",
                       "        if (from == to) throw new IllegalArgumentException(\"same account\");\n        Account a = find(from);\n        Account b = find(to);")]},
        ],
    },
    {
        "id": "s4", "title": "Үзінді көшірме",
        "big": "STATEMENT: әр шоттың операциялар тарихы - құрама дерек және тізім.",
        "ticket": "Клиент шотындағы әр өзгерістің себебін көргісі келеді. Әр шот өз тарихын жүргізеді: ашылуы, салым, шешу, аударым. Сәтсіз команда тарихқа жазылмайды.",
        "commands": [
            ("STATEMENT id", "STATEMENT id owner k, сосын k жол: seq KIND ±amount balance", "Шоттың тарихы: реттік нөмір (1-ден), операция түрі, таңбасы бар сома және операциядан кейінгі қалдық."),
        ],
        "kinds": [("OPEN", "+", "шот ашылды, сомасы - бастапқы сома (0.00 болса да)"), ("DEPOSIT", "+", "салым"), ("WITHDRAW", "-", "шешу"),
                  ("TRANSFER_OUT", "-", "аударым, жіберушінің тарихында"), ("TRANSFER_IN", "+", "аударым, алушының тарихында")],
        "errors": [
            "Шот жоқ - ERROR no such account.",
            "Сәтсіз операция тарихқа жазылмайды.",
        ],
        "learn": [
            ("Құрама дерек: бір операция - бір жазба", "Операцияның төрт бөлігі бар: нөмірі, түрі, сомасы, кейінгі қалдығы. Оларды бір struct / class-қа жинап, шоттың ішіндегі vector<Transaction> (Java-да ArrayList<Transaction>) тізіміне қосамыз. Тарих - шоттың өз жауапкершілігі: оны Account әдістері жазады, Bank емес.", None),
            ("Тарихты бір жерде жаз", "record(...) шақыруын әр командаға бөлек қоссаң, біреуі ұмытылады. Оны қалдықты өзгертетін әдістің ішіне қой: deposit(amount, kind), withdraw(amount, kind). Аударым сол әдістерді TRANSFER_IN / TRANSFER_OUT түрімен шақырады. Жазба қалдық өзгергеннен кейін жасалады: сонда «кейінгі қалдық» дұрыс болады.", None),
        ],
        "hints": [
            "Transaction: seq, kind, amount, after. seq = тарихтың ұзындығы + 1.",
            "Шот ашылғанда бірінші жазба OPEN, сомасы бастапқы сома (0.00 болса да).",
            "Таңба: сома теріс емес болса, алдына + қой; теріс сомаға money(...) минусты өзі қосады.",
        ],
        "review": [
            "Тарих шоттың ішінде, оны тек шоттың әдістері өзгертеді.",
            "Сәтсіз команда тарихқа жазылмайды: тексеріс жазбадан бұрын.",
            "Аударым екі шотқа екі жазба қосады: TRANSFER_OUT және TRANSFER_IN.",
        ],
        "wrongs": [
            {"id": "seq0", "title": "Нөмір 0-ден", "why": "seq = history.size(): жазбалар 0, 1, 2 болып нөмірленеді, ал хаттамада 1-ден басталады.",
             "cpp": [("e.seq = (int)history.size() + 1;", "e.seq = (int)history.size();")], "java": [("new Transaction(history.size() + 1,", "new Transaction(history.size(),")]},
            {"id": "swap", "title": "Аударымның түрлері ауысқан", "why": "Жіберушіге TRANSFER_IN, алушыға TRANSFER_OUT жазылған: түрі сомалардың таңбасымен сәйкес келмейді.",
             "both": [("a.withdraw(amount, \"TRANSFER_OUT\");\n        b.deposit(amount, \"TRANSFER_IN\");", "a.withdraw(amount, \"TRANSFER_IN\");\n        b.deposit(amount, \"TRANSFER_OUT\");")]},
            {"id": "before", "title": "Жазба өзгерістен бұрын", "why": "deposit алдымен жазба жасап, сосын қалдықты өзгертеді: «кейінгі қалдық» бағанында ескі қалдық тұрады.",
             "both": [("        balance += amount;\n        record(kind, amount);", "        record(kind, amount);\n        balance += amount;")]},
        ],
    },
    {
        "id": "s5", "title": "Шот түрлері",
        "big": "SAVINGS, CREDIT, MONTH: мұрагерлік, виртуал әдістер, полиморфизм.",
        "ticket": "Банк екі жаңа өнім шығарады. Жинақ шоты айына 1% пайыз әкеледі, бірақ айына екі рет қана ақша шешуге не аударуға болады. Кредит шотының қалдығы теріс бола алады, бірақ кредит шегінен төмен емес; ай соңында теріс қалдыққа 2% комиссия алынады. MONTH айды жабады. OPEN бұрынғыдай кәдімгі шот ашады.",
        "commands": [
            ("SAVINGS owner amount", "OK id", "Жинақ шотын ашады."),
            ("CREDIT owner amount limit", "OK id", "Кредит шотын ашады: қалдық -limit-ке дейін түсе алады."),
            ("MONTH", "OK", "Ай соңы: жинақ шоттарына пайыз, кредит шоттарынан комиссия, шешу санағыштары нөлденеді."),
        ],
        "errors": [
            "Жинақ: айына ең көбі 2 сәтті шешу не шығыс аударым. Үшіншісі - ERROR withdrawal limit (қаражат тексерісінен бұрын).",
            "Жинақ, MONTH: пайыз - қалдықтың 1%-ы, тиынға дейін төмен дөңгелектенеді; 0-ден үлкен болса, тарихқа INTEREST жазбасы.",
            "Кредит: қалдық - сома ≥ -limit болса, шешуге болады; әйтпесе ERROR insufficient funds.",
            "Кредит, MONTH: қалдық теріс болса, комиссия - қарыздың 2%-ы, төмен дөңгелектенеді; 0-ден үлкен болса, тарихқа FEE жазбасы.",
            "Кәдімгі шот бұрынғыдай; MONTH оны өзгертпейді.",
        ],
        "learn": [
            ("Мұрагерлік: ортағы - базада, ерекшесі - ұрпақта", "Savings пен Credit - бұлар да Account. Нөмір, ие, қалдық, тарих, deposit бәріне ортақ, сондықтан базалық класта қалады. Әр түрде өзгеше тек үш нәрсе: шешуге рұқсат (checkWithdraw), шешуден кейінгі әрекет (afterWithdraw) және ай соңы (monthEnd). Осылар виртуал әдіс болады.", None),
            ("Полиморфизм: түрін сұрамай шақыру", "Bank шоттың түрін тексермейді (if type == ... жоқ). Ол әр шотқа monthEnd() шақырады, ал қай нұсқасы орындалатынын нысанның өзі шешеді. Жаңа шот түрі қосылса, Bank өзгермейді.", None),
            ("C++: көрсеткіш және virtual", "vector<Account>-қа Savings салсаң, тек Account бөлігі көшіріледі (object slicing): ұрпақтың өрістері мен әдістері жоғалады. Сондықтан тізім vector<Account*>, нысандар new арқылы жасалады, ал Bank-тың деструкторы оларды delete етеді. Базалық әдіс virtual болмаса, Account& арқылы шақыру әрқашан базалық нұсқаны орындайды. Деструктор да virtual: ұрпақ нысаны базаның көрсеткіші арқылы өшіріледі.", "slice"),
            ("Java: @Override", "Java-да әдістер әдепкіде виртуал, ал нысан айнымалысы - сілтеме, сондықтан ArrayList<Account> ұрпақтарды жоғалтпайды. Қауіп басқа жерде: әдістің атын не параметрін қате жазсаң, ол үстінен жазбайды, жаңа әдіс болып қала береді. @Override мұндай қатені компиляция кезінде ұстайды.", None),
        ],
        "hints": [
            "Account-қа виртуал әдістер қос: checkWithdraw, afterWithdraw (бос), monthEnd (бос), type() және limit(). withdraw ішінде: checkWithdraw, қалдықты азайту, afterWithdraw, жазба.",
            "Savings: withdrawals санағышы. checkWithdraw-да алдымен шек (withdrawals >= 2), сосын қаражат. Аударым да withdraw арқылы өтеді, сондықтан ол да саналады.",
            "Пайыз: balance / 100 (бүтін бөлу төмен дөңгелектейді). Комиссия: -balance * 2 / 100. Кредиттің шарты: balance - amount < -limit болғанда ғана қате.",
        ],
        "review": [
            "Bank шоттың түрін if-пен тексермейді: түрге тән мінез виртуал әдістерде.",
            "C++: шоттар көрсеткішпен сақталады, Bank-тың деструкторы оларды өшіреді, базалық деструктор virtual.",
            "Java: үстінен жазылған әр әдісте @Override.",
            "Шешу шегі қаражат тексерісінен бұрын, MONTH санағышты нөлдейді.",
        ],
        "wrongs": [
            {"id": "reset", "title": "Санағыш нөлденбейді", "why": "MONTH шешу санағышын нөлдемейді: жинақ шотынан келесі айда да ақша шешу мүмкін болмайды.",
             "both": [("if (interest > 0) deposit(interest, \"INTEREST\");\n        withdrawals = 0;", "if (interest > 0) deposit(interest, \"INTEREST\");")]},
            {"id": "ceil", "title": "Пайыз жоғары дөңгелектенген", "why": "(balance + 99) / 100: 99.99 теңгеге 1 тиын пайыз қосылады. Хаттама бойынша төмен дөңгелектенеді: 0 тиын.",
             "cpp": [("long long interest = balance / 100;", "long long interest = (balance + 99) / 100;")], "java": [("long interest = balance / 100;", "long interest = (balance + 99) / 100;")]},
            {"id": "edge", "title": "Кредит шегі: < орнына <=", "why": "Қалдықты дәл -limit-ке дейін түсіруге тыйым салынған: 100.00 шегі бар бос кредит шотынан 100.00 шешу ERROR береді.",
             "both": [("if (balance - amount < -creditLimit)", "if (balance - amount <= -creditLimit)")]},
            {"id": "poly", "title": "Полиморфизм үзілген",
             "why": {"cpp": "Account::checkWithdraw виртуал емес: Account& арқылы шақырылғанда әрқашан базалық нұсқа орындалады. Жинақтың шегі жұмыс істемейді, ал кредит шотынан қарызға шешу мүмкін болмайды.",
                     "java": "Savings-те әдістің аты қате (checkWithDraw) және @Override жоқ: бұл үстінен жазу емес, жаңа әдіс. Шешу шегі жұмыс істемейді. @Override болса, javac бұл қатені бірден көрсетер еді."},
             "cpp": [("    virtual void checkWithdraw(long long amount) {", "    void checkWithdraw(long long amount) {")],
             "java": [("    @Override\n    void checkWithdraw(long amount) {\n        if (withdrawals >= 2)", "    void checkWithDraw(long amount) {\n        if (withdrawals >= 2)")]},
        ],
    },
    {
        "id": "s6", "title": "Сақтау және қалпына келтіру",
        "big": "SAVE және LOAD: күйді мәтінге жазу және қайта оқу; файлдар.",
        "ticket": "Бағдарлама жабылса, банк шоттарды жоғалтпауы керек. SAVE барлық шоттың күйін мәтін пішімінде жазады, LOAD сондай мәтіннен күйді толық қалпына келтіреді. Нақты банкте бұл мәтін файлға жазылады. Бұл тренажерде ол шығыс пен кіріс арқылы өтеді (браузердегі бағдарламаның файлы жоқ), ал файлмен жұмыс істейтін нұсқасы төменде.",
        "commands": [
            ("SAVE", "SNAPSHOT n, сосын n жол: id TYPE owner balance limit", "TYPE - CURRENT, SAVINGS не CREDIT; limit тек кредитте 0.00-ден өзгеше."),
            ("LOAD n", "OK n", "Келесі n жол SAVE пішімінде (id-лар 1-ден n-ге дейін ретімен). Бұрынғы барлық шот жойылып, жүктелгендермен ауыстырылады."),
        ],
        "errors": [
            "LOAD-тан кейін әр шоттың тарихы бір жазбадан тұрады: 1 LOAD ±balance balance.",
            "Жүктелген шот өз түрінің ережесімен жұмыс істейді: жинақтың шешу санағышы 0-ден басталады.",
            "LOAD 0 барлық шотты жояды.",
        ],
        "learn": [
            ("Сериализация: нысан - мәтін - нысан", "Нысанды сақтау үшін оны қалпына келтіруге жететін өрістерін жазамыз: нөмір, түр, ие, қалдық, шек. Тарих сақталмайды (бұл тапсырыстың шешімі). Оқығанда түріне қарап дұрыс класты жасаймыз: SAVINGS - Savings, CREDIT - Credit. Бұл - түрі мәтінмен берілген нысанды жасаудың қарапайым «фабрикасы».", None),
            ("Файлмен жұмыс", "Файлға жазу және оқу cin мен cout-қа ұқсайды: C++-та ofstream пен ifstream, Java-да PrintWriter мен Scanner(File). Айырмасы - файл ашылмауы мүмкін: C++-та ағынның күйін тексер (if (!in)), Java-да FileNotFoundException-ды ұста. Төмендегі бағдарламалар g++ және javac-пен іске қосылып тексерілген.", "file"),
        ],
        "hints": [
            "SAVE: әр шот үшін id, type(), owner, money(balance), money(limit()). Кәдімгі және жинақ шотының limit()-і 0.",
            "LOAD: алдымен бұрынғы шоттарды өшір (C++-та delete-ті де ұмытпа), сосын n жолды оқы. Теріс қалдық: бірінші таңба '-' болса, қалғанын parseMoney-мен оқып, таңбасын ауыстыр.",
            "Жаңа нысанның конструкторы OPEN жазбасын қосады. Жүктелген шотқа restore(balance) әдісі керек: тарихты тазалап, LOAD жазбасын қосады.",
        ],
        "review": [
            "LOAD бұрынғы күйді толық ауыстырады: ескі шоттар да, ескі тарих та қалмайды.",
            "C++: ескі нысандар delete етіледі, жад ағып кетпейді.",
            "SAVE пен LOAD бір пішімде: SAVE-тің жолдарын LOAD-қа берсең, шоттар өзгермейді (тарихтан басқасы).",
        ],
        "wrongs": [
            {"id": "noclear", "title": "LOAD ескі шоттарды өшірмейді", "why": "Жүктелген шоттар ескілердің соңына қосылады: 1-шот әлі ескі шот, ал жаңалары басқа орында тұр.",
             "cpp": [("        clear();\n        for (int i = 0; i < n; i++) {", "        for (int i = 0; i < n; i++) {")],
             "java": [("        accounts.clear();\n        for (int i = 0; i < n; i++) {", "        for (int i = 0; i < n; i++) {")]},
            {"id": "history", "title": "Тарих тазаланбайды", "why": "Жүктелген шоттың тарихында конструктордың «OPEN +0.00» жазбасы қалады: STATEMENT бір емес, екі жазба көрсетеді.",
             "both": [("        history.clear();\n        balance = amount;", "        balance = amount;")]},
            {"id": "sign", "title": "Теріс қалдық оқылмайды", "why": "Қалдық тікелей parseMoney-ге беріледі: «-5.00» дұрыс сома емес, LOAD ортасында ерекшелік шығады да, қалған жолдар команда болып оқылады.",
             "cpp": [("long long b = bal[0] == '-' ? -parseMoney(bal.substr(1)) : parseMoney(bal);", "long long b = parseMoney(bal);")],
             "java": [("long b = bal.charAt(0) == '-' ? -Money.parse(bal.substring(1)) : Money.parse(bal);", "long b = Money.parse(bal);")]},
        ],
    },
]
