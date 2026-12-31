# Idea: the AI writes the code, but nothing goes in until I can explain it

From the owner, 2026-12-31, passed on by the comment-agent session. Now episode 015: `episodes/015-boss-fight/script.md`.

**How it works:** one ticket, one small pull request. Before a merge the AI asks one question about the change, and the owner answers in their own words. Wrong or
missing: it does not go in, and the AI explains it differently. The rule is the owner's own, from the first prompt of the repository.

**Moments to choose from:** the spec talk, where "retry when the connection drops" would have posted twice; pull request 13, explained with a stamped ticket and a double
click; pull request 17, where the AI said no to a transactional outbox and the owner then gave the right reason for the simpler way.

**Keep it true:** it is slower and was annoying at times. It proves that one point was understood, not the whole change, and it does not replace the reviews.

**Before writing:** ask the owner before their messages are quoted in public.

**Since then a skill, "boss-fight"** (https://github.com/TomStoryAI/agent-tools/pull/3, merged on 2026-12-31): one why question before a merge. Only the reason wins; saying what
the code does is a hit, not a win, and a wrong answer is a miss. The agent never gives the answer away. The owner likes the name and the skill. No quiz afterwards: the owner had
"rematch" taken out, so leave it out of the film. Matt Pocock's grilling asks before the build and suggests answers, this asks before the merge; check again before saying so.
