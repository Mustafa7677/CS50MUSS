# © 2026 AO17 командасы. All Rights Reserved.
"""Code Exam Academy, 1-модуль «The Machine»: 10 сабақтың мазмұны (ағылшынша, AO17-нің өз мазмұны).

Әр сабақ - бір «машина ережесі» және бес бекет (Machine Method):
  rule     - ереже және «машинаны бақыла» (бағдарлама қадаммен орындалады, жад пен шығыс көрінеді);
  trace    - оқушы әр қадамның нәтижесін кестеге жазады, бірінші алшақтық белгіленеді, соңында бүкіл шығыс;
  fade     - сөнетін мысал: толық шешілген мысал → екі бос жол → жолдарды ретке қою (Parsons);
  exam     - емтихан сұрақтары балмен: шығыс, қатені тап және түзет, жетіспейтін жол;
  recall   - аралықты қайталау карталары (Лейтнер қораптары).
Бағдарламалар бейтарап тілде (codeexam_machine.py) жазылады; шығыс, трасса және қабылданатын жауаптар build кезінде есептеледі,
ал tools/codeexam_verify.py олардың бәрін g++ және javac-пен тексереді. 10-сабақ - модуль емтиханы (ереже, емтихан қағазы, қайталау).
"""

MODULE = ("The Machine", "Values, variables, decisions and loops")

