# Erfolgs-Messplan — Predigt 007 „Jona und das Cardio"

Vorab festgelegt am 2026-12-19, **bevor** die Predigt veröffentlicht ist.
Kein Ziel ist nachträglich verhandelbar: Nach 72 h wird gemessen und
`PASS`/`FAIL` pro Zeile berichtet — mit den echten Zahlen.

## Baseline (collectDashboard, 2026-12-19 12:20 UTC)

| Predigt | YT Views | YT Likes | IG Views | IG Shares | TT Views | TT Likes | TT Like-% |
|---|---:|---:|---:|---:|---:|---:|---:|
| 001 Arche (Best Case) | 181 | 7 | 1058 | 33 | 245 | 15 | 6,1 % |
| 002 Kreatin | 55 | 4 | 199 | 2 | 237 | 18 | 7,6 % |
| 003 Kraftakte | 60 | 4 | 205 | 10 | 231 | 14 | 6,1 % |
| 004 Spritze | 15 | 2 | 131 | 0 | 254 | 6 | 2,4 % |
| 005 Stirn | 12 | 1 | 124 | 0 | 256 | 9 | 3,5 % |

Follower: YouTube 9 · Instagram 4 · TikTok 5.

## Ziele (72 h nach Veröffentlichung, alle drei Plattformen)

| Plattform | Metrik | Ziel | Warum dieser Wert |
|---|---|---|---|
| TikTok | Views | > 400 | Bricht den Seed-Pool (alle fünf bisherigen: 231–256). |
| TikTok | Like-Rate | ≥ 6,0 % | Zurück auf dem Niveau von 001–003 (6,1–7,6 %); 004/005 fielen auf 2,4/3,5 %. |
| Instagram | Views | ≥ 260 | 2× die letzten beiden (124–131) und über 002/003 (199–205). |
| Instagram | Shares | ≥ 10 | 003-Niveau (10); 004/005 hatten 0, 001 hatte 33. Shares sind der Verteilungshebel. |
| YouTube | Views | ≥ 100 | Schlägt 002–005 (12–60) deutlich und liegt näher an 001 (181). |
| YouTube | Likes | ≥ 5 | Like-Rate ≥ 5 % bei ≥ 100 Views; 004/005 hatten 1–2 Likes. |
| Qualitativ | Kommentare | ≥ 1 organischer Kommentar | Kein Reply unsererseits; Bezug auf Cardio/Beine oder Vorschlag für Predigt 008. |

„Erfolg" heißt: **alle sechs Plattform-Ziele erreicht** (TikTok Views +
Like-Rate, Instagram Views + Shares, YouTube Views + Likes). Das qualitative
Ziel (organischer Kommentar) wird zusätzlich von Hand geprüft und berichtet,
ist aber kein Automatik-Kriterium. Alle Einzelwerte werden unabhängig vom
Gesamturteil vollständig berichtet.

## Prüfbefehl

Voraussetzung: `episodes/007-jona-und-das-cardio/work/success.json` (Ziele) und
die veröffentlichten Videos (Titel/Caption enthalten „Predigt 007" bzw. „Jona",
TikTok-History kennt `episodeId: "007"`). Nach 72 h im Repo-Root:

```bash
npm run episode:success -- 007
```

Das Skript holt frische Zahlen über `collectDashboard()`, vergleicht jedes Ziel
und gibt pro Zeile `PASS`/`FAIL` aus; Exit-Code 0 = alle Ziele erreicht,
1 = Ziel verfehlt, 2 = noch nicht veröffentlicht. Die Kernlogik ist in
`src/stats/success.ts` gekapselt und mit `src/stats/success.test.ts` getestet.
Dann die Werte gegen die Tabelle oben eintragen und die Ursachenregel unten
anwenden.

## Ursachenregel, falls ein Ziel verfehlt wird

| Beobachtung | Wahrscheinliche Ursache | Nächster Hebel |
|---|---|---|
| TikTok bleibt bei ~250 Views | Retention/Hook — Seed-Pool verlässt das Video nicht | Hook-Zeile und erste 1–2 s ändern (nicht Länge, nicht Thema) |
| Instagram 0–2 Shares | Pointe nicht teilbar oder nicht sofort verständlich | Payoff-Satz schärfen, Caption erste Zeile = Hook |
| YouTube < 100 Views | Packaging/Suche — Titel/Beschreibung/Cover | Titel mit „Jona/Wal/Cardio/Bibelparodie", Cover-Frame prüfen |
| TikTok > 400, IG/YT schwach | Format funktioniert, Packaging pro Plattform nicht | Caption/Titel pro Plattform anpassen, Format behalten |

## Was bereits verifiziert ist (Produktionsstand, 2026-12-19)

- `npm run episode:check -- 007` → `plan ok: 007 (15 shots)`; `prompts.md` mit
  dem Plan synchronisiert.
- `npm run contact -- 007` → `Wrote episodes/007-jona-und-das-cardio/work/shots/contact.html:
  15 shots, 15 options.` Geprüft: 15 `<section>`, 15 `<img>`, 0 fehlende Dateien.
- Alle 15 Rohbilder unter `work/shots/raw/` (1512×2688) vorhanden und visuell
  geprüft (Identität Jona, Szene, kein Text im Bild); 15 wurde mit stärker
  betonten Beinen neu generiert, die erste Fassung liegt in
  `work/shots/raw/rejected/15a-v1.png`.
- Charakter-Referenzen: `content/bible/jona/01-front.png` und
  `02-double-biceps.png` (2 Referenzen, Regel für kurze Geschichten).
- `src/stats/success.test.ts` (5 Tests) und `src/contact/build.test.ts` (4
  Tests) grün; `npm run promo:wiki-check` ok.
- `npm run episode:success -- 007` läuft und meldet vor der Veröffentlichung
  korrekt Exit-Code 2 („noch nicht … veröffentlicht — kein Urteil").
- **Stand G4 (2026-12-19, 15:25 UTC):** Alle 15 Bilder gepickt
  (`work/shots/picked/01.png`–`15.png`), 7 frische CC0-Sounds eingebaut
  (`wheel-squeak`, `whale-moan`, `gulp`, `belly-gurgle`, `crickets`, `splash`,
  `run-wet`), Voice 1 Take (`eleven_v4`, 40,88 s roh → `vo.mp3` 40,84 s),
  Captions 80 Wörter / 40 Seiten, `final.mp4` 44,0 s, `npm run qa -- 007` →
  `QA ok`.
- **Nicht** veröffentlicht: G4-Review von `final.mp4` und Upload (G5) warten
  auf den Menschen. Die Erfolgsziele lassen sich daher erst nach der
  Veröffentlichung mit echten Zahlen prüfen.
