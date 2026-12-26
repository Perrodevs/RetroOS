import { el, btn } from '../system/ui.js';
import { data, save } from '../system/store.js';
import { play } from '../system/sound.js';
import * as wm from '../system/windows.js';
import { canvas, pen } from '../art/pen.js';

export const orbit = {
  id: 'orbit',
  title: 'Orbit',
  icon: 'game',
  width: 400,
  height: 520,
  open(win) {
    const board = canvas(200, 190),
      c = board.getContext('2d'),
      { r, oval, grad } = pen(c);
    board.className = 'game';
    const points = el('b', { className: 'grow' }),
      button = btn('Start', press);
    win.body.append(
      el('div', { className: 'row' }, points, button),
      board,
      el('div', { className: 'status', textContent: 'Move with ← → or drag. Catch the stars, dodge the rocks.' }),
    );
    let score = 0,
      x = 100,
      state = 'title',
      things = [],
      keys = {},
      last = 0,
      time = 0,
      spawn = 0,
      frame;

    function press() {
      if (state === 'on') return pause();
      if (state !== 'paused') {
        score = time = spawn = 0;
        x = 100;
        things = [];
      }
      state = 'on';
      button.textContent = 'Pause';
      win.el.focus();
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
    function pause() {
      if (state !== 'on') return;
      state = 'paused';
      keys = {};
      button.textContent = 'Resume';
      cancelAnimationFrame(frame);
      draw(last);
    }
    function draw(now) {
      const dt = Math.min(0.04, (now - last) / 1000),
        on = state === 'on';
      last = now;
      if (on) {
        time += dt;
        spawn -= dt;
        x = Math.max(8, Math.min(192, x + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * dt * 145));
        if (spawn <= 0) {
          spawn = Math.max(0.21, 0.57 - time * 0.006);
          things.push({ x: 9 + Math.random() * 182, y: -6, good: Math.random() < 0.42, speed: 50 + Math.random() * 24 + time * 1.6 });
        }
      }
      r(0, 0, 200, 190, grad(0, 190, ['#0a113a', '#501e72']));
      for (let j = 0; j < 90; j++) r((j * 71) % 200, (j * 33 + time * ((j % 4) + 1) * 10) % 190, 1, 1, '#dbdcff');
      for (const t of things) {
        if (on) t.y += t.speed * dt;
        const X = t.x,
          Y = t.y;
        if (t.good) {
          oval(X, Y, 3, 3, '#ffb332');
          r(X - 1, Y - 5, 3, 11, '#ffff92');
          r(X - 5, Y, 11, 1, 'white');
        } else {
          oval(X, Y, 6, 6, '#e88d64');
          oval(X + 1, Y + 1, 5, 5, '#aa4860');
          oval(X - 1, Y - 1, 2, 2, '#632c58');
        }
        if (state === 'on' && Math.hypot(X - x, Y - 168) < 10) {
          if (t.good) {
            score++;
            t.y = 220;
            play('star');
          } else {
            state = 'over';
            button.textContent = 'Try again';
            play('boom');
            if (score > data.best) {
              data.best = score;
              save();
            }
          }
        }
      }
      things = things.filter((t) => t.y < 205);
      r(x - 2, 176, 5, 7 + (Math.floor(time * 30) % 4), '#ff9d43');
      for (let i = 0; i < 15; i++) {
        const w = i >> 1;
        r(x - w, 160 + i, w * 2 + 1, 1, i > 10 ? '#5addff' : '#fff');
      }
      r(x - 1, 166, 3, 5, '#255ced');
      points.textContent = `Score ${score}, best ${data.best}`;
      if (state !== 'on') {
        c.font = 'bold 16px monospace';
        c.fillStyle = 'white';
        c.textAlign = 'center';
        c.fillText({ title: 'O R B I T', paused: 'PAUSED', over: 'GAME OVER' }[state], 100, 92);
      } else if (wm.active === win && !win.el.hidden) frame = requestAnimationFrame(draw);
      else pause();
    }
    const move = (e) => {
      x = Math.max(8, Math.min(192, (200 * (e.clientX - board.getBoundingClientRect().left)) / board.clientWidth));
    };
    board.onpointerdown = (e) => {
      board.setPointerCapture(e.pointerId);
      move(e);
    };
    board.onpointermove = (e) => {
      if (e.buttons) move(e);
    };
    win.el.tabIndex = -1;
    win.el.onkeydown = (e) => {
      keys[e.key] = true;
      if (e.key.startsWith('Arrow')) e.preventDefault();
    };
    win.el.onkeyup = (e) => {
      keys[e.key] = false;
    };
    win.onblur = pause;
    win.onclose = () => {
      state = 'closed';
      cancelAnimationFrame(frame);
    };
    draw(0);
  },
};
