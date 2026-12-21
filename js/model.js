// Menu data, validation, money and order maths. No DOM here, so it runs in Node tests.

export const CURRENCIES = {
  OMR: 3, AED: 2, SAR: 2, BHD: 3, QAR: 2, KWD: 3, INR: 2, USD: 2,
};

export const TAGS = ['veg', 'spicy', 'new', 'popular'];

export const LIMITS = {
  name: 60, tagline: 120, category: 40, item: 60, desc: 160, categories: 20, items: 60,
};

export function emptyMenu() {
  return { v: 1, n: '', t: '', c: 'OMR', w: '', cats: [] };
}

export function newItem() {
  return { n: '', na: '', d: '', p: '', tags: [], off: false };
}

const clip = (value, max) => String(value ?? '').trim().slice(0, max);

// Parse a decimal string into whole minor units (e.g. baisa). Returns null when invalid.
export function toMinor(text, currency = 'OMR') {
  const digits = CURRENCIES[currency] ?? 2;
  const value = String(text ?? '').trim();
  const match = /^(\d{1,7})(?:\.(\d+))?$/.exec(value);
  if (!match) return null;
  const fraction = match[2] ?? '';
  if (fraction.length > digits) return null;
  return Number(match[1]) * 10 ** digits + Number(fraction.padEnd(digits, '0') || 0);
}

export function formatMoney(minor, currency = 'OMR') {
  const digits = CURRENCIES[currency] ?? 2;
  const scale = 10 ** digits;
  const whole = Math.floor(minor / scale).toLocaleString('en-US');
  const fraction = String(minor % scale).padStart(digits, '0');
  return `${currency} ${whole}${digits ? '.' + fraction : ''}`;
}

// Clean an untrusted menu (from a link, an imported file or storage) into a safe shape.
export function sanitizeMenu(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Menu data is not an object');
  const currency = Object.hasOwn(CURRENCIES, raw.c) ? raw.c : 'OMR';
  const cats = Array.isArray(raw.cats) ? raw.cats.slice(0, LIMITS.categories) : [];
  let itemCount = 0;
  return {
    v: 1,
    n: clip(raw.n, LIMITS.name),
    t: clip(raw.t, LIMITS.tagline),
    c: currency,
    w: String(raw.w ?? '').replace(/\D/g, '').slice(0, 15),
    cats: cats.map((cat) => ({
      n: clip(cat?.n, LIMITS.category),
      na: clip(cat?.na, LIMITS.category),
      i: (Array.isArray(cat?.i) ? cat.i : []).filter(() => itemCount++ < LIMITS.items).map((item) => ({
        n: clip(item?.n, LIMITS.item),
        na: clip(item?.na, LIMITS.item),
        d: clip(item?.d, LIMITS.desc),
        p: toMinor(item?.p, currency) === null ? '' : clip(item.p, 12),
        tags: (Array.isArray(item?.tags) ? item.tags : []).filter((tag) => TAGS.includes(tag)),
        off: item?.off === true,
      })),
    })),
  };
}

// Problems the owner must fix before sharing. Each entry names where the problem is.
export function validateMenu(menu) {
  const problems = [];
  if (!menu.n) problems.push('Add the restaurant name.');
  if (menu.w && (menu.w.length < 8 || menu.w.length > 15)) problems.push('The WhatsApp number needs the country code, for example 96891234567.');
  if (!menu.cats.length) problems.push('Add at least one category.');
  menu.cats.forEach((cat, ci) => {
    const where = cat.n || `Category ${ci + 1}`;
    if (!cat.n) problems.push(`Category ${ci + 1} needs a name.`);
    if (!cat.i.length) problems.push(`${where} has no items.`);
    cat.i.forEach((item, ii) => {
      if (!item.n) problems.push(`${where}: item ${ii + 1} needs a name.`);
      if (toMinor(item.p, menu.c) === null) problems.push(`${where}: ${item.n || `item ${ii + 1}`} needs a price like 1.500.`);
    });
  });
  return problems;
}

// Order: a Map of "category:item" keys to quantities.
export function orderLines(menu, order) {
  const lines = [];
  for (const [key, qty] of order) {
    const [ci, ii] = key.split(':').map(Number);
    const item = menu.cats[ci]?.i[ii];
    if (!item || item.off || qty <= 0) continue;
    const unit = toMinor(item.p, menu.c) ?? 0;
    lines.push({ key, item, qty, unit, total: unit * qty });
  }
  return lines;
}

export function orderTotal(lines) {
  return lines.reduce((sum, line) => sum + line.total, 0);
}

export function orderMessage(menu, lines, { table = '', note = '' } = {}) {
  const rows = lines.map((line) => `${line.qty} × ${line.item.n} — ${formatMoney(line.total, menu.c)}`);
  return [
    `New order for ${menu.n}`,
    table.trim() ? `Table: ${table.trim().slice(0, 20)}` : '',
    '',
    ...rows,
    '',
    `Total: ${formatMoney(orderTotal(lines), menu.c)}`,
    note.trim() ? `Note: ${note.trim().slice(0, 200)}` : '',
  ].filter((row, index, all) => row !== '' || (all[index - 1] !== '' && index > 0)).join('\n').trim();
}

export function whatsappLink(number, text) {
  return `https://wa.me/${String(number).replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}
