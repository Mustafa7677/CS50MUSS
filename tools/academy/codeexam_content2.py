# © 2026 AO17 командасы. All Rights Reserved.
"""Code Exam Academy, 2-модуль «Rows of boxes»: массивтер, 10 сабақ (c11..c20, ағылшынша, AO17-нің өз мазмұны).

Құрылымы 1-модульмен бірдей (codeexam_content.py): әр сабақ - машинаның бір ережесі және бес бекет
(rule, trace, fade, exam, recall); c20 - модуль емтиханы. Бейтарап тілдегі массив: int[] a = {..}, new int[n], a[i], a.length,
for (int x : a). C++-қа vector<T> және a.size() болып аударылады (codeexam_machine.py). Әр бағдарлама g++ және javac-пен
тексеріледі (tools/codeexam_verify.py).
"""

MODULE = ("Rows of boxes", "Arrays: indexes, loops over data, search, swap and reverse")

LESSONS = [
    # ------------------------------------------------------------------ 11
    {
        "id": "c11", "title": "An array is a row of numbered boxes", "rule_name": "Rule 11 · Indexes start at 0",
        "big": "An array gives one name to a row of boxes of the same type; box i is a[i], and the first box is a[0].",
        "rule": (
            "<p>Until now every box had its own name. An <b>array</b> gives one name to a whole row of boxes of the same type. "
            "<code>int[] marks = {70, 85, 62};</code> makes three int boxes in a row. In C++ the same row is a <code>vector&lt;int&gt;</code>: "
            "<code>vector&lt;int&gt; marks = {70, 85, 62};</code>, with <code>#include &lt;vector&gt;</code> at the top.</p>"
            "<p>The boxes are numbered from <b>0</b>: <code>marks[0]</code> is 70, <code>marks[1]</code> is 85, <code>marks[2]</code> is 62. "
            "The number in the brackets is the <b>index</b>. A row of 3 boxes has the indexes 0, 1 and 2, so the last index is always one less "
            "than the number of boxes.</p>"
            "<p><code>marks[1] = 90;</code> changes box 1 only; the other boxes keep their values. One box of an array behaves exactly like a "
            "normal variable: you can read it, print it and add to it.</p>"
        ),
        "points": ["One name, a row of boxes of one type.", "The first index is 0; the last is the length minus 1.", "a[i] = value changes one box only."],
        "full_program": ["int[] marks = {70, 85, 62};", "println(marks[0]);"],
        "machine": {
            "intro": "Watch the row of boxes. Each index points to exactly one box.",
            "lines": ["int[] marks = {70, 85, 62};", "println(marks[0]);", "println(marks[2]);", "marks[1] = 90;", "marks[0] = marks[0] + 5;",
                      'println(marks[0], " ", marks[1], " ", marks[2]);'],
            "notes": {0: "Three boxes, so the indexes are 0, 1 and 2.", 3: "Only box 1 changes."},
        },
        "trace": {
            "intro": "For the array, write all its values in braces, like {1, 2}. Then write each new value and what the print shows.",
            "lines": ["int[] a = {4, 7, 1, 9};", "a[2] = a[0] + a[3];", "a[0] = 6;", "a[3] -= a[1];", 'println(a[0], " ", a[2], " ", a[3]);'],
        },
        "fade": {
            "pattern": "Read and change boxes by index",
            "worked": {
                "lines": ["int[] temp = {12, 15, 9};", "println(temp[0]);", "temp[2] = temp[2] + 4;", "println(temp[2]);", "println(temp[0] + temp[1] + temp[2]);"],
                "explain": {0: "Three boxes: indexes 0, 1 and 2.", 2: "Read box 2 (9), add 4 and store 13 back in box 2.", 4: "Add the three boxes: 12 + 15 + 13 = 40."},
            },
            "blanks": {
                "task": "The program must print the first price and then the last price: 300 and 120.",
                "lines": ["int[] price = {300, 450, 120};", "println(price[0]);", "println(price[2]);"],
                "holes": {1: ["println(price[0]);"], 2: ["println(price[2]);"]},
            },
            "parsons": {
                "task": "Put the lines in order so that the program prints 5 and then 8 2. The first line is fixed.",
                "lines": ["int[] n = {5, 2, 8};", "println(n[0]);", "n[0] = n[2];", "n[2] = n[1];", 'println(n[0], " ", n[2]);'],
                "fixed": 1,
            },
        },
        "exam": [
            {"type": "output", "marks": 2, "lines": ["int[] v = {2, 4, 6};", "v[0] = v[1] * v[2];", "v[1] = v[0] - 20;", 'println(v[0], " ", v[1], " ", v[2]);'],
             "scheme": "1 mark for 24 (box 0 gets 4 · 6), 1 mark for 4 and 6: box 1 is computed from the new box 0."},
            {"type": "bug", "marks": 3, "lines": ["int[] ages = {18, 21, 19};", "println(ages[1]);"], "bug": 1,
             "fixes": ["println(ages[0]);", "println(ages[3]);", "println(ages[2]);"],
             "scheme": "1 mark for line 2, 2 marks for index 0: the program must print the first age, and the first box is index 0, not 1."},
            {"type": "fill", "marks": 3, "task": "Change the middle box to 50. The program must print 10 50 30.",
             "lines": ["int[] r = {10, 20, 30};", "r[1] = 50;", 'println(r[0], " ", r[1], " ", r[2]);'], "hole": 1,
             "accept": ["r[1] = 50;", "r[1] += 30;", "r[1] = r[1] + 30;", "r[1] = r[0] * 5;"],
             "scheme": "3 marks for storing 50 in index 1. Index 2 is the third box."},
        ],
        "cards": [
            ("int[] a = {5, 6, 7}; What is a[1]?", "6. Indexes start at 0, so a[1] is the second box."),
            ("An array has 4 boxes. What are its indexes?", "0, 1, 2 and 3. The last index is the length minus 1."),
            ("What is the C++ version of int[] a = {1, 2};?", "vector<int> a = {1, 2}; with #include <vector>."),
        ],
    },
    # ------------------------------------------------------------------ 12
    {
        "id": "c12", "title": "Length and new arrays", "rule_name": "Rule 12 · A new array starts with zeros",
        "big": "a.length (C++: a.size()) is the number of boxes, new int[n] makes n boxes that all start at 0, and an index can be any int expression.",
        "rule": (
            "<p><code>a.length</code> is the number of boxes; in C++ it is <code>a.size()</code>. So the last box is always "
            "<code>a[a.length - 1]</code>.</p>"
            "<p><code>int[] count = new int[4];</code> makes 4 boxes. Unlike a plain variable, a box of a new array is never empty: every int box "
            "starts at <b>0</b>, a double box at 0.0 and a bool box at false. In C++ the same line is <code>vector&lt;int&gt; count(4);</code>.</p>"
            "<p>The index can be any int expression: <code>a[i]</code>, <code>a[i + 1]</code>, even <code>a[a[0]]</code>. The machine first "
            "works out the index, then goes to that box. An index outside 0 to length - 1 is an error. Java stops the program with "
            "<code>ArrayIndexOutOfBoundsException</code>. C++ does not check <code>a[i]</code> at all: the result is undefined, which is worse. "
            "This academy's machine always stops.</p>"
        ),
        "points": ["a.length (C++: a.size()) counts the boxes.", "new int[n]: n boxes, all 0.", "Work out the index first; it must be 0 to length - 1."],
        "machine": {
            "intro": "This array gets no values, only a size. Watch what the boxes hold.",
            "lines": ["int[] c = new int[3];", "int k = 2;", "c[k] = 7;", "c[k - 1] = c[k] + 1;", "println(c.length);", 'println(c[0], " ", c[1], " ", c[2]);',
                      "println(c[c.length - 1]);"],
            "notes": {0: "No values were given, so every box starts at 0.", 3: "The index k - 1 is worked out first: 1."},
        },
        "trace": {
            "intro": "Some indexes are themselves boxes of the array. Work out the index before you go to the box.",
            "lines": ["int[] a = {3, 0, 2, 1};", "int i = a[3];", "a[i] = a[a[2]];", "i = a[0] + a[1];", 'println(i, " ", a.length);'],
        },
        "fade": {
            "pattern": "Make an empty row and fill some boxes",
            "worked": {
                "lines": ["int[] score = new int[3];", "score[0] = 9;", "score[2] = score[0] - 4;", 'println(score[0], " ", score[1], " ", score[2]);', "println(score.length);"],
                "explain": {0: "Three int boxes, all 0.", 1: "Only box 0 changes.", 3: "Box 1 was never changed, so it is still 0."},
            },
            "blanks": {
                "task": "The program must print 0 0 6 and then 3.",
                "lines": ["int[] b = new int[3];", "b[2] = 6;", 'println(b[0], " ", b[1], " ", b[2]);', "println(b.length);"],
                "holes": {0: ["int[] b = new int[3];", "int[] b = {0, 0, 0};"], 1: ["b[2] = 6;", "b[b.length - 1] = 6;", "b[2] += 6;", "b[2] = b[2] + 6;"]},
            },
            "parsons": {
                "task": "Put the lines in order so that the program prints 4 5. The first line is fixed.",
                "lines": ["int[] q = new int[2];", "int i = 1;", "q[i] = 5;", "i = q[0];", "q[i] = 4;", 'println(q[0], " ", q[1]);'],
                "fixed": 1,
            },
        },
        "exam": [
            {"type": "output", "marks": 3, "lines": ["int[] t = new int[4];", "t[1] = 3;", "t[t[1]] = 8;", "t[0] = t.length + t[3];", 'println(t[0], " ", t[1], " ", t[2], " ", t[3]);'],
             "scheme": "1 mark for t[3] = 8 (the index t[1] is 3), 1 mark for 12 in box 0, 1 mark for the untouched 0 in box 2."},
            {"type": "bug", "marks": 3, "lines": ["int[] d = {5, 9, 4, 7};", "println(d[d.length - 2]);"], "bug": 1,
             "fixes": ["println(d[d.length - 1]);", "println(d[d.length]);", "println(d[3 - 1]);"],
             "scheme": "1 mark for line 2, 2 marks for d.length - 1: the program must print the last value. The last index is one less than the length; d[d.length] is outside the array."},
            {"type": "fill", "marks": 3, "task": "Switch on the middle box. The program must print false true false in Java (0 1 0 in C++).",
             "lines": ["bool[] on = new bool[3];", "on[1] = true;", 'println(on[0], " ", on[1], " ", on[2]);'], "hole": 1,
             "accept": ["on[1] = true;", "on[on.length - 2] = true;", "on[1] = !on[1];", "on[1] = !on[0];"],
             "scheme": "3 marks for setting index 1 to true. A new bool array starts with false in every box."},
        ],
        "cards": [
            ("int[] a = new int[5]; What does a[4] hold?", "0. Every box of a new int array starts at 0."),
            ("How do you write the last box of a in Java and in C++?", "a[a.length - 1] in Java, a[a.size() - 1] in C++."),
            ("What happens with a[a.length] in Java? And in C++?", "Java stops with ArrayIndexOutOfBoundsException. C++ does not check: the behaviour is undefined."),
        ],
    },
    # ------------------------------------------------------------------ 13
    {
        "id": "c13", "title": "Visit every box with a loop", "rule_name": "Rule 13 · i goes from 0 to length - 1",
        "big": "for (int i = 0; i < a.length; i++) visits every box exactly once, in order: i is the position, a[i] is the value.",
        "rule": (
            "<p>To do something with every box, let a loop variable walk through the indexes: <code>for (int i = 0; i &lt; a.length; i++)</code>. "
            "It starts at 0, the first index, and stops when <code>i</code> reaches the length, one past the last index. So the body runs once "
            "for each box.</p>"
            "<p>Keep two things apart: <code>i</code> is the <b>position</b>, <code>a[i]</code> is the <b>value</b> in that box. Printing "
            "<code>i</code> prints 0, 1, 2; printing <code>a[i]</code> prints the contents.</p>"
            "<p>Exams love the <b>fence-post problem</b>: printing values with a separator between them. Four values need only three commas, so "
            "print the comma before every value except the first, or after every value except the last.</p>"
        ),
        "points": ["Start at 0, stop before a.length.", "i is the position, a[i] the value.", "n values need n - 1 separators."],
        "machine": {
            "intro": "One round of the loop per box. Watch i and the box it points to.",
            "lines": ["int[] w = {6, 2, 9};", "for (int i = 0; i < w.length; i++) {", '    println(i, ": ", w[i]);', "}"],
            "notes": {1: "w has 3 boxes, so i takes the values 0, 1 and 2."},
        },
        "trace": {
            "intro": "The first value is printed before the loop; the loop prints a comma before each of the others.",
            "lines": ["int[] a = {7, 3, 5};", "print(a[0]);", "for (int i = 1; i < a.length; i++) {", '    print(", ", a[i]);', "}", "println();"],
        },
        "fade": {
            "pattern": "Walk the array with an index",
            "worked": {
                "lines": ["int[] h = {150, 162, 171};", "for (int i = 0; i < h.length; i++) {", "    print(h[i]);", "    if (i < h.length - 1) {", '        print(" | ");', "    }", "}", "println();"],
                "explain": {1: "i takes 0, 1 and 2: one round per box.", 2: "Print the value, not the index.", 3: "A separator after every box except the last: 3 values, 2 separators."},
            },
            "blanks": {
                "task": "Print the array backwards on one line: 9 4 1.",
                "lines": ["int[] a = {1, 4, 9};", "for (int i = a.length - 1; i >= 0; i--) {", "    print(a[i]);", '    print(" ");', "}", "println();"],
                "holes": {1: ["for (int i = a.length - 1; i >= 0; i--) {", "for (int i = 2; i >= 0; i--) {", "for (int i = a.length - 1; i > -1; i--) {",
                              "for (int i = a.length - 1; i >= 0; i -= 1) {"],
                          2: ["print(a[i]);"]},
            },
            "parsons": {
                "task": "Print each position with its value, then the length: 0=8, 1=3 and then 2. The first line is fixed.",
                "lines": ["int[] m = {8, 3};", "for (int i = 0; i < m.length; i++) {", '    println(i, "=", m[i]);', "}", "println(m.length);"],
                "fixed": 1,
            },
        },
        "exam": [
            {"type": "output", "marks": 3, "lines": ["int[] p = {2, 5, 3, 8};", "int s = 0;", "for (int i = 0; i < p.length; i++) {", "    if (i % 2 == 0) {", "        s += p[i];", "    }", "}", "println(s);"],
             "scheme": "3 marks for 5. The test is on the index i, not on the value: boxes 0 and 2 are added (2 + 3)."},
            {"type": "bug", "marks": 3, "lines": ["int[] a = {4, 6, 1};", "for (int i = 1; i < a.length; i++) {", '    print(a[i], " ");', "}", "println();"], "bug": 1,
             "fixes": ["for (int i = 0; i < a.length; i++) {", "for (int i = 0; i <= a.length; i++) {", "for (int i = 1; i <= a.length; i++) {"],
             "scheme": "1 mark for line 2, 2 marks for starting at 0 with < a.length: every value must be printed. With <= the last round reads a[3], which is outside the array."},
            {"type": "fill", "marks": 3, "task": "Print the positions (indexes) of the boxes that hold 0. The program must print 1 3.",
             "lines": ["int[] z = {5, 0, 2, 0};", "for (int i = 0; i < z.length; i++) {", "    if (z[i] == 0) {", '        print(i, " ");', "    }", "}", "println();"], "hole": 2,
             "accept": ["if (z[i] == 0) {", "if (0 == z[i]) {", "if (z[i] < 1) {", "if (z[i] <= 0) {"],
             "scheme": "3 marks for testing the value z[i]. The program prints i, the position, not z[i]."},
        ],
        "cards": [
            ("for (int i = 0; i < a.length; i++): which values does i take for a 4-box array?", "0, 1, 2 and 3: one round per box."),
            ("What is the difference between i and a[i]?", "i is the position (index); a[i] is the value stored in that box."),
            ("How many separators do 5 values need on one line?", "4: one between each pair (the fence-post rule)."),
        ],
    },
    # ------------------------------------------------------------------ 14
    {
        "id": "c14", "title": "Add them up: sum, count, average", "rule_name": "Rule 14 · The accumulator is made before the loop",
        "big": "To total an array, make the total box before the loop, start it at 0 and add one box per round; for the average, divide as a double.",
        "rule": (
            "<p>An <b>accumulator</b> is a box that collects a result while the loop walks the array. Make it <b>before</b> the loop and give it a "
            "starting value: 0 for a sum or a count. Inside the loop, update it once per round: <code>sum += a[i];</code> or, for a count, "
            "<code>if (a[i] &gt;= 50) { count++; }</code>.</p>"
            "<p>An accumulator declared inside the loop is a new box in every round, and the result is lost at the closing brace. One that is "
            "never set to 0 does not compile in Java; in C++ it starts from whatever happens to be in memory.</p>"
            "<p>For the <b>average</b>, remember rule 5: <code>sum / a.length</code> with two ints is int division. Write "
            "<code>(double) sum / a.length</code> to keep the fraction. C++ prints a double with 6 significant digits, Java with all of them.</p>"
        ),
        "points": ["Make the accumulator before the loop; start at 0.", "One update per round.", "Average: (double) sum / a.length."],
        "machine": {
            "intro": "sum is made once, before the loop. Watch it grow by one box per round.",
            "lines": ["int[] m = {7, 4, 8};", "int sum = 0;", "for (int i = 0; i < m.length; i++) {", "    sum += m[i];", "}", "double avg = (double) sum / m.length;",
                      'println(sum, " ", avg);'],
            "notes": {5: "(double) turns sum into 19.0 before dividing, so the fraction is kept.", 6: "C++ prints 6 significant digits (6.33333); Java prints them all."},
        },
        "trace": {
            "intro": "A count changes only in the rounds where the if is true. Write every check.",
            "lines": ["int[] r = {12, 55, 61, 40};", "int count = 0;", "for (int i = 0; i < r.length; i++) {", "    if (r[i] >= 50) {", "        count++;", "    }", "}",
                      'println(count, " of ", r.length);'],
        },
        "fade": {
            "pattern": "Total and average",
            "worked": {
                "lines": ["int[] km = {3, 5, 4, 6};", "int total = 0;", "for (int i = 0; i < km.length; i++) {", "    total += km[i];", "}",
                          "double mean = (double) total / km.length;", 'println(total, " ", mean);'],
                "explain": {1: "The total box is made once, before the loop, and starts at 0.", 3: "One box is added per round.", 5: "Cast first, then divide: 18.0 / 4 → 4.5."},
            },
            "blanks": {
                "task": "Count the negative numbers. The program must print 2.",
                "lines": ["int[] t = {3, -2, 0, -7, 5};", "int neg = 0;", "for (int i = 0; i < t.length; i++) {", "    if (t[i] < 0) {", "        neg++;", "    }", "}", "println(neg);"],
                "holes": {1: ["int neg = 0;"], 4: ["neg++;", "++neg;", "neg += 1;", "neg = neg + 1;"]},
            },
            "parsons": {
                "task": "Put the lines in order so that the program prints the sum of the array, 15. The first line is fixed.",
                "lines": ["int[] a = {4, 5, 6};", "int s = 0;", "for (int i = 0; i < a.length; i++) {", "    s += a[i];", "}", "println(s);"],
                "fixed": 1,
            },
        },
        "exam": [
            {"type": "output", "marks": 3, "lines": ["int[] v = {9, 2, 7, 4};", "int sum = 0;", "for (int i = 0; i < v.length; i++) {", "    sum += v[i];", "}", "double avg = sum / v.length;", "println(avg);"],
             "scheme": "3 marks for 5 (C++) or 5.0 (Java): the sum is 22, and sum / v.length divides two ints, so the .5 is lost before the value is stored."},
            {"type": "bug", "marks": 3, "lines": ["int[] k = {3, 8, 1};", "int total = 0;", "for (int i = 0; i < k.length; i++) {", "    total = k[i];", "}", "println(total);"], "bug": 3,
             "fixes": ["    total += k[i];", "    total = k[i] + 1;", "    total += i;"],
             "scheme": "1 mark for line 4, 2 marks for +=: the program must print 12. With = every round throws the total away, so only the last box is left."},
            {"type": "fill", "marks": 3, "task": "Complete the line so that the program prints the exact average, 2.5.",
             "lines": ["int[] g = {1, 2, 3, 4};", "int s = 0;", "for (int i = 0; i < g.length; i++) {", "    s += g[i];", "}", "double avg = (double) s / g.length;", "println(avg);"], "hole": 5,
             "accept": ["double avg = (double) s / g.length;", "double avg = s / (double) g.length;", "double avg = s * 1.0 / g.length;", "double avg = 1.0 * s / g.length;", "double avg = s / 4.0;"],
             "scheme": "3 marks for a double division: cast s (or the length) before dividing, or divide by 4.0."},
        ],
        "cards": [
            ("Where does int sum = 0; go when you total an array?", "Before the loop: one box for the whole loop, started at 0."),
            ("int s = 10; int[] a = new int[4]; What is s / a.length?", "2: int division drops the .5."),
            ("How do you get the exact average of an int array a with total s?", "(double) s / a.length (C++: a.size())."),
        ],
    },
    # ------------------------------------------------------------------ 15
    {
        "id": "c15", "title": "Best so far: maximum and minimum", "rule_name": "Rule 15 · The champion starts as the first box",
        "big": "To find the largest value, keep a best-so-far box that starts as a[0]; every later box that beats it takes its place.",
        "rule": (
            "<p>A <b>best-so-far</b> box works like a champion: it starts as the first box, <code>int max = a[0];</code>, then the loop compares "
            "every other box with it and replaces it only when the new box is larger. The loop can start at 1, because box 0 is already the champion.</p>"
            "<p>Why <code>a[0]</code> and not 0? If every value is negative, a max that starts at 0 is never beaten, and the answer 0 is not even "
            "in the array. Starting from a real box is always safe.</p>"
            "<p>To remember <b>where</b> the best value is, keep its index too: <code>pos = i;</code> in the same if. With <code>&gt;</code> the "
            "first of two equal values wins; with <code>&gt;=</code> the last one wins. Exams ask exactly this.</p>"
        ),
        "points": ["max = a[0], then compare the rest.", "Never start a max at 0.", "> keeps the first tie, >= keeps the last."],
        "machine": {
            "intro": "max and pos change only when a box beats the champion.",
            "lines": ["int[] h = {14, 22, 9, 22};", "int max = h[0];", "int pos = 0;", "for (int i = 1; i < h.length; i++) {", "    if (h[i] > max) {", "        max = h[i];",
                      "        pos = i;", "    }", "}", 'println(max, " at ", pos);'],
            "notes": {3: "The loop starts at 1: box 0 is already the champion.", 9: "Box 3 also holds 22, but 22 > 22 is false, so pos stays 1."},
        },
        "trace": {
            "intro": "Every value is negative. Follow the champion.",
            "lines": ["int[] t = {-5, -2, -9};", "int min = t[0];", "for (int i = 1; i < t.length; i++) {", "    if (t[i] < min) {", "        min = t[i];", "    }", "}", "println(min);"],
        },
        "fade": {
            "pattern": "Champion so far",
            "worked": {
                "lines": ["int[] s = {-3, -8, -1, -6};", "int max = s[0];", "for (int i = 1; i < s.length; i++) {", "    if (s[i] > max) {", "        max = s[i];", "    }", "}", "println(max);"],
                "explain": {1: "Start with a real box. With 0 the answer would be 0, which is not in the array.", 3: "Replace the champion only when a box beats it.",
                            7: "All values are negative, and the answer -1 is correct."},
            },
            "blanks": {
                "task": "Find the position of the smallest value. The program must print 2.",
                "lines": ["int[] p = {40, 35, 12, 50};", "int at = 0;", "for (int i = 1; i < p.length; i++) {", "    if (p[i] < p[at]) {", "        at = i;", "    }", "}", "println(at);"],
                "holes": {3: ["if (p[i] < p[at]) {", "if (p[at] > p[i]) {", "if (p[i] <= p[at]) {"], 4: ["at = i;"]},
            },
            "parsons": {
                "task": "Put the lines in order so that the program prints the largest value, 31. The first line is fixed.",
                "lines": ["int[] a = {17, 31, 25};", "int big = a[0];", "for (int i = 1; i < a.length; i++) {", "    if (a[i] > big) {", "        big = a[i];", "    }", "}", "println(big);"],
                "fixed": 1,
                "vary": [{0: "int[] a = {5, 9, 40};"}],
            },
        },
        "exam": [
            {"type": "output", "marks": 3, "lines": ["int[] q = {6, 11, 3, 11, 2};", "int best = 0;", "for (int i = 0; i < q.length; i++) {", "    if (q[i] >= q[best]) {", "        best = i;", "    }", "}",
                                                      'println(best, " ", q[best]);'],
             "scheme": "2 marks for index 3: with >= the last of the two 11s wins. 1 mark for the value 11."},
            {"type": "bug", "marks": 3, "lines": ["int[] n = {-4, -7, -2};", "int max = 0;", "for (int i = 0; i < n.length; i++) {", "    if (n[i] > max) {", "        max = n[i];", "    }", "}", "println(max);"], "bug": 1,
             "fixes": ["int max = n[0];", "int max = -1;", "int max = 1;"],
             "scheme": "1 mark for line 2, 2 marks for n[0]: the program must print -2. Every value is negative, so a max that starts at 0 is never beaten."},
            {"type": "fill", "marks": 3, "task": "Complete the condition so that the program prints the smallest value, 3.",
             "lines": ["int[] w = {8, 3, 9, 5};", "int low = w[0];", "for (int i = 1; i < w.length; i++) {", "    if (w[i] < low) {", "        low = w[i];", "    }", "}", "println(low);"], "hole": 3,
             "accept": ["if (w[i] < low) {", "if (low > w[i]) {", "if (w[i] <= low) {", "if (low >= w[i]) {"],
             "scheme": "3 marks for replacing low when the box is smaller."},
        ],
        "cards": [
            ("Why should int max start as a[0] and not 0?", "If every value is negative, 0 is never beaten and the answer is wrong."),
            ("Two boxes hold the same largest value. Which index do > and >= keep?", "> keeps the first one, >= keeps the last one."),
            ("A max loop starts with max = a[0]. Where can i start?", "At 1: box 0 is already the champion."),
        ],
    },
    # ------------------------------------------------------------------ 16
    {
        "id": "c16", "title": "Search: find a value", "rule_name": "Rule 16 · Start with «not found»",
        "big": "A linear search checks the boxes one by one; the answer starts at -1 (not found) and changes only when the value is seen.",
        "rule": (
            "<p>To find where a value is, check the boxes one by one from index 0. Keep the answer in a box that starts at <code>-1</code>, a value "
            "that can never be an index, so it means <b>not found</b>: <code>int found = -1;</code>.</p>"
            "<p>The classic exam mistake is an <code>else</code> that resets the answer: "
            "<code>if (a[i] == x) { found = i; } else { found = -1; }</code> forgets a match as soon as a later box does not match. Only the "
            "matching branch may change the answer. A plain for loop that never stops keeps the <b>last</b> match.</p>"
            "<p>To stop at the <b>first</b> match, put the test in the loop condition: <code>while (i &lt; a.length &amp;&amp; a[i] != x)</code>. "
            "The order matters: <code>&amp;&amp;</code> checks the left side first (rule 7), so <code>a[i]</code> is never read once <code>i</code> "
            "has passed the end.</p>"
        ),
        "points": ["found = -1 means not found.", "Never reset the answer in an else.", "i < a.length && a[i] != x: bounds first."],
        "machine": {
            "intro": "The loop condition does the searching. Watch when it becomes false.",
            "lines": ["int[] id = {31, 47, 12, 47};", "int x = 47;", "int i = 0;", "while (i < id.length && id[i] != x) {", "    i++;", "}", "if (i < id.length) {",
                      '    println("found at ", i);', "} else {", '    println("not found");', "}"],
            "notes": {3: "&& checks i < id.length first; id[i] is read only when i is a valid index.", 6: "The loop stopped at the first 47, so i is 1, not 3."},
        },
        "trace": {
            "intro": "This search does not stop at the first match. Write every step and see which index is left in pos.",
            "lines": ["int[] a = {5, 8, 2, 8};", "int pos = -1;", "for (int i = 0; i < a.length; i++) {", "    if (a[i] == 8) {", "        pos = i;", "    }", "}", "println(pos);"],
        },
        "fade": {
            "pattern": "Search with a not-found value",
            "worked": {
                "lines": ["int[] code = {204, 404, 500};", "int want = 301;", "int at = -1;", "for (int i = 0; i < code.length; i++) {", "    if (code[i] == want) {", "        at = i;", "    }", "}", "println(at);"],
                "explain": {2: "-1 can never be an index, so it means not found.", 4: "Only a match changes at; there is no else.", 8: "301 is not in the array, so at is still -1."},
            },
            "blanks": {
                "task": "Check whether 7 is in the array. The program must print true in Java (1 in C++).",
                "lines": ["int[] v = {3, 7, 1};", "bool has = false;", "for (int i = 0; i < v.length; i++) {", "    if (v[i] == 7) {", "        has = true;", "    }", "}", "println(has);"],
                "holes": {1: ["bool has = false;"], 4: ["has = true;"]},
            },
            "parsons": {
                "task": "Put the lines in order so that the program stops at the first 0 and prints its index, 1. The first line is fixed.",
                "lines": ["int[] a = {4, 0, 0, 9};", "int i = 0;", "while (i < a.length && a[i] != 0) {", "    i++;", "}", "println(i);"],
                "fixed": 1,
                "vary": [{0: "int[] a = {4, 5, 0, 9};"}],
            },
        },
        "exam": [
            {"type": "output", "marks": 3, "lines": ["int[] s = {2, 9, 4, 9, 1};", "int i = 0;", "while (i < s.length && s[i] < 5) {", "    i++;", "}", 'println(i, " ", s[i]);'],
             "scheme": "2 marks for 1: the loop stops at the first box that is not below 5. 1 mark for 9."},
            {"type": "bug", "marks": 3, "lines": ["int[] a = {6, 3, 8};", "int at = 0;", "for (int i = 0; i < a.length; i++) {", "    if (a[i] == 5) {", "        at = i;", "    }", "}", "println(at);"], "bug": 1,
             "fixes": ["int at = -1;", "int at = 3;", "int at = 1;"],
             "scheme": "1 mark for line 2, 2 marks for -1: 5 is not in the array, so the program must print -1. 0 is a real index and would say «found in box 0»."},
            {"type": "fill", "marks": 3, "task": "Complete the loop condition so that the search stops at the first box above 10. The program must print 2.",
             "lines": ["int[] r = {4, 9, 15, 30};", "int i = 0;", "while (i < r.length && r[i] <= 10) {", "    i++;", "}", "println(i);"], "hole": 2,
             "accept": ["while (i < r.length && r[i] <= 10) {", "while (i < r.length && r[i] < 11) {", "while (i < r.length && !(r[i] > 10)) {", "while (i < 4 && r[i] <= 10) {"],
             "scheme": "3 marks: the bounds test first, then keep going while the box is 10 or less."},
        ],
        "cards": [
            ("Why does a search start with found = -1?", "-1 is never a valid index, so it clearly means not found."),
            ("What is wrong with else { found = -1; } inside a search loop?", "It forgets a match as soon as a later box does not match."),
            ("Why write i < a.length before a[i] != x?", "&& checks the left side first, so a[i] is never read outside the array."),
        ],
    },
    # ------------------------------------------------------------------ 17
    {
        "id": "c17", "title": "Change in place and swap", "rule_name": "Rule 17 · A swap needs a third box",
        "big": "a[i] = ... inside a loop changes the array itself; to swap two boxes, save one value in a temporary box first.",
        "rule": (
            "<p>A loop can change every box: <code>a[i] = a[i] * 2;</code> replaces each value with its double. The old values are gone, so later "
            "rounds see the new ones. When a box is computed from its <b>neighbour</b>, that neighbour may already have been changed in an "
            "earlier round.</p>"
            "<p>To <b>swap</b> two boxes, a third box is needed. <code>a[0] = a[1]; a[1] = a[0];</code> does not swap: after the first line both "
            "boxes hold the same value, and the other value is lost. The correct swap is three lines: "
            "<code>int t = a[0]; a[0] = a[1]; a[1] = t;</code>.</p>"
        ),
        "points": ["a[i] = ... replaces the old value for good.", "Later rounds see the new values.", "Swap: t = a[0]; a[0] = a[1]; a[1] = t;"],
        "machine": {
            "intro": "Two tries at a swap. Watch which values survive.",
            "lines": ["int[] a = {3, 9};", "a[0] = a[1];", "a[1] = a[0];", 'println(a[0], " ", a[1]);', "int[] b = {3, 9};", "int t = b[0];", "b[0] = b[1];", "b[1] = t;",
                      'println(b[0], " ", b[1]);'],
            "notes": {2: "a[0] is already 9, so the 3 is lost: this is not a swap.", 5: "t keeps the old value of b[0] safe.", 7: "The 3 comes back from t."},
        },
        "trace": {
            "intro": "Each round reads the box to its left. Is that box already changed?",
            "lines": ["int[] p = {1, 2, 3, 4};", "for (int i = 1; i < p.length; i++) {", "    p[i] = p[i] + p[i - 1];", "}", 'println(p[0], " ", p[1], " ", p[2], " ", p[3]);'],
        },
        "fade": {
            "pattern": "Swap with a temporary box",
            "worked": {
                "lines": ["int[] s = {5, 8, 2};", "int t = s[0];", "s[0] = s[2];", "s[2] = t;", 'println(s[0], " ", s[1], " ", s[2]);'],
                "explain": {1: "Save the first value before it is overwritten.", 2: "Box 0 gets the last value.", 3: "The saved value goes into the last box."},
            },
            "blanks": {
                "task": "Double every value. The program must print 4 10 2.",
                "lines": ["int[] d = {2, 5, 1};", "for (int i = 0; i < d.length; i++) {", "    d[i] = d[i] * 2;", "}", 'println(d[0], " ", d[1], " ", d[2]);'],
                "holes": {1: ["for (int i = 0; i < d.length; i++) {", "for (int i = 0; i < 3; i++) {", "for (int i = 0; i <= d.length - 1; i++) {", "for (int i = d.length - 1; i >= 0; i--) {"],
                          2: ["d[i] = d[i] * 2;", "d[i] *= 2;", "d[i] = 2 * d[i];", "d[i] += d[i];", "d[i] = d[i] + d[i];"]},
            },
            "parsons": {
                "task": "Swap the two boxes. The program must print 7 4. The first line is fixed.",
                "lines": ["int[] a = {4, 7};", "int t = a[0];", "a[0] = a[1];", "a[1] = t;", 'println(a[0], " ", a[1]);'],
                "fixed": 1,
            },
        },
        "exam": [
            {"type": "output", "marks": 3, "lines": ["int[] v = {1, 2, 3, 4};", "for (int i = 1; i < v.length; i++) {", "    v[i] = v[i - 1];", "}", 'println(v[0], " ", v[1], " ", v[2], " ", v[3]);'],
             "scheme": "3 marks for 1 1 1 1: each round copies the box to its left, which has already been changed."},
            {"type": "bug", "marks": 3, "lines": ["int[] a = {6, 1};", "int t = a[0];", "a[0] = a[1];", "a[1] = a[0];", 'println(a[0], " ", a[1]);'], "bug": 3,
             "fixes": ["a[1] = t;", "a[1] = a[1];", "a[0] = t;"],
             "scheme": "1 mark for line 4, 2 marks for a[1] = t: the program must swap the boxes and print 1 6. a[0] has already been overwritten; the old value is only in t."},
            {"type": "fill", "marks": 3, "task": "Add 10 to every box. The program must print 15 12 19.",
             "lines": ["int[] m = {5, 2, 9};", "for (int i = 0; i < m.length; i++) {", "    m[i] += 10;", "}", 'println(m[0], " ", m[1], " ", m[2]);'], "hole": 2,
             "accept": ["m[i] += 10;", "m[i] = m[i] + 10;", "m[i] = 10 + m[i];"],
             "scheme": "3 marks for adding 10 to the box m[i] (not to i)."},
        ],
        "cards": [
            ("a = {3, 9}; a[0] = a[1]; a[1] = a[0]; What is a now?", "{9, 9}: the 3 was overwritten before it was copied."),
            ("Write the three lines that swap a[0] and a[1].", "int t = a[0]; a[0] = a[1]; a[1] = t;"),
            ("a = {1, 2, 3}; for (i = 1; i < 3; i++) a[i] = a[i - 1]; What is a?", "{1, 1, 1}: each round copies a box that was already changed."),
        ],
    },
    # ------------------------------------------------------------------ 18
    {
        "id": "c18", "title": "Reverse and shift", "rule_name": "Rule 18 · Two indexes walking towards each other",
        "big": "To reverse an array, swap the first and last boxes and move both indexes inward until they meet; to shift, choose the direction so you copy old values.",
        "rule": (
            "<p><b>Reverse.</b> Keep two indexes, <code>left = 0</code> and <code>right = a.length - 1</code>. Swap <code>a[left]</code> and "
            "<code>a[right]</code>, then move both inward: <code>left++</code>, <code>right--</code>. Stop when they meet: "
            "<code>while (left &lt; right)</code>. Going on past the middle would swap every pair back.</p>"
            "<p><b>Shift.</b> Moving every value one box to the right means <code>a[i] = a[i - 1]</code>. Walk from the <b>right end</b> to the "
            "left, so that each box copies a neighbour that has not been changed yet. Walking from the left copies the first value everywhere "
            "(lesson 17).</p>"
            "<p>A variable declared inside the loop, such as <code>int t</code>, is made fresh in every round and disappears at the closing brace.</p>"
        ),
        "points": ["left = 0, right = length - 1: swap, move inward.", "Stop at left < right.", "Shift right: loop from the right end."],
        "machine": {
            "intro": "Two indexes meet in the middle. Watch t appear and disappear in each round.",
            "lines": ["int[] a = {1, 2, 3, 4, 5};", "int left = 0;", "int right = a.length - 1;", "while (left < right) {", "    int t = a[left];", "    a[left] = a[right];",
                      "    a[right] = t;", "    left++;", "    right--;", "}", 'println(a[0], " ", a[1], " ", a[2], " ", a[3], " ", a[4]);'],
            "notes": {3: "With 5 boxes the middle box (index 2) stays where it is.", 4: "t is made fresh in every round and disappears at the closing brace."},
        },
        "trace": {
            "intro": "A shift to the right that walks from the right end. Write each new value.",
            "lines": ["int[] s = {4, 5, 6, 7};", "for (int i = s.length - 1; i > 0; i--) {", "    s[i] = s[i - 1];", "}", "s[0] = 0;", 'println(s[0], " ", s[1], " ", s[2], " ", s[3]);'],
        },
        "fade": {
            "pattern": "Two indexes moving inward",
            "worked": {
                "lines": ["int[] w = {3, 8, 8, 3};", "int l = 0;", "int r = w.length - 1;", "bool mirror = true;", "while (l < r) {", "    if (w[l] != w[r]) {", "        mirror = false;", "    }",
                          "    l++;", "    r--;", "}", "println(mirror);"],
                "explain": {2: "r starts at the last index, 3.", 4: "The loop stops when the indexes meet in the middle.", 5: "Compare each pair from the outside in."},
            },
            "blanks": {
                "task": "Reverse the array. The program must print 9 6 3.",
                "lines": ["int[] a = {3, 6, 9};", "int l = 0;", "int r = a.length - 1;", "while (l < r) {", "    int t = a[l];", "    a[l] = a[r];", "    a[r] = t;", "    l++;", "    r--;", "}",
                          'println(a[0], " ", a[1], " ", a[2]);'],
                "holes": {3: ["while (l < r) {", "while (r > l) {", "while (l <= r) {"], 6: ["a[r] = t;"]},
            },
            "parsons": {
                "task": "Shift every value one box to the left and put 0 in the last box. The program must print 2 3 0. The first line is fixed.",
                "lines": ["int[] a = {1, 2, 3};", "for (int i = 0; i < a.length - 1; i++) {", "    a[i] = a[i + 1];", "}", "a[a.length - 1] = 0;", 'println(a[0], " ", a[1], " ", a[2]);'],
                "fixed": 1,
            },
        },
        "exam": [
            {"type": "output", "marks": 3, "lines": ["int[] v = {1, 2, 3, 4, 5, 6};", "int l = 0;", "int r = v.length - 1;", "while (l < r) {", "    int t = v[l];", "    v[l] = v[r];", "    v[r] = t;",
                                                      "    l += 2;", "    r -= 2;", "}", 'println(v[0], " ", v[1], " ", v[2], " ", v[3], " ", v[4], " ", v[5]);'],
             "scheme": "1 mark for each pair: 6 and 1 swapped, 2 and 5 untouched, 4 and 3 swapped. The indexes jump by 2, so boxes 1 and 4 are never swapped."},
            {"type": "bug", "marks": 3, "lines": ["int[] a = {1, 2, 3, 4};", "for (int i = 1; i < a.length; i++) {", "    a[i] = a[i - 1];", "}", "a[0] = 0;", 'println(a[0], " ", a[1], " ", a[2], " ", a[3]);'], "bug": 1,
             "fixes": ["for (int i = a.length - 1; i > 0; i--) {", "for (int i = 1; i <= a.length - 1; i++) {", "for (int i = a.length - 1; i >= 0; i--) {"],
             "scheme": "1 mark for line 2, 2 marks for walking from the right end: the program must print 0 1 2 3. From the left, every box copies a value that has already been shifted."},
            {"type": "fill", "marks": 3, "task": "Complete the condition so that the loop stops when the indexes meet. The program must print 7 5 3 1.",
             "lines": ["int[] o = {1, 3, 5, 7};", "int l = 0;", "int r = o.length - 1;", "while (l < r) {", "    int t = o[l];", "    o[l] = o[r];", "    o[r] = t;", "    l++;", "    r--;", "}",
                       'println(o[0], " ", o[1], " ", o[2], " ", o[3]);'], "hole": 3,
             "accept": ["while (l < r) {", "while (r > l) {", "while (l <= r) {", "while (l < o.length / 2) {"],
             "scheme": "3 marks for stopping when the indexes meet. Without a stop at the middle, every pair is swapped back."},
        ],
        "cards": [
            ("Reversing {1, 2, 3, 4, 5}: how many swaps?", "2: (0, 4) and (1, 3). The middle box stays."),
            ("Why does a reverse loop stop at left < right?", "Past the middle, every pair would be swapped back."),
            ("To shift values one box to the right, which way does the loop go?", "From the right end to the left, so each box copies an old value."),
        ],
    },
    # ------------------------------------------------------------------ 19
    {
        "id": "c19", "title": "for-each reads copies", "rule_name": "Rule 19 · The loop variable is a copy",
        "big": "for (int x : a) gives x a copy of each box in turn: reading is easy, but changing x never changes the array.",
        "rule": (
            "<p>When you need every value but not its position, C++ and Java share a short loop, written the same way in both: "
            "<code>for (int x : a) { ... }</code>. In each round the machine makes a box <code>x</code> and copies the next value of the array "
            "into it, from index 0 to the end.</p>"
            "<p><code>x</code> is a <b>copy</b>. <code>x = x * 2;</code> changes the copy, not the box in the array, and the copy is thrown away "
            "at the end of the round. To change the array, use the counting loop and write to <code>a[i]</code>. (In C++, "
            "<code>for (int&amp; x : a)</code> would change the array. Java has no such form, and this academy does not use it.)</p>"
            "<p>A for-each loop has no index. If the answer needs a position, such as «where is the maximum?», use the counting loop.</p>"
        ),
        "points": ["x gets a copy of each box, in order.", "Changing x does not change the array.", "Need the index? Use for (int i = 0; ...)."],
        "machine": {
            "intro": "x is a copy. Watch the array while x changes.",
            "lines": ["int[] a = {2, 5, 7};", "int sum = 0;", "for (int x : a) {", "    sum += x;", "    x = 0;", "}", 'println(sum, " ", a[0], " ", a[1], " ", a[2]);'],
            "notes": {4: "x becomes 0, but a[0] is still 2: x was only a copy.", 6: "The array is unchanged."},
        },
        "trace": {
            "intro": "v takes each value of the array in turn. Remember how each language prints a double.",
            "lines": ["double[] p = {1.5, 2.0, 4.5};", "double total = 0.0;", "int n = 0;", "for (double v : p) {", "    if (v > 2.0) {", "        n++;", "    }", "    total += v;", "}",
                      'println(n, " ", total);'],
        },
        "fade": {
            "pattern": "Read every value without an index",
            "worked": {
                "lines": ["int[] age = {19, 23, 17, 30};", "int adults = 0;", "for (int x : age) {", "    if (x >= 18) {", "        adults++;", "    }", "}", "println(adults);"],
                "explain": {2: "x takes 19, 23, 17 and 30: copies of the boxes, in order.", 3: "Test the copy; a count needs no index.", 7: "Three values are 18 or more."},
            },
            "blanks": {
                "task": "Total the array with a for-each loop. The program must print 20.",
                "lines": ["int[] q = {4, 9, 7};", "int s = 0;", "for (int x : q) {", "    s += x;", "}", "println(s);"],
                "holes": {2: ["for (int x : q) {"], 3: ["s += x;", "s = s + x;", "s = x + s;"]},
            },
            "parsons": {
                "task": "Print the values above 5 on one line: 8 6. The first line is fixed.",
                "lines": ["int[] a = {8, 2, 6};", "for (int x : a) {", "    if (x > 5) {", '        print(x, " ");', "    }", "}", "println();"],
                "fixed": 1,
            },
        },
        "exam": [
            {"type": "output", "marks": 3, "lines": ["int[] m = {3, 6, 9};", "for (int x : m) {", "    x = x + 1;", '    print(x, " ");', "}", "println();", "println(m[0] + m[1] + m[2]);"],
             "scheme": "1 mark for 4 7 10 on the first line, 2 marks for 18: x is a copy, so the array still holds 3, 6 and 9."},
            {"type": "bug", "marks": 3, "lines": ["int[] t = {5, 12, 8};", "int over = 0;", "for (int x : t) {", "    if (t[0] > 6) {", "        over++;", "    }", "}", "println(over);"], "bug": 3,
             "fixes": ["    if (x > 6) {", "    if (t[x] > 6) {", "    if (x > 12) {"],
             "scheme": "1 mark for line 4, 2 marks for testing x: the program must count the values above 6 and print 2. Inside a for-each loop x is the current value; t[0] is always the first box, and t[x] uses a value as an index."},
            {"type": "fill", "marks": 2, "task": "Complete the loop header so that the program prints every name: Ali Dana Erzhan.",
             "lines": ['string[] names = {"Ali", "Dana", "Erzhan"};', "for (string s : names) {", '    print(s, " ");', "}", "println();"], "hole": 1,
             "accept": ["for (string s : names) {"],
             "scheme": "2 marks for the header: the loop variable s must have the type of the array's boxes (String in Java, string in C++)."},
        ],
        "cards": [
            ("for (int x : a) { x = 0; } What happens to a?", "Nothing: x is a copy of each box."),
            ("When can you not use a for-each loop?", "When you need the index, or when you must change the boxes of the array."),
            ("Is for (int x : a) written the same in C++ and Java?", "Yes, the header is the same in both languages."),
        ],
    },
    # ------------------------------------------------------------------ 20: модуль емтиханы
    {
        "id": "c20", "title": "Module exam: arrays", "rule_name": "Exam method · Draw the row",
        "kind": "exam",
        "big": "For every array question, draw the row of boxes with its indexes, then trace the loop with one column per box that changes.",
        "rule": (
            "<p>This paper mixes lessons 11 to 19. Add one habit to the three passes from module 1:</p>"
            "<ul><li><b>Draw the row.</b> Write the indexes 0 to length - 1 above the values. Most array mistakes are a wrong index, not wrong "
            "arithmetic.</li>"
            "<li><b>Table.</b> One row per loop round, with a column for i and for every box that changes. Cross out an old value instead of "
            "erasing it.</li>"
            "<li><b>Edges.</b> Check the first and the last round: does the loop touch index 0? Does it ever reach index length, outside the "
            "array? In Java that stops the program; in C++ it is undefined.</li></ul>"
            "<p>Suggested time: 30 minutes. The timer only helps you pace yourself; it does not stop the paper. Pass mark: 60%.</p>"
        ),
        "points": ["Draw the row with its indexes.", "One table column per box that changes.", "Check the first and the last round."],
        "exam": [
            {"type": "output", "marks": 4, "lines": ["int[] a = {2, 7, 1, 8};", "int s = 0;", "for (int i = 0; i < a.length; i++) {", "    if (a[i] > s) {", "        s = a[i];", "    } else {",
                                                      "        s -= 1;", "    }", "}", 'println(s, " ", a.length);'],
             "scheme": "3 marks for 8 (the table: 2, 7, 6, 8), 1 mark for the length 4."},
            {"type": "output", "marks": 4, "lines": ["double[] d = {1.0, 2.5, 4.0};", "double t = 0.0;", "for (double x : d) {", "    t += x;", "}", "println(t / d.length);", "println(d[1] * 2);"],
             "scheme": "2 marks for 2.5, 2 marks for 5 in C++ or 5.0 in Java: a double that holds a whole number prints differently in the two languages."},
            {"type": "bug", "marks": 4, "lines": ["int[] v = {3, 1, 4, 5, 1};", "int count = 0;", "for (int i = 0; i < v.length - 1; i++) {", "    if (v[i] == 1) {", "        count++;", "    }", "}",
                                                   "println(count);"], "bug": 2,
             "fixes": ["for (int i = 0; i < v.length; i++) {", "for (int i = 0; i <= v.length; i++) {", "for (int i = 1; i < v.length - 1; i++) {"],
             "scheme": "1 mark for line 3, 3 marks for i < v.length: the program must count both 1s and print 2. The last box, index 4, must be checked too."},
            {"type": "bug", "marks": 4, "lines": ["int[] g = {3, 4, 4};", "int s = 0;", "for (int x : g) {", "    s += x;", "}", "double avg = s / g.length;", "println(avg);"], "bug": 5,
             "fixes": ["double avg = (double) s / g.length;", "double avg = (double) (s / g.length);", "double avg = s / g.length + 0.0;"],
             "scheme": "1 mark for line 6, 3 marks for casting before dividing: the average of 3, 4 and 4 is 11 / 3, not 3. s / g.length is int division and drops the fraction."},
            {"type": "fill", "marks": 4, "task": "Complete the line so that the program reverses the array. It must print 4 3 2 1.",
             "lines": ["int[] a = {1, 2, 3, 4};", "int l = 0;", "int r = a.length - 1;", "while (l < r) {", "    int t = a[l];", "    a[l] = a[r];", "    a[r] = t;", "    l++;", "    r--;", "}",
                       'println(a[0], " ", a[1], " ", a[2], " ", a[3]);'], "hole": 5,
             "accept": ["a[l] = a[r];"],
             "scheme": "4 marks for a[l] = a[r]: the old a[l] is already safe in t."},
            {"type": "fill", "marks": 4, "task": "Complete the condition so that the program counts the boxes that are bigger than the box before them. It must print 2.",
             "lines": ["int[] s = {4, 6, 5, 8};", "int up = 0;", "for (int i = 1; i < s.length; i++) {", "    if (s[i] > s[i - 1]) {", "        up++;", "    }", "}", "println(up);"], "hole": 3,
             "accept": ["if (s[i] > s[i - 1]) {", "if (s[i - 1] < s[i]) {", "if (s[i] - s[i - 1] > 0) {"],
             "scheme": "4 marks for comparing s[i] with s[i - 1]. The loop starts at 1, so s[i - 1] never goes outside the array."},
        ],
        "cards": [
            ("What is the first thing to write for an array question?", "The row of boxes with the indexes 0 to length - 1 above the values."),
            ("Which two rounds of an array loop do you always check?", "The first (does it start at index 0?) and the last (does it ever reach index length?)."),
        ],
    },
]
