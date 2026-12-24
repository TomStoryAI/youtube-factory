// Writes the same three briefs for both sides.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const end = '\n\nPlain JavaScript, no dependencies. Also write tests with node:test next to it and run them with `node --test`. Work only in this folder.\n';
const briefs = {
  checkout: `Build checkout.mjs with one export: checkout(cart, coupons, now).

- cart: array of {sku, priceCents, qty, category}. priceCents and qty are non-negative integers; invalid items throw TypeError.
- Lines with the same sku are merged; a different price for the same sku throws an Error.
- coupons: array of {code, type: 'percent'|'fixed'|'bogo', value, category?, minCents?, expiresAt?}. value is a percentage for percent, cents for fixed, unused for bogo. With a category a coupon applies to lines of that category only.
- now is a Date, expiresAt an ISO string; a coupon is valid up to and including that instant.
- A code counts once, case-insensitive. Unknown types are ignored. minCents is checked against the subtotal before discounts.
- Order: bogo first (every second unit of a line is free), then percent (the best percent coupon per line, no stacking), then fixed (spread over eligible lines in proportion to their remaining amount, to the cent).
- No line goes below zero. Round half up to whole cents per line.
- Shipping is 499 cents, free from 5000 cents after discounts, 0 for an empty cart.
- Returns {lines: [{sku, qty, grossCents, discountCents, netCents}], subtotalCents, discountCents, shippingCents, totalCents}. The sum of netCents plus shipping equals totalCents. Inputs are never mutated.`,
  csv: `Build csv.mjs with one export: parseCsv(text, {delimiter = ','} = {}). It returns an array of rows, each an array of strings.

- Follows RFC 4180: fields may be quoted with ", a quote inside is written "", quoted fields may contain delimiters and line breaks.
- Rows end with \\n or \\r\\n. A line break at the very end adds no extra row. Empty text returns [].
- Line breaks inside quoted fields are kept exactly as they are.
- A byte order mark at the start is removed.
- A quote inside an unquoted field is an ordinary character. Spaces are kept.
- An empty line in the middle is a row with one empty string.
- An unclosed quote, or any character other than a delimiter or line break after a closing quote, throws SyntaxError.`,
  cron: `Build cron.mjs with one export: nextRun(expression, from). It returns the next Date strictly after the Date from at which the expression matches, with seconds and milliseconds 0. All times are UTC.

- Five fields: minute, hour, day of month, month, day of week. Each supports *, numbers, lists (1,2), ranges (1-5) and steps (*/15, 10-30/5).
- Day of week is 0 to 7, where 0 and 7 are both Sunday.
- If both day of month and day of week are restricted (neither starts with *), a day matches when either one matches.
- A wrong number of fields, a value out of range or anything unreadable throws an Error.
- If nothing matches within the next eight years, return null.`,
};
for (const [name, text] of Object.entries(briefs)) {
  for (const side of ['boss-test', 'opus-solo']) {
    mkdirSync(join(root, side, name), { recursive: true });
    writeFileSync(join(root, side, name, 'BRIEF.md'), text + end);
  }
}
console.log('briefs written');
