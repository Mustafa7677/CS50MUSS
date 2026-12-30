# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Веб-әзірлеу»: курс беті (webdev/index.html), алты кезең беті (webdev/html.html ...) және «Код алаңы» (webdev/alan.html).
Беттің қаңқасы - page(): ортақ бөліктерін (бас, мәзір, footer) tools/build.py page_text() салады."""
import build as B

from . import plan as P
from . import source as S

E, EA = S.E, S.EA
OWN_NOTE = ('{what} - AO17 командасының авторлық оқу материалы: мәтіні, мысалдары, тапсырмалары мен деректері өзіміздікі. Harvard CS50 лекциясының аудармасы емес. '
            '© 2026 AO17 командасы, барлық құқықтар қорғалған. <a href="{p}copyright.html">Авторлық құқық және лицензиялар</a>.')
ENGINE = '''<link rel="stylesheet" href="{p}assets/css/ao-weblab.css">
  <link rel="stylesheet" href="{p}assets/css/webdev.css">
  <script defer src="{p}assets/js/ao-weblab.js"></script>'''


def page(rel, title, desc, main, head="", active="", body=""):
    pre = "../" * rel.count("/")
    s = f"""<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{E(title)} - AO17</title>
  <meta name="description" content="{EA(desc)}">
  <meta name="author" content="AO17 командасы">
  <link rel="stylesheet" href="{pre}assets/fonts/fonts.css">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css">
  <link rel="stylesheet" href="{pre}assets/css/style.css">
  <script defer src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js"></script>
  <script src="{pre}assets/js/main.js"></script>
  {head}
</head>
<body data-license="B"{body}>
  <a class="skip-link" href="#main">Мазмұнға өту</a>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="{pre}index.html">AO<span>17</span></a>
      <nav class="nav" aria-label="Негізгі мәзір"></nav>
    </div>
  </header>

{main}

  <footer class="footer"></footer>
</body>
</html>
"""
    return B.page_text(s, rel, pre, active)


def pages(lessons, dbs):
    return {}
