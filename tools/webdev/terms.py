# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Веб-әзірлеу» курсының терминдері: бір ұғым - бүкіл курста бір қазақша атау.

Сабақтың «terms:» тізімі мен мәтіндегі «**атауы** (ағылшыншасы)» осы кестемен салыстырылады (tools/webdev/source.py).
Мұнда жоқ термин де жазыла береді. Кестедегі атауды өзгертсең, бүкіл курстың мәтінін де өзгерт.
"""

TABLE = """
# HTML
HTML | HyperText Markup Language
браузер | browser
белгілеу тілі | markup language
тег | tag
элемент | element
атрибут | attribute
кодтау | character encoding
көру аймағы | viewport
түсініктеме | comment
тақырып | heading
абзац | paragraph
тізім | list
реттелген тізім | ordered list
реттелмеген тізім | unordered list
сипаттама тізімі | description list
сілтеме | link
бет ішіндегі сілтеме | anchor link
файл жолы | file path
салыстырмалы жол | relative path
толық жол | absolute path
бума | folder
арнайы таңба | HTML entity
сурет | image
балама мәтін | alternative text
субтитр | captions
SVG | Scalable Vector Graphics
кесте | table
жол | row
баған | column
ұяшық | cell
кесте атауы | table caption
форма | form
өріс | field
өріс атауы | label
батырма | button
жалауша | checkbox
ауыстырғыш батырма | radio button
ашылмалы тізім | drop-down list
мәтін аймағы | text area
семантика | semantics
қолжетімділік | accessibility
экран оқу құралы | screen reader
бағдар аймағы | landmark
фокус | focus
мета сипаттама | meta description

# CSS
CSS | Cascading Style Sheets
ереже | rule
селектор | selector
қасиет | property
мән | value
қаріп | font
жол биіктігі | line height
каскад | cascade
айқындылық | specificity
мұрагерлік | inheritance
CSS айнымалысы | custom property
қорап моделі | box model
мазмұн | content
ішкі шегініс | padding
жиек | border
сыртқы шегініс | margin
шегіністердің қосылуы | margin collapsing
өлшем бірлігі | unit
асып шығу | overflow
градиент | gradient
көлеңке | shadow
псевдокласс | pseudo-class
псевдоэлемент | pseudo-element
flex контейнер | flex container
flex элементі | flex item
негізгі ось | main axis
қосалқы ось | cross axis
аралық | gap
тор | grid
тор сызығы | grid line
тор ұяшығы | grid cell
тор аймағы | grid area
үлес | fraction unit
орналастыру | positioning
қабаттасу контексі | stacking context
жабысқақ орналасу | sticky positioning
бейімделгіш дизайн | responsive design
алдымен телефон | mobile first
медиа сұрау | media query
ауысу нүктесі | breakpoint
контейнер сұрауы | container query
өту | transition
түрлендіру | transform
кілт кадр | keyframe
анимация | animation
түнгі режим | dark mode

# JavaScript
скрипт | script
консоль | console
айнымалы | variable
тұрақты | constant
дерек типі | data type
сан | number
мәтін | string
логикалық мән | boolean
оператор | operator
өрнек | expression
үлгі литерал | template literal
типті түрлендіру | type conversion
қатаң теңдік | strict equality
шарт | condition
үштік оператор | ternary operator
ақиқатқа тең мән | truthy value
жалғанға тең мән | falsy value
цикл | loop
итерация | iteration
шексіз цикл | infinite loop
жинақтаушы | accumulator
функция | function
параметр | parameter
аргумент | argument
қайтарылатын мән | return value
әдепкі мән | default value
бағдарша функция | arrow function
кері шақыру | callback
көріну аймағы | scope
таза функция | pure function
жанама әсер | side effect
ерте қайтару | early return
массив | array
индекс | index
нұсқар | reference
үстірт көшірме | shallow copy
терең көшірме | deep copy
жаю | spread
сүзу | filtering
сұрыптау | sorting
объект | object
кілт | key
әдіс | method
бөлшектеп алу | destructuring
қауіпсіз тізбек | optional chaining
JSON | JavaScript Object Notation
DOM | Document Object Model
түйін | node
ата элемент | parent element
бала элемент | child element
оқиға | event
оқиға объектісі | event object
тыңдаушы | event listener
көтерілу | event bubbling
оқиға делегациясы | event delegation
әдепкі әрекет | default action
тексеру | validation
жергілікті қойма | local storage
қате | error
синтаксистік қате | syntax error
ерекше жағдай | exception
шақыру стегі | call stack
стек трассасы | stack trace
жөндеу | debugging
тоқтау нүктесі | debugger breakpoint
асинхронды код | asynchronous code
уәде | promise
оқиғалар циклі | event loop
микротапсырма | microtask
сұраныс | HTTP request
жауап | HTTP response
күй коды | status code
сервер | server
клиент | client
модуль | module
импорт | import
экспорт | export
класс | class
дана | instance
конструктор | constructor
жасырын өріс | private field
геттер | getter
тұйықталу | closure
өзгермейтіндік | immutability

