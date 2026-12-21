// The owner's builder: details, categories and items, QR code, backup.
import { h, setupTabs, holdToConfirm, runWithProgress } from './ui.js';
import { emptyMenu, newItem, sanitizeMenu, validateMenu, TAGS, LIMITS } from './model.js';
import { encodeMenu } from './codec.js';
import { TEMPLATES } from './templates.js';
import { renderMenu } from './viewer.js';
import qrcode from '../vendor/qrcode.mjs';

const STORE = 'restaurant-qr-menu:v1';
const QR_MAX = 2300; // bytes a QR code holds at error level M
const QR_DENSE = 1500;
const TAG_LABELS = { veg: 'Vegetarian', spicy: 'Spicy', new: 'New', popular: 'Popular' };

let menu = load();
let saveTimer = 0;
let lastLink = '';

function load() {
  try {
    const saved = localStorage.getItem(STORE);
    if (saved) return sanitizeMenu(JSON.parse(saved));
  } catch { /* storage blocked or damaged: start fresh */ }
  return sanitizeMenu(TEMPLATES[0].menu);
}

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORE, JSON.stringify(menu)); } catch { /* storage blocked */ }
  }, 250);
  refreshPreview();
  invalidateQr();
}

function refreshPreview() {
  const preview = document.getElementById('preview');
  const view = renderMenu(menu, { interactive: false });
  preview.replaceChildren(view);
  requestAnimationFrame(() => view._pill());
}

function invalidateQr() {
  if (!lastLink) return;
  lastLink = '';
  document.getElementById('qr-result').hidden = true;
  setStatus('share-status', '');
}

function setStatus(id, text) {
  document.getElementById(id).textContent = text;
}

// ---------- Details ----------
function fillDetails() {
  const form = document.getElementById('details-form');
  for (const key of ['n', 't', 'c', 'w']) form.elements[key].value = menu[key];
}

function setupDetails() {
  const form = document.getElementById('details-form');
  form.addEventListener('input', (event) => {
    const field = event.target;
    if (!(field.name in menu)) return;
    menu[field.name] = field.name === 'w' ? field.value.replace(/\D/g, '').slice(0, 15) : field.value.slice(0, field.maxLength > 0 ? field.maxLength : 60);
    if (field.name === 'c') renderEditor();
    save();
  });
  form.addEventListener('submit', (event) => event.preventDefault());
  const row = document.getElementById('templates');
  for (const template of TEMPLATES) {
    row.append(h('button', {
      type: 'button', class: 'btn small chip-button', text: template.label,
      onclick: () => {
        menu = sanitizeMenu(structuredClone(template.menu));
        menu.w = document.getElementById('details-form').elements.w.value.replace(/\D/g, '');
        fillDetails();
        renderEditor();
        save();
      },
    }));
  }
}

// ---------- Categories and items ----------
function field(labelText, props, onInput) {
  const input = h(props.rows ? 'textarea' : 'input', props);
  input.value = props.value ?? '';
  input.addEventListener('input', () => { onInput(input.value); save(); });
  return h('label', {}, labelText, input);
}

function move(list, index, delta) {
  const target = index + delta;
  if (target < 0 || target >= list.length) return false;
  [list[index], list[target]] = [list[target], list[index]];
  return true;
}

function iconButton(label, text, onclick, disabled) {
  return h('button', { type: 'button', class: 'icon-btn', 'aria-label': label, title: label, text, onclick, disabled });
}

function holdButton(text, holdLabel, action, extra = '') {
  const button = h('button', { type: 'button', class: `btn small danger hold ${extra}`, dataset: { holdLabel } },
    h('span', { class: 'hold-fill', 'aria-hidden': 'true' }), h('span', { class: 'label', text }));
  holdToConfirm(button, action);
  return button;
}

