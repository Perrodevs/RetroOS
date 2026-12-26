import { $, el, btn } from './ui.js';
import { img } from '../art/icons.js';
import { play } from './sound.js';

const apps = {};
export const windows = new Map();
export let active = null;
let z = 10;

/** app: { id, title, icon, width, height, open(win, argument) } */
export function register(...list) {
  for (const app of list) apps[app.id] = app;
}
export const app = (id) => apps[id];

export function focus(win) {
  if (active && active !== win) {
    active.el.classList.remove('active');
    active.task.classList.remove('pressed');
    active.onblur?.();
  }
  active = win;
  if (!win) return;
  win.el.hidden = false;
  fit(win);
  win.el.style.zIndex = ++z;
  win.el.classList.add('active');
  win.task.classList.add('pressed');
  win.task.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function next() {
  focus([...windows.values()].filter((w) => !w.el.hidden).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0] ?? null);
}
export function minimize(win) {
  win.el.hidden = true;
  if (active === win) {
    win.onblur?.();
    active = null;
    win.el.classList.remove('active');
    win.task.classList.remove('pressed');
    next();
  }
}

export async function close(win, force) {
  if (!force && win.canClose && !(await win.canClose())) return false;
  win.onclose?.();
  win.el.remove();
  win.task.remove();
  windows.delete(win.id);
  if (active === win) {
    active = null;
    next();
  }
  play('close');
  return true;
}
export function closeAll() {
  for (const w of [...windows.values()]) close(w, true);
}

export function fit(win, x = win.el.offsetLeft, y = win.el.offsetTop) {
  const desk = $('#desk');
  if (win.el.classList.contains('max')) return;
  win.el.style.left = Math.max(0, Math.min(x, desk.clientWidth - win.el.offsetWidth)) + 'px';
  win.el.style.top = Math.max(0, Math.min(y, desk.clientHeight - win.el.offsetHeight)) + 'px';
}

function drag(win, handle, resize) {
  const box = win.el,
    desk = $('#desk');
  handle.onpointerdown = (e) => {
    if (e.target.closest('button') || box.classList.contains('max')) return;
    const x = e.clientX,
      y = e.clientY,
      left = box.offsetLeft,
      top = box.offsetTop,
      w = box.offsetWidth,
      h = box.offsetHeight;
    handle.setPointerCapture(e.pointerId);
    desk.classList.add('dragging'); // iframes would swallow the pointer
    handle.onpointermove = (ev) => {
      if (!resize) return fit(win, left + ev.clientX - x, top + ev.clientY - y);
      box.style.width = Math.max(220, Math.min(desk.clientWidth - left, w + ev.clientX - x)) + 'px';
      box.style.height = Math.max(120, Math.min(desk.clientHeight - top, h + ev.clientY - y)) + 'px';
      win.onresize?.();
    };
    handle.onlostpointercapture = () => {
      handle.onpointermove = null;
      desk.classList.remove('dragging');
    };
  };
}

export function launch(id, argument) {
  const key = apps[id].many ? `${id}:${argument?.id ?? argument}` : id;
  const open = windows.get(key);
  if (open) {
    focus(open);
    open.onlaunch?.(argument);
    return open;
  }

  const { title, icon = id, width, height } = { ...apps[id], ...(apps[id].many ? argument : {}) };
  const min = btn('<i class="min"></i>', () => minimize(win)),
    max = btn('<i class="square"></i>', toggle),
    shut = btn('×', () => close(win));
  min.ariaLabel = 'Minimize';
  max.ariaLabel = 'Maximize';
  shut.ariaLabel = 'Close';
  const label = el('span', { textContent: title }),
    bar = el('div', { className: 'title', innerHTML: img(icon, 20) });
  bar.append(label, min, max, shut);
  const body = el('div', { className: 'content' }),
    grip = el('div', { className: 'grip' });
  const box = el('section', { className: `win app-${id}`, ariaLabel: title }, bar, body, grip);
  box.style.width = width + 'px';
  if (height) box.style.height = height + 'px';

  const task = btn(img(icon, 20), () => (active === win ? minimize(win) : focus(win)));
  const taskLabel = el('span', { textContent: title });
  task.append(taskLabel);
  task.title = title;
  const win = {
    id: key,
    el: box,
    body,
    task,
    title(text) {
      label.textContent = taskLabel.textContent = task.title = text;
    },
    close: () => close(win),
  };
  function toggle() {
    box.classList.toggle('max');
    fit(win);
    win.onresize?.();
  }
  bar.ondblclick = (e) => {
    if (!e.target.closest('button')) toggle();
  };
  box.addEventListener('pointerdown', () => {
    if (active !== win) focus(win);
  });
  windows.set(key, win);
  $('#tasks').append(task);
  $('#desk').append(box);
  drag(win, bar, false);
  drag(win, grip, true);
  focus(win);
  apps[id].open(win, argument);
  const desk = $('#desk'),
    n = windows.size - 1,
    room = desk.clientWidth - box.offsetWidth;
  fit(
    win,
    id === 'welcome' && innerWidth > 850 ? room * 0.36 : room / 2 + (n % 5) * 26 - 30,
    (desk.clientHeight - box.offsetHeight) * 0.44 + (n % 5) * 22 - 14,
  );
  play('open');
  return win;
}

/** Lets the file apps know that something was saved, moved or deleted. */
export function filesChanged() {
  for (const w of windows.values()) w.refresh?.();
}

/** A small question on top of everything. Resolves to the button that was pressed. */
export function ask(message, buttons = ['OK'], { title = 'RetroOS', icon = 'face', input } = {}) {
  return new Promise((resolve) => {
    const dialog = el('dialog', { className: 'win active ask' });
    const field = input === undefined ? null : el('input', { type: 'text', value: input, maxLength: 60 });
    const done = (value) => {
      dialog.close();
      dialog.remove();
      resolve(field && value === buttons[0] ? field.value.trim() || null : field ? null : value);
    };
    const row = el(
      'div',
      { className: 'row end' },
      ...buttons.map((b) => {
        const x = btn('', () => done(b));
        x.textContent = b;
        return x;
      }),
    );
    const text = el('div', { className: 'askText', innerHTML: img(icon, 40) }, el('p', { textContent: message }));
    dialog.append(
      el('div', { className: 'title' }, el('span', { textContent: title })),
      el('div', { className: 'content' }, text, ...(field ? [field] : []), row),
    );
    dialog.oncancel = (e) => {
      e.preventDefault();
      done(buttons.at(-1));
    };
    if (field)
      field.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          done(buttons[0]);
        }
      };
    document.body.append(dialog);
    dialog.showModal();
    (field ?? row.firstChild).focus();
    field?.select();
    play(field ? 'notify' : 'error');
  });
}
