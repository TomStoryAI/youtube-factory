// Prüfskript: is a Gemini tab free, and if not, open a new Chrome window with
// its own Gemini tab in the signed-in Chrome?
//
//   node tools/gemini-cdp/check.mjs          → status of every port + Gemini tab
//                                              (exit 1 if nothing is free)
//   node tools/gemini-cdp/check.mjs --ensure → reuse a free tab, open a new
//                                              window in the signed-in Chrome,
//                                              or launch Chrome if it is not running
import { PORT_START, portCandidates, probeAll, resolveAndLock } from './cdp.mjs';

const args = process.argv.slice(2);
const preferred = Number(process.env.GEMINI_CDP_PORT ?? PORT_START);
const candidates = portCandidates(preferred);

if (args.includes('--ensure')) {
  const lock = await resolveAndLock({ purpose: 'check --ensure' });
  console.log(
    JSON.stringify(
      {
        ok: true,
        port: lock.port,
        targetId: lock.targetId,
        createdWindow: lock.created,
        launchedChrome: lock.launched,
      },
      null,
      2,
    ),
  );
  lock.release();
} else {
  const statuses = await probeAll(candidates);
  const free = statuses.targets
    .filter((t) => !t.locked && !t.busy && !t.limitShown && !t.signedOut)
    .map((t) => ({ port: t.port, targetId: t.targetId }));
  const canOpenWindow = statuses.ports.filter(
    (p) => p.reachable && p.hasGeminiPage && p.signedIn,
  );
  console.log(
    JSON.stringify(
      {
        ok: free.length > 0 || canOpenWindow.length > 0,
        free,
        canOpenWindow: canOpenWindow.map((p) => p.port),
        ports: statuses.ports,
        targets: statuses.targets.map(({ wsUrl, ...rest }) => rest),
      },
      null,
      2,
    ),
  );
  if (free.length === 0 && canOpenWindow.length === 0) process.exitCode = 1;
}
