# Pysio — Weihnachtsbaum-Abenteuer

2D-Cartoon-Serie für ein YouTube-Kinderkanal. Aktuelle Produktion: **Episode 001 — Gdzie jest moja
marchewka? / Wo ist meine Karotte?** (Polnisch + Deutsch, mit Untertiteln).

Produziert wird über **ElevenLabs** (Seedance 2.5 Video-Generierung; Stimmen/Untertitel später).
Alte Remotion-/Puppet-/South-Park-Experimente sind archiviert unter
`<repo>\archive\pysio-2026-12-18\` und werden nicht weitergeführt.

Geteiltes Wissen über alle Kanäle (Hooks, Release, Plattformen, Context-Sparen) liegt im
Wiki auf Repo-Ebene: [`../../wiki/index.md`](../../wiki/index.md); das Kanal-Wiki unter
[`docs/wiki/index.md`](docs/wiki/index.md).

## Aktueller Stand (2026-12-18, V4 mit Küche + Logik-Brücken)

- **Freigabe ausstehend:** komplettes Storyboard + Skript in
  [`episodes/001-gdzie-jest-moja-marchewka/storyboard.html`](episodes/001-gdzie-jest-moja-marchewka/storyboard.html)
  (Story, Weihnachtsbaum-Haus mit 3 Etagen + Grundrissen, Pysio-Look-Lock, 12 Beats, 3:53, exaktes
  PL/DE-Skript mit Zeitfenstern).
- **Logik-Brücken V4:** Im Bad sagt Pysio: „Aha! Łazienka! Wczoraj tam byłem... Może marchewka została w
  łazience?“ / „Aha! Das Badezimmer! Da war ich gestern... Vielleicht ist meine Karotte dort geblieben?“;
  am Ende der Küche: „Czekaj... gdzie jeszcze nie szukałem? W moim łóżku!“ / „Moment... wo habe ich noch
  nicht gesucht? In meinem Bett!“ — damit sind alle Zimmerwechsel motiviert.
- **Korrekturen V2:** EG = Diele + Bad · **1. OG = Schlafzimmer** · **Dachgeschoss = Spielzimmer** ·
  im Spielzimmer ein **rotes Spielzeug-Feuerwehrauto** statt Bobbycar (Dino darunter) · **kein Hof,
  kein Außen-Feuerwehrauto, Pysio geht nie raus** (Baum nur Intro-Reinzoom + Schluss-Rauszoom) ·
  Beat 04 mit Idee „oben im Spielzimmer“ · Beat 05 Treppe hinauf ohne sichtbare Karotte · neues Ende
  ab Szene 9 (zurück im Schlafzimmer, „Die muss hier sein…“, Kissen hoch, Karotte finden).
- **Neu in V3:** **Küchen-Beat (Beat 09)** zwischen Bad und Schlafzimmer — im Bad denkt Pysio:
  „Karotten sind normalerweise im Kühlschrank!“, geht in die **Küche (EG Ost)**, öffnet den
  Kühlschrank (Milch, Butter, Käse, Marmelade, Beeren — keine Karotten) und sagt „Im Kühlschrank?
  Auch nicht!“. Die Küche hat noch kein Gemini-Referenzbild (Startframe neu erstellen).
- **Noch keine ElevenLabs-Generierung, kein Geld ausgegeben.**
- Nächster Schritt nach Freigabe: Stimmen-Timing (PL/DE) → Startframes → erster Testclip Beat 03 →
  restliche Clips → Untertitel → Schnitt.

## Ordner

```
content/bible/
  pysio.md            Figuren-Lock (Gemini-Referenzen, 4 Knöpfe, Kohlepunkt-Mund, Hand-/Decken-Regeln)
  look.md             Stil-Bibel
  tree-house.md       Verbindlicher Bauplan des Weihnachtsbaum-Hauses (3 Etagen, Zimmer, Fenster, Türen)
content/voice.md      Stimmen-Besetzung (noch offen)
docs/wiki/production-pipeline.md   Entscheidungslog
docs/wiki/instruction-pysio-1080p-sprite-kit.md   Arbeitsanweisung für eine neue Session: Pysio-Keyframes/1080p-Sprite-Kit (Alternative zur Seedance-Pipeline)
episodes/001-gdzie-jest-moja-marchewka/
  storyboard.html     Story + Baumhaus-Plan + Storyboard + exaktes Skript (Freigabe-Vorlage V4)
  review-elevenlabs.md   Kritisches Review vor der ElevenLabs-Produktion (NO-GO, Blocker, Kosten, nächste Schritte)
  script.md           Produktionsskript V6 (3:53, 12 Beats, PL/DE, EN als Reserve)
  spoken.pl.md / spoken.de.md / spoken.en.md   Kanonische Sprechtexte (V4)
  work/art/lookdev/raw/   12 Gemini-Keyframes (Referenzbilder — nicht löschen!)
  work/art/lookdev/prompts/  Prompt-Herkunft der Keyframes
  work/references/    ElevenLabs-Referenzen (pysio-ref-1b, bedroom-03-ref, sheets)
  work/prototypes/    Bisherige ElevenLabs-Videos (Seedance 2.5, Kling 4.0)
```

## Hinweis zum Namen

Der Schneemann heißt **Pysio**. Whisper/Diktat schreibt manchmal *Pico*, *Pitcher* oder *Picher* —
gemeint ist immer Pysio.
