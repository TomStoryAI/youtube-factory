---
type: Workflow Rule
title: Zuschauerwachstum — Predigt 007 Experiment
description: Analyse der ersten fünf Predigten über alle Plattformen und die daraus abgeleitete Wachstumsstrategie für Predigt 007 — kurze, eigenständige Mikro-Predigten mit direktem Gottesbefehl, bekannter Geschichte und teilbarer Pointe.
tags: [factory, growth, analyse, hook, predigt-007]
sources:
  - id: dashboard-2026-12-19
    resource: repo:channels/pumper-papst/src/stats/collect.ts
  - id: hooks
    resource: repo:wiki/hooks.md
  - id: ep007-success
    resource: repo:channels/pumper-papst/episodes/007-jona-und-das-cardio/work/success.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-19T12:20:00Z"
status: draft
---

# Zuschauerwachstum — Predigt 007 Experiment

Menschliches Feedback vom 2026-12-19 (Originalwortlaut):

> „For Episode 007 i want YOU to think about a creative way to get more viewers.
> our current things and hooks doo not seem to be working. analyze the current
> things propose the best course and then create a contact page for episode 007
> you may steer with all we learned when i come back i want to see the
> contact.html page and you verifiably will tell me this episode is a success
> WHY"

## Datenlage (collectDashboard, 2026-12-19 12:20 UTC)

| Predigt | Länge | Erste gesprochene Zeile | YT Views | YT Likes | IG Views | IG Shares | TT Views | TT Likes | TT Like-% |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 001 Arche | 58,0 s | „Gott sprach zu Noah: ‚Noah. Pump mir eine Arche.'" | 181 | 7 | 1058 | 33 | 245 | 15 | 6,1 % |
| 002 Kreatin | 69,0 s | „Broses führte sein Volk aus dem Land der Veganer." | 55 | 4 | 199 | 2 | 237 | 18 | 7,6 % |
| 003 Kraftakte | 104,0 s | „In Fitland hob Broses die verbotene Hantel." | 60 | 4 | 205 | 10 | 231 | 14 | 6,1 % |
| 004 Spritze | 51,5 s | „Sein Volk betete eine goldene Spritze an." | 15 | 2 | 131 | 0 | 254 | 6 | 2,4 % |
| 005 Stirn | 85,4 s | „Broses sah: Sein Volk war schwach geworden." | 12 | 1 | 124 | 0 | 256 | 9 | 3,5 % |

