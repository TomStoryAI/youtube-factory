---
type: Workflow Rule
title: Wissens-Walter — Hooks und Loop-Nähte
description: Analyse der Episoden-Anfänge 001–004, Hook-Archetypen für Abwechslung und Loop-Naht-Muster ohne festen Lead-in.
tags: [wissens-walter, hook, loop, skript, g1]
sources:
  - id: ep001-content
    resource: repo:channels/wissens-walter/episodes/001-tuereffekt-warum-du-alles-vergisst/content.md
  - id: ep002-content
    resource: repo:channels/wissens-walter/episodes/002-ohrwurm-warum-last-christmas-nicht-aus-deinem-kopf-geht/content.md
  - id: ep003-content
    resource: repo:channels/wissens-walter/episodes/003-capsaicin-warum-chili-brennt-obwohl-sie-nicht-heiss-ist/content.md
  - id: ep004-content
    resource: repo:channels/wissens-walter/episodes/004-geschmack-warum-deine-zunge-nur-fuenf-dinge-schmeckt/content.md
  - id: shared-hooks
    resource: repo:wiki/hooks.md
  - id: shared-format
    resource: repo:channels/wissens-walter/docs/wiki/format-strategy.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-23T09:40:00Z"
status: draft
---

# Wissens-Walter — Hooks und Loop-Nähte

