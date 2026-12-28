// Draws a baked duel, any picture at any time, on one flat canvas.
import { recorder } from '../race/encode.js';
import { catdog } from './catdog.js';
import { cats } from './cats.js';
import { cups } from './cups.js';
import { floor } from './floor.js';
import { monsters } from './monsters.js';
import { planet } from './planet.js';

const show = await (await fetch('/show.json')).json();
const canvas = document.createElement('canvas');
[canvas.width, canvas.height] = show.size;
canvas.style.height = '100vh';
document.body.append(canvas);
const c = canvas.getContext('2d', { alpha: false });
const paint = { monsters, catdog, cats, planet, cups, floor }[show.id](show, c);

function picture(t) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  paint(Math.max(0, Math.min(show.seconds - 0.001, t)));
}

window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(1);
recorder(canvas, picture);
window.seconds = show.seconds;
if (new URLSearchParams(location.search).has('play')) {
  const start = performance.now();
  const loop = () => {
    picture(((performance.now() - start) / 1000) % show.seconds);
    requestAnimationFrame(loop);
  };
  loop();
}
window.ready = true;
