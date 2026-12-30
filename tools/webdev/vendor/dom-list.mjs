/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// TypeScript сабақтарына керек DOM интерфейстері: жаңасы керек болса, атын қосып, build.mjs-ты қайта іске қос
const w = (s) => s.trim().split(/\s+/);
export const KEEP = new Set([
  ...w(`EventTarget Event EventInit EventListener EventListenerObject EventListenerOptions AddEventListenerOptions CustomEvent CustomEventInit UIEvent UIEventInit EventModifierInit
    MouseEvent MouseEventInit PointerEvent PointerEventInit KeyboardEvent KeyboardEventInit InputEvent InputEventInit FocusEvent FocusEventInit SubmitEvent SubmitEventInit WheelEvent WheelEventInit
    TouchEvent TouchEventInit Touch TouchInit TouchList DragEvent DragEventInit DataTransfer DataTransferItem DataTransferItemList ClipboardEvent ClipboardEventInit CompositionEvent AnimationEvent TransitionEvent ToggleEvent
    StorageEvent StorageEventInit HashChangeEvent PopStateEvent BeforeUnloadEvent PageTransitionEvent MessageEvent ErrorEvent PromiseRejectionEvent ProgressEvent MediaQueryListEvent FormDataEvent`),
  ...w(`Node NodeList NodeListOf ParentNode ChildNode Slottable NonDocumentTypeChildNode NonElementParentNode Document DocumentFragment DocumentType DOMImplementation Element ElementEventMap ElementCSSInlineStyle Attr NamedNodeMap
    DOMTokenList DOMStringMap HTMLCollectionBase HTMLCollection HTMLCollectionOf CharacterData Text Comment ShadowRoot ShadowRootInit ARIAMixin Animatable Animation AnimationEventMap KeyframeAnimationOptions KeyframeEffectOptions EffectTiming Keyframe
    CSSStyleDeclaration CSSStyleProperties CSSStyleDeclarationBase DOMRect DOMRectReadOnly DOMRectList Selection Range AbstractRange StyleSheetList StyleSheet CSSStyleSheet CSSRuleList CSSRule MediaList
    GlobalEventHandlers GlobalEventHandlersEventMap WindowEventHandlers WindowEventHandlersEventMap DocumentEventMap HTMLElementEventMap HTMLOrSVGElement ElementContentEditable PopoverTargetAttributes HTMLHyperlinkElementUtils`),
  ...w(`HTMLElement HTMLElementTagNameMap HTMLAnchorElement HTMLAreaElement HTMLAudioElement HTMLBaseElement HTMLBodyElement HTMLBRElement HTMLButtonElement HTMLCanvasElement HTMLDataElement HTMLDataListElement HTMLDetailsElement
    HTMLDialogElement HTMLDivElement HTMLDListElement HTMLEmbedElement HTMLFieldSetElement HTMLFormElement HTMLFormControlsCollection HTMLHeadElement HTMLHeadingElement HTMLHRElement HTMLHtmlElement HTMLIFrameElement HTMLImageElement HTMLInputElement HTMLLabelElement
    HTMLLegendElement HTMLLIElement HTMLLinkElement HTMLMapElement HTMLMediaElement HTMLMetaElement HTMLMeterElement HTMLModElement HTMLObjectElement HTMLOListElement HTMLOptGroupElement HTMLOptionElement HTMLOptionsCollection
    HTMLOutputElement HTMLParagraphElement HTMLPictureElement HTMLPreElement HTMLProgressElement HTMLQuoteElement HTMLScriptElement HTMLSelectElement HTMLSlotElement HTMLSourceElement HTMLSpanElement HTMLStyleElement
    HTMLTableCaptionElement HTMLTableCellElement HTMLTableColElement HTMLTableElement HTMLTableRowElement HTMLTableSectionElement HTMLTemplateElement HTMLTextAreaElement HTMLTimeElement HTMLTitleElement HTMLTrackElement
    HTMLUListElement HTMLVideoElement HTMLUnknownElement RadioNodeList ValidityState SVGElement SVGElementEventMap SVGGraphicsElement SVGSVGElement SVGElementTagNameMap SVGPathElement SVGCircleElement SVGRectElement SVGGElement SVGLineElement SVGTextElement
    SVGEllipseElement SVGPolygonElement SVGPolylineElement SVGUseElement SVGImageElement SVGAnimatedLength SVGLength SVGLengthList SVGAnimatedLengthList HTMLMediaElementEventMap HTMLVideoElementEventMap HTMLBodyElementEventMap TimeRanges MediaError`),
  ...w(`Window WindowEventMap WindowOrWorkerGlobalScope AnimationFrameProvider WindowLocalStorage WindowSessionStorage Storage Location History Navigator NavigatorLanguage NavigatorOnLine NavigatorID Clipboard Screen MediaQueryList MediaQueryListEventMap Performance PerformanceEntry Console Crypto
    Body Request RequestInit Response ResponseInit Headers AbortController AbortSignal AbortSignalEventMap DOMException FormData File FileList FilePropertyBag Blob BlobPropertyBag URL URLSearchParams FileReader FileReaderEventMap FormDataIterator HeadersIterator URLSearchParamsIterator ErrorEventInit CheckVisibilityOptions
    ScrollOptions ScrollToOptions ScrollIntoViewOptions FocusOptions IdleDeadline IdleRequestOptions StructuredSerializeOptions GetRootNodeOptions ElementCreationOptions TextEncoder TextDecoder TextDecoderCommon TextEncoderCommon TextDecoderOptions
    IntersectionObserver IntersectionObserverEntry IntersectionObserverInit MutationObserver MutationObserverInit MutationRecord ResizeObserver ResizeObserverEntry ResizeObserverOptions ResizeObserverSize
    CanvasRenderingContext2D CanvasCompositing CanvasDrawPath CanvasFillStrokeStyles CanvasImageSmoothing CanvasPath CanvasPathDrawingStyles CanvasRect CanvasState CanvasText CanvasTextDrawingStyles CanvasTransform CanvasGradient CanvasPattern TextMetrics Path2D DOMMatrix2DInit`),
]);
// Ағын, видео кадры сияқты бөліктері алынған ықшам нұсқалар
export const OWN = `type BodyInit = Blob | BufferSource | FormData | URLSearchParams | string;
type CanvasImageSource = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement;
`;
// Ескі не қауіпті мүшелер: оқушы автотолықтырудан көрмесін
export const DROP = new Set(w("clientInformation external captureEvents releaseEvents orientation onorientationchange queryCommandEnabled queryCommandIndeterm queryCommandState queryCommandSupported queryCommandValue applets anchors all"));
