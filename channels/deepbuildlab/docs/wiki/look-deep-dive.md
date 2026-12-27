---
type: Look Bible
title: Deep Build Lab — Look Bible (Deep Dive)
description: Animierte Unterwasser-Szenen mit Taucher-Figur; ersetzt Pine & Paper. Szenenarten, Belegregeln und was wo im Code liegt.
tags: [deepbuildlab, look, animation, figur]
sources:
  - id: look-bible
    resource: repo:channels/deepbuildlab/content/bible/look.md
  - id: feedback
    resource: chat:2026-12-23
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-23T18:50:26Z"
status: draft
---

# Deep Build Lab — Look Bible (Deep Dive)

- **Warum neu:** Der Mensch wollte „moderne Animation“ und „mehr als Walter, damit sich da auch
  mal was bewegt“. Die Textkarten von Pine & Paper und die alte Folge 001 sind verworfen.
- **Figur:** ein kleiner Tiefseetaucher, einmal als SVG gebaut (`Diver.tsx`), über Props posiert.
- **Szenen:** `kind: "story"` mit den Akten `dial`, `game`, `race`, `bars`, `route`, `swarm`,
  `command`, seit Folge 002 auch `balance`, `coins` (`CompareActs.tsx`), `blueprint`,
  `gates` (`BuildActs.tsx`) und `logbook`, `repo` (`HistoryActs.tsx`). Neue Akte außerdem in
  `packages/pipeline/episodes/scenes.ts` eintragen.
- **Weicher Film mit GSAP (Folge 005, 2026-12-27):** Karten fließen als Kästen in CSS 3D ineinander und wechseln
  zwischen flach und räumlich. Farben, Schrift und Taucher bleiben, kein Leuchten, keine Bewegungsunschärfe. Der Taucher
  trägt die Nachrichten. Vorlage: `tools/gsap/e005.tsx`.
- **Alter und neuer Look im Vergleich (Folge 005):** 10 harte Schnitte gegen 0, dafür 98 wiederverwendbare Zeilen gegen
  798 Zeilen für einen Film. Kosten, Technik und Fallen: `episodes/006-same-script-same-voice-new-look/style-change.md`.
- **Remotion-Szenen in GSAP:** Ganze Akte laufen live in einem GSAP-Film mit, nicht nur der Taucher (`tools/gsap/e006.tsx`).
  Bausteine für neue Filme: `tools/gsap/kit.tsx`.
- **Kontaktbogen:** `npm run episode:contact -- <id>` rendert eine kleine Vorschau; jede Karte
  spielt ihre Szene ab. Standbilder reichen nicht, um Animation zu beurteilen.
- **Nur Bekanntes zeigen:** Zuschauer kennen weder unsere anderen Kanäle noch verworfene Entwürfe.
  Jede Szene muss ohne Vorwissen verständlich sein (Mensch, 2026-12-23).
- **Belege:** Balken und Tauchtiefen werden aus Messwerten berechnet. Das Label oben nennt die
  Quelle.
- Vollständige Fassung: `channels/deepbuildlab/content/bible/look.md`.
