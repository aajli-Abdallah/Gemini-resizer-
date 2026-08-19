/* ==========================================================================
   Gemini Layout Control — content script
   1. Reads settings from chrome.storage and toggles classes on <html> that
      styles.css keys off of, so everything is instant and reload-free.
   2. Watches the DOM for Gemini's own re-renders (Gemini frequently
      re-writes the response DOM right after streaming finishes, which can
      re-introduce inline max-width/overflow/white-space constraints that
      clip tables and text) and strips those inline constraints again.
   ========================================================================== */

(function () {
  const DEFAULTS = {
    enabled: true,
    fullTables: true,
    fullText: true,
    maxWidth: 100, // percent
  };

  const ROOT = document.documentElement;

  function applyState(state) {
    ROOT.classList.toggle('glc-enabled', !!state.enabled);
    ROOT.classList.toggle('glc-tables', !!state.enabled && !!state.fullTables);
    ROOT.classList.toggle('glc-text', !!state.enabled && !!state.fullText);
    const width = Math.min(100, Math.max(50, Number(state.maxWidth) || 100));
    ROOT.style.setProperty('--glc-max-width', width + '%');
  }

  function readAndApply() {
    if (!chrome?.storage?.sync) return;
    chrome.storage.sync.get(DEFAULTS, applyState);
  }

  readAndApply();

  if (chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((_changes, area) => {
      if (area === 'sync') readAndApply();
    });
  }

  // -------------------------------------------------------------------
  // Defensive scrubbing: Gemini sometimes reflows/replaces response DOM
  // right after the model finishes streaming, and can re-apply inline
  // width/overflow/white-space styles that clip tables or text at the
  // edge. CSS !important in styles.css already wins over inline styles
  // in almost every case, but we also actively strip the inline
  // properties themselves as a belt-and-suspenders defense, since some
  // frameworks re-set inline styles via direct style-property writes on
  // every re-render (which would otherwise re-trigger clipping the
  // instant our stylesheet is momentarily out of the cascade, e.g.
  // during a style recalculation edge case).
  // -------------------------------------------------------------------

  const WATCHED_SELECTOR = [
    'table', 'td', 'th', 'pre', 'code',
    '[class*="markdown"]',
    '[class*="table-block"]',
    '[class*="table-container"]',
    '[class*="table-wrapper"]',
    'message-content',
    'response-content',
    'response-container',
  ].join(', ');

  const PROPS_TO_STRIP = [
    'max-width',
    'width',
    'overflow',
    'overflow-x',
    'overflow-y',
    'white-space',
    'text-overflow',
    '-webkit-line-clamp',
  ];

  function scrubElement(el) {
    if (!(el instanceof Element) || !el.style || el.style.length === 0) return;
    for (const prop of PROPS_TO_STRIP) {
      if (el.style.getPropertyValue(prop)) {
        el.style.removeProperty(prop);
      }
    }
  }

  function scrubSubtree(root) {
    if (!(root instanceof Element)) return;
    if (root.matches?.(WATCHED_SELECTOR)) scrubElement(root);
    root.querySelectorAll?.(WATCHED_SELECTOR).forEach(scrubElement);
  }

  let pending = false;
  let queuedNodes = [];

  function flush() {
    pending = false;
    const nodes = queuedNodes;
    queuedNodes = [];
    if (!ROOT.classList.contains('glc-enabled')) return;
    for (const node of nodes) scrubSubtree(node);
  }

  function schedule(node) {
    queuedNodes.push(node);
    if (!pending) {
      pending = true;
      requestAnimationFrame(flush);
    }
  }

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'childList') {
        m.addedNodes.forEach((n) => schedule(n));
      } else if (m.type === 'attributes' && m.target) {
        schedule(m.target);
      }
    }
  });

  function startObserving() {
    if (!document.body) return;
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class'],
    });
    // Initial pass in case content already rendered before we attached.
    scrubSubtree(document.body);
  }

  if (document.body) {
    startObserving();
  } else {
    document.addEventListener('DOMContentLoaded', startObserving, { once: true });
  }
})();
