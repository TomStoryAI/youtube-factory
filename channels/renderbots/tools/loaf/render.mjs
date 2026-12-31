#!/usr/bin/env node
/** Same commands as tools/race/render.mjs, for the film of this folder. */
import { draw } from '../race/render.mjs';

await draw(import.meta.dirname);
