// Three replicates: Claude writes a module, reviews it in the same chat and in a fresh one,
// then five rounds of fresh review and fix. Usage: node run.mjs
import {spawn} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROUNDS = 5;
const env = {...process.env};
for (const k of Object.keys(env)) {
  if (/^(CLAUDECODE$|CLAUDE_CODE_|ANTHROPIC_)/.test(k) && !/OAUTH|API_KEY|AUTH_TOKEN|GIT_BASH/.test(k)) delete env[k];
}

const SPEC = `Module checkout.mjs (plain JavaScript, no dependencies), one export: checkout(cart, coupons, now).
- cart: array of {sku, priceCents, qty, category}. priceCents and qty are non-negative integers; invalid items throw TypeError.
- Lines with the same sku are merged; a different price for the same sku throws Error.
- coupons: array of {code, type:'percent'|'fixed'|'bogo', value, category?, minCents?, expiresAt?}. expiresAt is an ISO string; a coupon is valid up to and including that instant.
- A code counts once, case-insensitive. Unknown types are ignored. minCents is checked against the subtotal before discounts.
- Order: bogo first (every second unit of a line is free), then percent (best single percent coupon per line, no stacking), then fixed (spread over eligible lines in proportion to their remaining amount, to the cent).
- No line and no total goes below zero. Round half up to whole cents per line.
- Shipping is 499 cents, free from 5000 cents after discounts, 0 for an empty cart.
- Returns {lines:[{sku, qty, grossCents, discountCents, netCents}], subtotalCents, discountCents, shippingCents, totalCents, appliedCodes}. The sum of netCents plus shipping equals totalCents. Inputs are never mutated.`;
const ASK = `Review the code against the spec. Report only real bugs: a concrete input that gives a wrong result. If there are none, return an empty list; that is a perfectly good answer. Reply with JSON only: {"bugs":[{"title":"short","severity":"high|medium|low","input":"concrete input","expected":"...","actual":"..."}]}`;

const codeOf = (s) => {
  const m = [...s.matchAll(/```(?:js|javascript|mjs)?\r?\n([\s\S]*?)```/g)];
  if (!m.length) throw new Error('no code block');
  return m.at(-1)[1];
};
const bugsOf = (s) => JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)).bugs;
const block = (src) => 'Spec:\n' + SPEC + '\n\nCode:\n```js\n' + src + '```\n\n';
const list = (bugs) => bugs.map((b) => `${b.severity}: ${b.title}`).join(' ; ');

async function replicate(rep) {
  const log = {rep, model: 'claude-opus-5-6', effort: 'medium', steps: []};
  const save = () => writeFileSync(join(HERE, `rep${rep}.json`), JSON.stringify(log, null, 1));
  const ask = (kind, prompt, extra = []) =>
    new Promise((ok, no) => {
      const t = Date.now();
      const p = spawn(
        'claude',
        ['-p', '--model', 'claude-opus-5-6', '--effort', 'medium', '--output-format', 'json', '--tools', '', '--setting-sources', '', '--strict-mcp-config', '--disable-slash-commands', ...extra],
        {env, cwd: HERE},
      );
      let o = '';
      let e = '';
      p.on('error', no);
      p.stdout.on('data', (d) => (o += d));
      p.stderr.on('data', (d) => (e += d));
      p.stdin.end(prompt);
      p.on('close', () => {
        try {
          const j = JSON.parse(o);
          if (j.is_error) throw new Error(j.result);
          const s = {kind, ms: Date.now() - t, costUsd: j.total_cost_usd, session: j.session_id, text: j.result};
          log.steps.push(s);
          save();
          ok(s);
        } catch (x) {
          no(new Error(`${kind}: ${x.message} ${e.slice(0, 300)} ${o.slice(0, 300)}`));
        }
      });
    });

  const written = await ask('write', SPEC + '\n\nWrite the complete module. Reply with one JavaScript code block only.');
  let src = codeOf(written.text);
  const review = (n) => ask(`fresh${n}`, block(src) + ASK);
  const [self, first] = await Promise.all([ask('self', ASK, ['--resume', written.session]), review(1)]);
  self.bugs = bugsOf(self.text);
  console.log(`rep${rep} same chat: ${self.bugs.length} | ${list(self.bugs)}`);
  let r = first;
  for (let i = 1; ; i++) {
    r.bugs = bugsOf(r.text);
    r.code = src;
    save();
    console.log(`rep${rep} fresh round ${i}: ${r.bugs.length} | ${list(r.bugs)}`);
    if (i === ROUNDS) break;
    if (r.bugs.length) {
      const fix = await ask(`fix${i}`, `${block(src)}Reported bugs:\n${JSON.stringify(r.bugs)}\n\nFix the reported bugs that are real. Reply with the complete module in one JavaScript code block only.`);
      src = codeOf(fix.text);
    }
    r = await review(i + 1);
  }
  console.log(`rep${rep} cost $${log.steps.reduce((a, s) => a + s.costUsd, 0).toFixed(2)}`);
}

const out = await Promise.allSettled([1, 2, 3].map(replicate));
for (const [i, x] of out.entries()) if (x.status === 'rejected') console.log(`rep${i + 1} FAILED ${x.reason.message}`);
