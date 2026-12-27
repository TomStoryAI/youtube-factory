#!/usr/bin/env node
/** Same commands as tools/race/render.mjs, for the films of this folder. */
import { draw } from '../race/render.mjs';

await draw(import.meta.dirname);
