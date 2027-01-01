#!/usr/bin/env node
/** The whole film: node tools/heist/make.mjs [preview] [sound|resume]  → build/race/heist/final.mp4. SOUND=funny|dream|calm|box picks the players. */
import { realPurr } from '../fork/purr.mjs';
import { whole } from '../kit/whole.mjs';
import { SECONDS } from './model.mjs';
import { compose } from './sound.mjs';

whole(import.meta.dirname, SECONDS, compose(realPurr(), process.env.SOUND));
