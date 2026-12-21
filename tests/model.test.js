import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toMinor, formatMoney, sanitizeMenu, validateMenu, orderLines, orderTotal, orderMessage, whatsappLink,
} from '../js/model.js';
import { encodeMenu, decodeMenu } from '../js/codec.js';
import { TEMPLATES } from '../js/templates.js';

test('prices parse into whole minor units per currency', () => {
  assert.equal(toMinor('1.500', 'OMR'), 1500);
  assert.equal(toMinor('0.2', 'OMR'), 200);
  assert.equal(toMinor('12', 'AED'), 1200);
  assert.equal(toMinor('1.234', 'AED'), null);
  assert.equal(toMinor('-1', 'OMR'), null);
  assert.equal(toMinor('1,000', 'OMR'), null);
  assert.equal(toMinor('', 'OMR'), null);
});

test('money is formatted with the currency minor digits', () => {
  assert.equal(formatMoney(425250, 'OMR'), 'OMR 425.250');
  assert.equal(formatMoney(1234567, 'OMR'), 'OMR 1,234.567');
  assert.equal(formatMoney(905, 'AED'), 'AED 9.05');
});

test('sanitize drops unknown fields, bad tags, bad prices and caps lengths', () => {
  const menu = sanitizeMenu({
    n: 'x'.repeat(200), c: 'XYZ', w: '+968 9123-4567', evil: '<script>',
    cats: [{ n: 'Drinks', i: [{ n: 'Tea', p: '1.2345', tags: ['veg', 'onclick'], off: 'yes', extra: 1 }] }],
  });
  assert.equal(menu.n.length, 60);
  assert.equal(menu.c, 'OMR');
  assert.equal(menu.w, '96891234567');
  assert.equal('evil' in menu, false);
  assert.deepEqual(menu.cats[0].i[0], { n: 'Tea', na: '', d: '', p: '', tags: ['veg'], off: false });
  assert.throws(() => sanitizeMenu(null));
});

test('sanitize caps the total number of items', () => {
  const items = Array.from({ length: 100 }, (_, i) => ({ n: `Item ${i}`, p: '1' }));
  const menu = sanitizeMenu({ n: 'A', cats: [{ n: 'A', i: items }, { n: 'B', i: items }] });
  assert.equal(menu.cats[0].i.length + menu.cats[1].i.length, 60);
});

test('validation names each problem the owner must fix', () => {
  const problems = validateMenu(sanitizeMenu({ n: '', w: '123', cats: [{ n: '', i: [{ n: 'Tea', p: '' }] }] }));
  assert.ok(problems.includes('Add the restaurant name.'));
  assert.ok(problems.some((p) => p.includes('country code')));
  assert.ok(problems.includes('Category 1 needs a name.'));
  assert.ok(problems.some((p) => p.includes('Tea needs a price')));
  for (const template of TEMPLATES) assert.deepEqual(validateMenu(sanitizeMenu(template.menu)), [], template.id);
});

test('order totals skip unavailable items and use exact minor units', () => {
  const menu = sanitizeMenu(TEMPLATES[0].menu);
  menu.cats[0].i[1].off = true;
  const order = new Map([['0:0', 3], ['0:1', 2], ['1:0', 2], ['9:9', 1]]);
  const lines = orderLines(menu, order);
  assert.equal(lines.length, 2);
  assert.equal(orderTotal(lines), 3 * 200 + 2 * 600);
  const message = orderMessage(menu, lines, { table: ' 7 ', note: 'Less sugar' });
  assert.match(message, /^New order for Sunset Karak Café\nTable: 7\n\n3 × Karak tea — OMR 0.600\n2 × Chicken chapati roll — OMR 1.200\n\nTotal: OMR 1.800\nNote: Less sugar$/);
  assert.equal(whatsappLink('+968 9123 4567', 'a b&c'), 'https://wa.me/96891234567?text=a%20b%26c');
});

test('menus survive the link round trip, including Arabic', async () => {
  for (const template of TEMPLATES) {
    const code = await encodeMenu(template.menu);
    assert.match(code, /^1[A-Za-z0-9_-]+$/);
    assert.deepEqual(await decodeMenu(code), template.menu);
    assert.ok(code.length < 1600, `${template.id} link is ${code.length} chars`);
  }
});

test('damaged links give a readable error', async () => {
  await assert.rejects(decodeMenu('2abc'), /unknown version/);
  await assert.rejects(decodeMenu('1abc$'), /damaged/);
  await assert.rejects(decodeMenu('1AAAA'), /damaged/);
});
