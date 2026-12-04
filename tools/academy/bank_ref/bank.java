import java.util.ArrayList;
import java.util.Scanner;

class Money {
    // Ақша тиынмен, бүтін санмен сақталады: "12.50" -> 1250. double қолданылмайды.
    static long parse(String s) {
        if (s.length() < 4 || s.length() > 13) throw new IllegalArgumentException("invalid amount");
        long v = 0;
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (i == s.length() - 3) {
                if (c != '.') throw new IllegalArgumentException("invalid amount");
            } else {
                if (c < '0' || c > '9') throw new IllegalArgumentException("invalid amount");
                v = v * 10 + (c - '0');
            }
        }
        return v;
    }

    static String format(long v) {
        String sign = "";
        if (v < 0) { sign = "-"; v = -v; }
        long c = v % 100;
        String cents = "" + c;
        if (c < 10) cents = "0" + cents;
        return sign + (v / 100) + "." + cents;
    }
}
//#if 4

class Transaction {
    int seq;
    String kind;
    long amount;
    long after;

    Transaction(int seq, String kind, long amount, long after) {
        this.seq = seq;
        this.kind = kind;
        this.amount = amount;
        this.after = after;
    }
}
//#end

class Account {
    protected int id;
    protected String owner;
    protected long balance;
//#if 4
    protected ArrayList<Transaction> history = new ArrayList<>();
//#end

    Account(int id, String owner, long initial) {
        this.id = id;
        this.owner = owner;
        this.balance = initial;
//#if 4
        record("OPEN", initial);
//#end
    }

    int getId() { return id; }
    String getOwner() { return owner; }
    long getBalance() { return balance; }
//#if 4

    void record(String kind, long amount) {
        history.add(new Transaction(history.size() + 1, kind, amount, balance));
    }

    void printStatement() {
        System.out.println("STATEMENT " + id + " " + owner + " " + history.size());
        for (Transaction t : history) {
            System.out.println(t.seq + " " + t.kind + " " + (t.amount >= 0 ? "+" : "") + Money.format(t.amount) + " " + Money.format(t.after));
        }
    }
//#end
//#if 1-3

    void deposit(long amount) {
        balance += amount;
    }
//#end
//#if 4

    void deposit(long amount, String kind) {
        balance += amount;
        record(kind, amount);
    }
//#end
//#if 2

    void checkWithdraw(long amount) {
        if (amount > balance) throw new IllegalStateException("insufficient funds");
    }
//#end
//#if 2-3

    void withdraw(long amount) {
        checkWithdraw(amount);
        balance -= amount;
    }
//#end
//#if 4

    void withdraw(long amount, String kind) {
        checkWithdraw(amount);
        balance -= amount;
//#if 5
        afterWithdraw();
//#end
        record(kind, -amount);
    }
//#end
//#if 5

    String type() { return "CURRENT"; }
    long limit() { return 0; }
    void afterWithdraw() {}
    void monthEnd() {}
//#end
//#if 6

    void restore(long amount) {
        history.clear();
        balance = amount;
        record("LOAD", amount);
    }
//#end
}
//#if 5

class Savings extends Account {
    private int withdrawals = 0;

    Savings(int id, String owner, long initial) { super(id, owner, initial); }

    @Override
    String type() { return "SAVINGS"; }

    @Override
    void checkWithdraw(long amount) {
        if (withdrawals >= 2) throw new IllegalStateException("withdrawal limit");
        if (amount > balance) throw new IllegalStateException("insufficient funds");
    }

    @Override
    void afterWithdraw() { withdrawals++; }

    @Override
    void monthEnd() {
        long interest = balance / 100;   // 1%, тиынға дейін төмен дөңгелектенеді
        if (interest > 0) deposit(interest, "INTEREST");
        withdrawals = 0;
    }
}

class Credit extends Account {
    private long creditLimit;

    Credit(int id, String owner, long initial, long creditLimit) {
        super(id, owner, initial);
        this.creditLimit = creditLimit;
    }

    @Override
    String type() { return "CREDIT"; }

    @Override
    long limit() { return creditLimit; }

    @Override
    void checkWithdraw(long amount) {
        if (balance - amount < -creditLimit) throw new IllegalStateException("insufficient funds");
    }

    @Override
    void monthEnd() {
        if (balance < 0) {
            long fee = -balance * 2 / 100;   // 2%, төмен дөңгелектенеді
            if (fee > 0) {
                balance -= fee;
                record("FEE", -fee);
            }
        }
    }
}
//#end

