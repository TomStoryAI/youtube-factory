# One Comment. Four Programs.

**Episode 014** · 9:16 · 35.8 s · English · Deep Build Lab · script of 2026-12-31, approved by the owner on 2026-12-31. Voice: Marcus (eleven_v4), recorded 2026-12-31. Goes out 2027-01-01, 18:00.

## Script

| # | Voice | On screen | Picture |
|---|---|---|---|
| 01 | One comment. And the AI plans four programs to answer it. | 1 comment. / 4 programs. | A diver holds one small comment. Four machines crash down on him, one after the other, and the happy robot lands on top |
| 02 | All we wanted was a little help with the comments on our videos. | All we wanted: / a little help | A diver with one comment in the hand |
| 03 | It added a database. And a timer. | Plus a database / and a timer | Database and Timer join the pile |
| 04 | We asked: should we put it all in Docker? It said yes. | Docker too? / "Yes." | A container closes around everything. The robot is happy |
| 05 | It didn't say: that's a lot for one comment. | It didn't say: / that's too much | The comment, tiny, next to the pile |
| 06 | So we asked two other questions. What do we already have? And what is the easiest version that is still safe? | Two questions / changed it all | The diver says "Wait.", then the two questions, one after the other |
| 07 | The big plan was gone. We already had a page with a Send button. We repaired that, the same evening. | We had a page. / We repaired it | The pile sinks. One small page with a Send button stays, a wrench turns |
| 08 | Developers call it YAGNI: you aren't gonna need it. | YAGNI: you aren't / gonna need it | The four letters, each with its word |
| 09 | Copy these two questions. Ask them before the AI builds. | Ask this before / the AI builds | The two questions, still, for a screenshot |
| 10 | Or you get | - | The diver with his comment again, just before the first one lands |

The last line runs into the first.

**The opening** was rebuilt on 2027-01-01: something happens in the first second that works without sound and without English; the headline follows it.

**The message:** an AI answers the question you ask. Ask for a system and you get one, even if you need a page.

**The concept: YAGNI**, "you aren't gonna need it", from Extreme Programming (https://www.martinfowler.com/bliki/Yagni.html). The two questions are our way to apply it, not its definition.

The owner asked for this subject on 2026-12-29: "let us talk about pragmatism and overengineering".

## Evidence

- The design of 2026-12-29 had a collector, a writer, a dashboard and a poster, a database and a Windows timer. One of the four, the dashboard, already existed.
- Docker was **our** question, and the AI agreed. The film says it like that. It was not the AI's idea.
- The channel had one open comment. `docs/superpowers/specs/2026-12-29-secure-comment-agent-design.md` ("Left out on purpose") and ADR-0010 say so.
- What went in the same evening is commit `6f5ecd7`, 20:21: the existing dashboard page, repaired. No new service, no database.

**Keep it true:** "repaired" was still real work: 44 files, about 1,700 new lines with tests and docs. Don't say "tiny". When asked, the AI first wanted no Send button at all; we kept it. One day later
we started the comment agent as its own small program, on purpose and in public, and it has a database, because it must remember what it sent (film 015). Say so if somebody asks. The two
questions are ours in short form; the owner's messages are not quoted.