function renderEditor(focusSelector) {
  const root = document.getElementById('menu-editor');
  const totalItems = menu.cats.reduce((n, c) => n + c.i.length, 0);
  root.replaceChildren(...menu.cats.map((cat, ci) => {
    const items = cat.i.map((item, ii) => h('li', { class: `edit-item${item.off ? ' off' : ''}` },
      h('div', { class: 'edit-item-grid' },
        field('Item name', { value: item.n, maxlength: LIMITS.item, dataset: { focus: `item-${ci}-${ii}` } }, (v) => { item.n = v; }),
        field('Arabic name', { value: item.na, maxlength: LIMITS.item, dir: 'rtl', lang: 'ar' }, (v) => { item.na = v; }),
        field(`Price (${menu.c})`, { value: item.p, inputmode: 'decimal', maxlength: '12', placeholder: '1.500', class: 'price-input' }, (v) => { item.p = v.trim(); })),
      field('Description', { value: item.d, maxlength: LIMITS.desc, rows: '2' }, (v) => { item.d = v; }),
      h('div', { class: 'edit-item-foot' },
        h('fieldset', { class: 'tag-set' }, h('legend', { class: 'visually-hidden', text: 'Labels' }),
          TAGS.map((tag) => {
            const box = h('input', { type: 'checkbox', checked: item.tags.includes(tag) });
            box.addEventListener('change', () => {
              item.tags = box.checked ? [...new Set([...item.tags, tag])] : item.tags.filter((x) => x !== tag);
              save();
            });
            return h('label', { class: 'tag-toggle' }, box, TAG_LABELS[tag]);
          }),
          (() => {
            const box = h('input', { type: 'checkbox', checked: item.off });
            box.addEventListener('change', () => { item.off = box.checked; box.closest('.edit-item').classList.toggle('off', item.off); save(); });
            return h('label', { class: 'tag-toggle sold' }, box, 'Sold out');
          })()),
        h('div', { class: 'edit-actions' },
          iconButton(`Move ${item.n || 'item'} up`, '↑', () => { if (move(cat.i, ii, -1)) { renderEditor(`item-${ci}-${ii - 1}`); save(); } }, ii === 0),
          iconButton(`Move ${item.n || 'item'} down`, '↓', () => { if (move(cat.i, ii, 1)) { renderEditor(`item-${ci}-${ii + 1}`); save(); } }, ii === cat.i.length - 1),
          holdButton('Delete', 'Hold…', () => { cat.i.splice(ii, 1); renderEditor(); save(); })))));

    return h('section', { class: 'card edit-cat' },
      h('div', { class: 'edit-cat-head' },
        h('div', { class: 'two' },
          field('Category name', { value: cat.n, maxlength: LIMITS.category, class: 'cat-name', dataset: { focus: `cat-${ci}` } }, (v) => { cat.n = v; }),
          field('Arabic name', { value: cat.na, maxlength: LIMITS.category, dir: 'rtl', lang: 'ar' }, (v) => { cat.na = v; })),
        h('div', { class: 'edit-actions' },
          iconButton(`Move ${cat.n || 'category'} up`, '↑', () => { if (move(menu.cats, ci, -1)) { renderEditor(`cat-${ci - 1}`); save(); } }, ci === 0),
          iconButton(`Move ${cat.n || 'category'} down`, '↓', () => { if (move(menu.cats, ci, 1)) { renderEditor(`cat-${ci + 1}`); save(); } }, ci === menu.cats.length - 1),
          holdButton('Delete category', 'Hold to delete', () => { menu.cats.splice(ci, 1); renderEditor(); save(); }))),
      h('ol', { class: 'edit-items' }, items),
      h('button', {
        type: 'button', class: 'btn small ghost', text: 'Add an item', disabled: totalItems >= LIMITS.items,
        onclick: () => { cat.i.push(newItem()); renderEditor(`item-${ci}-${cat.i.length - 1}`); save(); },
      }));
  }));
  if (!menu.cats.length) root.append(h('p', { class: 'card empty-state', text: 'No categories yet. Add one, such as Drinks or Breakfast.' }));
  const addCat = document.getElementById('add-category');
  addCat.disabled = menu.cats.length >= LIMITS.categories;
  if (focusSelector) root.querySelector(`[data-focus="${focusSelector}"]`)?.focus();
}

// ---------- QR code ----------
function qrFor(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();
  return qr;
}

function qrSvg(qr) {
  const count = qr.getModuleCount();
  const margin = 4;
  const size = count + margin * 2;
  let path = '';
  for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (qr.isDark(r, c)) path += `M${c + margin} ${r + margin}h1v1h-1z`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `QR code for the ${menu.n} menu`);
  const bg = document.createElementNS(svg.namespaceURI, 'rect');
  bg.setAttribute('width', size); bg.setAttribute('height', size); bg.setAttribute('fill', '#fff');
  const p = document.createElementNS(svg.namespaceURI, 'path');
  p.setAttribute('d', path); p.setAttribute('fill', '#1A1210');
  svg.append(bg, p);
  return svg;
}

function qrPng(qr, px = 1024) {
  const count = qr.getModuleCount();
  const size = count + 8;
  const scale = Math.floor(px / size);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size * scale;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#1A1210';
  for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (qr.isDark(r, c)) ctx.fillRect((c + 4) * scale, (r + 4) * scale, scale, scale);
  return canvas;
}