Follower: YouTube 9 · Instagram 4 · TikTok 5. Promo-Kommentare: 3 live
(aus 36 History-Einträgen), 1 Creator-Antwort. 006 („Gain & Able") ist
produziert bis G2, aber noch nicht veröffentlicht.

### Befunde

1. **001 ist der einzige Ausreißer — in Reichweite und Shares.** 181 der 323
   YouTube-Views und 1058 der 1717 Instagram-Views entfallen auf 001; 33 Shares
   auf Instagram, danach 10, 2, 0, 0. Shares sind der stärkste Verteilungshebel.
   Einschränkung: 001 wurde zuerst gepostet und früh in eigenen Chats geteilt
   (Konfundierung), das Signal bleibt aber deutlich.
2. **TikTok expandiert nicht.** Alle fünf Videos erhalten 231–256 Views — das
   ist der Seed-Pool, nicht Reichweite. Die Like-Rate fällt ab 004 von
   6,1–7,6 % auf 2,4 % / 3,5 %; genau das ist das Signal, das über Expansion
   entscheidet.
3. **Die Hooks nach 001 sind Berichte statt Brüche.** 004 beginnt mit „Sein
   Volk …" (kein Vorgänger), 005 mit einer Vergangenheits-Erzählung, 006 mit
   dem Format-Titel „Geschichten aus der Fibel." Nur 001 beginnt mit einem
   direkten Gottesbefehl an einen bekannten Namen: absurd, aktiv, in 6 Wörtern.
4. **Serien- und Längenlast.** 003–005 tragen „Teil 1 von 2", „Teil 2 von 3",
   „BROSES FINALE" — ein Kaltzuschauer steigt nicht in Folge 3 ein. 003–005
   sind 85–104 s lang (006: 100 s Ziel); jede Sekunde senkt die Chance auf
   Completion/Rewatch, die Shorts für Expansion braucht.
5. **Promo-Kommentare sind kein Wachstumsmotor.** Drei live geschaltete
   Kommentare, eine Creator-Reaktion. Nützlich als Lerntropfen, nicht als
   Reichweitenquelle.

## Kurs für Predigt 007: Zurück zum Ausreißer-Muster, kürzer, eigenständig

**Hypothese H1:** Kaltzuschauer bleiben und teilen, wenn (a) die Geschichte
allgemein bekannt ist, (b) Sekunde 1 ein direkter Gottesbefehl mit bekanntem
Namen und absurdem Gym-Wort ist, (c) die Predigt eine einzige Pointe hat und
(d) unter ~45 s bleibt statt 85–100 s.

**Hypothese H2:** Der Share-Trigger ist eine Zeile, die man in die
Gym-Gruppe schickt — hier die jahrelange Cardio-vs-Gains-Debatte plus der
Leg-Day-Callback „Und siehe: Jona hatte Beine." (001: „Wer Leg Day skippt,
wird von Gott geskippt.").

Umsetzung in 007:

- **Geschichte:** Jona und der Wal — allgemein bekannt, keine Vorkenntnisse.
- **Hook:** „Gott sprach zu Jona: ‚Jona. Cardio.'" — dieselbe Formel wie 001,
  5 Wörter, direkte Rede, absurder Befehl, offene Schleife.
- **Länge:** 15 Shots, 80 Wörter, Ziel ~40–45 s (kürzeste Predigt des Kanals;
  Plan-Schema erlaubt mindestens 14 Shots / 55 s `targetDuration`, die
  tatsächliche Länge ergibt sich aus VO + Shots).
- **Pointe:** „Auf der Stelle. Das ist Cardio." → „Da spuckte der Wal ihn
  aus." → „Und siehe: Jona hatte Beine." → „Und Jona lief nie wieder weg von
  Cardio Workouts. Wheymen."
- **Kein Serien-Ballast:** kein „Teil X von Y", kein „Finale", kein
  vorheriger Charakter. „Predigt 007" nur in Beschreibung/Titel, nicht im
  Hook.
- **Saison:** Cardio ist der klassische Neujahrsvorsatz für 2027; Caption
  nimmt den Anlass auf, ohne den Witz zu erklären.
- **Verteilung:** gleiches Original-MP4 auf YouTube Shorts, Instagram Reels,
  TikTok; erster Satz in Titel, Beschreibung und Caption ist der Hook;
  angepinnter Kommentar stellt die Cardio-Frage; in den ersten 24 h auf jeden
  Kommentar antworten.

**Nächste Predigten nach demselben Muster (falls 007 die Ziele trifft):**
David & Goliath („Sleeper Build"), Simson (Haare/Gains — Pointe ohne
Tempel-Einsturz), Adam & Eva (der erste Cheat Day). Jede Folge bleibt eine
eigenständige Mikro-Predigt mit „Gott sprach zu …"-Hook.

## Erfolg messbar machen (vorab festgelegt)

Baseline sind 004/005 (die beiden letzten Veröffentlichungen) sowie 001 als
Best Case. Details, Schwellen und Prüfbefehl stehen in
[`episodes/007-jona-und-das-cardio/work/success.md`](../channels/pumper-papst/episodes/007-jona-und-das-cardio/work/success.md).
Kurz, 72 h nach Veröffentlichung über `collectDashboard()`:

- **TikTok:** > 400 Views (raus aus dem 231–256-Seed-Pool) **und** Like-Rate ≥ 6,0 % (zurück auf 001–003-Niveau).
- **Instagram:** ≥ 260 Views (2× 004/005) **und** ≥ 10 Shares (003-Niveau; 001 = 33).
- **YouTube:** ≥ 100 Views **und** ≥ 5 Likes (Like-Rate ≥ 5 %).
- **Qualitativ:** mindestens 1 organischer Kommentar (keine Antwort) mit Bezug auf Cardio/Beine oder Vorschlag für die nächste Geschichte.

Verfehlt 007 ein Plattformziel, benennt das Muster die Ursache eindeutig:
TikTok bleibt ~250 → Retention/Hook; Instagram 0 Shares → Pointe/Teilbarkeit;
YouTube niedrig → Packaging/Suche. Die nächste Predigt ändert dann genau
einen Faktor, damit der Effekt zurechenbar bleibt.
