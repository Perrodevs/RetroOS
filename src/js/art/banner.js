import { canvas, pen, randomizer } from './pen.js';
import { sprite } from './icons.js';

export function banner() {
  let a = canvas(240, 60),
    c = a.getContext('2d'),
    { r, oval, grad } = pen(c),
    rnd = randomizer();
  r(0, 0, 240, 60, grad(0, 60, ['#327be3', '#72cafd', '#dbf7ff']));
  for (let [x, y, size] of [
    [0, 14, 10],
    [38, 50, 12],
    [238, 17, 12],
    [203, 50, 11],
    [167, 59, 8],
    [9, 49, 20],
    [103, 63, 9],
  ]) {
    for (let j = 0; j < 10; j++) {
      let X = Math.round(x + size * (rnd() - 0.5) * 3),
        Y = Math.round(y + rnd() * size * 0.9),
        q = Math.round(size * (0.3 + rnd() * 0.65));
      oval(X, Y, q, q, '#a1d8ff');
      oval(X, Y - 3, q, q, 'white');
    }
  }
  for (let [x, y] of [
    [63, 12],
    [192, 10],
    [212, 30],
    [78, 46],
    [19, 30],
  ]) {
    r(x - 2, y, 5, 1, 'white');
    r(x, y - 2, 1, 5, 'white');
  }
  c.font = 'italic 1000 33px Arial,sans-serif';
  c.letterSpacing = '0px';
  let X = 73;
  for (let part of ['Retro', 'OS']) {
    c.lineWidth = 3;
    c.strokeStyle = 'white';
    c.strokeText(part, X, 41);
    c.fillStyle = '#4978bb';
    c.fillText(part, X + 1, 43);
    c.fillStyle = part === 'OS' ? '#154fce' : '#0f1b48';
    c.fillText(part, X, 41);
    X += c.measureText(part).width + 1;
  }
  let face = new Image();
  face.onload = () => {
    c.imageSmoothingEnabled = false;
    c.drawImage(face, 26, 9, 43, 43);
  };
  face.src = sprite('face');
  a.className = 'banner down';
  return a;
}
