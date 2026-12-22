---
type: Research
title: Episoden-Analyse 001 vs. 002 (2026-12-22)
description: Frühe Performance-Zahlen der Folgen 001 (Tür-Effekt) und 002 (Ohrwurm) auf YouTube und Instagram, Ableitungen für Folge 003.
tags: [wissens-walter, analyse, youtube, instagram, episoden, metrik]
sources:
  - id: ep001
    resource: repo:channels/wissens-walter/docs/wiki/episode-001-tuereffekt.md
  - id: ep002
    resource: repo:channels/wissens-walter/docs/wiki/episode-002-ohrwurm.md
  - id: ep003-content
    resource: repo:channels/wissens-walter/episodes/003-capsaicin-warum-chili-brennt-obwohl-sie-nicht-heiss-ist/content.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-22T07:15:00Z"
status: draft
---

# Episoden-Analyse 001 vs. 002 (2026-12-22)

Frühe Performance-Zahlen, abgerufen am **2026-12-22 07:15 UTC** über die YouTube-Data-API
(`packages/platforms/stats/youtube.ts`, Kanal-Token) und den Instagram-Graph-Token
(`packages/platforms/stats/instagram.ts`); Rohdaten lokal in `.cache/stats-2026-12-22.json`
(nicht committed). **N = 2, 002 erst ~20 h alt — Kalibrierung, kein Kausalurteil.**

## Zahlen

| Episode | Plattform | Veröffentlicht (UTC) | Views | Reach | Likes | Kommentare | Interaktionen |
|---|---|---|---|---|---|---|---|
| 001 Tür-Effekt (45,0 s) | YouTube | 2026-12-20 15:22 (~40 h) | 140 | — | 7 (5,0 %) | 3 (inkl. 1 Antwort) | — |
| 002 Ohrwurm (51,0 s) | YouTube | 2026-12-21 11:00 (~20 h) | 32 | — | 1 (3,1 %) | 1 | — |
| 001 Tür-Effekt | Instagram | 2026-12-21 10:38 (~20 h) | 108 | 105 | 0 | 0 | 0 |
| 002 Ohrwurm | Instagram | 2026-12-21 12:09 (~19 h) | 2 (API) / 3 (App) | 2 | 0 | 0 | 0 |

Kanal: **3 Abos**, 168 YouTube-Views gesamt, 2 Videos; Instagram **0 Follower**, 2 Posts;
TikTok-Konto noch `todo`.

## Lesart

1. **001 liegt deutlich vor 002** — trotz ~doppelter Laufzeit 4,4× so viele YouTube-Views und
   höhere Like-Rate (5,0 % vs. 3,1 %). ~3,5 vs. ~1,6 Views/h. 002 ist nicht gefloppt, startete
   aber klar schwächer.
2. **001-Formel funktioniert besser:** evergreen + Alltagsszene + direkte, überraschende
   Behauptung („Du bist nicht vergesslich. Schuld ist die Tür."), 45 s, konkreter
   Alltagsgegenstand. 002 setzte auf Saison-Wortspiel („Du bist in seinem."), 51 s,
   Popkultur-Titel — clever, aber länger und weniger direkt auf die eigene Erfahrung gemünzt.
3. **Instagram 002 = Totalausfall (2 API-/3 App-Views):** 001 hatte 108 Views bei 0 Followern
   und neuem Konto, 002 ~1,5 h später gepostet fast nichts. Arbeitshypothesen:
   Auslieferungs-/Throttle-Drossel für ein frisches Konto nach zwei Reels in ~90 min, kein
   Netzwerk, Reel-Status/„nicht für Empfehlungen geeignet" prüfen. Kein Inhaltsschluss aus
   N = 1 (gleicher Look/Format wie 001). Konsequenz: IG-Posts zeitlich strecken (max. 1/Tag,
   abends), Reel-Status im Prof-Dashboard checken; YouTube bleibt Hauptkanal.
4. **User-Entscheid 2026-12-22:** Der erste 003-Entwurf (Absichtsgedächtnis/Vergessen, Hook
   „Du bist nicht vergesslich. Dir fehlt nur ein Anker.") wurde verworfen — Hook und Loop
   wirkten gemacht, die Sätze ergaben keinen Sinn; ausdrücklich **nichts mit Vergesslichkeit**,
   etwas Neues. Kommentar unter 001 („… auch ohne durch eine Tür zu gehen") daher nicht als
   Thema übernommen; 002 bekam „voicecrack gefällt mir" (Stimme kommt an).

## Ableitung für Folge 003 (final, v2)

- **Zurück zur 001-Formel:** Evergreen, ruhiger Aufbau, direkte konträre Behauptung,
  konkreter Alltagsgegenstand, testbarer Trick, Loop mit klarer Chili→Milch→Chili-Logik.
- **Thema:** **Chili / Capsaicin** — „Chili brennt nicht. Dein Gehirn glaubt das nur."
  Warum Schärfe ein Schmerzsignal am Hitzerezeptor TRPV1 ist, warum Wasser wenig hilft und
  Milch (eiskalt) besser wirkt. Skript v3 (50,0 s, 130 Wörter, 11 Shots): erklärt explizit,
  **warum** der Schmerz gefühlt wird — Rezeptor meldet „Verbrennung!", Schmerz = Schutzalarm
  vor echter Hitze; Loop-Auftakt „Na dann beiße ich mal wieder in die Chili und …" ⇄ Ende
  „… Also: Milch." Details und Quellen:
  `episodes/003-capsaicin-warum-chili-brennt-obwohl-sie-nicht-heiss-ist/content.md`.
- **Messplan:** 7-Tage-Vergleich gegen 001 (140+ Views) und 002 (32+ Views) zum gleichen
  Zeitpunkt; Ziele vor Veröffentlichung in `work/success.json` festschreiben.
