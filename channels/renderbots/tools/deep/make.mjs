#!/usr/bin/env node
/** The whole film: node tools/deep/make.mjs [preview] [sound|resume]  → build/race/deep/final.mp4. SOUND=box|dream|calm picks the players. */
import { realPurr } from '../fork/purr.mjs';
import { whole } from '../kit/whole.mjs';
import { SECONDS } from './model.mjs';
import { compose } from './sound.mjs';

whole(import.meta.dirname, SECONDS, compose(realPurr(), process.env.SOUND));
