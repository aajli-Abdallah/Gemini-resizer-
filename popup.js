const DEFAULTS = {
  enabled: true,
  fullTables: true,
  fullText: true,
  maxWidth: 100,
};

const els = {
  enabled: document.getElementById('enabled'),
  fullTables: document.getElementById('fullTables'),
  fullText: document.getElementById('fullText'),
  maxWidth: document.getElementById('maxWidth'),
  maxWidthValue: document.getElementById('maxWidthValue'),
};

function render(state) {
  els.enabled.checked = state.enabled;
  els.fullTables.checked = state.fullTables;
  els.fullText.checked = state.fullText;
  els.maxWidth.value = state.maxWidth;
  els.maxWidthValue.textContent = state.maxWidth + '%';
}

chrome.storage.sync.get(DEFAULTS, render);

function save() {
  const state = {
    enabled: els.enabled.checked,
    fullTables: els.fullTables.checked,
    fullText: els.fullText.checked,
    maxWidth: Number(els.maxWidth.value),
  };
  els.maxWidthValue.textContent = state.maxWidth + '%';
  chrome.storage.sync.set(state);
}

els.enabled.addEventListener('change', save);
els.fullTables.addEventListener('change', save);
els.fullText.addEventListener('change', save);
els.maxWidth.addEventListener('input', save);
