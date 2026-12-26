import { canvas, pen } from './pen.js';

// Every icon is drawn on a 32 × 32 grid.
export function sprite(id) {
  let a = canvas(32, 32),
    c = a.getContext('2d'),
    { r, line: l, oval: o, grad: g } = pen(c);
  const k = '#100f26',
    w = '#fff',
    s = '#848397',
    d = '#343353',
    b = '#163cba',
    t = '#09daef',
    y = '#ffcd39',
    p = '#ff5294',
    v = '#bcbbcb',
    green = '#32ed89';
  function box(x, Y, W, H, col) {
    r(x, Y, W, H, k);
    r(x + 1, Y + 1, W - 2, H - 2, col);
  }
  function bevel(x, Y, W, H, col = v, shade = s) {
    box(x, Y, W, H, col);
    r(x + 1, Y + 1, W - 2, 1, w);
    r(x + 1, Y + 1, 1, H - 2, w);
    r(x + W - 2, Y + 2, 1, H - 3, shade);
    r(x + 2, Y + H - 2, W - 3, 1, shade);
  }
  function paper() {
    box(6, 2, 21, 28, w);
    r(24, 4, 2, 25, v);
    r(7, 27, 18, 2, v);
    for (let i = 9; i < 26; i += 3) r(10, i, 12, 1, s);
  }
  switch (id) {
    case 'pc':
    case 'face':
      bevel(2, 22, 28, 8);
      r(18, 25, 8, 2, k);
      r(19, 25, 6, 1, s);
      r(6, 25, 3, 2, '#008954');
      r(6, 25, 2, 1, green);
      box(9, 19, 14, 4, s);
      bevel(3, 1, 26, 20);
      r(6, 4, 20, 14, s);
      box(7, 5, 19, 13, g(6, 17, ['#153fbd', '#0aaae9', '#63f9fa']));
      r(9, 7, 1, 8, t);
      r(10, 7, 5, 1, t);
      if (id === 'face') {
        r(13, 9, 2, 3, k);
        r(19, 9, 2, 3, k);
        r(15, 14, 4, 1, k);
        r(14, 13, 1, 1, k);
        r(19, 13, 1, 1, k);
        r(11, 13, 2, 1, p);
        r(21, 13, 2, 1, p);
      } else {
        l(10, 11, 13, 8, w);
        l(10, 14, 16, 8, '#67f3ff');
        r(22, 19, 3, 1, k);
      }
      break;
    case 'docs':
      bevel(2, 5, 12, 8, y, '#c87818');
      bevel(2, 8, 26, 19, y, '#c87818');
      r(4, 7, 9, 3, y);
      box(6, 10, 20, 13, w);
      r(8, 12, 16, 1, v);
      for (let i = 0; i < 14; i++) {
        let x = 5 - Math.floor(i / 4);
        r(x, 14 + i, 26, 1, k);
        if (i > 0 && i < 13) r(x + 1, 14 + i, 24, 1, i === 1 ? w : i === 12 ? '#e38d19' : '#ffdb58');
      }
      break;
    case 'notes':
    case 'text':
      paper();
      if (id === 'text') break;
      r(6, 4, 20, 4, b);
      r(7, 5, 18, 2, t);
      for (let i = 8; i <= 24; i += 4) box(i, 1, 2, 5, w);
      l(14, 24, 27, 11, k, 5);
      l(15, 24, 28, 11, '#fb8924', 3);
      l(15, 24, 27, 12, y, 2);
      l(26, 13, 28, 11, p, 3);
      l(13, 29, 15, 26, k);
      l(14, 27, 15, 25, '#ffdc8a', 2);
      break;
    case 'paint':
      o(14, 18, 13, 11, k);
      o(14, 18, 12, 10, '#dc8438');
      o(13, 17, 11, 9, '#ffdc82');
      o(11, 22, 3, 2, k);
      c.clearRect(9, 21, 5, 3);
      [
        [6, 16, p],
        [11, 12, '#fc4322'],
        [17, 13, y],
        [20, 22, b],
        [15, 25, green],
      ].forEach(([x, Y, z]) => {
        o(x, Y, 2, 2, k);
        o(x, Y - 1, 2, 1, z);
        r(x - 1, Y - 2, 1, 1, w);
      });
      l(18, 16, 28, 1, k, 3);
      l(19, 16, 29, 2, '#ff643b');
      l(17, 17, 20, 13, k, 4);
      l(18, 17, 21, 13, w, 2);
      o(17, 19, 2, 2, k);
      l(17, 19, 14, 21, b);
      break;
    case 'term':
      bevel(1, 4, 30, 24);
      box(3, 6, 26, 20, '#15152b');
      r(4, 7, 24, 3, b);
      r(24, 8, 3, 1, w);
      l(7, 13, 10, 16, green, 2);
      l(7, 19, 10, 16, green, 2);
      r(14, 20, 7, 2, green);
      break;
    case 'music':
      o(12, 19, 11, 11, k);
      o(12, 19, 10, 10, g(9, 29, ['#fff', '#7d9dff', '#f9b1fe', '#ffffae', '#99e6ff']));
      for (let i = 0; i < 6; i++) {
        l(11, 19, 4 + i, 12 - i * 0.5, i % 2 ? w : t);
        l(12, 19, 19 - i, 26 + i * 0.5, i % 2 ? w : p);
      }
      o(12, 19, 4, 4, s);
      o(12, 19, 3, 3, w);
      o(12, 19, 2, 2, k);
      l(16, 5, 27, 2, k, 4);
      r(16, 5, 4, 17, k);
      r(27, 2, 4, 17, k);
      l(17, 6, 28, 3, p, 2);
      r(17, 6, 2, 16, p);
      r(28, 4, 2, 15, p);
      for (let x of [14, 25]) {
        let Y = x === 14 ? 22 : 19;
        o(x, Y, 5, 3, k);
        o(x, Y, 4, 2, '#ce1c72');
        o(x, Y - 1, 3, 1, p);
        r(x - 2, Y - 1, 2, 1, w);
      }
      break;
    case 'trash':
      for (let i = 0; i < 22; i++) {
        let x = 5 + Math.floor(i / 7);
        r(x, i + 6, 32 - 2 * x, 1, k);
        if (i < 21) r(x + 1, i + 6, 30 - 2 * x, 1, v);
      }
      for (let x = 8; x < 25; x += 4) l(x, 9, Math.round(16 + (x - 16) * 0.64), 25, s, 2);
      for (let Y of [12, 18, 24]) r(7, Y, 18, 1, w);
      o(16, 7, 12, 4, k);
      o(16, 7, 11, 3, w);
      o(16, 7, 9, 2, s);
      l(11, 18, 15, 13, '#008451', 3);
      l(16, 13, 19, 18, '#008451', 3);
      r(12, 21, 9, 2, '#008451');
      break;
    case 'game':
      for (let x of [9, 23]) {
        o(x, 16, 8, 8, k);
        o(x, 20, 7, 6, k);
        o(x, 19, 6, 5, s);
        o(x, 16, 7, 7, v);
        r(x - 3, 9, 7, 1, w);
      }
      r(10, 8, 14, 14, k);
      r(10, 9, 14, 12, v);
      r(10, 9, 14, 1, w);
      r(4, 15, 10, 3, k);
      r(8, 11, 3, 11, k);
      r(5, 15, 8, 1, s);
      r(8, 12, 1, 8, s);
      for (let [x, Y, col] of [
        [22, 18, p],
        [26, 14, b],
      ]) {
        o(x, Y, 2, 2, k);
        o(x, Y - 1, 2, 1, col);
        r(x - 1, Y - 1, 1, 1, w);
      }
      r(15, 18, 3, 1, d);
      break;
    case 'settings':
      bevel(2, 3, 28, 22);
      box(5, 6, 21, 15, t);
      r(6, 7, 19, 13, g(6, 20, ['#1c61c4', '#7ceaff']));
      o(11, 11, 3, 3, y);
      bevel(8, 24, 15, 4);
      for (let i = 0; i < 8; i++) {
        let x = 22 + 7 * Math.cos(i * 0.785),
          Y = 21 + 7 * Math.sin(i * 0.785);
        box(x - 2, Y - 2, 5, 5, v);
      }
      o(22, 21, 7, 7, k);
      o(22, 21, 6, 6, s);
      o(21, 20, 5, 5, v);
      o(22, 21, 3, 3, k);
      o(22, 21, 2, 2, w);
      break;
    case 'calc':
      bevel(5, 1, 22, 30);
      box(8, 4, 15, 7, '#b2d993');
      for (let i = 0; i < 12; i++) box(8 + (i % 3) * 5, 13 + Math.floor(i / 3) * 4, 4, 3, i % 3 === 2 ? p : w);
      break;
    case 'sound':
    case 'mute':
      box(2, 12, 9, 10, y);
      for (let i = 0; i < 9; i++) {
        r(8 + i, 12 - i, 1, 10 + i * 2, k);
        if (i < 8) r(8 + i, 13 - i, 1, 8 + i * 2, y);
      }
      r(5, 13, 2, 7, w);
      if (id === 'sound') {
        for (let j of [0, 5]) {
          l(20 + j, 12 - j, 23 + j, 16, k, 2);
          l(20 + j, 21 + j, 23 + j, 16, k, 2);
        }
      } else {
        l(19, 12, 28, 21, 'red', 3);
        l(19, 21, 28, 12, 'red', 3);
      }
      break;
    case 'full':
      for (let x of [3, 26])
        for (let Y of [4, 25]) {
          r(x, Y === 4 ? Y : Y - 7, 3, 10, k);
          r(x === 3 ? x : x - 7, Y, 10, 3, k);
        }
      break;
    case 'mines':
      bevel(1, 1, 30, 30);
      for (let i = 0; i < 4; i++) {
        let q = (i * Math.PI) / 4;
        l(16 - 9 * Math.cos(q), 16 - 9 * Math.sin(q), 16 + 9 * Math.cos(q), 16 + 9 * Math.sin(q), k, 2);
      }
      o(16, 16, 7, 7, k);
      o(16, 16, 6, 6, d);
      r(12, 11, 3, 3, w);
      r(20, 4, 1, 8, p);
      r(21, 4, 6, 5, p);
      break;
    case 'code':
      bevel(1, 3, 30, 26, '#2a2d46', '#151728');
      r(3, 5, 26, 4, b);
      r(4, 6, 2, 2, w);
      r(7, 6, 2, 2, w);
      l(10, 13, 6, 18, t, 2);
      l(6, 18, 10, 23, t, 2);
      l(21, 13, 25, 18, t, 2);
      l(25, 18, 21, 23, t, 2);
      l(17, 12, 14, 24, y, 2);
      break;
    case 'hub':
      // A repository: a book with a branch drawn on its cover.
      box(4, 2, 24, 28, '#366cbd');
      r(5, 3, 4, 26, '#10166d');
      r(5, 25, 22, 4, w);
      r(5, 25, 4, 4, v);
      r(9, 26, 17, 1, v);
      l(14, 8, 14, 20, w, 2);
      l(22, 10, 15, 17, w, 2);
      o(14, 7, 2, 2, y);
      o(22, 9, 2, 2, green);
      o(14, 20, 2, 2, y);
      break;
    case 'web':
      o(16, 16, 13, 13, k);
      o(16, 16, 12, 12, '#2c7be0');
      o(12, 12, 6, 4, green);
      o(20, 20, 5, 5, green);
      o(10, 21, 2, 3, green);
      l(7, 9, 11, 6, w);
      break;
    case 'gravitylab':
      box(1, 1, 30, 30, '#0c0f26');
      o(16, 16, 12, 5, '#7c6cff');
      o(16, 16, 11, 4, '#0c0f26');
      o(16, 16, 5, 5, y);
      r(14, 13, 2, 2, w);
      o(26, 13, 2, 2, t);
      o(6, 20, 2, 2, p);
      r(6, 5, 1, 1, w);
      r(24, 25, 1, 1, w);
      r(9, 26, 1, 1, w);
      break;
    case 'pixelcat':
      l(6, 4, 6, 12, k, 3);
      l(24, 4, 24, 12, k, 3);
      r(7, 7, 4, 5, k);
      r(21, 7, 4, 5, k);
      o(16, 17, 12, 9, k);
      o(16, 17, 11, 8, '#24223c');
      r(8, 6, 1, 3, p);
      r(24, 6, 1, 3, p);
      r(9, 14, 4, 5, y);
      r(19, 14, 4, 5, y);
      r(11, 14, 1, 5, k);
      r(20, 14, 1, 5, k);
      r(15, 20, 2, 1, p);
      r(5, 21, 4, 1, v);
      r(23, 21, 4, 1, v);
      break;
    case 'spaghetti':
      box(1, 1, 30, 30, '#090b16');
      o(16, 15, 10, 10, '#d9480f');
      o(16, 15, 9, 9, '#ffb14a');
      o(16, 15, 7, 7, '#fff3d6');
      o(16, 15, 6, 6, '#000');
      for (let i = 0; i < 28; i++)
        r(2 + i, 17 + Math.round(3 * Math.sin((i / 28) * 3.1)) - (i > 20 ? 1 : 0), 1, 2, i < 9 ? '#fff3d6' : i < 19 ? '#ffb14a' : '#d9480f');
      break;
    case 'just-the-minimum':
      for (let i = 0; i < 2; i++) {
        box(1, 27 - i * 4, 13, 5, '#fff6e6');
        r(6, 29 - i * 4, 3, 1, k);
      }
      for (let i = 0; i < 7; i++) {
        let X = 16 + (i % 2);
        box(X, 27 - i * 4, 14, 5, '#4fe0a0');
        r(X + 6, 29 - i * 4, 3, 1, k);
      }
      break;
    case 'flyscope':
      o(9, 13, 7, 4, k);
      o(23, 13, 7, 4, k);
      o(9, 13, 6, 3, '#bfe9ff');
      o(23, 13, 6, 3, '#bfe9ff');
      o(16, 19, 4, 9, k);
      o(16, 19, 3, 8, '#5b5f7a');
      r(13, 20, 7, 1, k);
      r(13, 23, 7, 1, k);
      o(16, 9, 5, 4, k);
      o(13, 9, 2, 3, '#ea3759');
      o(19, 9, 2, 3, '#ea3759');
      break;
    case 'atomlab':
      box(1, 1, 30, 30, '#10243c');
      for (let q of [0, 1.05, 2.1])
        for (let i = 0; i < 60; i++) {
          let A = (i / 60) * 6.283,
            X = 12 * Math.cos(A),
            Y = 4.5 * Math.sin(A);
          r(16 + X * Math.cos(q) - Y * Math.sin(q), 16 + X * Math.sin(q) + Y * Math.cos(q), 1, 1, t);
        }
      o(16, 16, 3, 3, p);
      r(15, 14, 1, 1, w);
      r(27, 16, 2, 2, y);
      r(9, 5, 2, 2, y);
      r(9, 26, 2, 2, y);
      break;
    case 'drafty':
      box(1, 1, 30, 30, '#2b3fce');
      box(11, 10, 15, 18, '#ffc4d3');
      box(8, 7, 15, 18, '#ffe27d');
      box(5, 4, 15, 18, w);
      r(8, 9, 9, 1, k);
      r(8, 12, 9, 1, k);
      r(8, 15, 6, 1, k);
      break;
    case 'patchdawn':
      bevel(1, 3, 30, 26, '#1c1030', '#0a0614');
      r(3, 5, 26, 3, '#ff7a3c');
      for (let i = 0; i < 8; i++) {
        let e = Math.round(Math.sqrt(64 - i * i));
        r(16 - e, 20 - i, e * 2, 1, i < 3 ? '#ff5e62' : i < 6 ? '#ff9a3c' : y);
      }
      r(4, 21, 24, 1, w);
      l(6, 24, 8, 25, green);
      r(11, 26, 5, 1, green);
      break;
    case 'power':
      o(16, 16, 12, 12, k);
      o(16, 16, 11, 11, '#e0533b');
      o(16, 17, 6, 6, w);
      o(16, 17, 4, 4, '#e0533b');
      r(14, 8, 5, 8, '#e0533b');
      r(15, 8, 3, 9, w);
      break;
    case 'logo':
      ['#ff5656', '#ffae23', '#29c981', '#348af4'].forEach((z, i) => {
        l(2, 6 + i * 6, 24, 2 + i * 6, k, 6);
        l(3, 7 + i * 6, 24, 3 + i * 6, z, 4);
      });
      break;
  }
  return a.toDataURL();
}

const icons = {};
/** An <img> with one of the sprites above. */
export const img = (id, n = 24) => `<img alt="" width="${n}" height="${n}" src="${(icons[id] ??= sprite(id))}">`;
