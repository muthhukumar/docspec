import { PRESETS, getPresetById, getCategories } from './presets.js';
import { loadImage, processImage, createZipBlob, triggerDownload } from './processor.js';

const state = {
  activeCategory: 'All',
  activePresetId: PRESETS[0].id,
  options: { ...PRESETS[0] },
  sourceFile: null,
  sourceImage: null,
  sourceUrl: null,
  result: null,
  outputUrl: null,
  zoom: '1'
};

// Elements
const categoryTabs = document.getElementById('category-tabs');
const presetGrid = document.getElementById('preset-grid');
const fileInput = document.getElementById('file-input');
const dropzone = document.getElementById('dropzone');
const replaceZone = document.getElementById('replace-zone');
const previewArea = document.getElementById('preview-area');
const errorBanner = document.getElementById('error-banner');

const outputFrame = document.getElementById('output-frame');
const outputPreviewImg = document.getElementById('output-preview-img');
const outputStageMeta = document.getElementById('output-stage-meta');
const origPreviewImg = document.getElementById('orig-preview-img');
const origMeta = document.getElementById('orig-meta');
const procMiniImg = document.getElementById('proc-mini-img');
const procMeta = document.getElementById('proc-meta');
const cropStatus = document.getElementById('crop-status');
const fileLabel = document.getElementById('file-label');

const activePresetName = document.getElementById('active-preset-name');
const activePresetDesc = document.getElementById('active-preset-desc');
const dotDims = document.getElementById('dot-dims');
const dotSize = document.getElementById('dot-size');
const dotDpi = document.getElementById('dot-dpi');
const dotFormat = document.getElementById('dot-format');
const valDims = document.getElementById('val-dims');
const valSize = document.getElementById('val-size');
const valDpi = document.getElementById('val-dpi');
const valFormat = document.getElementById('val-format');
const valFilename = document.getElementById('val-filename');
const techNote = document.getElementById('tech-note');
const notesList = document.getElementById('notes-list');
const controlsPanel = document.getElementById('controls-panel');

const downloadJpgBtn = document.getElementById('download-jpg');
const downloadZipBtn = document.getElementById('download-zip');

// Controls
const inputs = {
  width: document.getElementById('opt-width'),
  height: document.getElementById('opt-height'),
  minKB: document.getElementById('opt-min-kb'),
  maxKB: document.getElementById('opt-max-kb'),
  dpi: document.getElementById('opt-dpi'),
  filename: document.getElementById('opt-filename'),
  paddingPct: document.getElementById('opt-padding'),
  gamma: document.getElementById('opt-gamma'),
  inkThreshold: document.getElementById('opt-threshold'),
  autoCrop: document.getElementById('opt-autocrop'),
  cleanBg: document.getElementById('opt-cleanbg'),
  preserveColor: document.getElementById('opt-color')
};

const labels = {
  paddingPct: document.getElementById('lbl-padding'),
  gamma: document.getElementById('lbl-gamma'),
  inkThreshold: document.getElementById('lbl-threshold')
};

