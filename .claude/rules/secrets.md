# Secrets & Repo-Hygiene

- Niemals `.secrets/`, `.chrome-profiles/`, `.cache/`, `build/`, `node_modules/`,
  `archive/`, finale MP4s oder Rohbilder committen.
- Keine Tokens in HTML/JSON/Logs/Commits.
- Secrets: `packages/platforms/.secrets/` (shared Read-Token + OAuth-Client),
  `channels/<slug>/.secrets/` (Kanal-Tokens).
- Lokale/schwere Daten bleiben gitignored und werden nicht in geteilte Dateien kopiert.
