import { $, el, btn, onEnter } from './ui.js';
import { img } from '../art/icons.js';
import { data, save } from './store.js';
import { audio, play } from './sound.js';
import { closeAll, launch } from './windows.js';
import { stopMusic } from './music.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const screen = $('#screen');

function show(...nodes) {
  screen.replaceChildren(...nodes);
}
/** Waits, unless the person clicks or presses a key to move on. */
function pause(ms) {
  return new Promise((resolve) => {
    const end = () => {
      clearTimeout(timer);
      screen.removeEventListener('pointerdown', end);
      removeEventListener('keydown', end);
      resolve();
    };
    const timer = setTimeout(end, ms);
    screen.addEventListener('pointerdown', end);
    addEventListener('keydown', end);
  });
}

function powerScreen() {
  return new Promise((resolve) => {
    const button = btn(
      img('power', 64),
      async () => {
        audio();
        resolve();
      },
      'powerButton',
    );
    button.ariaLabel = 'Turn on RetroOS';
    show(
      el('div', { className: 'off' }, el('div', { className: 'crt', innerHTML: img('pc', 160) }), button, el('p', { textContent: 'Press the power button' })),
    );
    button.focus();
  });
}

async function selfTest() {
  const pre = el('pre', { className: 'bios' });
  show(pre);
  play('post');
  const cores = navigator.hardwareConcurrency || 1;
  const lines = [
    'RetroBIOS v2.0\n',
    `Processor ......... ${cores} core${cores > 1 ? 's' : ''}\n`,
    `Display ........... ${innerWidth} x ${innerHeight}\n`,
    `Disk C: ........... ${data.files.length} files\n`,
    'Cat ............... ' + (data.cat ? 'present\n' : 'on vacation\n'),
    '\nStarting RetroOS...',
  ];
  let skip = false;
  const key = () => {
    skip = true;
  };
  screen.addEventListener('pointerdown', key, { once: true });
  for (const line of lines) {
    pre.textContent += line;
    if (!skip) await wait(170);
  }
  if (!skip) await wait(420);
}

async function splash() {
  show(
    el(
      'div',
      { className: 'splash' },
      el('div', { innerHTML: img('logo', 96) }),
      el('h1', { innerHTML: 'Retro<b>OS</b>' }),
      el('div', { className: 'progress', innerHTML: '<i></i>' }),
      el('p', { textContent: 'An entire desktop, drawn with code' }),
    ),
  );
  await pause(2500);
}

function login() {
  return new Promise((resolve) => {
    const name = el('input', { type: 'text', maxLength: 24, value: data.name, autocomplete: 'off', placeholder: 'Your name' });
    name.setAttribute('aria-label', 'Your name');
    const done = () => {
      data.name = name.value.trim() || 'Guest';
      save();
      resolve();
    };
    onEnter(name, done);
    show(
      el(
        'div',
        { className: 'login' },
        el('div', { innerHTML: img('face', 96) }),
        el('h1', { textContent: 'Who’s using RetroOS?' }),
        el('div', { className: 'row' }, name, btn('Log in', done)),
        el('p', { textContent: 'It’s only saved in this browser.' }),
      ),
    );
    name.focus();
  });
}

async function enter() {
  if (!data.name) await login();
  show(el('div', { className: 'login' }, el('div', { innerHTML: img('face', 96) }), el('h1', { textContent: `Welcome, ${data.name}` })));
  play('startup');
  await pause(1300);
  screen.classList.add('gone');
  await wait(450);
  screen.hidden = true;
  show();
  if (data.startup) launch('welcome');
}

export async function boot() {
  screen.hidden = false;
  screen.classList.remove('gone');
  // Browsers only allow sound after a click, and a power button is the natural one.
  await powerScreen();
  if (data.boot) {
    await selfTest();
    await splash();
  }
  await enter();
}

export async function shutDown() {
  screen.hidden = false;
  screen.classList.remove('gone');
  show(el('div', { className: 'login' }, el('div', { innerHTML: img('face', 96) }), el('h1', { textContent: `See you, ${data.name}` })));
  stopMusic();
  play('shutdown');
  closeAll();
  await wait(2300);
  await boot();
}
