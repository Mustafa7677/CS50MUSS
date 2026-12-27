/* © 2026 AO17 командасы. All Rights Reserved. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// Робот полигоны: әр миссияның Python-дағы эталон шешімі (тек тесттер үшін, сайтта жоқ).
// tests/e2e/robot.spec.js мұны браузердегі нағыз Pyodide-пен барлық нұсқада тексереді.
module.exports = {
  m01: `from robot import *
forward(105)
`,
  m02: `from robot import *
for i in range(4):
    forward(60)
    turn_left(90)
`,
  m03: `from robot import *
while distance() > 8:
    drive(50, 50)
stop()
`,
  m04: `from robot import *
for i in range(3):
    forward(distance() - 15)
    if i < 2:
        if distance_left() > distance_right():
            turn_left(90)
        else:
            turn_right(90)
`,
  m05: `from robot import *
while True:
    l, c, r = line()
    if heading() < -300 and color() == "жасыл":
        break
    if l < 50:
        drive(10, 45)
    elif r < 50:
        drive(45, 10)
    else:
        drive(40, 40)
stop()
`,
  m06: `from robot import *
count = 0
was = False
while count < 3:
    l, c, r = line()
    now = l < 50 and r < 50
    if now and not was:
        count += 1
    was = now
    if now:
        drive(35, 35)
    elif l < 50:
        drive(20, 40)
    elif r < 50:
        drive(40, 20)
    else:
        drive(35, 35)
stop()
forward(7)
`,
  m07: `from robot import *
last = "ақ"
while distance() > 12:
    forward(4)
    c = color()
    if c != "ақ" and c != last:
        print(c)
    last = c
`,
  m08: `from robot import *

def center():
    if distance() < 30:
        while distance() > 11.5:
            drive(25, 25)
        while distance() < 10.5:
            drive(-25, -25)
        stop()

while color() != "жасыл":
    if distance_right() > 25:
        turn_right(90)
        forward(40)
    elif distance() > 25:
        forward(40)
    else:
        turn_left(90)
    center()
`,
  m09: `from robot import *
forward(distance() - 3)
grab()
turn(180)
while color() != "көк":
    drive(45, 45)
forward(14)
release()
backward(10)
`,
  m10: `from robot import *
zone = {"қызыл": 50, "жасыл": 110, "көк": 170}
x = 110

def face(angle):
    d = angle - heading()
    while d > 180:
        d -= 360
    while d < -180:
        d += 360
    if abs(d) > 0.5:
        turn(d)

def go_x(target):
    global x
    if abs(target - x) < 1:
        return
    face(90 if target > x else -90)
    forward(abs(target - x))
    x = target

for slot in [50, 110, 170]:
    go_x(slot)
    face(0)
    went = distance() - 3
    forward(went)
    grab()
    c = holding()
    backward(went)
    go_x(zone[c])
    face(180)
    forward(48)
    release()
    backward(48)
`,
  m11: `from robot import *
while color() != "жасыл":
    l, c, r = line()
    err = l - r
    drive(55 + 0.7 * err, 55 - 0.7 * err)
stop()
`,
  m12: `from robot import *

def follow(stop_color, base):
    while color() != stop_color:
        l, c, r = line()
        err = l - r
        drive(base + 0.5 * err, base - 0.5 * err)
    stop()

follow("сұр", 35)
forward(8)
h0 = heading()
best = 999
best_h = h0
turn(-70)
while heading() < h0 + 70:
    drive(8, -8)
    d = distance()
    if d < best:
        best = d
        best_h = heading()
stop()
turn(best_h - heading())
went = distance() - 3
forward(went)
grab()
backward(went)
turn(h0 + 180 - heading())
forward(14)
while color() != "жасыл":
    l, c, r = line()
    if l > 80 and c > 80 and r > 80:
        drive(30, 30)
    else:
        err = l - r
        drive(35 + 0.5 * err, 35 - 0.5 * err)
forward(12)
release()
backward(10)
`
};