class Bank {
    private ArrayList<Account> accounts = new ArrayList<>();   // id = орны + 1: шоттар өшірілмейді

    int nextId() { return accounts.size() + 1; }

    int add(Account a) {
        accounts.add(a);
        return a.getId();
    }

    Account find(int id) {
        if (id < 1 || id > accounts.size()) throw new IllegalArgumentException("no such account");
        return accounts.get(id - 1);
    }
//#if 3

    void transfer(int from, int to, long amount) {
        Account a = find(from);
        Account b = find(to);
        if (from == to) throw new IllegalArgumentException("same account");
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
        long total = 0;
        for (Account a : accounts) total += a.getBalance();
        System.out.println("ACCOUNTS " + accounts.size() + " TOTAL " + Money.format(total));
    }
//#end
//#if 5

    void monthEnd() {
        for (Account a : accounts) a.monthEnd();
    }
//#end
//#if 6

    void save() {
        System.out.println("SNAPSHOT " + accounts.size());
        for (Account a : accounts) {
            System.out.println(a.getId() + " " + a.type() + " " + a.getOwner() + " " + Money.format(a.getBalance()) + " " + Money.format(a.limit()));
        }
    }

    void load(Scanner in, int n) {   // жолдар: id TYPE owner balance limit, id-лар 1-ден n-ге дейін ретімен
        accounts.clear();
        for (int i = 0; i < n; i++) {
            int id = in.nextInt();
            String type = in.next();
            String owner = in.next();
            String bal = in.next();
            String lim = in.next();
            Account a;
            if (type.equals("SAVINGS")) a = new Savings(id, owner, 0);
            else if (type.equals("CREDIT")) a = new Credit(id, owner, 0, Money.parse(lim));
            else a = new Account(id, owner, 0);
            long b = bal.charAt(0) == '-' ? -Money.parse(bal.substring(1)) : Money.parse(bal);
            a.restore(b);
            add(a);
        }
    }
//#end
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
                    long v = Money.parse(in.next());
                    System.out.println("OK " + bank.add(new Account(bank.nextId(), owner, v)));
                } else if (cmd.equals("DEPOSIT")) {
                    int id = in.nextInt();
                    long v = Money.parse(in.next());
                    if (v <= 0) throw new IllegalArgumentException("invalid amount");
                    Account a = bank.find(id);
//#if 1-3
                    a.deposit(v);
//#end
//#if 4
                    a.deposit(v, "DEPOSIT");
//#end
                    System.out.println("OK " + Money.format(a.getBalance()));
                } else if (cmd.equals("BALANCE")) {
                    System.out.println(Money.format(bank.find(in.nextInt()).getBalance()));
//#if 2
                } else if (cmd.equals("WITHDRAW")) {
                    int id = in.nextInt();
                    long v = Money.parse(in.next());
                    if (v <= 0) throw new IllegalArgumentException("invalid amount");
                    Account a = bank.find(id);
//#if 2-3
                    a.withdraw(v);
//#end
//#if 4
                    a.withdraw(v, "WITHDRAW");
//#end
                    System.out.println("OK " + Money.format(a.getBalance()));
//#end
//#if 3
                } else if (cmd.equals("TRANSFER")) {
                    int from = in.nextInt();
                    int to = in.nextInt();
                    long v = Money.parse(in.next());
                    if (v <= 0) throw new IllegalArgumentException("invalid amount");
                    bank.transfer(from, to, v);
                    System.out.println("OK " + Money.format(bank.find(from).getBalance()) + " " + Money.format(bank.find(to).getBalance()));
                } else if (cmd.equals("REPORT")) {
                    bank.report();
//#end
//#if 4
                } else if (cmd.equals("STATEMENT")) {
                    bank.find(in.nextInt()).printStatement();
//#end
//#if 5
                } else if (cmd.equals("SAVINGS")) {
                    String owner = in.next();
                    long v = Money.parse(in.next());
                    System.out.println("OK " + bank.add(new Savings(bank.nextId(), owner, v)));
                } else if (cmd.equals("CREDIT")) {
                    String owner = in.next();
                    long v = Money.parse(in.next());
                    long limit = Money.parse(in.next());
                    System.out.println("OK " + bank.add(new Credit(bank.nextId(), owner, v, limit)));
                } else if (cmd.equals("MONTH")) {
                    bank.monthEnd();
                    System.out.println("OK");
//#end
//#if 6
                } else if (cmd.equals("SAVE")) {
                    bank.save();
                } else if (cmd.equals("LOAD")) {
                    int n = in.nextInt();
                    bank.load(in, n);
                    System.out.println("OK " + n);
//#end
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