function slug() {
  return (menu.n || 'menu').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'menu';
}

function download(name, blob) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function setupShare() {
  const button = document.getElementById('make-qr');
  const problemsList = document.getElementById('problems');
  button.addEventListener('click', async () => {
    menu = sanitizeMenu(menu);
    const problems = validateMenu(menu);
    problemsList.replaceChildren(...problems.map((p) => h('li', { text: p })));
    problemsList.hidden = !problems.length;
    if (problems.length) {
      problemsList.prepend(h('li', { class: 'problems-title', text: 'Fix these first:' }));
      return;
    }
    let tooLong = false;
    await runWithProgress(button, async () => {
      const code = await encodeMenu(menu);
      const link = `${location.origin}${location.pathname}#m=${code}`;
      if (new TextEncoder().encode(link).length > QR_MAX) { tooLong = true; return; }
      lastLink = link;
      const qr = qrFor(link);
      document.getElementById('qr-box').replaceChildren(qrSvg(qr));
      document.getElementById('qr-link').value = link;
      document.getElementById('open-link').href = link;
      const dense = link.length > QR_DENSE;
      document.getElementById('qr-size').textContent = dense
        ? `This menu makes a detailed QR code (${link.length} characters). Print it at least 7 cm wide, or shorten some descriptions for an easier scan.`
        : `Ready. Print it at least 4 cm wide (${link.length} characters).`;
      document.getElementById('qr-result').hidden = false;
      button._qr = qr;
    }, { busy: 'Packing your menu…', done: 'QR code ready ✓' });
    if (tooLong) {
      problemsList.replaceChildren(h('li', { text: 'This menu is too long for one QR code. Shorten or remove some descriptions, or split it into two menus.' }));
      problemsList.hidden = false;
    }
  });

  document.getElementById('copy-link').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(lastLink);
      setStatus('share-status', 'Link copied.');
    } catch {
      document.getElementById('qr-link').select();
      setStatus('share-status', 'Select the link above and copy it.');
    }
  });

  document.getElementById('download-qr').addEventListener('click', () => {
    if (!button._qr) return;
    qrPng(button._qr).toBlob((blob) => download(`${slug()}-qr.png`, blob), 'image/png');
    setStatus('share-status', 'QR code downloaded.');
  });

  document.getElementById('print-card').addEventListener('click', () => {
    if (!button._qr) return;
    const area = document.getElementById('print-area');
    area.replaceChildren(h('div', { class: 'table-card' },
      h('p', { class: 'tc-name', text: menu.n, dir: 'auto' }),
      menu.t ? h('p', { class: 'tc-tag', text: menu.t, dir: 'auto' }) : null,
      qrSvg(button._qr),
      h('p', { class: 'tc-scan', text: 'Scan to see our menu' }),
      h('p', { class: 'tc-scan', lang: 'ar', dir: 'rtl', text: 'امسح الرمز لعرض القائمة' }),
      menu.w ? h('p', { class: 'tc-wa', text: 'Order on WhatsApp from your table' }) : null));
    window.print();
  });

  // Backup
  document.getElementById('export-json').addEventListener('click', () => {
    download(`${slug()}-menu-backup.json`, new Blob([JSON.stringify(menu, null, 2)], { type: 'application/json' }));
    setStatus('backup-status', 'Backup downloaded.');
  });
  document.getElementById('import-json').addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 200000) throw new Error('too big');
      menu = sanitizeMenu(JSON.parse(await file.text()));
      fillDetails();
      renderEditor();
      save();
      setStatus('backup-status', `Loaded ${menu.n || 'your menu'}.`);
    } catch {
      setStatus('backup-status', 'That file is not a menu backup from this tool.');
    }
  });
  holdToConfirm(document.getElementById('reset-menu'), () => {
    menu = emptyMenu();
    menu.cats.push({ n: '', na: '', i: [newItem()] });
    fillDetails();
    renderEditor();
    save();
    setStatus('backup-status', 'Started a new empty menu.');
  });
}

export function startEditor() {
  document.getElementById('editor').hidden = false;
  setupTabs(document.querySelector('.editor-panel [data-tabs]'));
  setupDetails();
  fillDetails();
  renderEditor();
  setupShare();
  document.getElementById('add-category').addEventListener('click', () => {
    menu.cats.push({ n: '', na: '', i: [newItem()] });
    renderEditor(`cat-${menu.cats.length - 1}`);
    save();
  });
  refreshPreview();
}
