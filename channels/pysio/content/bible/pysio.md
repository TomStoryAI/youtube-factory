# Pysio — Character Sheet (verbindlicher Look-Lock)

Pysio is a small, lovable snowman who lives in a round cottage inside a giant Christmas tree.
He is curious, cheerful, a little scatterbrained, and he talks directly to the viewer like a
friend. For a 2-year-old he is the child in the story: small, safe, funny, never mocked.

> **Name:** **Pysio** (Polish; pronounced *PIH-shoh*). Dictation/Whisper may write *Pico*,
> *Pitcher* or *Picher* — always the same snowman, always spelled **Pysio** in scripts,
> subtitles and prompts.

## Canonical visual reference (Gemini keyframes — binding)

The Gemini look-dev keyframes are the visual canon. `01-portrait-b.jpg` (uploaded to
ElevenLabs as `pysio-ref-1b.jpg`) is the **master Pysio reference**.

| Reference | Shows |
|-----------|-------|
| `work/art/lookdev/raw/01-portrait-b.jpg` / `work/references/pysio-ref-1b.jpg` | **Master:** standing, carrot nose on, waving, 4 coal buttons, coal-dot smile |
| `work/references/bedroom-03-ref.jpg` / `03-bedroom-wide.jpg` | Bedroom wide, Pysio asleep, noseless, carrot tip under pillow |
| `04-noseless-closeup.jpg` | Noseless close-up, worried brows |
| `05-ask-viewer.jpg` | Noseless, asking the viewer, mittens open |
| `06-under-autko.jpg` | Attic playroom composition — **in final frames the toy fire engine replaces the old red car**; Pysio lifting it, green dino underneath |
| `11-firetruck-outside.jpg` | **Design reference only** for the red toy fire engine (ladder, hose, blue lights, yellow bell); the outdoor scene is cut |
| `07-bathroom.jpg` | Bathroom, lifting the striped mat, duck underneath |
| `08-drawing-corner.jpg` | Drawing corner, holding the carrot drawing |
| `09-pillow-reveal.jpg` | Joyful reveal, open mouth, 4 buttons, nose still off (shows a second pillow on the bed — final frames use only one) |
| `10-stairs-peek.jpg` | On the winding stairs, hand on rail, noseless (shows bed + carrot behind him — do NOT reuse this angle in Beat 05) |
| `12-thinking-bubbles.jpg` | Toy room, thinking bubbles (juice + potty); old red car in background, 3 buttons visible |

> **Known deviations in the Gemini look-dev images — do NOT copy into final start frames.**
> The 12 keyframes are concept/style references, not consistent character sheets. Observed:
> `06-under-autko.jpg` shows only 2 coal buttons, the old red ride-on car, and the green dino in
> front of it instead of underneath; `07-bathroom.jpg` shows 3 buttons and a second yellow duck on
> the shelf; `12-thinking-bubbles.jpg` shows 3 buttons and the old red car; `09-pillow-reveal.jpg`
> shows two pillows on the bed (the story has ONE pillow, the one Pysio lifts); `03-bedroom-wide.jpg`
> shows the old red car and the carrot almost fully visible beside the pillow; `01-portrait-b.jpg`
> draws the resting smile with 7 coal marks (6 clear dots plus one fused with the left dimple;
> the lock is 6 dots); open-mouth images (`04`, `06`, `07`) omit the corner coal dots. **Binding for every final frame:** 4 coal buttons (2+2), 6-dot
> coal mouth (outer dots stay visible when the mouth opens), one pillow, no car in the bedroom,
> no car in the playroom (toy fire engine instead), no second duck, nose off in Beats 02–10 and
> on again in Beat 11. `lookdev/_pysio.txt` has been corrected accordingly.

## Design details (locked)

- **Body:** three white snowballs, the head the largest (about 40 % of his height); total height
  about three heads. Soft, slightly irregular hand-drawn circles — never perfect geometry.
  Snow light `#F7F3EA`, snow shadow `#A9C4D8` as soft blue shapes.