LESSONS = [
    # ------------------------------------------------------------------ 1
    {
        "id": "c01", "title": "Programs run top to bottom", "rule_name": "Rule 1 · One statement at a time",
        "big": "The machine runs one statement at a time, from the top, and only a print statement puts text on the output.",
        "rule": (
            "<p>Think of the computer as a machine with two parts you can watch: <b>memory</b>, a row of labelled boxes, and the <b>output</b>, "
            "a strip of paper that only grows. This lesson uses only the output.</p>"
            "<p>The machine starts at the first statement inside <code>main()</code> and runs statements <b>one at a time, top to bottom</b>. "
            "It never looks ahead and never goes back unless a statement tells it to (that comes in lessons 8 and 9).</p>"
            "<p>A print statement adds text to the end of the output. <code>print</code> leaves the paper on the same line; <code>println</code> "
            "also adds a line break. In C++ that is <code>cout &lt;&lt; x</code> and <code>cout &lt;&lt; x &lt;&lt; endl</code>; in Java "
            "<code>System.out.print(x)</code> and <code>System.out.println(x)</code>.</p>"
        ),
        "points": [
            "Statements run in order, one at a time.",
            "Only print statements change the output.",
            "A line break appears only where you ask for one.",
        ],
        "full_program": True,
        "machine": {
            "intro": "Press Step and watch the output strip. Every snippet in this academy runs inside main().",
            "lines": [
                'println("Exam day");',
                'print("C++");',
                'print(" and ");',
                'println("Java");',
                "println();",
                'println("Good luck!");',
            ],
            "notes": {4: "An empty println only ends the line, so an empty line appears."},
        },
        "trace": {
            "intro": "Write exactly what each statement prints. Spaces and line breaks count.",
            "lines": ['print("A");', 'println("B");', 'print("C");', 'print("D");', "println();", 'println("E");'],
        },
        "fade": {
            "pattern": "Build a line in pieces",
            "worked": {
                "lines": ['print("Name: ");', 'println("Aru");', 'print("Score: ");', "print(87);", 'println("/100");'],
                "explain": {
                    0: "print keeps the paper on the same line, so the next text continues after the space.",
                    1: "println finishes the first line.",
                    3: "A number can be printed directly.",
                    4: "The last piece ends the second line.",
                },
            },
            "blanks": {
                "task": "Complete the program so that it prints exactly two lines: City: Almaty and Year: 2027.",
                "lines": ['print("City: ");', 'println("Almaty");', 'print("Year: ");', "println(2027);"],
                "holes": {1: ['println("Almaty");'], 3: ["println(2027);", 'println("2027");']},
            },
            "parsons": {
                "task": "Put the lines in an order that prints 1, 2, 3 on the first line and Go! on the second.",
                "lines": ['print("1, ");', 'print("2, ");', 'println("3");', 'println("Go!");'],
                "fixed": 0,
            },
        },
        "exam": [
            {"type": "output", "marks": 2, "lines": ['print("x");', 'print("y");', "println();", 'println("z");', 'print("w");'],
             "scheme": "1 mark for xy on the first line, 1 mark for z and w on separate lines. No marks lost for a missing final line break."},
            {"type": "bug", "marks": 3, "lines": ['print("Hello");', 'println("World");'], "bug": 0,
             "fixes": ['println("Hello");', 'print("Hello ");', 'print("World");'],
             "scheme": "1 mark for the line, 2 marks for the fix: the first line must end with a line break, so print becomes println."},
            {"type": "fill", "marks": 3, "task": "The program must print Total: 42 on one line.",
             "lines": ['print("Total");', 'print(": ");', 'println("42");'], "hole": 1,
             "accept": ['print(": ");'],
             "scheme": "3 marks for a print (not println) of a colon and a space. println here would split the line."},
        ],
        "cards": [
            ("In what order does the machine run statements?", "One at a time, top to bottom, until a statement changes the flow (if, loops)."),
            ("What is the difference between print and println?", "println adds a line break after the text, print does not. In C++: cout << x << endl ends the line."),
            ("Where does the machine start in a C++ or Java program?", "At the first statement inside main()."),
        ],
    },
    # ------------------------------------------------------------------ 2
    {
        "id": "c02", "title": "A variable is a named box", "rule_name": "Rule 2 · Evaluate right, then overwrite left",
        "big": "An assignment first works out the right side, then overwrites the box on the left; the old value is gone for good.",
        "rule": (
            "<p>A declaration such as <code>int score = 10;</code> creates a <b>box</b> in memory with a name (<code>score</code>), a type "
            "(<code>int</code>) and a value (<code>10</code>).</p>"
            "<p>An assignment <code>score = score + bonus;</code> is not an equation. The machine does two things in order: "
            "<b>1)</b> it evaluates the right side using the values in the boxes right now; <b>2)</b> it puts the result into the box on the left, "
            "<b>overwriting</b> what was there. The old value is not saved anywhere.</p>"
            "<p>Reading a variable copies its value; it does not empty the box. After <code>b = a;</code> both boxes hold the same value, and "
            "changing <code>a</code> later does not change <code>b</code>.</p>"
        ),
        "points": ["A box holds one value at a time.", "The right side is evaluated before the box on the left changes.", "b = a copies a value; the boxes stay independent."],
        "machine": {
            "intro": "Watch the memory boxes. A box flashes when its value changes.",
            "lines": ["int score = 10;", "int bonus = 5;", "score = score + bonus;", "bonus = 0;", 'println(score, " ", bonus);'],
            "notes": {2: "The right side used the old score (10). Only then was the box overwritten.", 3: "Changing bonus does not change score: score already holds its own copy."},
        },
        "trace": {
            "intro": "After each line write the new value of the box that changed. The last line asks for the printed text.",
            "lines": ["int a = 4;", "int b = a;", "a = 9;", "b = b + a;", "a = b - a;", 'println(a, " ", b);'],
        },
        "fade": {
            "pattern": "Swap two boxes with a temporary box",
            "worked": {
                "lines": ["int x = 3;", "int y = 8;", "int temp = x;", "x = y;", "y = temp;", 'println(x, " ", y);'],
                "explain": {
                    2: "Save x before it is overwritten. Without temp, the 3 would be lost on the next line.",
                    3: "Now x holds 8. The old 3 survives only in temp.",
                    4: "y gets the saved value. The swap is complete: 8 3.",
                },
            },
            "blanks": {
                "task": "Swap left and right so that the program prints 2 15.",
                "lines": ["int left = 15;", "int right = 2;", "int temp = left;", "left = right;", "right = temp;", 'println(left, " ", right);'],
                "holes": {3: ["left = right;"], 4: ["right = temp;"]},
            },
            "parsons": {
                "task": "Rotate the three values to the left so that the program prints 2 3 1. The first three lines are fixed.",
                "lines": ["int a = 1;", "int b = 2;", "int c = 3;", "int t = a;", "a = b;", "b = c;", "c = t;", 'println(a, " ", b, " ", c);'],
                "fixed": 3,
            },
        },
        "exam": [
            {"type": "output", "marks": 2, "lines": ["int p = 2;", "int q = p * 3;", "p = q;", "q = p + q;", 'println(p, " ", q);'],
             "scheme": "1 mark for each number. A common wrong answer is 6 8 (using the old p in the last assignment)."},
            {"type": "bug", "marks": 3, "lines": ["int a = 1;", "int b = 7;", "int t = a;", "a = b;", "b = a;", 'println(a, " ", b);'], "bug": 4,
             "fixes": ["b = t;", "t = b;", "a = t;"],
             "scheme": "1 mark for line 5, 2 marks for b = t: after a = b the old value of a lives only in t."},
            {"type": "fill", "marks": 3, "task": "The program must print the coins left after spending: 12.",
             "lines": ["int coins = 20;", "int spent = 8;", "coins = coins - spent;", "println(coins);"], "hole": 2,
             "accept": ["coins = coins - spent;", "coins -= spent;", "coins = -spent + coins;"],
             "scheme": "3 marks for updating coins using both variables. Writing coins = 12 earns no marks: it only works for these numbers."},
        ],
        "cards": [
            ("What happens to the old value when you assign a new one?", "It is overwritten and gone. A box holds one value at a time."),
            ("In x = x + 1, what does the machine do first?", "It evaluates x + 1 with the current x, then stores the result back into x."),
            ("Why do you need a temporary box to swap two variables?", "After a = b the old value of a is lost; temp saves it first."),
        ],
    },
    # ------------------------------------------------------------------ 3
    {
        "id": "c03", "title": "Every box has a type", "rule_name": "Rule 3 · The type decides what fits and how it prints",
        "big": "The type of a box decides which values it can hold and how they look when printed, and C++ and Java print some values differently.",
        "rule": (
            "<p>Every box has a <b>type</b>, fixed when it is declared:</p>"
            "<ul><li><code>int</code>: whole numbers such as 19 or -4;</li><li><code>double</code>: numbers with a fractional part such as 3.5;</li>"
            "<li><code>char</code>: one character such as 'A', stored as its number code (65);</li><li><code>bool</code> (Java: <code>boolean</code>): "
            "<code>true</code> or <code>false</code>;</li><li><code>string</code> (Java: <code>String</code>): text such as \"Dana\".</li></ul>"
            "<p>The machine keeps the same value in both languages, but <b>printing</b> differs. A <code>double</code> holding 3.0 prints as "
            "<code>3</code> in C++ and <code>3.0</code> in Java. A <code>bool</code> prints as <code>1</code>/<code>0</code> in C++ and "
            "<code>true</code>/<code>false</code> in Java. Exams test exactly these details, so always check which language the paper uses.</p>"
        ),
        "points": ["int, double, char, bool, string: choose by what the value means.", "C++: 3.0 prints as 3, true prints as 1.", "Java: 3.0 prints as 3.0, true prints as true."],
        "machine": {
            "intro": "Switch between C++ and Java at the top of the page and run the machine again: the boxes are the same, the output is not.",
            "lines": ['int age = 19;', "double gpa = 3.5;", "char grade = 'A';", "bool passed = true;", 'string name = "Dana";', "double whole = 3.0;",
                      'println(name, " ", age, " ", gpa);', 'println(grade, " ", passed, " ", whole);'],
            "notes": {7: "Compare the two languages here: the bool and the whole-number double print differently."},
        },
        "trace": {
            "intro": "Values in the boxes are the same in both languages. The printed text depends on the language you selected.",
            "lines": ["double price = 2.5;", "int count = 4;", "double total = price * count;", "bool cheap = total < 12.0;", "println(total);", "println(cheap);"],
        },
        "fade": {
            "pattern": "Store each fact in the right type",
            "worked": {
                "lines": ['string city = "Astana";', "int year = 1997;", "double area = 810.2;", "bool capital = true;", 'println(city, " ", year, " ", area, " ", capital);'],
                "explain": {1: "A year is a whole number: int.", 2: "An area has a fractional part: double.", 3: "A yes/no fact: bool (Java: boolean)."},
            },
            "blanks": {
                "task": "Declare a double temp holding 21.5, then a bool warm that is true when temp is above 20.",
                "lines": ['string day = "Monday";', "double temp = 21.5;", "bool warm = temp > 20.0;", 'println(day, " ", temp, " ", warm);'],
                "holes": {1: ["double temp = 21.5;"], 2: ["bool warm = temp > 20.0;", "bool warm = temp > 20;", "bool warm = (temp > 20.0);", "bool warm = (temp > 20);", "bool warm = 20 < temp;", "bool warm = 20.0 < temp;"]},
            },
            "parsons": {
                "task": "Put the lines in an order the machine can run so that it prints the total cost.",
                "lines": ["int items = 3;", "double each = 1.5;", "double cost = items * each;", "println(cost);"],
                "fixed": 0, "vary": [{0: "int items = 5;"}],
            },
        },
        "exam": [
            {"type": "output", "marks": 2, "lines": ["double a = 6.0;", "int b = 4;", "bool c = b > 5;", 'println(a, " ", b);', "println(c);"],
             "scheme": "1 mark for the first line (the double prints as 6 in C++, 6.0 in Java), 1 mark for the bool (0 in C++, false in Java)."},
            {"type": "bug", "marks": 3, "lines": ['string course = "Physics";', "int gpa = (int) 3.7;", 'println(course, ": ", gpa);'], "bug": 1,
             "fixes": ["double gpa = 3.7;", "double gpa = (int) 3.7;", "int gpa = (int) (3.7 + 0.5);"],
             "scheme": "1 mark for line 2, 2 marks for a double box: an int cannot hold 3.7, and the cast throws the fraction away."},
            {"type": "fill", "marks": 3, "task": "Declare a bool merit that is true when correct is at least 18.",
             "lines": ["int correct = 18;", "int total = 20;", "bool merit = correct >= 18;", "println(merit);"], "hole": 2,
             "accept": ["bool merit = correct >= 18;", "bool merit = (correct >= 18);", "bool merit = correct > 17;", "bool merit = (correct > 17);", "bool merit = 18 <= correct;"],
             "scheme": "2 marks for the comparison (at least means >=), 1 mark for the bool type (Java: boolean)."},
        ],
        "cards": [
            ("How does C++ print a bool? And Java?", "C++ prints 1 or 0; Java prints true or false."),
            ("double d = 3.0; What does C++ print? Java?", "C++ prints 3, Java prints 3.0."),
            ("Which type stores one character, and what is really inside it?", "char. It stores the character's number code, for example 'A' is 65."),
        ],
    },
    # ------------------------------------------------------------------ 4
    {
        "id": "c04", "title": "Expressions follow precedence", "rule_name": "Rule 4 · * / % before + -, then left to right",
        "big": "The machine evaluates * / % before + -, operators of equal rank from left to right, and parentheses first.",
        "rule": (
            "<p>The right side of an assignment is an <b>expression</b>. The machine does not read it left to right like a sentence; it follows "
            "<b>precedence</b>:</p>"
            "<ul><li>parentheses first;</li><li>then <code>*</code>, <code>/</code>, <code>%</code>;</li><li>then <code>+</code>, <code>-</code>;</li>"
            "<li>operators of the same rank go <b>left to right</b>: <code>20 / 2 * 5</code> is <code>(20 / 2) * 5</code> = 50.</li></ul>"
            "<p>A compound assignment such as <code>x -= y + 1;</code> means <code>x = x - (y + 1);</code>: the whole right side is computed first.</p>"
        ),
        "points": ["Parentheses, then * / %, then + -.", "Same rank: left to right.", "x op= e means x = x op (e)."],
        "machine": {
            "intro": "Each step shows the expression with the box values substituted, then the result.",
            "lines": ["int a = 2;", "int b = 3;", "int c = 4;", "int r1 = a + b * c;", "int r2 = (a + b) * c;", "int r3 = c - a - b;", "r3 *= a + 1;", 'println(r1, " ", r2, " ", r3);'],
            "notes": {3: "b * c runs first because * outranks +.", 5: "Same rank: (4 - 2) - 3, not 4 - (2 - 3).", 6: "The whole right side a + 1 is computed before multiplying."},
        },
        "trace": {
            "intro": "Write the value of the box after each line.",
            "lines": ["int x = 10;", "int y = x - 4 * 2;", "int z = (x - 4) * 2;", "x -= y + 1;", "int w = z / y * 3;", 'println(x, " ", y, " ", z, " ", w);'],
        },
        "fade": {
            "pattern": "Parentheses around the part that must happen first",
            "worked": {
                "lines": ["int a = 70;", "int b = 90;", "int avg = (a + b) / 2;", "println(avg);"],
                "explain": {2: "Without parentheses this would be a + (b / 2) = 115. The parentheses make the sum happen first."},
            },
            "blanks": {
                "task": "pay is the price of qty items minus the discount. The program must print 3000.",
                "lines": ["int price = 1200;", "int qty = 3;", "int discount = 600;", "int pay = price * qty - discount;", "println(pay);"],
                "holes": {3: ["int pay = price * qty - discount;", "int pay = (price * qty) - discount;", "int pay = qty * price - discount;", "int pay = (qty * price) - discount;", "int pay = -discount + price * qty;"]},
            },
            "parsons": {
                "task": "Order the three updates so that the program prints 11.",
                "lines": ["int total = 0;", "total += 5;", "total *= 3;", "total -= 4;", "println(total);"],
                "fixed": 1, "vary": [{0: "int total = 2;"}],
            },
        },
        "exam": [
            {"type": "output", "marks": 2, "lines": ["int m = 5;", "int n = 2;", "int k = m + n * m - n;", "m += k % 4;", 'println(k, " ", m);'],
             "scheme": "1 mark for k (5 + 10 - 2), 1 mark for m (5 + 13 % 4)."},
            {"type": "bug", "marks": 3, "lines": ["int s1 = 6;", "int s2 = 7;", "int s3 = 8;", "int avg = s1 + s2 + s3 / 3;", "println(avg);"], "bug": 3,
             "fixes": ["int avg = (s1 + s2 + s3) / 3;", "int avg = s1 + (s2 + s3) / 3;", "int avg = (s1 + s2) + s3 / 3;"],
             "scheme": "1 mark for line 4, 2 marks for parentheses around the whole sum: / only divided s3. The average must be 7."},
            {"type": "fill", "marks": 3, "task": "The program must print the perimeter of the rectangle: 14.",
             "lines": ["int width = 4;", "int height = 3;", "int perimeter = 2 * (width + height);", "println(perimeter);"], "hole": 2,
             "accept": ["int perimeter = 2 * (width + height);", "int perimeter = 2 * (height + width);", "int perimeter = (width + height) * 2;", "int perimeter = (height + width) * 2;",
                        "int perimeter = 2 * width + 2 * height;", "int perimeter = width + width + height + height;", "int perimeter = width * 2 + height * 2;"],
             "scheme": "3 marks for any correct formula using width and height. 2 * width + height (missing parentheses) gives 11: no marks."},
        ],
        "cards": [
            ("What is 2 + 3 * 4, and why?", "14: * runs before +."),
            ("How is 20 / 2 * 5 evaluated?", "Left to right, same rank: 20 / 2 = 10, then 10 * 5 = 50."),
            ("What does x -= y + 1 mean?", "x = x - (y + 1): the whole right side first."),
        ],
    },
    # ------------------------------------------------------------------ 5
    {
        "id": "c05", "title": "int / int drops the fraction", "rule_name": "Rule 5 · Whole part toward zero, remainder keeps the sign",
        "big": "When both sides are int, / keeps only the whole part (toward zero) and % gives the remainder with the sign of the left side.",
        "rule": (
            "<p>If <b>both</b> operands of <code>/</code> are <code>int</code>, the machine does integer division: it keeps the whole part and "
            "throws the fraction away, <b>toward zero</b>. So <code>17 / 5</code> is 3 and <code>-17 / 5</code> is -3 (not -4).</p>"
            "<p><code>%</code> gives the remainder, and it has the <b>sign of the left operand</b>: <code>17 % 5</code> is 2, <code>-17 % 5</code> "
            "is -2. Together they always satisfy <code>(a / b) * b + a % b == a</code>.</p>"
            "<p>The type of the result is decided <b>before</b> it is stored. In <code>double d = 17 / 5;</code> the division gives 3, and only "
            "then is 3 stored as 3.0. Storing into a double does not bring the fraction back.</p>"
        ),
        "points": ["int / int keeps the whole part, toward zero.", "% has the sign of the left side.", "The fraction is lost before the value reaches a double box."],
        "machine": {
            "intro": "Watch line 5 closely: the box is a double, but the division happened in int.",
            "lines": ["int total = 17;", "int k = 5;", "int q = total / k;", "int r = total % k;", "double d = total / k;", "int neg = -17 / k;", "int negR = -17 % k;",
                      'println(q, " ", r, " ", d);', 'println(neg, " ", negR);'],
            "notes": {4: "17 / 5 is int division: 3. The double box receives 3.0, not 3.4.", 5: "Toward zero: -3.4 becomes -3."},
        },
        "trace": {
            "intro": "125 seconds: split it with / and %. Write the value of each new box.",
            "lines": ["int s = 125;", "int mins = s / 60;", "int sec = s % 60;", "int h = mins / 60;", "int last = s % 10;", "int rest = s / 10;",
                      'println(mins, ":", sec, " ", h, " ", last, " ", rest);'],
        },
        "fade": {
            "pattern": "Split a number with / and %",
            "worked": {
                "lines": ["int n = 482;", "int ones = n % 10;", "int tens = n / 10 % 10;", "int hundreds = n / 100;", 'println(hundreds, " ", tens, " ", ones);'],
                "explain": {1: "% 10 keeps the last digit.", 2: "/ 10 drops the last digit (48), then % 10 keeps the new last digit (8).", 3: "/ 100 drops two digits."},
            },
            "blanks": {
                "task": "Convert 754 seconds into minutes and seconds. The program must print 12 min 34 s.",
                "lines": ["int seconds = 754;", "int m = seconds / 60;", "int s = seconds % 60;", 'println(m, " min ", s, " s");'],
                "holes": {1: ["int m = seconds / 60;"], 2: ["int s = seconds % 60;", "int s = seconds - m * 60;", "int s = seconds - 60 * m;"]},
            },
            "parsons": {
                "task": "Add the digits of 307 so that the program prints 10. The first line is fixed.",
                "lines": ["int n = 307;", "int sum = n % 10;", "n = n / 10;", "sum += n % 10;", "n = n / 10;", "sum += n;", "println(sum);"],
                "fixed": 1, "vary": [{0: "int n = 528;"}, {0: "int n = 960;"}],
            },
        },
        "exam": [
            {"type": "output", "marks": 3, "lines": ["int a = 29;", "int b = 4;", 'println(a / b, " ", a % b);', 'println(-a / b, " ", -a % b);', "double c = a / b;", "println(c);"],
             "scheme": "1 mark per line. Line 2 tests truncation toward zero; line 3 tests that the double received an already-truncated value."},
            {"type": "bug", "marks": 3, "lines": ["int eggs = 45;", "int boxes = eggs / 6;", "int left = eggs / 6;", 'println(boxes, " ", left);'], "bug": 2,
             "fixes": ["int left = eggs % 6;", "int left = eggs - 6;", "int left = 6 % eggs;"],
             "scheme": "1 mark for line 3, 2 marks for %: the eggs that do not fill a box of 6 are the remainder. The program must print 7 3."},
            {"type": "fill", "marks": 2, "task": "Print the century of the year with integer division (2027 is in the 21st century; years here never end in 00).",
             "lines": ["int year = 2027;", "int century = year / 100 + 1;", "println(century);"], "hole": 1,
             "accept": ["int century = year / 100 + 1;", "int century = (year / 100) + 1;", "int century = 1 + year / 100;"],
             "scheme": "2 marks for year / 100 + 1. Writing 21 directly earns no marks."},
        ],
        "cards": [
            ("7 / 2 when both are int?", "3: the fraction is dropped."),
            ("-7 / 2 and -7 % 2?", "-3 and -1: division goes toward zero, the remainder has the sign of the left side."),
            ("double d = 7 / 2; What is in d?", "3.0: the int division happened before the value was stored."),
        ],
    },
    # ------------------------------------------------------------------ 6
    {
        "id": "c06", "title": "Mixed types are promoted", "rule_name": "Rule 6 · One double makes it double; a cast acts on its neighbour",
        "big": "If one operand is double the other is promoted first; a cast converts only the value right next to it.",
        "rule": (
            "<p>When an operator gets an <code>int</code> and a <code>double</code>, the machine first <b>promotes</b> the int to double, then "
            "calculates in double: <code>7 / 2.0</code> is 3.5.</p>"
            "<p>A <b>cast</b> <code>(type)</code> converts the value immediately to its right. <code>(double) a / b</code> converts <code>a</code> "
            "first, so the division is in double (3.5). <code>(double) (a / b)</code> converts the result of an int division that has already "
            "lost its fraction (3.0). Casting a double to int truncates toward zero: <code>(int) -2.7</code> is -2.</p>"
            "<p>A <code>char</code> joins arithmetic as its number code: <code>'C' + 2</code> is the int 69, and <code>(char) 69</code> is 'E'.</p>"
        ),
        "points": ["int with double → double.", "(double) a / b ≠ (double) (a / b).", "char in arithmetic is its code, an int."],
        "machine": {
            "intro": "Lines 3 and 4 differ only in parentheses. Watch the results.",
            "lines": ["int a = 7;", "int b = 2;", "double x = (double) a / b;", "double y = (double) (a / b);", "double z = a / 2.0;", "char c = 'C';", "int code = c;",
                      "char next = (char) (c + 2);", 'println(x, " ", y, " ", z);', 'println(code, " ", next);'],
            "notes": {2: "The cast converts a to 7.0 before dividing, so 2 is promoted too.", 3: "a / b is int division (3); the cast only sees 3.", 7: "c + 2 is the int 69; the cast turns it back into a character."},
        },
        "trace": {
            "intro": "Write each new value. Watch where a fraction survives and where it is lost.",
            "lines": ["int sum = 17;", "int n = 4;", "double avg = (double) sum / n;", "int whole = (int) avg;", "double half = whole / 2;", "char letter = 'a';", "letter += 3;",
                      'println(avg, " ", whole, " ", half, " ", letter);'],
        },
        "fade": {
            "pattern": "Average as a decimal: cast before dividing",
            "worked": {
                "lines": ["int total = 23;", "int count = 4;", "double mean = (double) total / count;", "println(mean);"],
                "explain": {2: "The cast must touch total before the division. (double) (total / count) would give 5.0."},
            },
            "blanks": {
                "task": "Compute the percentage got out of max as a double. The program must print 82.5.",
                "lines": ["int got = 33;", "int max = 40;", "double pct = got * 100.0 / max;", "println(pct);"],
                "holes": {2: ["double pct = got * 100.0 / max;", "double pct = 100.0 * got / max;", "double pct = (double) got * 100 / max;", "double pct = got * 100 / (double) max;",
                              "double pct = (double) got / max * 100;", "double pct = got / (double) max * 100;", "double pct = got * 100.0 / max;"]},
            },
            "parsons": {
                "task": "Shift the letter k three places along the alphabet. The program must print n.",
                "lines": ["char c = 'k';", "int pos = c - 'a';", "pos = (pos + 3) % 26;", "char shifted = (char) ('a' + pos);", "println(shifted);"],
                "fixed": 1, "vary": [{0: "char c = 'y';"}],
            },
        },
        "exam": [
            {"type": "output", "marks": 3, "lines": ["int p = 9;", "int q = 4;", "double r = p / q;", "double s = (double) p / q;", "int t = (int) 2.99;", 'println(r, " ", s, " ", t);'],
             "scheme": "1 mark for each value. r comes from int division; t shows that the cast truncates, it does not round."},
            {"type": "bug", "marks": 3, "lines": ["int dist = 250;", "int time = 4;", "double speed = (double) (dist / time);", "println(speed);"], "bug": 2,
             "fixes": ["double speed = (double) dist / time;", "double speed = dist / time;", "double speed = (int) dist / time;"],
             "scheme": "1 mark for line 3, 2 marks for casting dist before the division. The speed must be 62.5."},
            {"type": "fill", "marks": 2, "task": "Declare better: the letter just before grade in the alphabet (A comes before B).",
             "lines": ["char grade = 'B';", "char better = (char) (grade - 1);", "println(better);"], "hole": 1,
             "accept": ["char better = (char) (grade - 1);", "char better = (char) (grade - 1);"],
             "scheme": "1 mark for grade - 1, 1 mark for the cast back to char (without it you get the number 65)."},
        ],
        "cards": [
            ("(double) 7 / 2 versus (double) (7 / 2)?", "3.5 versus 3.0: the first casts 7 before dividing, the second casts the already-truncated 3."),
            ("What is 'a' + 1?", "98, an int: a char joins arithmetic as its code."),
            ("(int) -2.7?", "-2: a cast to int truncates toward zero, it does not round."),
        ],
    },
    # ------------------------------------------------------------------ 7
    {
        "id": "c07", "title": "Conditions are values", "rule_name": "Rule 7 · Comparisons make bools; && and || stop early",
        "big": "A comparison produces a bool; && needs both sides true, || needs one, and the machine skips the right side when the left already decides.",
        "rule": (
            "<p>A comparison such as <code>age &gt;= 18</code> is an expression whose value is a <code>bool</code>: <code>true</code> or "
            "<code>false</code>. It can be stored in a box and printed like any other value.</p>"
            "<ul><li><code>a &amp;&amp; b</code> is true only when both are true;</li><li><code>a || b</code> is true when at least one is true;</li>"
            "<li><code>!a</code> flips the value.</li></ul>"
            "<p>The machine <b>stops early</b> (short-circuit): if the left side of <code>&amp;&amp;</code> is false, or the left side of "
            "<code>||</code> is true, the right side is never evaluated, so any <code>++</code> inside it never happens.</p>"
            "<p>A range check needs two comparisons: <code>x &gt;= 1 &amp;&amp; x &lt;= 9</code>. The maths shorthand <code>1 &lt;= x &lt;= 9</code> "
            "does not mean the same thing in C++ and does not compile in Java.</p>"
        ),
        "points": ["A comparison is a bool value.", "&&: both; ||: at least one; !: not.", "false && … and true || … skip the right side."],
        "machine": {
            "intro": "The last statements show short-circuit: watch whether n changes.",
            "lines": ["int age = 17;", "bool adult = age >= 18;", "bool teen = age >= 13 && age <= 19;", "bool weekend = false;", "bool free = !adult || weekend;",
                      'println(adult, " ", teen, " ", free);', "int n = 0;", "bool skip = age > 20 && n++ > 0;", "println(n);"],
            "notes": {4: "!adult is true, so || is already decided: weekend is not even read.", 7: "age > 20 is false, so && stops: n++ never runs and n stays 0."},
        },
        "trace": {
            "intro": "Write true or false for each bool box. The last line asks for the printed text in your language.",
            "lines": ["int x = 6;", "int y = 10;", "bool a = x > 5 && y > 10;", "bool b = x > 5 || y > 10;", "bool c = !(x == 6);", "bool d = a || !b || x % 2 == 0;",
                      'println(a, " ", b, " ", c, " ", d);'],
        },
        "fade": {
            "pattern": "Build a condition from named parts",
            "worked": {
                "lines": ["int year = 2024;", "bool by4 = year % 4 == 0;", "bool by100 = year % 100 == 0;", "bool by400 = year % 400 == 0;", "bool leap = (by4 && !by100) || by400;", "println(leap);"],
                "explain": {1: "Each rule of the calendar gets its own named bool.", 4: "The full rule reads like the sentence: divisible by 4 and not by 100, or divisible by 400."},
            },
            "blanks": {
                "task": "comfy is true for 18 to 26 degrees inclusive; extreme is true below 0 or above 40.",
                "lines": ["int temp = 23;", "bool comfy = temp >= 18 && temp <= 26;", "bool extreme = temp < 0 || temp > 40;", 'println(comfy, " ", extreme);'],
                "holes": {1: ["bool comfy = temp >= 18 && temp <= 26;", "bool comfy = 18 <= temp && temp <= 26;", "bool comfy = temp > 17 && temp < 27;", "bool comfy = (temp >= 18) && (temp <= 26);", "bool comfy = temp <= 26 && temp >= 18;"],
                          2: ["bool extreme = temp < 0 || temp > 40;", "bool extreme = temp > 40 || temp < 0;", "bool extreme = (temp < 0) || (temp > 40);", "bool extreme = !(temp >= 0 && temp <= 40);"]},
            },
            "parsons": {
                "task": "Order the lines so that the program decides whether a 70-year-old gets a discount.",
                "lines": ["int age = 70;", "bool student = false;", "bool senior = age >= 65;", "bool discount = student || senior;", "println(discount);"],
                "fixed": 1, "vary": [{0: "int age = 30;"}],
            },
        },
        "exam": [
            {"type": "output", "marks": 2, "lines": ["int a = 3;", "int b = 7;", "bool p = a < b && b < 5;", "bool q = !p && (a + b) % 2 == 0;", 'println(p, " ", q);'],
             "scheme": "1 mark for each value, printed in the language of the paper (0/1 in C++, false/true in Java)."},
            {"type": "bug", "marks": 3, "lines": ["int age = 8;", "bool child = age < 12;", "bool senior = age > 60;", "bool disc = child && senior;", "println(disc);"], "bug": 3,
             "fixes": ["bool disc = child || senior;", "bool disc = !child && senior;", "bool disc = !(child || senior);"],
             "scheme": "1 mark for line 4, 2 marks for ||: nobody is both a child and a senior, so && is never true. An 8-year-old must get the discount."},
            {"type": "fill", "marks": 3, "task": "Declare fizzbuzz: true when n is divisible by both 3 and 5.",
             "lines": ["int n = 15;", "bool fizzbuzz = n % 3 == 0 && n % 5 == 0;", "println(fizzbuzz);"], "hole": 1,
             "accept": ["bool fizzbuzz = n % 3 == 0 && n % 5 == 0;", "bool fizzbuzz = n % 5 == 0 && n % 3 == 0;", "bool fizzbuzz = (n % 3 == 0) && (n % 5 == 0);",
                        "bool fizzbuzz = (n % 5 == 0) && (n % 3 == 0);", "bool fizzbuzz = n % 15 == 0;"],
             "scheme": "3 marks for both divisibility tests joined with && (or n % 15 == 0)."},
        ],
        "cards": [
            ("What is the value of 5 > 3?", "A bool: true (C++ prints 1, Java prints true)."),
            ("In false && (n++ > 0), does n change?", "No. && stops at the first false, so the right side never runs."),
            ("How do you write: x is between 1 and 9 inclusive?", "x >= 1 && x <= 9 (not 1 <= x <= 9)."),
        ],
    },
    # ------------------------------------------------------------------ 8
    {
        "id": "c08", "title": "if picks one path", "rule_name": "Rule 8 · The first true branch wins",
        "big": "In an if / else if / else chain the machine checks conditions top to bottom and runs only the first branch whose condition is true.",
        "rule": (
            "<p><code>if (condition) { … }</code> runs its block only when the condition is true. Otherwise the machine skips to the line after "
            "the closing brace.</p>"
            "<p>In a chain <code>if … else if … else</code> the machine checks the conditions <b>from top to bottom</b> and runs <b>only the first</b> "
            "block whose condition is true; it does not even check the conditions below it. <code>else</code> runs only when every condition above "
            "was false.</p>"
            "<p>So the order of conditions matters: put the narrow condition (<code>score &gt;= 90</code>) before the wide one "
            "(<code>score &gt;= 75</code>). Two separate <code>if</code> statements are different: each one is checked on its own.</p>"
        ),
        "points": ["One chain: at most one block runs.", "Conditions are checked top to bottom; the first true one wins.", "Separate ifs are checked separately."],
        "machine": {
            "intro": "Watch which conditions are checked and which are never reached.",
            "lines": ["int score = 76;", 'string grade = "F";', "if (score >= 90) {", '    grade = "A";', "} else if (score >= 75) {", '    grade = "B";', "} else if (score >= 60) {", '    grade = "C";', "}",
                      'println(score, " -> ", grade);'],
            "notes": {4: "This is the first true condition, so its block runs and the rest of the chain is skipped."},
        },
        "trace": {
            "intro": "For a condition write true or false; for an assignment write the new value.",
            "lines": ["int t = 28;", "int fan = 0;", "if (t > 25) {", "    fan = 1;", "}", "if (t > 30) {", "    fan = 2;", "} else {", "    fan = fan - 1;", "}", "println(fan);"],
        },
        "fade": {
            "pattern": "Bands: from the narrowest condition to the widest",
            "worked": {
                "lines": ["int weight = 12;", "int cost = 0;", "if (weight > 20) {", "    cost = 15;", "} else if (weight > 10) {", "    cost = 10;", "} else {", "    cost = 5;", "}", "println(cost);"],
                "explain": {2: "The heaviest band first.", 4: "Reached only when weight is not above 20, so this band means 11 to 20.", 6: "Everything left: 10 or less."},
            },
            "blanks": {
                "task": "Children under 7 travel free, people aged 65 or more pay 500, everyone else pays 1500. The program must print 500.",
                "lines": ["int age = 70;", "int price = 0;", "if (age < 7) {", "    price = 0;", "} else if (age >= 65) {", "    price = 500;", "} else {", "    price = 1500;", "}", "println(price);"],
                "holes": {4: ["} else if (age >= 65) {", "} else if (age > 64) {", "} else if (65 <= age) {"], 7: ["price = 1500;"]},
            },
            "parsons": {
                "task": "Find the largest of a, b and c. The first four lines are fixed; the program must print 9.",
                "lines": ["int a = 4;", "int b = 9;", "int c = 6;", "int best = a;", "if (b > best) {", "    best = b;", "}", "if (c > best) {", "    best = c;", "}", "println(best);"],
                "fixed": 4, "vary": [{0: "int a = 9;", 1: "int b = 4;"}, {1: "int b = 6;", 2: "int c = 9;"}, {0: "int a = 6;", 1: "int b = 4;", 2: "int c = 9;"}, {0: "int a = 2;", 1: "int b = 3;", 2: "int c = 1;"}],
            },
        },
        "exam": [
            {"type": "output", "marks": 2, "lines": ["int x = 15;", "if (x > 10) {", '    print("A");', "} else if (x > 5) {", '    print("B");', "}", "if (x % 2 == 0) {", '    print("C");', "} else {", '    print("D");', "}", "println();"],
             "scheme": "1 mark for A only (B is never checked), 1 mark for D from the second, separate if."},
            {"type": "bug", "marks": 3, "lines": ["int score = 75;", "if (score >= 90) {", '    println("A");', "} else if (score > 75) {", '    println("B");', "} else {", '    println("C");', "}"], "bug": 3,
             "fixes": ["} else if (score >= 75) {", "} else if (score < 75) {", "} else if (score > 90) {"],
             "scheme": "1 mark for line 4, 2 marks for >=: a score of exactly 75 must get B."},
            {"type": "fill", "marks": 3, "task": "Complete the first line of the if so that the program prints even for even numbers and odd otherwise.",
             "lines": ["int n = 14;", "if (n % 2 == 0) {", '    println("even");', "} else {", '    println("odd");', "}"], "hole": 1,
             "accept": ["if (n % 2 == 0) {", "if ((n % 2) == 0) {", "if (0 == n % 2) {"],
             "scheme": "3 marks for testing the remainder with == 0. n % 2 == 1 is wrong for negative odd numbers (their remainder is -1)."},
        ],
        "cards": [
            ("In an if / else if chain, how many blocks can run?", "At most one: the first whose condition is true, or else."),
            ("Why put score >= 90 before score >= 75?", "Otherwise 95 matches >= 75 first and never reaches the A branch."),
            ("When does else run?", "Only when every condition above it in the chain was false."),
        ],
    },
    # ------------------------------------------------------------------ 9
    {
        "id": "c09", "title": "A loop repeats while its condition is true", "rule_name": "Rule 9 · Check, body, back to the check",
        "big": "A loop checks its condition before every round; the body runs only while the check is true, then the machine continues after the loop.",
        "rule": (
            "<p><code>while (condition) { body }</code>: the machine checks the condition. If it is true, it runs the body and <b>goes back to the "
            "check</b>. If it is false, it continues after the closing brace. The check happens before every round, including the first, so the body "
            "may run zero times.</p>"
            "<p><code>for (init; check; update) { body }</code> is the same machine written compactly: run <code>init</code> once, then repeat "
            "check → body → update. A variable declared in <code>init</code> exists only inside the loop.</p>"
            "<p>To answer a loop question in an exam, never run it in your head: write a <b>trace table</b> with one row per step and stop at the "
            "check that becomes false. Most loop mistakes are <b>off by one</b>: <code>&lt;</code> where <code>&lt;=</code> was needed.</p>"
        ),
        "points": ["The check runs before every round.", "for: init once, then check → body → update.", "Count rounds with a table; watch < versus <=."],
        "machine": {
            "intro": "The machine returns to the while line before every round. Count the checks.",
            "lines": ["int n = 1;", "int total = 0;", "while (n <= 4) {", "    total += n;", "    n++;", "}", 'println(total, " ", n);'],
            "notes": {6: "After the loop n is 5: the value that made the check false."},
        },
        "trace": {
            "intro": "One row per step, including every check of the loop condition.",
            "lines": ["int x = 20;", "int steps = 0;", "while (x > 3) {", "    x = x / 2;", "    steps++;", "}", 'println(x, " ", steps);'],
        },
        "fade": {
            "pattern": "Peel digits off with a loop",
            "worked": {
                "lines": ["int n = 5732;", "int sum = 0;", "while (n > 0) {", "    sum += n % 10;", "    n = n / 10;", "}", "println(sum);"],
                "explain": {2: "The loop stops when no digits are left (n becomes 0).", 3: "Take the last digit.", 4: "Drop the last digit."},
            },
            "blanks": {
                "task": "Multiply 1 · 2 · 3 · 4 · 5. The program must print 120.",
                "lines": ["int f = 1;", "for (int i = 1; i <= 5; i++) {", "    f *= i;", "}", "println(f);"],
                "holes": {1: ["for (int i = 1; i <= 5; i++) {", "for (int i = 1; i < 6; i++) {", "for (int i = 1; i <= 5; ++i) {", "for (int i = 1; i <= 5; i += 1) {", "for (int i = 2; i <= 5; i++) {"],
                          2: ["f *= i;", "f = f * i;", "f = i * f;"]},
            },
            "parsons": {
                "task": "Print the even numbers 2 4 6 8 on one line. The first line is fixed.",
                "lines": ["int i = 2;", "while (i <= 8) {", '    print(i, " ");', "    i += 2;", "}", "println();"],
                "fixed": 1,
            },
        },
        "exam": [
            {"type": "output", "marks": 3, "lines": ["int a = 1;", "for (int i = 0; i < 4; i++) {", "    a = a * 2 + i;", "}", "println(a);"],
             "scheme": "3 marks for 27; 1 mark for a table that reaches 12 after three rounds."},
            {"type": "bug", "marks": 3, "lines": ["for (int i = 1; i < 5; i++) {", '    print(i, " ");', "}", "println();"], "bug": 0,
             "fixes": ["for (int i = 1; i <= 5; i++) {", "for (int i = 0; i < 5; i++) {", "for (int i = 1; i < 5; i += 1) {"],
             "scheme": "1 mark for line 1, 2 marks for <=: the program must print 1 2 3 4 5."},
            {"type": "fill", "marks": 2, "task": "Count the multiples of 7 from 1 to 30. The program must print 4.",
             "lines": ["int count = 0;", "for (int k = 1; k <= 30; k++) {", "    if (k % 7 == 0) {", "        count++;", "    }", "}", "println(count);"], "hole": 3,
             "accept": ["count++;", "++count;", "count += 1;", "count = count + 1;"],
             "scheme": "2 marks for increasing count by one."},
        ],
        "cards": [
            ("When does a while loop check its condition?", "Before every round, including the first: the body may run zero times."),
            ("for (int i = 0; i < 3; i++): how many rounds, and does i exist after the loop?", "3 rounds (0, 1, 2). No: i exists only inside the loop."),
            ("What is an off-by-one error?", "The loop runs one round too many or too few, for example < instead of <=."),
        ],
    },
    # ------------------------------------------------------------------ 10: модуль емтиханы
    {
        "id": "c10", "title": "Module exam: think like the machine", "rule_name": "Exam method · Boxes, table, format",
        "kind": "exam",
        "big": "Under time pressure, do what the machine does: list the boxes, trace with a table, and check the exact output format.",
        "rule": (
            "<p>This paper mixes everything from lessons 1 to 9. Use the three-pass method on every question:</p>"
            "<ul><li><b>Boxes.</b> Read the whole program once and list every variable with its type. Types decide int division and printing.</li>"
            "<li><b>Table.</b> Trace with a table, one row per step, including every loop check. Do not keep values in your head.</li>"
            "<li><b>Format.</b> Before you write the answer, check spaces, line breaks and the language: 1 or true, 4 or 4.0.</li></ul>"
            "<p>Suggested time: 30 minutes. The timer only helps you pace yourself; it does not stop the paper. Pass mark: 60%.</p>"
        ),
        "points": ["List the boxes and their types.", "Trace with a table, never in your head.", "Check the output format and the language."],
        "exam": [
            {"type": "output", "marks": 4, "lines": ["int total = 0;", "for (int i = 1; i <= 3; i++) {", "    total += i * i;", "}", "double avg = total / 3;", "bool high = avg > 4;",
                                                      'println(total, " ", avg);', "println(high);"],
             "scheme": "1 mark for total, 2 marks for avg (int division before storing), 1 mark for the bool in the paper's language."},
            {"type": "output", "marks": 4, "lines": ["for (int n = 1; n <= 6; n++) {", "    if (n % 3 == 0) {", '        print("x");', "    } else if (n % 2 == 0) {", '        print("e");', "    } else {", "        print(n);", "    }", "}", "println();"],
             "scheme": "4 marks for the exact line; lose 1 mark for each wrong position. n = 6 is divisible by 3 and by 2: only the first true branch runs."},
            {"type": "bug", "marks": 4, "lines": ["int sum = 0;", "int i = 2;", "while (i <= 10) {", "    sum += i;", "    i++;", "}", "println(sum);"], "bug": 4,
             "fixes": ["    i += 2;", "    i = i * 2;", "    i += 3;"],
             "scheme": "1 mark for line 5, 3 marks for stepping by 2: the program must add only the even numbers 2 to 10 and print 30."},
            {"type": "bug", "marks": 4, "lines": ["int a = 2;", "int b = 3;", "double mean = (a + b) / 2;", "println(mean);"], "bug": 2,
             "fixes": ["double mean = (a + b) / 2.0;", "double mean = (double) ((a + b) / 2);", "double mean = a + b / 2.0;"],
             "scheme": "1 mark for line 3, 3 marks for a double division of the whole sum. The mean must be 2.5."},
            {"type": "fill", "marks": 4, "task": "Count the digits of n. The program must print 5.",
             "lines": ["int n = 90417;", "int digits = 0;", "while (n > 0) {", "    n = n / 10;", "    digits++;", "}", "println(digits);"], "hole": 3,
             "accept": ["n = n / 10;", "n /= 10;"],
             "scheme": "4 marks for dropping the last digit with / 10. n % 10 would never reach 0 for most numbers."},
            {"type": "fill", "marks": 4, "task": "Complete the condition so that big ends up holding the larger of a and b. The program must print 19.",
             "lines": ["int a = 12;", "int b = 19;", "int big = a;", "if (b > big) {", "    big = b;", "}", "println(big);"], "hole": 3,
             "accept": ["if (b > big) {", "if (b > a) {", "if (big < b) {", "if (a < b) {", "if (b >= big) {", "if (b >= a) {"],
             "scheme": "4 marks for comparing b with big (or with a)."},
        ],
        "cards": [
            ("What are the three passes for an output question?", "List the boxes with types, trace with a table, check the exact output format and language."),
            ("A double holds 4.0. Does it matter whether the paper is C++ or Java?", "Yes: C++ prints 4, Java prints 4.0."),
        ],
    },
]
