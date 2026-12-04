#include <iostream>
#include <string>
#include <vector>
#include <stdexcept>
using namespace std;

// Ақша тиынмен, бүтін санмен сақталады: "12.50" -> 1250. double қолданылмайды.
long long parseMoney(string s) {
    if (s.size() < 4 || s.size() > 13) throw invalid_argument("invalid amount");
    long long v = 0;
    for (int i = 0; i < (int)s.size(); i++) {
        if (i == (int)s.size() - 3) {
            if (s[i] != '.') throw invalid_argument("invalid amount");
        } else {
            if (s[i] < '0' || s[i] > '9') throw invalid_argument("invalid amount");
            v = v * 10 + (s[i] - '0');
        }
    }
    return v;
}

string money(long long v) {
    string sign = "";
    if (v < 0) { sign = "-"; v = -v; }
    long long c = v % 100;
    string cents = to_string(c);
    if (c < 10) cents = "0" + cents;
    return sign + to_string(v / 100) + "." + cents;
}
//#if 4

struct Transaction {
    int seq;
    string kind;
    long long amount;
    long long after;
};
//#end

class Account {
protected:
    int id;
    string owner;
    long long balance;
//#if 4
    vector<Transaction> history;
//#end
public:
    Account(int id, string owner, long long initial) {
        this->id = id;
        this->owner = owner;
        this->balance = initial;
//#if 4
        record("OPEN", initial);
//#end
    }
//#if 5
    virtual ~Account() {}
//#end
    int getId() { return id; }
    string getOwner() { return owner; }
    long long getBalance() { return balance; }
//#if 4
    void record(string kind, long long amount) {
        Transaction e;
        e.seq = (int)history.size() + 1;
        e.kind = kind;
        e.amount = amount;
        e.after = balance;
        history.push_back(e);
    }
    void printStatement() {
        cout << "STATEMENT " << id << " " << owner << " " << history.size() << endl;
        for (int i = 0; i < (int)history.size(); i++) {
            Transaction e = history[i];
            cout << e.seq << " " << e.kind << " " << (e.amount >= 0 ? "+" : "") << money(e.amount) << " " << money(e.after) << endl;
        }
    }
//#end
//#if 1-3
    void deposit(long long amount) {
        balance += amount;
    }
//#end
//#if 4
    void deposit(long long amount, string kind) {
        balance += amount;
        record(kind, amount);
    }
//#end
//#if 2-4
    void checkWithdraw(long long amount) {
        if (amount > balance) throw runtime_error("insufficient funds");
    }
//#end
//#if 2-3
    void withdraw(long long amount) {
        checkWithdraw(amount);
        balance -= amount;
    }
//#end
//#if 4
    void withdraw(long long amount, string kind) {
        checkWithdraw(amount);
        balance -= amount;
//#if 5
        afterWithdraw();
//#end
        record(kind, -amount);
    }
//#end
//#if 5
    virtual string type() { return "CURRENT"; }
    virtual long long limit() { return 0; }
    virtual void checkWithdraw(long long amount) {
        if (amount > balance) throw runtime_error("insufficient funds");
    }
    virtual void afterWithdraw() {}
    virtual void monthEnd() {}
//#end
//#if 6
    void restore(long long amount) {
        history.clear();
        balance = amount;
        record("LOAD", amount);
    }
//#end
};
//#if 5

class Savings : public Account {
    int withdrawals;
public:
    Savings(int id, string owner, long long initial) : Account(id, owner, initial) { withdrawals = 0; }
    string type() { return "SAVINGS"; }
    void checkWithdraw(long long amount) {
        if (withdrawals >= 2) throw runtime_error("withdrawal limit");
        if (amount > balance) throw runtime_error("insufficient funds");
    }
    void afterWithdraw() { withdrawals++; }
    void monthEnd() {
        long long interest = balance / 100;   // 1%, тиынға дейін төмен дөңгелектенеді
        if (interest > 0) deposit(interest, "INTEREST");
        withdrawals = 0;
    }
};

class Credit : public Account {
    long long creditLimit;
public:
    Credit(int id, string owner, long long initial, long long creditLimit) : Account(id, owner, initial) { this->creditLimit = creditLimit; }
    string type() { return "CREDIT"; }
    long long limit() { return creditLimit; }
    void checkWithdraw(long long amount) {
        if (balance - amount < -creditLimit) throw runtime_error("insufficient funds");
    }
    void monthEnd() {
        if (balance < 0) {
            long long fee = -balance * 2 / 100;   // 2%, төмен дөңгелектенеді
            if (fee > 0) withdrawFee(fee);
        }
    }
    void withdrawFee(long long fee) {
        balance -= fee;
        record("FEE", -fee);
    }
};
//#end