- **Eyes:** big white ovals with black pupils and a tiny white highlight; thin curved ink
  eyebrows above them that move a lot (raised = curious, tilted = worried, flat = thinking).
- **Cheeks:** round rosy patches (`#F2A39A`).
- **Nose (the carrot):** long, slightly curved orange carrot (`#F08A24`) with three small ink
  ridges; detached carrots show the green leafy tuft at the thick end. On the face the thick
  end sits in the middle of the face and the tip points slightly up toward Pysio's left
  (viewer's right). **Without the nose the face is completely smooth white snow** — no dent,
  no scar, no shadow, no carrot stub. This is the running gag.
- **Mouth:** the mouth is made of **coal dots** (`#2B2118`). Resting smile = a curved row of
  **6 round coal dots** with a tiny curved ink dimple stroke at each end — never a continuous
  drawn lip line. When the mouth opens (talking, yawn, "Oh", laugh), a dark mouth shape opens
  inside the smile and the outer coal dots stay visible at the corners. Rosy cheeks sit just
  outside the mouth corners.
- **Scarf:** red-orange knitted scarf with check/plaid stripes (`#D6412E`) and fringe; wraps
  around the neck with one end hanging down the front (viewer's left), gentle swing when he
  waddles.
- **Hat:** dark green knitted bobble hat (`#2F5D3A`) with a folded ribbed brim and pom-pom.
  **Never** a helmet, never wings — nothing that echoes Asterix's helmet.
- **Arms and mittens:** short snow arms ending in red mittens with ribbed cuffs and visible
  thumbs; used for pointing, touching his face, cupping his mouth when he calls, waving,
  holding the carrot.
- **Buttons:** **four coal buttons** — two on the middle snowball, two on the lower snowball
  (as in `01-portrait-b` and `09-pillow-reveal`). Never other counts on final start frames.
- **Feet:** two small snow-stub feet; he walks with a waddling bounce, not gliding.

## Ink and colour rules

- Outline: warm sepia-black ink `#2B2118`, varying weight (heavier on the silhouette's shadow
  side), round line caps.
- Fills: snow light `#F7F3EA`, snow shadow `#A9C4D8`; flat warm gouache look, no glossy 3D
  shading, no digital gloss.
- One simple soft blue ground shadow underneath; no cast shadows on the body.

## Movement and continuity rules (video generation)

1. **Hands never appear out of nowhere.** Every action with hand contact starts with the
   mitten visibly gripping the object, then the object moves with the hand.
2. **Blanket rule (Beat 03):** Pysio's right mitten grips the top edge of the cream blanket and
   pulls it down/aside in one slow visible motion; the blanket follows the hand. No sliding by
   itself, no hands popping into frame.
3. **Pysio stays identical in every clip:** same hat, scarf, mittens, three snowballs, four
   coal buttons, coal-dot mouth, rosy cheeks. No extra accessories, no shoes, no carrot nose
   during the search and reveal (Beats 02–10; in Beat 10 he finds the carrot, nose still off;
   in Beat 11 it goes back on his face).
4. **Slow and calm:** one continuous action per clip, soft camera moves, no fast cuts, no
   flashing, no scary faces.
5. **No text/lettering/logos** inside generated images; title and subtitles are added in
   post-production.
6. **Lip sync:** Pysio only moves his mouth on PYSIO lines; NARRATOR lines never move his
   mouth (he listens, looks at us, reacts).

## Acting beats (prompt vocabulary)

`sleep` (breathing bob) · `wake` (eyes open, double blink) · `yawnStretch` (big yawn, arms up)
· `pullBlanket` (hand grips and pulls the blanket) · `sitUp` · `touchFaceSlow` (pat cheeks,
then the empty nose spot, then faster) · `gasp` (eyes wide, brows up, round "Oh") ·
`askViewer` (close-up, mittens spread, head tilted) · `callOut` (cup mittens, the refrain) ·
`lookUnder` (kneel, lift, peek) · `think` (chin taps, eyes up) · `walk` (waddle) ·
`climbStairs` · `shrug` · `sadSink` · `hop` · `liftPillow` · `revealJoy` (wide eyes, open
laugh, arms up) · `carrotBoop` (stick the nose back on, wiggle it) · `wave` · `happyBounce`.

## Props that belong to Pysio

| Prop | Look |
|------|------|
| The carrot | Long orange carrot with green tops; on the face, under the pillow, in the mitten |
| The pillow | Huge fluffy cream/white pillow on the wooden bed |
| The fire engine | Red toy fire engine (vintage look: ladder, coiled hose, four chunky wheels, two blue roof lights, round yellow bell on the side) — lives in the **attic playroom**; Pysio can lift one side of it |
| The dinosaur | Green toy dinosaur with big friendly eyes; blinks once under the toy fire engine |
| The rubber duck | Yellow rubber duck on the bathroom floor under the striped bath mat |
| Pencil cup & drawing | Cup of coloured pencils, crayons, a child's wax-crayon drawing of a carrot |

## Voice

Pysio speaks in Polish and German (English deferred for v1) with a bright, curious, playful
child-like voice. Key lines are short and musical; his refrain „Marchewko, gdzie jesteś?" /
„Karotte, wo bist du?" is said with the same rhythm every time.

## Episode 001 story corrections (2026-12-18)

- House: **EG = hallway + bathroom (west) + kitchen (east), 1st floor = bedroom, attic (top floor) = playroom**.
- Playroom prop: **toy fire engine, not the bobby car**; Pysio lifts it, the green dino is underneath.
- **Pysio never goes outside**; the tree exterior appears only in the intro (zoom in) and the
  outro (zoom out). No yard, no outdoor fire engine, no siren.
- Beat 04: Pysio realises the carrot could be **upstairs in his playroom** and goes there first.
- Beat 05: he climbs **up** to the playroom; camera angle never shows the bed/pillow or carrot.
- Beat 08: after the duck he gets the idea **„Moment... Karotten sind normalerweise im Kühlschrank!“**
  and hurries next door into the **kitchen (EG east)**.
- Beat 09: in the kitchen he opens the **fridge** (red handle, visible mitten grip) — milk, butter,
  cheese, jam, berries, **no carrots** — and says „Im Kühlschrank? Auch nicht!“. No Gemini kitchen
  reference exists yet; the start frame must be created.
- Beat 10: back in the bedroom he says „Die muss hier sein... die muss doch hier sein! Wo ist
  meine Karotte?" before lifting the pillow and finding the carrot — just as in the sleeping scene.
- Motivation bridges (V4): Beat 07 „Aha! Łazienka! Wczoraj tam byłem... Może marchewka została w
  łazience?“ / „Aha! Das Badezimmer! Da war ich gestern... Vielleicht ist meine Karotte dort geblieben?“;
  Beat 09 end „Czekaj... gdzie jeszcze nie szukałem? W moim łóżku!“ / „Moment... wo habe ich noch nicht
  gesucht? In meinem Bett!“.
- Beat 11: carrot boop + goodbye. Beat 12: exterior slow zoom-out.

## Rules for image and video prompts

- Always describe Pysio with the character block in `lookdev/_pysio.txt` (or the German
  translation) and refer to the master reference image. When he is missing his nose, say it
  explicitly: *„PYSIO HAT KEINE KAROTTENNASE — an der Stelle der Nase nur glatter weißer
  Schnee."*
- Keep the pose, framing and background different per beat; Pysio stays the same.
- Every clip starts from a **freigegebenes Startbild**; first frames are built from the room
  and Pysio references and must preserve room, furniture, palette and Pysio's look.
- Room layout, doors, windows and fixed furniture follow `content/bible/tree-house.md`.
- Look-dev keyframes show Pysio; final video clips follow the same style and palette.
