/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// CodeMirror 6: зертханаға керек бөліктері ғана. @lezer/* пакеттері window.AO17LZ-тен алынады (build.mjs)
export { EditorState, Compartment, StateEffect, StateField, Prec, Transaction } from "@codemirror/state";
export { EditorView, keymap, lineNumbers, drawSelection, highlightActiveLine, highlightActiveLineGutter, highlightSpecialChars, Decoration, WidgetType, hoverTooltip, tooltips, placeholder } from "@codemirror/view";
export { syntaxHighlighting, bracketMatching, indentOnInput, indentUnit, syntaxTree, ensureSyntaxTree } from "@codemirror/language";
export { history, defaultKeymap, historyKeymap, indentWithTab, undo, redo, indentMore, indentLess, insertNewlineAndIndent, toggleComment } from "@codemirror/commands";
export { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap, acceptCompletion, completionStatus, startCompletion, closeCompletion, selectedCompletion, snippetCompletion, ifNotIn } from "@codemirror/autocomplete";
export { linter, setDiagnostics, lintGutter, forceLinting } from "@codemirror/lint";
export { html, htmlLanguage, autoCloseTags as htmlAutoClose } from "@codemirror/lang-html";
export { css, cssLanguage } from "@codemirror/lang-css";
export { javascript, javascriptLanguage, typescriptLanguage, jsxLanguage, tsxLanguage, autoCloseTags as jsxAutoClose, scopeCompletionSource } from "@codemirror/lang-javascript";
export { SQLDialect } from "@codemirror/lang-sql";
