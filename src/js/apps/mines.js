import { el, btn } from '../system/ui.js';
import { data, save } from '../system/store.js';
import { play } from '../system/sound.js';
import { newGame } from './mines-game.js';

const LEVELS = { Easy: [9, 9, 10], Medium: [12, 14, 28], Hard: [16, 16, 48] };
const digits = (n) => String(Math.max(-99, Math.min(999, n))).padStart(3, '0');

export const mines = {
  id: 'mines',
  title: 'Minesweeper',
  width: 312,
  open(win) {
    let level = 'Easy',
      game,
      begin = 0,
      seconds = 0,
      timer,
      flagging = false,
      hold;
    const left = el('span', { className: 'led' }),
      time = el('span', { className: 'led' }),
      face = btn('', () => start(), 'up face'),
      grid = el('div', { className: 'mines down' }),
      status = el('div', { className: 'status' });
    const levels = el('div', { className: 'tools' });
    for (const name of Object.keys(LEVELS))
      levels.append(
        btn(name, () => {
          level = name;
          start();
        }),
      );
    const flag = btn(
      '⚑ Flag',
      () => {
        flagging = !flagging;
        flag.classList.toggle('pressed', flagging);
      },
      'up push',
    );
    levels.append(flag);
    win.body.append(levels, el('div', { className: 'row counters down' }, left, face, time), grid, status);

    function start() {
      const [w, h, n] = LEVELS[level];
      game = newGame(w, h, n);
      clearInterval(timer);
      seconds = 0;
      grid.style.setProperty('--w', w);
      win.el.style.width = Math.max(312, w * 24 + 40) + 'px';
      [...levels.children].forEach((b) => {
        if (b !== flag) b.classList.toggle('pressed', b.textContent === level);
      });
      grid.replaceChildren(
        ...game.cells.map((_, i) => {
          const b = el('button', { type: 'button', className: 'cell' });
          b.dataset.i = i;
          return b;
        }),
      );
      draw();
    }
    function act(i, mark) {
      const before = game.state;
      if (mark) game.mark(i);
      else game.dig(i);
      if (before === 'ready' && game.state === 'playing') {
        begin = performance.now();
        timer = setInterval(() => {
          seconds = Math.floor((performance.now() - begin) / 1000);
          time.textContent = digits(seconds);
        }, 250);
      }
      if (before !== game.state && game.state !== 'playing') {
        clearInterval(timer);
        const total = (performance.now() - begin) / 1000;
        if (game.state === 'won') {
          play('win');
          if (!data.mines[level] || total < data.mines[level]) {
            data.mines[level] = Math.round(total * 10) / 10;
            save();
          }
        } else play('boom');
      } else play('click');
      draw();
    }
    function draw() {
      const over = game.state === 'lost' || game.state === 'won';
      game.cells.forEach((c, i) => {
        const b = grid.children[i],
          bomb = over && c.mine && !c.flag;
        b.className = 'cell' + (c.open ? ` open n${c.near}` : '') + (i === game.hit ? ' hit' : '');
        b.textContent = c.flag ? (over && !c.mine ? '✕' : '⚑') : bomb || (c.open && c.mine) ? '✹' : c.open && c.near ? c.near : '';
        b.ariaLabel =
          `Row ${Math.floor(i / game.w) + 1}, column ${(i % game.w) + 1}: ` + (c.flag ? 'flag' : c.open ? (c.mine ? 'mine' : c.near || 'empty') : 'covered');
      });
      left.textContent = digits(game.left());
      time.textContent = digits(seconds);
      face.textContent = game.state === 'won' ? '😎' : game.state === 'lost' ? '😵' : '🙂';
      face.ariaLabel = 'New game';
      status.textContent =
        game.state === 'won'
          ? 'You cleared it!'
          : game.state === 'lost'
            ? 'Boom. Click the face to try again.'
            : data.mines[level]
              ? `Best time: ${data.mines[level]} s`
              : 'Right-click or hold to place a flag.';
    }
    const cell = (e) => {
      const b = e.target.closest('.cell');
      return b ? Number(b.dataset.i) : null;
    };
    let held = false;
    grid.oncontextmenu = (e) => {
      e.preventDefault();
      const i = cell(e);
      if (i !== null && !held) act(i, true);
      held = false;
    };
    grid.onpointerdown = (e) => {
      held = false;
      const i = cell(e);
      if (e.pointerType !== 'mouse' && i !== null)
        hold = setTimeout(() => {
          held = true;
          act(i, true);
        }, 380);
    };
    grid.onpointerup =
      grid.onpointercancel =
      grid.onpointermove =
        (e) => {
          if (e.type !== 'pointermove' || Math.hypot(e.movementX, e.movementY) > 4) clearTimeout(hold);
        };
    grid.onclick = (e) => {
      const i = cell(e);
      if (i === null || held) {
        held = false;
        return;
      }
      act(i, flagging && !game.cells[i].open);
    };
    grid.onkeydown = (e) => {
      const i = cell(e),
        move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -game.w, ArrowDown: game.w }[e.key];
      if (i === null) return;
      if (move) {
        e.preventDefault();
        grid.children[i + move]?.focus();
      }
      if (e.key.toLowerCase() === 'f') act(i, true);
    };
    win.onclose = () => clearInterval(timer);
    start();
  },
};
