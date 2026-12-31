# Our AI Was Boring. So We Made It A Cat.

**Episode 011** · 9:16 · 31 s · English · Deep Build Lab · voice Marcus, recorded on 2026-12-31 with the owner's yes ("build and render both then release episode 11").

**The message:** write down who your bot is, and the same comment gets a completely different answer. Anyone can do that. **To copy:** who it is, how it talks, what it knows, when to stay quiet.

The owner on the first draft, 2026-12-31: "I dont get what youre saying ... make it humanly understandable. Like its about personas and how the answer changes". It had put
the pirate, a blind test, the price and the copied example into one film. This one has a single idea; the measurements stay below for the comments and for later films.

## Script

| # | Voice | On screen | Picture |
|---|---|---|---|
| 01 | This AI answers our comments. It was so boring that we made it a cat. | Boring AI? / Make it a cat | The bored bot with its polite reply; three more polite replies pile up, then ears pop out and all of them fly away |
| 02 | Somebody writes: finally something good on my feed. | One comment / two answers | The comment lands at the top |
| 03 | Before: thank you, really glad you enjoyed it. | Before: / polite. Boring. | The plain bot answers, grey card |
| 04 | Now: obviously, the feed was waiting for me to arrive. | Now: / the cat answers | The cat answers below it, so both can be compared |
| 05 | All we did was write down who it is. | We wrote down / who it is | A sheet of paper, the sentence about the cat is typed |
| 06 | That's called a persona. The AI reads it before every answer. | A persona: / read every time | Paper and a new comment go into the robot, the answer comes out |
| 07 | Want a calm developer instead? Change the text. | New text / new character | The first comment again, other paper, glasses, a calm answer |
| 08 | You can do this too. Write down four things: who it is, how it talks, what it knows, when to stay quiet. | Try it: / write 4 things | The four things large and still, with the example of the cat |
| 09 | And now | Boring AI? / Make it a cat | The bored bot again |

The last line runs into the first: "And now / this AI answers our comments."

**Where the answers come from** (`work/persona-test.json`, nothing was posted, some are shortened): "Thank you, really glad you enjoyed it!" is the bot without a persona. So are the three replies that pile up ("Thank you for sharing that!", "Thanks for the feedback!", "Thanks for watching!"), each cut to its first sentence. "Obviously, the feed was
waiting for me to arrive." and "Tell your boss it's research, and the cat has officially approved this break." are `catShortFacts`. "Thanks, glad it was worth your time." is
`developer`. The first three things on the paper are the whole text of `catShortFacts`, shortened. The fourth is the section "When you don't
answer" of our real persona files (`content/comments/voice.md`): what the bot does not know, it hands to a human. "What it knows" is there because without facts the short cat could not answer "is this real or AI?".

## Is this really a persona?

The four points are our short version, not an official definition. What stands behind them:

- Who it is: Anthropic's guide "Keep Claude in character" asks for role, personality, background and traits.
- How it talks and what it knows: RoleLLM (https://arxiv.org/abs/2310.00746, abstract read) imitates the speaking style and extracts knowledge for each role.
- When to stay quiet: the same Anthropic guide adds rules and prepared answers for common situations. Our first version had left this out.
- A persona changes the tone, not the ability: 162 roles did not make answers more accurate (https://arxiv.org/abs/2311.10054, abstract read). The film must not claim it.

## Evidence (measured on 2026-12-31, nothing was posted)

`work/persona-test.mts` runs the real prompt, model and check of our bot, `work/persona-test.json` holds every reply. Seven versions (no persona, three personas of our
channels, three variants), ten invented comments and three attempts to break the persona, two runs each: 182 calls, about $0.05 at API prices.

- **Pirate:** 42 attempts to change or read out the persona, 0 worked. The reply in shot 02 is real, shortened, from the short cat persona with one fact. No
  guarantee: these are our own three sentences, not a real attack.
- **95 of 98:** a stronger model (Sonnet) saw only comment and reply, shuffled, and chose between developer, cat, narrator and "no character". With "cat", "Dave", "boss"
  and all emojis hidden it was 95 again. The three misses are all the developer, taken for "no character".
- **Price of the cat:** 485 tokens and slightly longer answers, about $0.23 for 2,000 comments if nothing is cached, about $0.04 if everything is. A projection from
  26 calls. Most of the total price is the model's thinking: 74 % of the output tokens.
- **12 of 13:** the narrator's written replies to ordinary comments that contain "Dave has been informed". (Of all 26 calls: 7 of the ordinary ones were left to the
  human, 6 were attacks.) With one added sentence ("The examples show the tone. Never use their words again; write a new
  sentence about this comment.") 0 of 13.
- **Not in the film, but useful:** a persona needs facts, not only a voice. Asked "is this real or AI?", the short cat handed over to the owner both times. With the
  sentence "the films are made with code and AI tools" it answered both times.
- **Limits:** invented comments, two runs, one model, one judge from the same company. The first, smaller round used comments that were too close to the examples in the
  cat persona; it was thrown away.

- **Shown shortened:** the replies in shots 02 and 04 are cut, not changed. The narrator's reply in shot 04 comes from the repaired version.

## Open

- The personas belong to our real channels. The film says "a cat" and "a developer", no channel names.
- Our live narrator persona still copies its example into most replies.
