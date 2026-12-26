import { $, btn, toast } from './ui.js';
import { img } from '../art/icons.js';
import { data, save } from './store.js';
import { play } from './sound.js';
import { app, launch, windows } from './windows.js';
import { shutDown } from './boot.js';

const MENU = ['code', 'terminal', 'notes', 'paint', 'music', 'mines', 'orbit', 'calculator', '-', 'hub', 'documents', 'computer', 'settings', 'welcome'];
const DESKTOP = ['computer', 'documents', 'code', 'terminal', 'paint', 'music', 'notes', 'mines', 'trash'];

export function hideMenu() {
  $('#menu').hidden = true;
  $('#start').classList.remove('pressed');
  $('#start').ariaExpanded = 'false';
}

export function showSound() {
  $('#sound').innerHTML = img(data.sound ? 'sound' : 'mute', 21);
  $('#sound').ariaPressed = String(data.sound);
  for (const w of windows.values()) w.refresh?.();
}

export function startTaskbar(projects) {
  $('#start').innerHTML = img('logo', 25) + 'Start';
  $('#start').onclick = () => {
    const open = $('#menu').hidden;
    $('#menu').hidden = !open;
    $('#start').classList.toggle('pressed', open);
    $('#start').ariaExpanded = String(open);
    play('click');
  };
  const go = (id, argument) => () => {
    hideMenu();
    launch(id, argument);
  };
  for (const id of MENU) $('#menu').append(id === '-' ? document.createElement('hr') : btn(img(app(id).icon ?? id, 28) + app(id).title, go(id), ''));
  $('#menu').append(
    document.createElement('hr'),
    btn(
      img('power', 28) + 'Shut down',
      () => {
        hideMenu();
        shutDown();
      },
      '',
    ),
  );

  for (const id of DESKTOP) $('#icons').append(btn(img(app(id).icon ?? id, 48) + `<span>${app(id).title}</span>`, go(id), 'shortcut'));
  for (const p of projects.filter((x) => x.desktop)) $('#icons').append(btn(img(p.icon, 48) + `<span>${p.title}</span>`, go('web', p), 'shortcut'));
  $('#icons').append(btn(img('hub', 48) + `<span>${app('hub').title}</span>`, go('hub'), 'shortcut'));

  $('#sound').onclick = () => {
    data.sound = !data.sound;
    save();
    showSound();
    play('notify');
  };
  $('#full').innerHTML = img('full', 20);
  $('#full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      toast('Full screen is not available here.');
    }
  };
  showSound();
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#menu, #start')) hideMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideMenu();
  });
  const clock = () => {
    const now = new Date();
    $('#clock').textContent = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    $('#clock').title = now.toLocaleDateString('en-US', { dateStyle: 'full' });
  };
  clock();
  setInterval(clock, 5000);
}
