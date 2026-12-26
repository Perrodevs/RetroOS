import { $, el } from './ui.js';
import { canvas } from '../art/pen.js';
import { data } from './store.js';
import { play } from './sound.js';

// Mochi, from PixelCat, on a stroll. K is fur, E an eye, P pink, L a paw line.
const HEAD = ['.K....K.', 'KKK..KKK', 'KKKKKKKK', 'KEKKKKEK', 'KEKPPKEK', 'KKKKKKKK', '.KKKKKK.'];
const frames = {
  walk1: [
    'K...............',
    'K........K....K.',
    '.K......KKK..KKK',
    '.K......KKKKKKKK',
    '..KKKKKKKKEKKKEK',
    '..KKKKKKKKEKPKEK',
    '..KKKKKKKKKKKKKK',
    '..KKKKKKKKKKKKK.',
    '..KKKKKKKKKK....',
    '..K..K...K..K...',
    '.K...K...K...K..',
  ],
  walk2: [
    '.K..............',
    '.K.......K....K.',
    '.K......KKK..KKK',
    '.K......KKKKKKKK',
    '..KKKKKKKKEKKKEK',
    '..KKKKKKKKEKPKEK',
    '..KKKKKKKKKKKKKK',
    '..KKKKKKKKKKKKK.',
    '..KKKKKKKKKK....',
    '...K.K....K.K...',
    '...K.K....K.K...',
  ],
  sit: [
    '....' + HEAD[0],
    '....' + HEAD[1],
    '....' + HEAD[2],
    '....' + HEAD[3],
    '....' + HEAD[4],
    '....' + HEAD[5],
    '....' + HEAD[6],
    '.....KKKKKK.',
    'K...KKKKKKKK',
    'K..KKKKKKKKK',
    '.KKKKKKLKLKK',
  ],
  sleep: [
    '',
    '',
    '',
    '',
    '........K..K....',
    '.......KKKKKK...',
    '..KKKKKKKKKKKK..',
    '.KKKKKKKLLKLLK..',
    '.KKKKKKKKKPKKK..',
    'KKKKKKKKKKKKKKK.',
    '.KKKKKKKKKKKKK..',
  ],
};
const colors = { K: '#1b1930', E: '#ffd95c', P: '#ff7fb0', L: '#5a5680' };

function drawing(rows) {
  const a = canvas(18, 13),
    c = a.getContext('2d');
  const cell = (dx, dy, fill) =>
    rows.forEach((row, y) =>
      [...row].forEach((k, x) => {
        if (k !== '.' && k !== ' ') {
          c.fillStyle = fill ?? colors[k];
          c.fillRect(x + 1 + dx, y + 1 + dy, 1, 1);
        }
      }),
    );
  // A pale outline, so a black cat shows up on a dark sea.
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ])
    cell(dx, dy, '#7d76b8');
  cell(0, 0);
  return a;
}

let box,
  pose = '',
  x = 0.7,
  side = 1,
  mode = 'walk',
  until = 0,
  timer;
const sprites = {};

function set(name) {
  if (pose === name) return;
  pose = name;
  const c = box.firstChild.getContext('2d');
  c.clearRect(0, 0, 18, 13);
  c.drawImage(sprites[name], 0, 0);
}

function decide(now) {
  const roll = Math.random();
  mode = mode !== 'walk' ? 'walk' : roll < 0.6 ? 'sit' : roll < 0.8 ? 'sleep' : 'walk';
  if (mode === 'walk' && Math.random() < 0.5) side = -side;
  until = now + { walk: 5000 + Math.random() * 6000, sit: 2500 + Math.random() * 4000, sleep: 7000 + Math.random() * 8000 }[mode];
}

export function showCat() {
  clearInterval(timer);
  if (box) box.hidden = !data.cat;
  if (!data.cat) return;
  if (!box) {
    for (const [name, rows] of Object.entries(frames)) sprites[name] = drawing(rows);
    box = el('button', { id: 'cat', type: 'button', ariaLabel: 'Pet Mochi the cat' }, canvas(18, 13));
    box.onclick = () => {
      play('meow');
      mode = 'sit';
      until = performance.now() + 3200;
      const heart = el('span', { className: 'heart', textContent: '♥' });
      box.append(heart);
      setTimeout(() => heart.remove(), 1000);
    };
    document.body.append(box);
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick = () => {
    const now = performance.now(),
      wide = innerWidth - 60;
    if (still) mode = 'sit';
    else if (now > until) decide(now);
    if (mode === 'walk') {
      x += (side * 2.4) / wide;
      if (x > 1) {
        x = 1;
        side = -1;
      } else if (x < 0.02) {
        x = 0.02;
        side = 1;
      }
      set(Math.floor(now / 190) % 2 ? 'walk1' : 'walk2');
    } else set(mode);
    box.style.transform = `translateX(${Math.round((x * wide) / 3) * 3}px)`;
    box.firstChild.style.transform = side < 0 ? 'scaleX(-1)' : '';
  };
  tick();
  if (!still)
    timer = setInterval(() => {
      if (!document.hidden) tick();
    }, 90);
}
