# At What Angle Does a Cat Fall? 🙀

9:16, 21.5 s, no voice. On the screen: the angle, and "CAT MOVED: 0 CM".

A room turns. The tower of blocks falls at about 20 degrees, the piano lets go at 45, the sofa a little later. The cat sits. The room turns four times, faster and faster, until everything sticks
to the walls, and stops upright. Her own sofa topples and leans on her: CAT MOVED: 1 CM. She looks at us, blinks, and everything flies back to where it was. That is the first picture.

**What is real:** everything that falls is one physics simulation (Rapier), also the sofa that hits her at 17.25 s. The film shows one of more than twenty takes, picked because one
sees her face all the time and nothing passes through anything. Scripted are the cat, who is held to the floor, her one centimetre, and the way back, which is the same simulation backwards.

**What this film tests:** `one-test`, one object, one test, one question that watching answers. Marks fixed before the release: at least 62 % stay holds, at most 58 % is wrong.

**Council on the idea:** Gemini and ChatGPT both put it first of ten. Taken: the room is already tilted in the first picture; something new after the half turn, because both expect people to leave there.
Rejected: Gemini's piano that stops two centimetres before her nose (staged physics), a cut from 360 to 0 degrees (a cheat), ChatGPT's demand that the last picture equals the first by physics alone
(impossible with 60 loose things; the way back is honest and visible).

**Council on the first finished version:** Gemini gave 58 for the look and 46 for the sound and expects 48 to 56 % to stay and 8 to 15 % for 100,000 views. ChatGPT could not see the film (picture limit).
Taken: things passed through walls and each other in the fast part (measured afterwards: up to 0.64 units, our check had only looked at the cat), now 0.07 at most; the 1 cm moment has a
close-up, a bigger red line and one dry knock; half as many knocks in the fast part. Rejected: a hard cut to her face (one shot is the promise), a record scratch (shrill).

**Council on the corrected version:** Gemini 62 for the look, 54 for the sound, 58 to 63 % stay, again 8 to 15 % for 100,000 views. ChatGPT could still not see it. Taken: the sofa was inside her
ear, now it knocks her head aside. Rejected: a longer hold (she already stares for almost two seconds), a record scratch (shrill), stopping the rewind (it is the loop).

Build in `channels/renderbots`: `node tools/tilt/bake.mjs`, `node tools/tilt/make.mjs`, then copy `build/race/tilt/final.mp4` here.