# TypeScript
тип | type
типтерді тексеру | type checking
тип жазбасы | type annotation
типті шығару | type inference
қатаң режим | strict mode
компиляция | compilation
кортеж | tuple
міндетті емес параметр | optional parameter
қалдық параметр | rest parameter
объект типі | object type
интерфейс | interface
міндетті емес өріс | optional property
тек оқылатын өріс | readonly property
индекс сигнатурасы | index signature
union типі | union type
қиылысу типі | intersection type
литерал тип | literal type
типті тарылту | type narrowing
тип қорғаушысы | type guard
белгісі бар union | discriminated union
толық қамту | exhaustive check
дженерик | generics
дженерик функция | generic function
тип параметрі | type parameter
шектеу | constraint
дайын тип | utility type
тип түрлендіргіші | mapped type
типті бекіту | type assertion

# React
компонент | component
JSX | JavaScript XML
props | component properties
фрагмент | fragment
композиция | composition
күй | state
хук | hook
рендер | render
қайта рендер | re-render
шартты көрсету | conditional rendering
бос күй | empty state
басқарылатын өріс | controlled input
ата компонент | parent component
бала компонент | child component
күйді көтеру | lifting state up
туынды дерек | derived data
эффект | effect
тәуелділіктер тізімі | dependency array
тазалау функциясы | cleanup function
жарыс жағдайы | race condition
ref | ref object
есте сақтау | memoization
меншікті хук | custom hook
редьюсер | reducer
әрекет | action
контекст | context
виртуал DOM | virtual DOM

# SQL
дерекқор | database
ДҚБЖ | database management system
схема | schema
сұрау | query
сүзгі | filter
NULL | null value
бүркеншік ат | alias
өрнекті баған | computed column
топтау | grouping
жиынтық функция | aggregate function
бастапқы кілт | primary key
сыртқы кілт | foreign key
біріктіру | join
ішкі біріктіру | inner join
сол жақ біріктіру | left join
өзіне біріктіру | self join
ішкі сұрау | subquery
атаулы сұрау | common table expression
терезе функциясы | window function
бір-көпке байланыс | one-to-many relationship
көп-көпке байланыс | many-to-many relationship
аралық кесте | junction table
нормалау | normalization
транзакция | transaction
сұрау жоспары | query plan
көрініс | view
параметрлі сұрау | parameterized query
SQL инъекциясы | SQL injection

# Бәрін біріктіру
API | Application Programming Interface
маршрут | route
фронтенд | front end
бэкенд | back end
жариялау | deployment
портфолио | portfolio
нұсқаларды басқару | version control
"""

BY_EN, BY_KZ = {}, {}
for _s in TABLE.splitlines():
    if _s.strip() and not _s.startswith("#"):
        _kz, _en = (x.strip() for x in _s.split("|"))
        assert _en.lower() not in BY_EN and _kz.lower() not in BY_KZ, f"tools/webdev/terms.py: «{_s}» екі рет тұр"
        BY_EN[_en.lower()], BY_KZ[_kz.lower()] = _kz, _en


def clash(kz, en):
    """Кестедегі атауға қайшы ма: түсіндірме мәтін не бос."""
    want = BY_EN.get(en.lower())
    if want and want.lower() != kz.lower():
        return f"«{en}» бұл курста «{want}» деп аталады, мұнда «{kz}» (tools/webdev/terms.py)"
    have = BY_KZ.get(kz.lower())
    if have and have.lower() != en.lower():
        return f"«{kz}» атауы «{have}» ұғымына берілген, мұнда «{en}» (tools/webdev/terms.py)"
    return ""