class Bank {
//#if 1-4
    vector<Account> accounts;   // id = орны + 1: шоттар өшірілмейді, сондықтан id-лар 1, 2, 3, ...
//#end
//#if 5
    vector<Account*> accounts;   // көрсеткіш: Savings пен Credit нысандары өз әдістерімен жұмыс істеуі үшін (полиморфизм)
//#end
public:
//#if 5
    ~Bank() { clear(); }
    void clear() {
        for (int i = 0; i < (int)accounts.size(); i++) delete accounts[i];
        accounts.clear();
    }
//#end
//#if 1-4
    int open(string owner, long long initial) {
        int id = (int)accounts.size() + 1;
        accounts.push_back(Account(id, owner, initial));
        return id;
    }
//#end
//#if 5
    int nextId() { return (int)accounts.size() + 1; }
    int add(Account* a) {
        accounts.push_back(a);
        return a->getId();
    }
//#end
    Account& find(int id) {
        if (id < 1 || id > (int)accounts.size()) throw runtime_error("no such account");
//#if 1-4
        return accounts[id - 1];
//#end
//#if 5
        return *accounts[id - 1];
//#end
    }
//#if 3
    void transfer(int from, int to, long long amount) {
        Account& a = find(from);
        Account& b = find(to);
        if (from == to) throw runtime_error("same account");
        a.checkWithdraw(amount);   // алдымен тексеру: сәтсіз болса, ешбір шот өзгермейді
//#if 3-3
        a.withdraw(amount);
        b.deposit(amount);
//#end
//#if 4
        a.withdraw(amount, "TRANSFER_OUT");
        b.deposit(amount, "TRANSFER_IN");
//#end
    }
    void report() {
        long long total = 0;
        for (int i = 0; i < (int)accounts.size(); i++) total += find(i + 1).getBalance();
        cout << "ACCOUNTS " << accounts.size() << " TOTAL " << money(total) << endl;
    }
//#end
//#if 5
    void monthEnd() {
        for (int i = 0; i < (int)accounts.size(); i++) accounts[i]->monthEnd();
    }
//#end
//#if 6
    void save() {
        cout << "SNAPSHOT " << accounts.size() << endl;
        for (int i = 0; i < (int)accounts.size(); i++) {
            Account* a = accounts[i];
            cout << a->getId() << " " << a->type() << " " << a->getOwner() << " " << money(a->getBalance()) << " " << money(a->limit()) << endl;
        }
    }
    void load(int n) {   // жолдар: id TYPE owner balance limit, id-лар 1-ден n-ге дейін ретімен
        clear();
        for (int i = 0; i < n; i++) {
            int id;
            string type, owner, bal, lim;
            cin >> id >> type >> owner >> bal >> lim;
            Account* a;
            if (type == "SAVINGS") a = new Savings(id, owner, 0);
            else if (type == "CREDIT") a = new Credit(id, owner, 0, parseMoney(lim));
            else a = new Account(id, owner, 0);
            long long b = bal[0] == '-' ? -parseMoney(bal.substr(1)) : parseMoney(bal);
            a->restore(b);
            add(a);
        }
    }
//#end
};

int main() {
    Bank bank;
    string cmd;
    while (cin >> cmd) {
        try {
            if (cmd == "OPEN") {
                string owner, amount;
                cin >> owner >> amount;
                long long v = parseMoney(amount);
//#if 1-4
                cout << "OK " << bank.open(owner, v) << endl;
//#end
//#if 5
                cout << "OK " << bank.add(new Account(bank.nextId(), owner, v)) << endl;
//#end
            } else if (cmd == "DEPOSIT") {
                int id;
                string amount;
                cin >> id >> amount;
                long long v = parseMoney(amount);
                if (v <= 0) throw invalid_argument("invalid amount");
                Account& a = bank.find(id);
//#if 1-3
                a.deposit(v);
//#end
//#if 4
                a.deposit(v, "DEPOSIT");
//#end
                cout << "OK " << money(a.getBalance()) << endl;
            } else if (cmd == "BALANCE") {
                int id;
                cin >> id;
                cout << money(bank.find(id).getBalance()) << endl;
//#if 2
            } else if (cmd == "WITHDRAW") {
                int id;
                string amount;
                cin >> id >> amount;
                long long v = parseMoney(amount);
                if (v <= 0) throw invalid_argument("invalid amount");
                Account& a = bank.find(id);
//#if 2-3
                a.withdraw(v);
//#end
//#if 4
                a.withdraw(v, "WITHDRAW");
//#end
                cout << "OK " << money(a.getBalance()) << endl;
//#end
//#if 3
            } else if (cmd == "TRANSFER") {
                int from, to;
                string amount;
                cin >> from >> to >> amount;
                long long v = parseMoney(amount);
                if (v <= 0) throw invalid_argument("invalid amount");
                bank.transfer(from, to, v);
                cout << "OK " << money(bank.find(from).getBalance()) << " " << money(bank.find(to).getBalance()) << endl;
            } else if (cmd == "REPORT") {
                bank.report();
//#end
//#if 4
            } else if (cmd == "STATEMENT") {
                int id;
                cin >> id;
                bank.find(id).printStatement();
//#end
//#if 5
            } else if (cmd == "SAVINGS") {
                string owner, amount;
                cin >> owner >> amount;
                long long v = parseMoney(amount);
                cout << "OK " << bank.add(new Savings(bank.nextId(), owner, v)) << endl;
            } else if (cmd == "CREDIT") {
                string owner, amount, limit;
                cin >> owner >> amount >> limit;
                long long v = parseMoney(amount);
                long long l = parseMoney(limit);
                cout << "OK " << bank.add(new Credit(bank.nextId(), owner, v, l)) << endl;
            } else if (cmd == "MONTH") {
                bank.monthEnd();
                cout << "OK" << endl;
//#end
//#if 6
            } else if (cmd == "SAVE") {
                bank.save();
            } else if (cmd == "LOAD") {
                int n;
                cin >> n;
                bank.load(n);
                cout << "OK " << n << endl;
//#end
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
