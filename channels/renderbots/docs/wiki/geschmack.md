---
type: Workflow Rule
title: "Was der Mensch an unseren Filmen mag und hasst"
description: "Zuerst lesen, bevor eine neue Folge erfunden wird: seine Urteile über Idee, Bild und Ton, mit Beleg, und wie eine Folge ohne Umwege fertig wird."
tags: [renderbots, geschmack, ton, idee, ablauf]
sources:
  - id: urteile
    resource: repo:channels/renderbots/content/taste.json
  - id: aufnahmen
    resource: repo:channels/renderbots/tools/kit/real.mjs
  - id: gerechnet
    resource: repo:channels/renderbots/tools/kit/voices.mjs
  - id: ablauf
    resource: repo:.claude/skills/viral-film/SKILL.md
generated:
  by: claude-code/claude-opus-5-6
  at: "2027-01-01T09:39:44Z"
status: draft
---

# Was der Mensch an unseren Filmen mag und hasst

Seine Worte stehen in `content/taste.json`. Sein Geschmack ist kein Beweis für Aufrufe, aber kein Film geht gegen ihn hinaus.

## Idee

- **Die Katze ist der Film.** Das Feuerwerk (027) hasst er: „There isnt enough cat or anything in there“. Am Tag der Veröffentlichung gestrichen.
- **Mag er:** eine Riesenkatze (032), Dominosteine (018), das unbewegte Gesicht vor Monstern (037), die Katze als Boss durch die Zeiten (031), Suchen gegen die Uhr (038).
- **Nicht noch einmal:** Die Katze stößt, tippt oder zieht etwas an, und es wächst. „we keep doing the same thing over and over again“.
- **Hamster und Kuh** als wiederkehrende Helfer am Rand. Als Hauptfigur hat der Hamster zweimal verloren.
- **Ein eigener Witz**, kein kopierter. Etwas Lustiges, damit die Leute bleiben.

## Bild

- Dieselbe Katze in jeder Einstellung, aus unserem Modell. Kein Videomodell für sie.
- **Auch am eigenen Körper:** In 042 verschwand die Pfote beim Landen im Ohr, „das is schlecht“. Arme und Pfoten deshalb gegen Ohren und Kopf messen, nicht nur gegen Dinge.
- **Glieder behalten ihre natürliche Länge:** Der Arm zur Freiheitsstatue war „WEIRDLY LONG“. Wer etwas weit weg erreichen will, lehnt sich hin; gestreckt wird nichts.
- **Etwas Berühmtes darf umfallen** (042: die Freiheitsstatue), als einzelner Höhepunkt mit Grund, nicht als Kettenreaktion.
- Kein Körper sieht gequetscht aus, keine Pfote steckt in einem Ding. Jede Berührung aus der Nähe ansehen und messen.
- Das erste Bild zeigt Einsatz und Bewegung. Nie unter 20 Sekunden.
- **Anfang groß und eindeutig:** In 037 wählte er unter drei Clips das T-Rex-Maul direkt hinter dem unbewegten Gesicht. Genau von oben sah man nur Köpfe und Rücken.

## Ton

- **Ruhig und verträumt gewinnt:** die sanfte Harfe (031, Fassung `dream`) und die ruhige Uhr mit weichem Holz (038, 037 `calm`). Von vier Fassungen nahm er bei 031 die Harfe, nicht die Dominosteine.
- **Abgelehnt:** echte Brüller vorn mit Orchester (037), Posaune als Muhen, Grunzen, Getrappel (038), hohe reine Sinustöne („shrill“, 031). „Teuer und echt“ ist nicht dasselbe wie schön.
- **Die Musik lässt sich nicht stören.** In 037 läuft das Wiegenlied weiter, während hinten leise gebrüllt wird. Nur die Pointe hält es an.
- **Nichts springt heraus:** Keine Auflösung ist lauter als die Uhr davor. Lautstärke in Stücken von 0,2 s messen.
- **Was groß zu sehen ist, ist auch zu hören.** Beim Abheben in 037 fehlte ihm ein Ton; jetzt Feder und Luft.
- Schnurren nur aus der echten Aufnahme (`tools/fork/purr.mjs`).

## Ablauf, der Runden spart

1. Idee und Rat, dann Modell mit Test, dann Bögen von Standbildern ansehen.
2. `make.mjs preview`: der ganze Film in 1080p, rund fünf Minuten.
3. **Ton gleich in zwei bis vier Fassungen** (`compose(…, style)`), alle auf demselben Bild schicken und ihn wählen lassen. Beim Anfang genauso: drei Clips von drei Sekunden.
4. Erst nach seinem Ja 4K, dann sein Wort mit `npm run senses` eintragen und veröffentlichen.
5. Den Ton gibt es ohne neues Bild: `make.mjs preview sound` oder `make.mjs sound`. Ändert sich nur ein Stück Bild, dessen `p….h264` (je 2 s in 4K) weglegen und `make.mjs resume`.
