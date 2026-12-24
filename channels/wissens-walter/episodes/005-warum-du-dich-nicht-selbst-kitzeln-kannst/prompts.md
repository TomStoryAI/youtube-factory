# Warum du dich nicht selbst kitzeln kannst — Shot Sheet

| Shot | Beat | Source | Scene / Capture | Hint (s) | SFX |
|---|---|---|---|---|---|
| 01 | Hook (ab Frame 0): Feder an eigener Handfläche | scene | walter | 3.6 | feather-swoosh, ding |
| 02 | Alltag: fremde Feder vs. eigene Feder | scene | walter | 4.3 | tickle-giggle, cricket-chirp |
| 03 | Der Grund: Kopie des Befehls ins Kleinhirn | scene | walter | 5.5 | whoosh-paper |
| 04 | Kleinhirn sagt Zeitpunkt und Ort voraus | scene | walter | 5.4 | clock-tick |
| 05 | Signal wird gedämpft: Lautstärkeregler | scene | walter | 5.7 | balloon-deflate |
| 06 | Hirn-Studie 1998: Tastzentrum leiser | scene | walter | 4.4 | pencil-tick |
| 07 | Kleinhirn-Kabel zum Tastzentrum | scene | walter | 4.7 | rubber-band-pluck |
| 08 | 200 ms Verzögerung: es kitzelt wieder | scene | walter | 5 | echo-boop |
| 09 | Leichtes Streicheln ja, Lach-Kitzeln nein | scene | walter | 5.1 | toy-squeak, giggle-burst |
| 10 | Payoff & Loop-Frame (= S01-Framing): Feder an eigener Handfläche | scene | walter | 4.3 | feather-swoosh, ding |

## Capture checklist (G2)

- [ ] Save every capture as `work/shots/picked/<id>.png` (e.g. picked/03.png), 1080×1920 or cropped to fit
- [ ] Redact secrets, tokens, API keys, private paths/names/e-mails and Chrome profiles before picking
- [ ] No DeepSeek/Claude logo, no browser chrome with personal data
- [ ] Note the screenshot source and redaction confirmation in `work/captures-notes.md`

## Scene props (JSON)

### 01 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "tickle",
    "lines": [
      "Kitzel dich selbst.",
      "Es kitzelt nicht."
    ],
    "highlightIndex": 1
  }
}
```

### 02 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "tickleCompare",
    "lines": [
      "Fremde Finger kitzeln sofort.",
      "Eigene Hand: fast nichts."
    ],
    "highlightIndex": 1,
    "items": [
      {
        "label": "Fremde Finger",
        "value": "sofort",
        "amount": 100
      },
      {
        "label": "Eigene Hand",
        "value": "fast nichts",
        "amount": 12
      }
    ]
  }
}
```

### 03 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "brainCopy",
    "lines": [
      "Der Grund:",
      "Kopie ins Kleinhirn"
    ],
    "highlightIndex": 1,
    "command": "Bewegung",
    "copy": "Kopie",
    "target": "Kleinhirn"
  }
}
```

### 04 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "cerebellumDesk",
    "lines": [
      "Das Kleinhirn",
      "rechnet voraus"
    ],
    "highlightIndex": 1,
    "when": "wann?",
    "where": "wo?",
    "prediction": "Vorhersage"
  }
}
```

### 05 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "volumeKnob",
    "lines": [
      "Signal gedämpft:",
      "Das bin ich."
    ],
    "highlightIndex": 1,
    "from": 85,
    "to": 20,
    "knowLabel": "Das bin ich"
  }
}
```

### 06 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "studyScans",
    "lines": [
      "Studie 1998:",
      "Tastzentrum leiser"
    ],
    "highlightIndex": 1,
    "source": "Blakemore, Wolpert & Frith, 1998",
    "items": [
      {
        "label": "Fremde Feder",
        "value": "laut",
        "amount": 100
      },
      {
        "label": "Eigene Hand",
        "value": "leise",
        "amount": 22
      }
    ],
    "year": "1998"
  }
}
```

### 07 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "cableLink",
    "lines": [
      "Starke Verbindung,",
      "weniger Kitzel"
    ],
    "highlightIndex": 1,
    "strength": 85,
    "touch": "Tastzentrum"
  }
}
```

### 08 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "delayArc",
    "lines": [
      "Nur 200 ms:",
      "schon kitzliger"
    ],
    "highlightIndex": 1,
    "items": [
      {
        "label": "sofort",
        "value": "kaum Kitzel",
        "amount": 15
      },
      {
        "label": "200 ms später",
        "value": "kitzliger",
        "amount": 100
      }
    ],
    "delayMs": 200
  }
}
```

### 09 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "gentleStroke",
    "lines": [
      "Streicheln: ein bisschen.",
      "Lach-Kitzeln: nein."
    ],
    "highlightIndex": 1,
    "items": [
      {
        "label": "Streicheln",
        "value": "ein bisschen",
        "amount": 22
      },
      {
        "label": "Lach-Kitzeln",
        "value": "nein",
        "amount": 0
      }
    ]
  }
}
```

### 10 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "tickle",
    "lines": [
      "Dein Gehirn ist schneller.",
      "Kitzel jemand anderen."
    ],
    "highlightIndex": 1,
    "payoff": true
  }
}
```