function renderCategories() {
  const categories = getCategories();
  categoryTabs.innerHTML = '';
  for (const cat of categories) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-tab${cat === state.activeCategory ? ' active' : ''}`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(cat === state.activeCategory));
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      state.activeCategory = cat;
      renderCategories();
      renderPresets();
    });
    categoryTabs.appendChild(btn);
  }
}

function renderPresets() {
  const list =
    state.activeCategory === 'All'
      ? PRESETS
      : PRESETS.filter((p) => p.category === state.activeCategory);

  presetGrid.innerHTML = '';
  for (const preset of list) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `preset-card${preset.id === state.activePresetId ? ' selected' : ''}`;
    card.setAttribute('role', 'listitem');
    card.setAttribute('aria-pressed', String(preset.id === state.activePresetId));

    const badgeText = preset.verified ? 'Verified' : preset.category;
    const badgeClass = preset.verified ? 'preset-badge' : 'preset-badge category';

    card.innerHTML = `
      <div class="preset-card-top">
        <span class="preset-name">${escapeHtml(preset.name)}</span>
        <span class="${badgeClass}">${escapeHtml(badgeText)}</span>
      </div>
      <div class="preset-meta">${escapeHtml(preset.subtitle)}</div>
      <div class="preset-desc">${escapeHtml(preset.description)}</div>
    `;

    card.addEventListener('click', () => selectPreset(preset.id));
    presetGrid.appendChild(card);
  }
}

function selectPreset(id) {
  const preset = getPresetById(id);
  state.activePresetId = preset.id;
  state.options = { ...preset };
  if (preset.isCustom) {
    controlsPanel.open = true;
  }
  syncInputsFromOptions();
  renderPresets();
  renderSpecInfo();
  if (state.sourceImage) {
    runProcessing();
  }
}

function syncInputsFromOptions() {
  const o = state.options;
  inputs.width.value = o.width;
  inputs.height.value = o.height;
  inputs.minKB.value = o.minKB;
  inputs.maxKB.value = o.maxKB;
  inputs.dpi.value = o.dpi;
  inputs.filename.value = o.filename;
  inputs.paddingPct.value = o.paddingPct;
  inputs.gamma.value = o.gamma;
  inputs.inkThreshold.value = o.inkThreshold;
  inputs.autoCrop.checked = Boolean(o.autoCrop);
  inputs.cleanBg.checked = Boolean(o.cleanBg);
  inputs.preserveColor.checked = Boolean(o.preserveColor);

  labels.paddingPct.textContent = `${o.paddingPct}%`;
  labels.gamma.textContent = Number(o.gamma).toFixed(2);
  labels.inkThreshold.textContent = String(o.inkThreshold);
}

function renderSpecInfo() {
  const preset = getPresetById(state.activePresetId);
  const o = state.options;
  activePresetName.textContent = preset.name;
  activePresetDesc.textContent = preset.description;

  valDims.textContent = `${o.width} × ${o.height} px`;
  valDpi.textContent = `${o.dpi} DPI`;
  valFormat.textContent = 'JPEG (.jpg)';
  valFilename.textContent = o.filename || 'Signature.jpg';

  if (!state.result) {
    valSize.textContent = `${o.minKB}–${o.maxKB} KB target`;
    setDot(dotDims, 'idle');
    setDot(dotSize, 'idle');
    setDot(dotDpi, 'idle');
    setDot(dotFormat, 'idle');
    techNote.hidden = true;
  }

  notesList.innerHTML = '';
  for (const note of preset.notes || []) {
    const li = document.createElement('li');
    li.textContent = note;
    notesList.appendChild(li);
  }
}

function setDot(el, status) {
  el.className = 'status-dot';
  if (status === 'ok' || status === 'warn') {
    el.classList.add(status);
  }
}

function showError(msg) {
  if (!msg) {
    errorBanner.hidden = true;
    errorBanner.textContent = '';
    return;
  }
  errorBanner.hidden = false;
  errorBanner.textContent = msg;
}

function applyZoom() {
  if (!state.result) return;
  const { width, height } = state.result;
  if (state.zoom === 'fit') {
    outputPreviewImg.style.width = '100%';
    outputPreviewImg.style.maxWidth = '560px';
    outputPreviewImg.style.height = 'auto';
  } else {
    const mult = Number(state.zoom) || 1;
    outputPreviewImg.style.width = `${width * mult}px`;
    outputPreviewImg.style.maxWidth = '100%';
    outputPreviewImg.style.height = 'auto';
  }
}

let processSeq = 0;

async function runProcessing() {
  if (!state.sourceImage) return;
  const seq = ++processSeq;
  showError('');

  try {
    const res = await processImage(state.sourceImage, state.options);
    if (seq !== processSeq) return; // stale run

    if (state.outputUrl) {
      URL.revokeObjectURL(state.outputUrl);
    }
    state.result = res;
    state.outputUrl = URL.createObjectURL(res.blob);

    // Update previews
    dropzone.hidden = true;
    previewArea.hidden = false;
    outputPreviewImg.src = state.outputUrl;
    procMiniImg.src = state.outputUrl;
    applyZoom();

    outputStageMeta.textContent = `${res.width} × ${res.height} px · ${res.sizeKB.toFixed(2)} KB`;
    procMeta.textContent = `${res.width}×${res.height} · ${res.sizeKB.toFixed(1)} KB`;
    origMeta.textContent = `${res.sourceSize.w}×${res.sourceSize.h} · ${(state.sourceFile.size / 1024).toFixed(1)} KB`;
    cropStatus.textContent = state.options.autoCrop
      ? res.cropBox.detected
        ? `Auto-cropped to ${res.cropBox.w} × ${res.cropBox.h} px`
        : 'Full frame used (no dark ink detected)'
      : 'Auto-crop off';

    // Update checklist
    valDims.textContent = `${res.width} × ${res.height} px`;
    valSize.textContent = `${res.sizeKB.toFixed(2)} KB (${res.sizeBytes.toLocaleString()} B)`;
    valDpi.textContent = `${res.dpi} DPI`;
    valFilename.textContent = state.options.filename || 'Signature.jpg';

    setDot(dotDims, 'ok');
    setDot(dotSize, res.checks.fileSize ? 'ok' : 'warn');
    setDot(dotDpi, 'ok');
    setDot(dotFormat, 'ok');

    // Technical note explaining quality / padding
    const parts = [`Encoded at JPEG quality ${res.quality}%.`];
    if (res.usedPadding) {
      parts.push(
        `Natural size was ${res.naturalKB.toFixed(1)} KB, so a standard JPEG comment metadata segment was added to reach ${res.sizeKB.toFixed(1)} KB with zero visual noise.`
      );
    } else if (res.naturalKB > state.options.maxKB) {
      parts.push(`Automatically tuned quality from 100% down to ${res.quality}% to stay under ${state.options.maxKB} KB.`);
    } else {
      parts.push('Saved naturally inside the target KB range with no metadata padding needed.');
    }
    techNote.textContent = parts.join(' ');
    techNote.hidden = false;

    downloadJpgBtn.disabled = false;
    downloadZipBtn.disabled = false;
  } catch (err) {
    showError(err.message || 'Something went wrong while processing the image.');
  }
}

async function handleFile(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    showError('Please choose an image file (JPG, PNG, or WebP).');
    return;
  }
  showError('');

  try {
    const img = await loadImage(file);
    if (state.sourceUrl) {
      URL.revokeObjectURL(state.sourceUrl);
    }
    state.sourceFile = file;
    state.sourceImage = img;
    state.sourceUrl = URL.createObjectURL(file);
    origPreviewImg.src = state.sourceUrl;
    fileLabel.textContent = file.name || 'Pasted image';
    await runProcessing();
  } catch (err) {
    showError(err.message || 'Could not read image.');
  }
}

function getSafeFilename(raw) {
  const cleaned = (raw || 'Signature.jpg').trim().replace(/[\\/:"*?<>|]+/g, '_');
  if (!/\.(jpe?g)$/i.test(cleaned)) {
    return `${cleaned}.jpg`;
  }
  return cleaned;
}

function getZipFilename(jpgName) {
  const base = jpgName.replace(/\.(jpe?g)$/i, '');
  return `${base}_${state.options.width}x${state.options.height}.zip`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Wire upload zones
function bindDropTarget(el) {
  el.addEventListener('click', () => fileInput.click());
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });
  el.addEventListener('dragover', (e) => {
    e.preventDefault();
    el.classList.add('dragover');
  });
  el.addEventListener('dragleave', () => el.classList.remove('dragover'));
  el.addEventListener('drop', (e) => {
    e.preventDefault();
    el.classList.remove('dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  });
}

bindDropTarget(dropzone);
bindDropTarget(replaceZone);

fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  if (file) handleFile(file);
  fileInput.value = '';
});

// Paste from clipboard support
window.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) {
        handleFile(file);
        break;
      }
    }
  }
});

// Zoom controls
document.querySelectorAll('.zoom-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.zoom = btn.dataset.zoom;
    document.querySelectorAll('.zoom-btn').forEach((b) => b.classList.toggle('active', b === btn));
    applyZoom();
  });
});

// Debounced control updates
let debounceTimer = null;
function scheduleUpdate() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    renderSpecInfo();
    if (state.sourceImage) runProcessing();
  }, 120);
}

for (const key of ['width', 'height', 'minKB', 'maxKB', 'dpi']) {
  inputs[key].addEventListener('input', () => {
    const val = Number(inputs[key].value);
    if (!Number.isFinite(val)) return;
    state.options[key] = val;
    scheduleUpdate();
  });
}

inputs.filename.addEventListener('input', () => {
  state.options.filename = inputs.filename.value;
  valFilename.textContent = getSafeFilename(state.options.filename);
});

inputs.paddingPct.addEventListener('input', () => {
  state.options.paddingPct = Number(inputs.paddingPct.value);
  labels.paddingPct.textContent = `${state.options.paddingPct}%`;
  scheduleUpdate();
});

inputs.gamma.addEventListener('input', () => {
  state.options.gamma = Number(inputs.gamma.value);
  labels.gamma.textContent = state.options.gamma.toFixed(2);
  scheduleUpdate();
});

inputs.inkThreshold.addEventListener('input', () => {
  state.options.inkThreshold = Number(inputs.inkThreshold.value);
  labels.inkThreshold.textContent = String(state.options.inkThreshold);
  scheduleUpdate();
});

for (const key of ['autoCrop', 'cleanBg', 'preserveColor']) {
  inputs[key].addEventListener('change', () => {
    state.options[key] = inputs[key].checked;
    scheduleUpdate();
  });
}

// Downloads
downloadJpgBtn.addEventListener('click', () => {
  if (!state.result) return;
  const filename = getSafeFilename(state.options.filename);
  triggerDownload(state.result.blob, filename);
});

downloadZipBtn.addEventListener('click', () => {
  if (!state.result) return;
  const filename = getSafeFilename(state.options.filename);
  const zipBlob = createZipBlob([{ name: filename, bytes: state.result.bytes }]);
  triggerDownload(zipBlob, getZipFilename(filename));
});

// Initialize
renderCategories();
renderPresets();
syncInputsFromOptions();
renderSpecInfo();
