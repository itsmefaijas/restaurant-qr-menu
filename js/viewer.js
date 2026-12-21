// The customer's menu: browse, search, and (when the restaurant has WhatsApp) build an order.
import { h, setupTabs, glidePill, holdToConfirm, reducedMotion } from './ui.js';
import { toMinor, formatMoney, orderLines, orderTotal, orderMessage, whatsappLink } from './model.js';

const TEXT = {
  en: {
    search: 'Search the menu', noResults: 'Nothing matches your search.', soldOut: 'Sold out',
    add: 'Add', remove: 'Remove one', addOne: 'Add one', items: (n) => (n === 1 ? '1 item' : `${n} items`),
    viewOrder: 'View order', yourOrder: 'Your order', table: 'Table number', tableHint: 'optional',
    note: 'Note for the kitchen', send: 'Send order on WhatsApp', clear: 'Clear order', holdClear: 'Hold to clear',
    close: 'Close', total: 'Total', empty: 'Your order is empty.', categories: 'Menu categories',
    viewOnly: 'Show this screen to staff to order.', footer: 'Digital menu by', lang: 'عربي', langName: 'Switch to Arabic',
    tags: { veg: 'Vegetarian', spicy: 'Spicy', new: 'New', popular: 'Popular' },
    sendHint: 'WhatsApp opens with your order typed in. Check it and press send.',
  },
  ar: {
    search: 'ابحث في القائمة', noResults: 'لا توجد نتائج.', soldOut: 'نفد',
    add: 'أضف', remove: 'إزالة واحد', addOne: 'إضافة واحد', items: (n) => (n === 1 ? 'صنف واحد' : `${n} أصناف`),
    viewOrder: 'عرض الطلب', yourOrder: 'طلبك', table: 'رقم الطاولة', tableHint: 'اختياري',
    note: 'ملاحظة للمطبخ', send: 'أرسل الطلب عبر واتساب', clear: 'مسح الطلب', holdClear: 'اضغط مطولاً للمسح',
    close: 'إغلاق', total: 'المجموع', empty: 'طلبك فارغ.', categories: 'أقسام القائمة',
    viewOnly: 'اعرض هذه الشاشة على الموظف للطلب.', footer: 'قائمة رقمية من', lang: 'English', langName: 'التبديل إلى الإنجليزية',
    tags: { veg: 'نباتي', spicy: 'حار', new: 'جديد', popular: 'الأكثر طلباً' },
    sendHint: 'سيفتح واتساب مع طلبك مكتوباً. راجعه ثم اضغط إرسال.',
  },
};

const pick = (lang, en, ar) => (lang === 'ar' && ar ? ar : en);

