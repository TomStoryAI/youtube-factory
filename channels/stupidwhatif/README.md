# Stupid What If

English drawn comedy Shorts ([@stupidwhatif](https://www.youtube.com/@stupidwhatif)): one stupid question,
answered far too seriously, starring Dave.

An episode is a data file. The cartoon kit in `src/cartoon/` draws and animates it, so a new episode needs
no drawing and no new code.

**Making an episode:** `.claude/skills/stupid-what-if-episode/SKILL.md`

| Command | Does |
|---|---|
| `npm run episode:new -- 002 "Title"` | creates the folder |
| `npm run cartoon:check -- 002` | checks script and plan, names every mistake |
| `npm run episode:contact -- 002` | renders the moving preview (`work/shots/contact.html`) |
| `npm run catalog` | rewrites `docs/CATALOG.md` and its pictures; `-- --art` also avatar and banner |
| `npm test` | tests the kit and checks all episodes |

Voice, captions, build and upload use the shared pipeline with its gates G1 to G5.
