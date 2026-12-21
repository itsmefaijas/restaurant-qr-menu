// Decide which view to show: the customer menu (link with #m=...) or the owner's builder.
import { decodeMenu } from './codec.js';
import { sanitizeMenu } from './model.js';
import { renderMenu } from './viewer.js';
import { startEditor } from './editor.js';
import { h, skeleton, handoff } from './ui.js';

const LANG_KEY = 'restaurant-qr-menu:lang';

function preferredLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch { /* storage blocked */ }
  return (navigator.language || '').toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

async function startViewer(code) {
  const root = document.getElementById('viewer');
  root.hidden = false;
  root.replaceChildren(skeleton(5));
  let menu;
  try {
    menu = sanitizeMenu(await decodeMenu(code));
  } catch (error) {
    root.replaceChildren(h('div', { class: 'menu-error', role: 'alert' },
      h('h1', { text: 'This menu link is not working' }),
      h('p', { text: error.message }),
      h('p', { lang: 'ar', dir: 'rtl', text: 'رابط القائمة لا يعمل. اطلب رمزاً جديداً من المطعم.' })));
    return;
  }
  document.title = `${menu.n} · Menu`;
  const show = (lang, first) => {
    try { localStorage.setItem(LANG_KEY, lang); } catch { /* storage blocked */ }
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    const view = renderMenu(menu, { lang, onLang: (next) => show(next, false) });
    if (first) handoff(root, view);
    else root.replaceChildren(view);
    requestAnimationFrame(() => view._activate());
    if (!first) view.querySelector('.lang-toggle')?.focus();
  };
  show(preferredLang(), true);
}

function route() {
  const match = /^#m=(.+)$/.exec(location.hash);
  if (match) {
    document.getElementById('editor').hidden = true;
    startViewer(match[1]);
  } else {
    document.getElementById('viewer').hidden = true;
    startEditor();
  }
}

window.addEventListener('hashchange', () => location.reload());
route();