export function renderMenu(menu, { lang = 'en', interactive = true, onLang } = {}) {
  const t = TEXT[lang];
  const ordering = interactive && Boolean(menu.w);
  const order = new Map();
  const wrap = h('div', { class: 'menu', lang, dir: lang === 'ar' ? 'rtl' : 'ltr' });

  // Header
  wrap.append(h('header', { class: 'menu-hero' },
    h('div', { class: 'menu-hero-top' },
      h('h1', { text: menu.n || 'Your restaurant', dir: 'auto' }),
      interactive ? h('button', { type: 'button', class: 'lang-toggle', lang: lang === 'ar' ? 'en' : 'ar', 'aria-label': t.langName, text: t.lang, onclick: () => onLang?.(lang === 'ar' ? 'en' : 'ar') }) : null),
    menu.t ? h('p', { text: menu.t, dir: 'auto' }) : null));

  // Search
  const search = h('input', { type: 'search', class: 'menu-search', placeholder: t.search, 'aria-label': t.search, enterkeyhint: 'search' });
  if (interactive) wrap.append(h('div', { class: 'search-wrap' }, search));

  // Category tabs with the gliding pill
  const tabs = h('div', { class: 'tabs menu-tabs', role: 'tablist', 'aria-label': t.categories }, h('span', { class: 'tab-pill', 'aria-hidden': 'true' }));
  const sections = [];
  menu.cats.forEach((cat, ci) => {
    const id = `cat-${ci}`;
    tabs.append(h('button', {
      type: 'button', role: 'tab', id: `${id}-tab`, 'aria-controls': id, 'aria-selected': String(ci === 0), tabindex: ci === 0 ? '0' : '-1',
      text: pick(lang, cat.n, cat.na), dir: 'auto',
    }));
  });
  wrap.append(h('nav', { class: 'menu-tabs-bar' }, tabs));

  const list = h('div', { class: 'menu-list' });
  menu.cats.forEach((cat, ci) => {
    const section = h('section', { class: 'menu-section', id: `cat-${ci}`, role: 'tabpanel', 'aria-labelledby': `cat-${ci}-tab` },
      h('h2', { text: pick(lang, cat.n, cat.na), dir: 'auto' }));
    cat.i.forEach((item, ii) => section.append(itemCard(item, `${ci}:${ii}`)));
    sections.push(section);
    list.append(section);
  });
  const noResults = h('p', { class: 'no-results', text: t.noResults, hidden: true });
  list.append(noResults);
  wrap.append(list);

  function itemCard(item, key) {
    const primary = pick(lang, item.n, item.na);
    const secondary = primary === item.n ? item.na : item.n;
    const qty = h('span', { class: 'qty', 'aria-live': 'polite', text: '0' });
    const stepper = ordering && !item.off ? h('div', { class: 'stepper', dataset: { count: '0' } },
      h('button', { type: 'button', class: 'step minus', 'aria-label': `${t.remove}: ${primary}`, onclick: () => change(key, -1) }, '−'),
      qty,
      h('button', { type: 'button', class: 'step plus', 'aria-label': `${t.addOne}: ${primary}`, onclick: () => change(key, 1) }, '+')) : null;
    const card = h('article', { class: `item${item.off ? ' off' : ''}`, dataset: { key, search: `${item.n} ${item.na} ${item.d}`.toLowerCase() } },
      h('div', { class: 'item-main' },
        h('h3', { text: primary, dir: 'auto' }),
        secondary ? h('p', { class: 'item-alt', text: secondary, dir: 'auto' }) : null,
        item.d ? h('p', { class: 'item-desc', text: item.d, dir: 'auto' }) : null,
        item.tags.length || item.off ? h('ul', { class: 'chips' },
          item.off ? h('li', { class: 'chip sold', text: t.soldOut }) : null,
          item.tags.map((tag) => h('li', { class: `chip ${tag}`, text: t.tags[tag] }))) : null),
      h('div', { class: 'item-side' },
        h('p', { class: 'price', dir: 'ltr', text: toMinor(item.p, menu.c) === null ? '—' : formatMoney(toMinor(item.p, menu.c), menu.c) }),
        stepper));
    card._qty = qty;
    card._stepper = stepper;
    return card;
  }

  // Search filter
  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    for (const section of sections) {
      let any = false;
      for (const card of section.querySelectorAll('.item')) {
        const match = !q || card.dataset.search.includes(q);
        card.hidden = !match;
        if (match) { any = true; shown++; }
      }
      section.hidden = !any;
    }
    noResults.hidden = shown > 0;
  });

  // Order bar and sheet
  let bar = null;
  let sheet = null;
  if (ordering) {
    const count = h('span', { class: 'bar-count' });
    const total = h('span', { class: 'bar-total', dir: 'ltr' });
    bar = h('div', { class: 'order-bar', hidden: true },
      h('button', { type: 'button', class: 'btn primary order-open', onclick: () => openSheet() },
        h('span', {}, count, ' · ', total), h('span', { class: 'bar-cta', text: t.viewOrder })));
    bar._count = count;
    bar._total = total;
    wrap.append(bar);

    const lines = h('ul', { class: 'order-lines' });
    const sum = h('p', { class: 'order-total' });
    const table = h('input', { name: 'table', maxlength: '20', inputmode: 'text', autocomplete: 'off' });
    const note = h('textarea', { name: 'note', maxlength: '200', rows: '2' });
    const send = h('a', { class: 'btn primary wide send', target: '_blank', rel: 'noopener', text: t.send });
    const clear = h('button', { type: 'button', class: 'btn ghost hold', dataset: { holdLabel: t.holdClear } }, h('span', { class: 'hold-fill', 'aria-hidden': 'true' }), h('span', { class: 'label', text: t.clear }));
    sheet = h('dialog', { class: 'order-sheet', 'aria-labelledby': 'order-title', dir: lang === 'ar' ? 'rtl' : 'ltr', lang },
      h('div', { class: 'sheet-head' },
        h('h2', { id: 'order-title', text: t.yourOrder }),
        h('button', { type: 'button', class: 'close', 'aria-label': t.close, onclick: () => sheet.close() }, '×')),
      lines, sum,
      h('label', {}, h('span', {}, t.table, h('span', { class: 'optional', text: t.tableHint })), table),
      h('label', {}, h('span', {}, t.note, h('span', { class: 'optional', text: t.tableHint })), note),
      send,
      h('p', { class: 'hint', text: t.sendHint }),
      clear);
    sheet._lines = lines;
    sheet._sum = sum;
    sheet.addEventListener('click', (event) => { if (event.target === sheet) sheet.close(); });
    const refreshLink = () => {
      const current = orderLines(menu, order);
      send.href = whatsappLink(menu.w, orderMessage(menu, current, { table: table.value, note: note.value }));
    };
    table.addEventListener('input', refreshLink);
    note.addEventListener('input', refreshLink);
    sheet._refreshLink = refreshLink;
    holdToConfirm(clear, () => {
      order.clear();
      table.value = '';
      note.value = '';
      update();
      sheet.close();
    });
    wrap.append(sheet);
  } else if (interactive) {
    wrap.append(h('p', { class: 'view-only', text: t.viewOnly }));
  }

  function change(key, delta) {
    const next = Math.max(0, Math.min(99, (order.get(key) ?? 0) + delta));
    if (next) order.set(key, next); else order.delete(key);
    update();
  }

  function update() {
    for (const card of list.querySelectorAll('.item')) {
      if (!card._stepper) continue;
      const n = order.get(card.dataset.key) ?? 0;
      card._qty.textContent = String(n);
      card._stepper.dataset.count = String(n);
      card.classList.toggle('picked', n > 0);
    }
    if (!bar) return;
    const current = orderLines(menu, order);
    const n = current.reduce((s, l) => s + l.qty, 0);
    bar.hidden = n === 0;
    bar._count.textContent = t.items(n);
    bar._total.textContent = formatMoney(orderTotal(current), menu.c);
    sheet._lines.replaceChildren(...(current.length ? current.map((line) => h('li', {},
      h('span', { dir: 'auto', text: `${line.qty} × ${pick(lang, line.item.n, line.item.na)}` }),
      h('span', { dir: 'ltr', text: formatMoney(line.total, menu.c) }))) : [h('li', { class: 'empty', text: t.empty })]));
    sheet._sum.replaceChildren(h('span', { text: t.total }), h('strong', { dir: 'ltr', text: formatMoney(orderTotal(current), menu.c) }));
    sheet._refreshLink();
  }

  function openSheet() {
    update();
    sheet.showModal();
  }

  wrap.append(h('footer', { class: 'menu-footer' },
    h('p', {}, `${t.footer} `, h('a', { href: 'https://autotechserve.com/', target: '_blank', rel: 'noopener', text: 'Faijas · AutoTechServe' }))));

  // Tabs: clicking scrolls to the section; scrolling moves the pill (scroll spy).
  wrap._activate = () => {
    if (!menu.cats.length) return;
    const api = setupTabs(tabs, (tab) => {
      if (!wrap._spying) return;
      const target = document.getElementById(tab.getAttribute('aria-controls'));
      wrap._lock = true;
      target?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
      tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
      clearTimeout(wrap._lockTimer);
      wrap._lockTimer = setTimeout(() => { wrap._lock = false; }, 700);
    }, { panels: false });
    const observer = new IntersectionObserver((entries) => {
      if (wrap._lock) return;
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (!visible) return;
      const tab = tabs.querySelector(`[aria-controls="${visible.target.id}"]`);
      if (!tab || tab.getAttribute('aria-selected') === 'true') return;
      for (const other of tabs.querySelectorAll('[role="tab"]')) {
        const on = other === tab;
        other.setAttribute('aria-selected', String(on));
        other.tabIndex = on ? 0 : -1;
      }
      glidePill(tabs);
      tab.scrollIntoView({ block: 'nearest', inline: 'center' });
    }, { rootMargin: '-120px 0px -60% 0px' });
    for (const section of sections) observer.observe(section);
    wrap._spying = true;
    return api;
  };
  wrap._pill = () => glidePill(tabs);
  return wrap;
}
