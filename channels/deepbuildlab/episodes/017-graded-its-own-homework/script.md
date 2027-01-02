# Your AI Graded Its Own Homework

**Episode 017** · 9:16 · 39 s · English · Deep Build Lab · recorded with Marcus on 2027-01-02, the owner approved voice and release. Score after the formula: 32 of 32 (`docs/wiki/formel.md`), also from both advisers.

## Script

| # | Seconds | Voice | On screen | Picture |
|---|---|---|---|---|
| 01 | 0.0 to 4.0 | Your AI wrote the code. Then it graded itself. | Your AI / graded itself | The robot with teacher's glasses slams a stamp on its own exam, "2 + 2 = 5": 100%. Then the sheet names the teacher: AI |
| 02 | 4.0 to 6.8 | So we sawed off most of a safety rule. | Safety rule: / no links | The human saws through the rule. Four of its five parts crash down, the floor shakes, only ".com" is left |
| 03 | 6.8 to 9.8 | All thirteen tests? Still green. | 13 tests. / Still green. | Thirteen lamps do not even flicker. The test output: 13 passed |
| 04 | 9.8 to 13.4 | The same AI wrote the tests. Same blind spot. | Same author. / Same blind spot. | Builder and examiner are one robot and its mirror image, with the patch over the same eye. A bug walks past below them |
| 05 | 13.4 to 17.1 | Try this. Break one line on purpose. | 1. Break / one line | One line of code snaps and drops out. What is left still runs, as a real mutation does |
| 06 | 17.1 to 18.7 | Run your tests. | 2. Run / your tests | The tests run, a big lamp turns green |
| 07 | 18.7 to 22.5 | Still green? Then nobody is watching that line. | 3. Still green? / Nobody watches. | The plug falls out from behind the code: the lamp was never connected |
| 08 | 22.5 to 24.9 | It's called mutation testing. | Mutation / testing | The smallest mutation there is: in "x > 0" the sign turns around |
| 09 | 24.9 to 30.3 | We planted four bugs in our own code. A hundred and seventeen tests caught three. | 4 bugs in. / 3 caught. | Four bugs walk to the gate of the tests, three are caught |
| 10 | 30.3 to 33.3 | The fourth would have answered people twice. | Bug number 4 / answers twice | The fourth climbs over the cages and walks through the gate. One comment gets two identical replies |
| 11 | 33.3 to 38.1 | So don't ask if your tests are green. Ask what turns them red. | (the card is the headline) | The rule large and still, with the address of the code |
| 12 | 38.1 to 39.0 | Because | - | The stamp is raised again over a clean exam |

**The message:** a green test only says something if it can turn red.

**The concept: mutation testing.** Change the code on purpose and see whether a test notices.

## Evidence

- **Same author:** commit `e3cc875` in https://github.com/TomStoryAI/comment-agent, the rule against links and its tests, written by Claude in one go.
- **Thirteen tests, still green:** repeated on 2027-01-02 in a copy of that commit. The rule refused `https://`, `www.`, `.com`, `.net` and `.org`. We cut it down to `.com`: 13 passed, as before.
- **It was a real gap:** even the whole rule let `youtu.be/abc`, `bit.ly/x` and `evil.xyz` through. Two fresh reviews found it, commit `cffb274` closed it on the same day.
- **117 tests, four bugs, three caught:** pull request 17 of the same repository. The fourth, sending again after a timeout, was not noticed, so the test was made stricter.

**Keep it true:**

- The fourth bug was planted and never ran for real viewers. So "would have answered", never "answered".
- Not "tests by an AI are useless" but "nobody is watching that line". One broken line says something about that line only.
- There are tools for it (Stryker, mutmut, PIT). Breaking a line by hand is the version for the first minute. Say so in the description.
- Show the original test output with "13 passed" in the picture of line 2.
