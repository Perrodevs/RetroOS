import { $, el, btn } from '../system/ui.js';
import { img } from '../art/icons.js';
import { banner } from '../art/banner.js';
import { paint, thumbnail } from '../art/wallpaper.js';
import { data, save } from '../system/store.js';
import { play } from '../system/sound.js';
import { ask, launch, windows } from '../system/windows.js';
import { showSound } from '../system/taskbar.js';
import { showCat } from '../system/cat.js';

const check = (text, key, after) => {
  const box = el('input', { type: 'checkbox', checked: data[key] });
  box.onchange = () => {
    data[key] = box.checked;
    save();
    after?.();
  };
  return el('label', { className: 'check' }, box, text);
};

export const welcome = {
  id: 'welcome',
  title: 'Welcome to RetroOS',
  icon: 'face',
  width: 486,
  open(win) {
    const actions = el('div', { className: 'actions' });
    for (const [id, name] of [
      ['code', 'Run some code'],
      ['music', 'Play a song'],
      ['mines', 'Clear some mines'],
      ['hub', 'See my projects'],
    ])
      actions.append(btn(img(id, 42) + name, () => launch(id)));
    win.body.append(
      banner(),
      el(
        'div',
        { className: 'intro' },
        el('h2', { textContent: `Hello, ${data.name}!` }),
        'What do you feel like doing?',
        actions,
        el('div', { className: 'foot' }, check('Show this at startup', 'startup'), btn('Close', win.close)),
      ),
    );
  },
};

export const settings = {
  id: 'settings',
  title: 'Settings',
  width: 470,
  open(win) {
    const row = el('div', { className: 'walls' });
    for (const [key, name] of [
      ['auto', 'By the clock'],
      ['sunset', 'Sunset'],
      ['night', 'Night'],
      ['teal', 'Teal'],
    ]) {
      const b = btn(
        '',
        () => {
          data.wallpaper = key;
          save();
          paint();
          row.querySelectorAll('button').forEach((x) => x.classList.toggle('selected', x === b));
        },
        'up' + (data.wallpaper === key ? ' selected' : ''),
      );
      b.append(thumbnail(key), name);
      row.append(b);
    }
    const sound = check('Sounds', 'sound', () => {
      showSound();
      play('notify');
    });
    win.refresh = () => {
      sound.firstChild.checked = data.sound;
    };
    const who = el('span', { className: 'grow' }),
      rename = () => {
        who.textContent = `Logged in as ${data.name}`;
      };
    rename();
    win.body.append(
      el('b', { textContent: 'Wallpaper' }),
      row,
      check('Move the wallpaper: lighthouse, water and stars', 'motion', paint),
      check('Let Mochi walk on the taskbar', 'cat', showCat),
      sound,
      check('Show the startup screens', 'boot'),
      el(
        'div',
        { className: 'row foot' },
        who,
        btn('Change name', async () => {
          const name = await ask('What should RetroOS call you?', ['Save', 'Cancel'], { title: 'Your name', input: data.name });
          if (!name) return;
          data.name = name;
          save();
          rename();
          const hello = $('h2', windows.get('welcome')?.el ?? win.el);
          if (hello) hello.textContent = `Hello, ${name}!`;
        }),
      ),
    );
  },
};

export const calculator = {
  id: 'calculator',
  title: 'Calculator',
  icon: 'calc',
  width: 300,
  height: 370,
  open(win) {
    const screen = el('div', { className: 'display down', textContent: '0' }),
      keys = el('div', { className: 'keys' });
    let op = '',
      memory = 0,
      fresh = true;
    const names = { '±': 'Change sign', '÷': 'Divide', '×': 'Multiply', '−': 'Subtract', '⌫': 'Delete' };
    function press(t) {
      const v = screen.textContent;
      let x = Number(v);
      if (t === 'C' || !Number.isFinite(x)) {
        op = '';
        memory = 0;
        fresh = true;
        screen.textContent = '0';
      } else if (/[0-9.]/.test(t)) {
        const now = fresh ? '0' : v;
        if (t === '.' && now.includes('.')) return;
        if (now.length < 15) screen.textContent = (now === '0' && t !== '.' ? '' : now) + t;
        fresh = false;
      } else if (t === '⌫') {
        screen.textContent = v.length > 1 && v.slice(0, -1) !== '-' ? v.slice(0, -1) : '0';
        fresh = false;
      } else if (t === '±') screen.textContent = String(-x);
      else if (t === '%') screen.textContent = String(x / 100);
      else {
        if (op && !fresh) x = { '+': memory + x, '−': memory - x, '×': memory * x, '÷': memory / x }[op];
        memory = x;
        op = t === '=' ? '' : t;
        fresh = true;
        screen.textContent = Number.isFinite(x) ? String(Number(x.toPrecision(12))) : 'Error';
      }
    }
    for (const t of 'C ± % ÷ 7 8 9 × 4 5 6 − 1 2 3 + 0 . ⌫ ='.split(' ')) {
      const b = btn(t, () => {
        press(t);
        play('click');
      });
      if (names[t]) b.ariaLabel = names[t];
      keys.append(b);
    }
    win.el.tabIndex = -1;
    win.el.onkeydown = (e) => {
      const t = { '/': '÷', '*': '×', '-': '−', Enter: '=', Backspace: '⌫', Escape: 'C', Delete: 'C' }[e.key] ?? e.key;
      if (e.ctrlKey || e.metaKey || !/^[0-9.C%÷×−+=⌫]$/.test(t)) return;
      e.preventDefault();
      press(t);
    };
    win.body.append(screen, keys);
    win.el.focus();
  },
};
