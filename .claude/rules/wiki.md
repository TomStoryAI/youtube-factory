---
paths:
  - "wiki/**/*.md"
  - "channels/*/docs/wiki/**/*.md"
---

# OKF-v0.3-Wiki-Regeln

Jedes Wiki-Bundle (`wiki/` und `channels/<slug>/docs/wiki/`) ist ein OKF-v0.3-Bundle.

## Struktur

- Root-`index.md`: Frontmatter `okf_version: "0.3"`, `title`, `description`; listet alle
  Konzepte des Bundles (und verlinkt ggf. andere Wikis und `log.md`).
- Unterordner-`index.md` und jedes `log.md`: **kein** Frontmatter. In `log.md` nur
  `## YYYY-MM-DD`-Überschriften, neueste oben, Einleitung oben mit `# Log`.
- Jede andere `.md` ist ein Konzept mit YAML-Frontmatter: `type` ist Pflicht (nicht leer;
  z. B. `Workflow Rule`, `Comment Rule`, `Humor Rule`, `Running Gag`, `Character`,
  `Episode`, `Decision Log`, `Look Bible`, `Voice Bible`, `Research`, `Format Strategy`),
  dazu `title`, `description`, `tags`, `sources` und
  `generated: { by: "claude-code/<model>", at: <RFC 3339 UTC> }`, `status: draft`.
- `sources[].resource`: `repo:<monorepo-pfad>` (z. B. `repo:channels/pumper-papst/…`,
  `repo:packages/platforms/…`, `repo:wiki/…`), `chat:<YYYY-MM-DD>` oder `https://…`.
  `repo:`-Pfade müssen im Repo existieren; keine Pfade, die das Bundle verlassen.
- Links: bundle-relativ (`/…`), relativ auf andere Wikis oder normale URLs; keine toten
  Links.
- `status: draft|stable|deprecated`; `verified: [{ by: "human:<id>", at: <RFC 3339> }]`
  nur nach ausdrücklichem menschlichem „ok" ergänzen. Agent-Änderungen an einem Konzept:
  `generated.at` auf jetzt (UTC) setzen, `status: draft`; `verified`/`stable` nur nach
  menschlicher Bestätigung.
- Bestehende Seiten selektiv patchen; menschliche Hand-Edits sind autoritativ.

## Nach Wiki-Änderungen

- `npm run wiki:check` ausführen (prüft alle Kanal-Wikis und `wiki/`); bei Violations
  stoppen und melden.
- Geteilte Erkenntnisse → `wiki/<seite>.md` + Eintrag in `wiki/log.md`;
  kanalspezifische → `channels/<slug>/docs/wiki/` + dortiges `log.md`.
