#!/usr/bin/env node
/** The whole film: node tools/long/make.mjs [sound]  → build/race/long/final.mp4 */
import { realPurr } from '../fork/purr.mjs';
import { whole } from '../kit/whole.mjs';
import { SECONDS } from './model.mjs';
import { compose } from './sound.mjs';

whole(import.meta.dirname, SECONDS, compose(realPurr()));
