---
type: Workflow Rule
title: Instagram-Reels planen und Konto einrichten
description: Neues Instagram-Konto einrichten, Reels in 9:16 posten und über die Meta Business Suite zu fester Uhrzeit planen; Fallen und KI-Label.
tags: [factory, release, instagram, schedule]
sources:
  - id: feedback
    resource: chat:2026-12-25
  - id: tool
    resource: repo:packages/platforms/tools/instagram-upload/upload.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-25T19:22:24Z"
status: draft
---

# Instagram-Reels planen und Konto einrichten

Zuerst genutzt bei Clanker Studio (@aiclankerstudio) und Deep Build Lab (@deepbuildlab), 25.12.2026.

## Konto einrichten

- **Anmelden macht der Mensch**, im Chrome-Fenster des Kanals. Danach den echten Benutzernamen prüfen und in
  `channel.json` eintragen: Instagram hatte aus der E-Mail @aiclankerstudio statt @clankerstudio gemacht.
- **Anzeigename:** Steht nach der Anmeldung auf dem echten Namen des Menschen. Sofort auf den Kanalnamen ändern
  (`accountscenter.instagram.com`, Profil, Name). Nur zwei Änderungen in 14 Tagen.
- **Creator-Konto** (`/accounts/convert_to_professional_account/`, „Digital Creator“) ist für das Planen nötig.
- **Profilbild:** nach dem Hochladen auf der Profilseite prüfen, der erste Versuch ging still verloren. Über den
  Knopf „Foto ändern“ und dann „Foto hochladen“ klappt es (28.12.2026).

## Sofort posten

- `episode:instagram:web` wählt jetzt den Zuschnitt 9:16 und bricht ab, wenn er nicht greift. Instagram stellt
  sonst ein Quadrat ein und schneidet oben und unten ab.
- Das KI-Label steht am fertigen Reel als „KI-Inhalte“.

## Planen

- Der Upload-Dialog auf instagram.com kann **nicht** planen. Es geht über die Meta Business Suite
  (`business.facebook.com`, „Weiter mit Instagram“, kein Facebook-Konto nötig). Der Mensch bestätigt den
  ersten Login, weil er damit Bedingungen von Meta zustimmt.
- Den **Reel-Editor** nehmen (`/latest/reels_composer/`). Der normale Beitrags-Editor lehnt 9:16 ab.
- **KI-Label fehlt dort.** Deshalb „Made with AI tools.“ in die Bildunterschrift, und nach dem Start am Reel
  „Bearbeiten“ und „KI-Label hinzufügen“ einschalten.
- Der Tab muss im Vordergrund sein, sonst lädt der Editor nicht.
- **Prüfen:** Die Meldung sagt „veröffentlicht“, auch wenn nur geplant wurde. Maßgeblich ist die Liste unter
  Content, „Geplant“.
- Der Computer darf aus sein, den Start übernimmt Meta.

Siehe auch [YouTube-Videos planen](/youtube-planen.md) und
[Ein Go für alle Plattformen](/multi-platform-release.md).
