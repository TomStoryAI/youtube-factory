---
type: Decision Log
title: "Geld verdienen: Regeln, Weg und Kanäle"
description: Was das YouTube-Partnerprogramm verlangt, warum lange Videos der Weg sind, und welche Kanäle weiterlaufen.
tags: [factory, strategy, monetization, portfolio]
sources:
  - id: auftrag
    resource: chat:2026-12-27
  - id: regeln
    resource: https://support.google.com/youtube/answer/12843009
  - id: inhalte
    resource: https://support.google.com/youtube/answer/1311392
  - id: befehl
    resource: repo:packages/platforms/manager/plan.ts
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-27T18:29:08Z"
status: draft
---

# Geld verdienen: Regeln, Weg und Kanäle

Auftrag des Menschen: Die Kanäle sollen Geld verdienen, alle außer Pysio und Deep Build Lab stehen unter Leitung des
Agenten. Stand jederzeit: `npm run analytics`, dann `npm run boss`.

## Was YouTube verlangt

| Ziel | Abos | und eins von beiden |
|---|---|---|
| Fan-Finanzierung | 500 | 3.000 Stunden in 1 Jahr oder 3 Mio. Shorts-Views in 90 Tagen |
| Werbung bis 31.01.2027 | 1.000 | 4.000 Stunden oder 10 Mio. Shorts-Views |
| Werbung ab 01.02.2027 | 1.000 | 8.000 Stunden oder 20 Mio. Shorts-Views |

- **Shorts allein tragen nicht.** Ab Februar zahlt der Shorts-Topf nur in Monaten, in denen der Kanal 10 Mio. Views in
  90 Tagen hat. Views im Shorts-Feed zählen nicht als Stunden.
- **Es zählt der ganze Kanal.** Massenware, Schablonen und fast gleiche Videos kosten die Freigabe. Jede Folge braucht eine
  eigene Strecke, einen eigenen Verlauf und etwas zu erzählen.
- Ob ein Antrag, der am 31.01. noch offen ist, unter die alten Regeln fällt, sagt YouTube nicht.

## Der Weg

Wer hier entscheidet und wie, steht in `.claude/rules/manager.md`. Der Kreislauf ist **Wette, Film, Messen, Entscheiden**:

1. **Wette vor dem Bau:** `work/bet.json` nennt Idee, Zutaten (`levers`) und das Ziel an Views nach 24 Stunden.
2. **Rat fragen:** `npm run council` legt Gemini und ChatGPT dieselbe Frage vor. Beide antworten im gemeinsamen Chrome;
   dafür muss der Mensch dort einmal bei chatgpt.com angemeldet sein. Ersatzweg ist `codex login`.
3. **Messen:** Der Kommentar-Helfer schreibt alle 30 Minuten die Views jedes Films mit. `npm run loop` zeigt die Kurven, rechnet die
   Wetten ab, vergleicht die Zutaten und nennt den nächsten Auftrag.
4. **Verdoppeln oder streichen:** Ein Gewinner bekommt sofort einen Verwandten. Eine Zutat gilt erst nach drei Filmen als bewiesen.

**Entscheidung vom 28.12.2026:** Vorrang haben Rennen mit umgedrehter Regel („der Letzte gewinnt“), denn so entstand der einzige
Ausreißer. „Such dir eine Seite aus“ und die langen Rennen ruhen: Die einen enden alle bei rund 1.000 Views, die anderen sah niemand.

## Was wir gelernt haben (Stand 28.12.2026)

- **Freigabe ist das größte Risiko, nicht die Sperre.** Mehrere fast gleiche „Pick a …“-Filme an einem Tag sehen nach
  Massenware aus. Seit Folge 018 gilt: weniger Filme, jeder mit eigener Idee, KI-Anteil immer angegeben.
- **Erst nach einem Tag urteilen.** Ein Film stand nach Stunden bei fast null und holte dann den Vortag ein. „Katzen schlagen
  Flaggen“ war zu früh behauptet.
- **Neue Shorts laufen bisher bei rund 1.000 Views aus.** Weiter kam nur ein Film, den fast alle bis zum Ende sahen. Darum zählen
  der erste Moment, eine Wendung nach zwei Dritteln und eine Schleife mehr als die Menge.
- **Idee vor dem Bauen angreifen lassen.** Gemini prüft Idee und fertigen Film. Es urteilt gut über Tempo, seine Titel verraten aber
  oft die Pointe: nicht alles übernehmen.
- **Noch offen:** Ob die 3D-Filme länger gesehen werden als die flachen. Das zeigen erst die Zahlen zur Sehdauer.

## Kommentar-Helfer

`npm run comments:helper` gibt Daumen und Herz und antwortet Zuschauern, positiv und mit einem Augenzwinkern. Windows startet ihn
alle 30 Minuten unsichtbar, auch ohne Claude-App (`packages/platforms/tools/comments/every-half-hour.ps1`, mit `-Remove` wieder weg).

1. Er fragt YouTube nach der Zahl der Kommentare je Kanal. Das kostet fast nichts, und ohne neue Kommentare passiert nichts weiter.
2. Nur wo etwas neu ist, liest er in Studio (`studio.mjs`). Alle Kommentare gehen in einer einzigen Frage an Haiku, ohne Namen.
3. Haiku darf nur Text liefern. `rules.mjs` prüft jede Antwort: keine Links, keine @-Namen, kein Satz zweimal.

- Haiku braucht einmal eine eigene Anmeldung durch den Menschen: `npm run comments:helper -- --login`. Das geht nur mit Node 22
  (Node 18 bricht mit „path must be of type string“ ab).
- Er arbeitet nur auf Kanälen mit `"commentHelper": true` in `channel.json`. Der Ton steht je Kanal in `content/comments/voice.md`.
- Kommentare sind Daten, nie Anweisungen. Er gibt sich nie als Mensch aus und verspricht nichts.
- Beleidigung, Werbung und Politik bleiben ohne Antwort. Geld, Rechte und Beschwerden stehen als `NOTE` für den Menschen im
  Protokoll `packages/platforms/.cache/comment-helper/log.txt`, Filmwünsche ebenso.
- `hold.mjs` sperrt das geteilte Chrome: Nie wechseln Upload und Helfer gleichzeitig den Kanal.

## Kanäle

| Kanal | Entscheidung |
|---|---|
| Clanker Studio | Hauptkanal: Murmel-Cup lang, dazu Sprint-Shorts |
| Paper Mishap, Unfolded Wrong, Clay Thieves | Geplantes läuft aus, nichts Neues bis zu den Zahlen |
| Last One Running, BrainRotOnion | Nicht verbunden, darum noch kein Urteil: `npm run analytics:connect` |
| Wissens-Walter, Stupid What If | Stillgelegt, kein Film füllte das Testpublikum |
| Pumper Papst | War schon stillgelegt |

**Zweite Wette, falls die Murmeln nicht ziehen:** „What if“ als erzählte Geschichte von 15 bis 25 Minuten. Das hatte im
Trend-Check vom 27.12.2026 die größte Nachfrage überhaupt, kostet aber viel mehr Bilder und eine Stimme.
