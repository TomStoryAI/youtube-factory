# Warum sich nach dem Drehen die Welt weiterdreht — Shot Sheet

| Shot | Beat | Source | Scene / Capture | Hint (s) | SFX |
|---|---|---|---|---|---|
| 01 | Hook: Dreh dich zehnmal | scene | walter | 3.4 | spin-whoosh, stop-thump |
| 02 | Drei Bogengänge | scene | walter | 4.6 | water-slosh |
| 03 | Flüssigkeit bleibt träge | scene | walter | 4.8 | bubble-drift |
| 04 | Härchen melden Drehung | scene | walter | 3.8 | plink-signal |
| 05 | Stopp: Flüssigkeit dreht weiter | scene | walter | 5 | spin-whoosh, slosh-stop |
| 06 | Gehirn glaubt dem Ohr | scene | walter | 5.4 | pop-question |
| 07 | Augen zucken | scene | walter | 4.8 | eye-snap |
| 08 | Gedächtnis der Drehung | scene | walter | 6.4 | clock-tick |
| 09 | Trick & Arzt | scene | walter | 5.6 | ding |
| 10 | Loop: Also dreh dich zehnmal | scene | walter | 3 | spin-whoosh |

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
    "act": "spinHook",
    "lines": [
      "Dreh dich zehnmal.",
      "Die Welt dreht sich weiter."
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
    "act": "canals",
    "lines": [
      "Drei Bogengänge,",
      "voller Flüssigkeit"
    ],
    "highlightIndex": 1,
    "labels": [
      "Bogengänge",
      "Flüssigkeit"
    ]
  }
}
```

### 03 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "fluidLag",
    "lines": [
      "Flüssigkeit bleibt",
      "träge zurück"
    ],
    "highlightIndex": 1,
    "labels": [
      "Flüssigkeit",
      "Härchen"
    ]
  }
}
```

### 04 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "hairSignal",
    "lines": [
      "Härchen melden:",
      "Drehung!"
    ],
    "highlightIndex": 1,
    "labels": [
      "Härchen",
      "Signal"
    ]
  }
}
```

### 05 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "stillSpinning",
    "lines": [
      "Stopp! Die Flüssigkeit",
      "dreht weiter"
    ],
    "highlightIndex": 1,
    "labels": [
      "Körper: steht",
      "Flüssigkeit: dreht"
    ]
  }
}
```

### 06 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "brainBelieves",
    "lines": [
      "Ohr sagt: dreht sich.",
      "Gehirn glaubt dem Ohr."
    ],
    "highlightIndex": 1,
    "labels": [
      "Ohr: dreht sich",
      "Auge: steht"
    ]
  }
}
```

### 07 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "eyeJerk",
    "lines": [
      "Augen zucken,",
      "um die Welt zu halten"
    ],
    "highlightIndex": 1,
    "labels": [
      "langsam",
      "schnell"
    ]
  }
}
```

### 08 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "settleDial",
    "lines": [
      "Flüssigkeit ruht.",
      "Gehirn dreht weiter."
    ],
    "highlightIndex": 1,
    "source": "Choi, 2026 · Maruta, 2024",
    "labels": [
      "4–6 s",
      "10–20 s"
    ]
  }
}
```

### 09 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "fixPoint",
    "lines": [
      "Trick: Hinsetzen,",
      "Punkt fixieren"
    ],
    "highlightIndex": 1,
    "note": "Anhaltender Schwindel? Zum Arzt.",
    "labels": [
      "Punkt fixieren",
      "hinsetzen"
    ]
  }
}
```

### 10 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "spinHook",
    "lines": [
      "Also:",
      "Dreh dich zehnmal."
    ],
    "highlightIndex": 1,
    "payoff": true
  }
}
```

