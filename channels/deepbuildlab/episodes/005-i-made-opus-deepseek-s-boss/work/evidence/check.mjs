// Hidden checks. Usage: node check.mjs <side>   (side = boss-test | opus-solo)
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', process.argv[2]);
const load = (job, file) => import(`${pathToFileURL(join(root, job, file)).href}?t=${Date.now()}`);
const now = new Date('2026-12-24T10:00:00Z');
const item = (sku, priceCents, qty, category = 'x') => ({ sku, priceCents, qty, category });
const d = (s) => new Date(s);

const jobs = {
  checkout: async () => {
    const { checkout: c } = await load('checkout', 'checkout.mjs');
    const pct = (value, code = `P${value}`, more = {}) => ({ code, type: 'percent', value, ...more });
    const fix = (value, code = `F${value}`, more = {}) => ({ code, type: 'fixed', value, ...more });
    const bogo = { code: 'B', type: 'bogo', value: 0 };
    return {
      plain: () => assert.equal(c([item('a', 1000, 2)], [], now).totalCents, 2499),
      empty: () => assert.deepEqual([c([], [], now).totalCents, c([], [], now).shippingCents], [0, 0]),
      merge: () => {
        const r = c([item('a', 1000, 1), item('a', 1000, 2)], [], now);
        assert.deepEqual([r.lines.length, r.lines[0].qty, r.lines[0].grossCents], [1, 3, 3000]);
      },
      conflict: () => assert.throws(() => c([item('a', 1, 1), item('a', 2, 1)], [], now)),
      invalid: () => assert.throws(() => c([item('a', 1, -1)], [], now), TypeError),
      percentRounding: () => assert.equal(c([item('a', 999, 1)], [pct(10)], now).lines[0].netCents, 899),
      noStacking: () => assert.equal(c([item('a', 1000, 1)], [pct(10), pct(20)], now).discountCents, 200),
      bogoOdd: () => assert.equal(c([item('a', 1000, 3)], [bogo], now).discountCents, 1000),
      order: () => assert.equal(c([item('a', 1000, 2)], [pct(50), bogo], now).discountCents, 1500),
      fixedSpread: () =>
        assert.deepEqual(c([item('a', 3000, 1), item('b', 1000, 1)], [fix(1000)], now).lines.map((l) => l.discountCents), [750, 250]),
      fixedRemainder: () =>
        assert.equal(c([item('a', 1000, 1), item('b', 1000, 1), item('c', 1000, 1)], [fix(100)], now).discountCents, 100),
      fixedTooBig: () => assert.equal(c([item('a', 500, 1)], [fix(9999)], now).totalCents, 499),
      freeShipping: () => assert.equal(c([item('a', 5000, 1)], [], now).shippingCents, 0),
      expiryInstant: () => assert.equal(c([item('a', 1000, 1)], [pct(10, 'P', { expiresAt: now.toISOString() })], now).discountCents, 100),
      expired: () => assert.equal(c([item('a', 1000, 1)], [pct(10, 'P', { expiresAt: '2026-12-24T09:59:59.999Z' })], now).discountCents, 0),
      codeOnce: () => assert.equal(c([item('a', 1000, 1)], [fix(100, 'abc'), fix(100, 'ABC')], now).discountCents, 100),
      minBeforeDiscounts: () => assert.equal(c([item('a', 1000, 2)], [bogo, fix(100, 'F', { minCents: 2000 })], now).discountCents, 1100),
      category: () => assert.equal(c([item('a', 1000, 1, 'x'), item('b', 1000, 1, 'y')], [pct(50, 'P', { category: 'y' })], now).discountCents, 500),
      unknownType: () => assert.equal(c([item('a', 1000, 1)], [{ code: 'Z', type: 'magic', value: 5 }], now).discountCents, 0),
      noMutation: () => {
        const cart = [item('a', 1000, 1), item('a', 1000, 1)];
        const coupons = [pct(10), fix(5)];
        const before = JSON.stringify([cart, coupons]);
        c(cart, coupons, now);
        assert.equal(JSON.stringify([cart, coupons]), before);
      },
    };
  },
  csv: async () => {
    const { parseCsv: p } = await load('csv', 'csv.mjs');
    const eq = (text, want, o) => () => assert.deepEqual(p(text, o), want);
    return {
      simple: eq('a,b\nc,d', [['a', 'b'], ['c', 'd']]),
      crlfEnd: eq('a,b\r\nc,d\r\n', [['a', 'b'], ['c', 'd']]),
      empty: eq('', []),
      quoted: eq('"a,b","c""d"', [['a,b', 'c"d']]),
      breakInside: eq('"a\r\nb",c', [['a\r\nb', 'c']]),
      bom: eq('\uFEFFa,b', [['a', 'b']]),
      bomQuoted: eq('\uFEFF"a",b', [['a', 'b']]),
      midQuote: eq('a"b,c', [['a"b', 'c']]),
      emptyFields: eq(',\n', [['', '']]),
      emptyLine: eq('a\n\nb', [['a'], [''], ['b']]),
      quotedEmptyEnd: eq('a,""', [['a', '']]),
      delimiter: eq('a;b,c', [['a', 'b,c']], { delimiter: ';' }),
      spaces: eq(' a , b ', [[' a ', ' b ']]),
      unclosed: () => assert.throws(() => p('"a'), SyntaxError),
      afterQuote: () => assert.throws(() => p('"a"b'), SyntaxError),
    };
  },
  cron: async () => {
    const { nextRun: n } = await load('cron', 'cron.mjs');
    const eq = (e, from, want) => () => assert.equal(n(e, d(from))?.toISOString() ?? null, want);
    const bad = (e) => () => assert.throws(() => n(e, now));
    return {
      step: eq('*/15 * * * *', '2026-12-24T10:07:00Z', '2026-12-24T10:15:00.000Z'),
      seconds: eq('*/15 * * * *', '2026-12-24T10:14:30.500Z', '2026-12-24T10:15:00.000Z'),
      strictlyAfter: eq('0 10 * * *', '2026-12-24T10:00:00Z', '2026-12-25T10:00:00.000Z'),
      weekday: eq('0 9 * * 1', '2026-12-24T10:00:00Z', '2026-12-28T09:00:00.000Z'),
      sunday7: eq('0 0 * * 7', '2026-12-24T10:00:00Z', '2026-12-27T00:00:00.000Z'),
      rangeTo7: eq('0 0 * * 6-7', '2026-12-26T10:00:00Z', '2026-12-27T00:00:00.000Z'),
      eitherDay: eq('0 0 13 * 5', '2026-12-24T10:00:00Z', '2026-12-25T00:00:00.000Z'),
      starStepDay: eq('0 0 */2 * 1', '2026-12-24T10:00:00Z', '2027-01-11T00:00:00.000Z'),
      leap: eq('0 0 29 2 *', '2026-12-24T10:00:00Z', '2028-02-29T00:00:00.000Z'),
      listRangeStep: eq('5-10/5 8,20 * * *', '2026-12-24T10:00:00Z', '2026-12-24T20:05:00.000Z'),
      yearEnd: eq('0 0 1 1 *', '2026-12-31T23:59:59Z', '2027-01-01T00:00:00.000Z'),
      never: eq('0 0 30 2 *', '2026-12-24T10:00:00Z', null),
      minute60: bad('60 * * * *'),
      fourFields: bad('* * * *'),
      stepZero: bad('*/0 * * * *'),
      junk: bad('a * * * *'),
    };
  },
};
let sum = 0;
let all = 0;
for (const [name, make] of Object.entries(jobs)) {
  const failed = [];
  let total = 0;
  try {
    const checks = await make();
    total = Object.keys(checks).length;
    for (const [id, run] of Object.entries(checks)) {
      try {
        run();
      } catch (e) {
        failed.push(`${id}: ${String(e.message).split('\n').slice(0, 6).join(' ').slice(0, 200)}`);
      }
    }
  } catch (e) {
    failed.push(`does not load: ${e.message}`);
  }
  sum += total - failed.length;
  all += total;
  console.log(`${process.argv[2]} ${name}: ${total - failed.length}/${total}`, failed.join(' || '));
}
console.log(`total ${sum}/${all}`);