User-Feedback 2026-12-22: Die Anfänge der Folgen 001–004 („Na dann … ich mal wieder … und …")
fand der User „immer scheiße" — man brauche nicht immer denselben Hook-Aufbau. Diese Seite
hält die Bestandsaufnahme, die Archetypen für Abwechslung und die Loop-Nähte fest.

## Bestandsaufnahme (Stand 2026-12-22)

| Folge | Erster gesprochener Satz (S01) | Eigentlicher Hook | Hook-Typ | Lead-in | Loop-Naht | YouTube (Stand 2026-12-22) |
|---|---|---|---|---|---|---|
| 001 Tür-Effekt | „Na dann gehe ich mal wieder durch die Tür und … Du bist nicht vergesslich. Schuld ist die Tür." | „Du bist nicht vergesslich. Schuld ist die Tür." (8 W.) | Konträre Behauptung, 2. Person | „Na dann … ich mal wieder …" (~6 W.) | Auftakt ⇄ „Es war die Tür." | 140 Views / 7 Likes |
| 002 Ohrwurm | „Na dann kaue ich mal wieder Kaugummi und … Last Christmas ist nicht in deinem Kopf. Du bist in seinem." | „Last Christmas ist nicht in deinem Kopf. Du bist in seinem." (9 W.) | Konträre Behauptung, Wortspiel | gleiche Formel (~5 W.) | Auftakt ⇄ „Also: Kaugummi raus." | 32 Views / 1 Like |
| 003 Capsaicin | „Na dann beiße ich mal wieder in die Chili und … Chili brennt nicht. Dein Gehirn glaubt das nur." | „Chili brennt nicht. Dein Gehirn glaubt das nur." (8 W.) | Konträre Behauptung | gleiche Formel (~9 W.) | Auftakt ⇄ „Also: Milch." | veröffentlicht 2026-12-22 (Zahlen offen) |
| 004 Geschmack (v2) | „Deine Zunge schmeckt nur fünf Dinge. Den Rest riechst du." | identisch (10 W.) | Konträre Behauptung, ab Frame 0 | **kein Lead-in mehr** | Antwort-Echo: „… Frag deine Nase." → „… Den Rest riechst du." | veröffentlicht 2026-12-23 |
| 005 Selbstkitzeln (Entwurf) | „Kitzel dich selbst. Es kitzelt nicht." | identisch (6 W.) | Kommando / Selbsttest, ab Frame 0 | kein Lead-in | Kommando-Loop: „… Also: Kitzel jemand anderen." → „Kitzel dich selbst. Es kitzelt nicht." | Entwurf, wartet auf G1 |

## Diagnose

1. **Vier Folgen, eine Formel:** 001–004-entwurf begannen alle mit „Na dann [Verb] ich mal
   wieder … und …". Ab Folge 2 ist das kein Hook mehr, sondern ein erkennbares Intro-Muster —
   und es verschiebt die eigentliche Behauptung um ~2–3 s. Das verstößt gegen die eigenen
   Hook-Regeln ([Hook-Recherche](../../../../wiki/hooks.md), [Format-Strategie](format-strategy.md)):
   Hook in den ersten 1–2 s, 3–10 Wörter, gesprochen = Bildtext = erste Caption, kein
   Aufwärmen. Im Entwurf 004 war die erste Caption sogar nur der Lead-in („NA DANN: NASE ZU …").
2. **Der Lead-in war ein Loop-Werkzeug, kein Hook:** Er entstand, damit die letzte Zeile verbal
   in die erste zurückläuft. Die Erfolgszahlen stützen ihn nicht: 001 (mit Lead-in) ist die
   stärkste Folge, 002 (mit demselben Lead-in) die schwächste — der Unterschied liegt eher in
   der Direktheit der Behauptung (Alltag, 2. Person, konkretes Objekt) und der Länge, nicht im
   „Na dann". Ein Lead-in ist also weder nötig noch ein Qualitätsmerkmal.
3. **Wiederholung der Hook-Art:** 001–003 sind alle „konträre Behauptung". Das ist das
   Kernformat („Der wahre Grund" / Mythos-Check) und darf bleiben — aber nicht jede Folge muss
   mit einer Behauptung beginnen; Ergebnis-zuerst, Kommando/Selbsttest oder Mythen-Check
   funktionieren ebenfalls und machen die Serie abwechslungsreicher.

## Hook-Archetypen (für Abwechslung)

Pro Folge einen Archetypen wählen, der zur Geschichte passt; nicht zweimal hintereinander
denselben. Immer ≤ 10 Wörter, genau eine Idee, ab Frame 0, gesprochen = Bildtext = erste Caption.

| Archetyp | Muster | Beispiel (Wissens-Walter) | Stärke | Achtung |
|---|---|---|---|---|
| **Konträre Behauptung** | „X ist nicht Y. [Schuld ist / Den Rest …]" | „Deine Zunge schmeckt nur fünf Dinge. Den Rest riechst du." | Bewährt (001/003), sofort Widerspruch zur eigenen Erfahrung | Nicht jede Folge; kein Schema-F-„Schuld ist …" |
| **Ergebnis zuerst (Result-first)** | Überraschendes Ergebnis als nackter Satz | „Augen zu, Nase zu: Apfel oder Kartoffel – kaum ein Unterschied." | Pattern Interrupt + Neugierlücke „Warum?"; Selbsttest-Appell | Reihenfolge ändern: Ergebnis vor Erklärung |
| **Kommando / Selbsttest** | Direkter Befehl an den Zuschauer | „Halt dir die Nase zu und beiß in den Apfel." | Interaktiv, Kommentar-Appell („hab ich probiert") | Braucht sofort sichtbare Handlung + Auflösung |
| **Mythen-Check / Fehlerwarnung** | „[Was du glaubst] ist falsch." | „Die Zungenkarte aus der Schule ist falsch." | Hoher Widerspruch, teilbar | Nur wenn der Mythos wirklich verbreitet ist |
| **Zahl / Sozialer Beweis** | Konkrete Zahl vorn | „25 Personen – und ihr Gehirn roch den Apfel." | Glaubwürdigkeit, Neugier auf die Studie | Zahl muss stimmen und im Skript belegt sein |
| **POV / Alltagsszene** | 2. Person, mitten in der Szene | „Du sitzt beim Essen – und plötzlich schmeckt nichts mehr." | Hohe Relatability | Weniger Pattern Interrupt; braucht starke Bilder |
| **Frage** | „Warum …?" | „Warum schmeckt Apfel ohne Nase nach Kartoffel?" | Niedrige Schwelle | Schwächer als Behauptungen; nur als A/B-Variante |

**Nicht mehr verwenden:** „Na dann … ich mal wieder … und …" als Serienformel; Begrüßung,
„Hast du dich jemals gefragt", „Also" am Anfang, Aufwärm-Sätze vor dem Hook.

## Loop-Naht-Muster (ohne Lead-in)

Der True Loop ist Pflicht (Bild und Ton), aber er braucht keinen erfundenen Auftaktsatz. Die
letzte Zeile muss logisch in die erste übergehen:

1. **Antwort-Echo** (004): Ende „… Frag deine Nase." → Start „Deine Zunge schmeckt nur fünf Dinge. Den Rest riechst du."
2. **Kommando-Loop** (004-Variante C): Hook ist ein Befehl, Schlusszeile gibt ihn weiter/erneut: „… Also: Nase zuhalten." → „Halt dir die Nase zu und beiß in den Apfel."
3. **Ergebnis-Echo** (004-Variante B): „… Also: Nase zu." → „Augen zu, Nase zu: Apfel oder Kartoffel – kaum ein Unterschied."
4. **Frage-Antwort:** Hook ist die Frage, die letzte Zeile liefert die Antwort, die direkt in die Frage zurückliest.
5. **Satz-Vervollständigung:** Erste Zeile beginnt mitten im Gedanken, die letzte Zeile vervollständigt ihn.

**Regeln:** Die Naht muss inhaltlich Sinn ergeben (kein „gemachter" Satz — User-Feedback zu 003
v1), die letzte Zeile endet auf einem Wort, das die erste Zeile natürlich anknüpft, und die
Bild-Naht bleibt wie gehabt: S01 `zoomIn` bei Scale 1,0 + 0,8 s Loop-Back auf das S01-Pick.

## Checkliste vor G1 (Hooks)

- [ ] Hook steht ab Frame 0 — kein Lead-in, keine Begrüßung, kein Aufwärmen
- [ ] ≤ 10 Wörter, eine Idee, 2. Person oder direkter Befehl
- [ ] Gesprochener Text = Bildtext = erste Caption-Zeile
- [ ] Archetyp bewusst gewählt und von der letzten Folge verschieden
- [ ] 2–3 Hook-Varianten mit unterschiedlichem Archetyp im `content.md` notiert
- [ ] Loop-Naht verbal geprüft: letzte Zeile → erste Zeile ergibt einen sinnvollen Anschluss
- [ ] Stumm verständlich: erster Frame trägt die Behauptung ohne Ton

## Rotation für die nächsten Folgen (Vorschlag)

- 004 Geschmack: **Konträre Behauptung** ab Frame 0 („Deine Zunge schmeckt nur fünf Dinge…").
- 005: **Ergebnis zuerst** oder **Kommando** — je nach Thema.
- 006: **Mythen-Check** oder **Zahl**.
- Danach wieder frei rotieren; nie zweimal hintereinander derselbe Archetyp.
