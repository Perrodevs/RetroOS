import { el, btn, toast } from '../system/ui.js';
import { audio } from '../system/sound.js';
import { songs, playSong, stopMusic, songTime } from '../system/music.js';
import { canvas } from '../art/pen.js';

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export const music = {
  id: 'music',
  title: 'RetroMusic',
  width: 400,
  height: 470,
  open(win) {
    const list = songs.map((s, i) => ({ title: s.title, song: i, seconds: s.seconds }));
    const player = new Audio();
    let index = 0,
      state = 'stopped',
      wired = false,
      frame;
    const show = canvas(190, 60),
      c = show.getContext('2d');
    show.className = 'scope';
    const title = el('b'),
      time = el('span'),
      names = el('div', { className: 'files down' });
    const seek = el('input', { type: 'range', min: 0, max: 1000, value: 0, ariaLabel: 'Position' });
    const picker = el('input', { type: 'file', multiple: true, accept: 'audio/*' });
    const track = () => list[index],
      length = () => track().seconds || player.duration || 0,
      now = () => (track().url ? player.currentTime : state === 'playing' ? songTime() : held);
    let held = 0;

    function start(i, from = 0) {
      halt();
      index = (i + list.length) % list.length;
      held = from;
      if (track().url) {
        const a = audio();
        if (a && !wired) {
          a.ctx.createMediaElementSource(player).connect(a.analyser);
          wired = true;
        }
        if (player.src !== track().url) player.src = track().url;
        player.currentTime = from;
        player.play().catch(() => {
          state = 'stopped';
          draw();
          toast('This file can’t be played.');
        });
      } else if (!playSong(track().song, () => start(index + 1), from)) return toast('This browser can’t play sound.');
      state = 'playing';
      draw();
    }
    function halt() {
      stopMusic();
      player.pause();
    }
    function pause() {
      held = now();
      halt();
      state = 'paused';
      draw();
    }
    const toggle = () => (state === 'playing' ? pause() : start(index, held));
    const button = btn('▶', toggle, 'up big');
    const step = (n) => () => {
      if (state === 'playing') start(index + n);
      else {
        index = (index + n + list.length) % list.length;
        held = 0;
        draw();
      }
    };

    function draw() {
      title.textContent = track().title;
      button.textContent = state === 'playing' ? '❚❚' : '▶';
      button.ariaLabel = state === 'playing' ? 'Pause' : 'Play';
      names.replaceChildren(
        ...list.map((s, i) => {
          const b = btn('', () => start(i), 'entry' + (i === index ? ' current' : ''));
          b.append(el('span', { textContent: `${i + 1}. ${s.title}` }), s.seconds ? clock(s.seconds) : '');
          return b;
        }),
      );
    }
    const bars = new Uint8Array(1024);
    function animate() {
      frame = requestAnimationFrame(animate);
      if (win.el.hidden) return;
      const t = now(),
        n = length();
      if (document.activeElement !== seek || state === 'playing') seek.value = n ? (t / n) * 1000 : 0;
      time.textContent = `${clock(t)} / ${clock(n)}`;
      c.fillStyle = '#0c1024';
      c.fillRect(0, 0, 190, 60);
      if (state === 'playing') audio().analyser.getByteFrequencyData(bars);
      else bars.fill(0);
      for (let i = 0; i < 31; i++) {
        // Each bar is a little higher than the last, the way we hear notes.
        const v = Math.round((Math.max(...bars.subarray(Math.floor(2 * 1.19 ** i), Math.floor(2 * 1.19 ** (i + 1)) + 1)) / 255) ** 1.6 * 17);
        for (let j = 0; j < 18; j++) {
          c.fillStyle = j < v ? (j > 13 ? '#ff5294' : j > 9 ? '#ffcd39' : '#69ffd9') : '#161c38';
          c.fillRect(3 + i * 6, 55 - j * 3, 5, 2);
        }
      }
    }
    seek.onchange = () => {
      const at = (seek.value / 1000) * length();
      if (state === 'playing') start(index, at);
      else held = at;
    };
    player.onended = () => start(index + 1);
    picker.onchange = () => {
      if (!picker.files.length) return;
      const first = list.length;
      for (const f of picker.files) list.push({ title: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f) });
      picker.value = '';
      start(first);
    };
    win.body.append(
      el('div', { className: 'screen' }, el('div', { className: 'row' }, title, time), show),
      seek,
      el(
        'div',
        { className: 'tools center' },
        btn('◀◀', step(-1)),
        button,
        btn('▶▶', step(1)),
        btn('Add songs…', () => picker.click()),
      ),
      names,
    );
    win.onclose = () => {
      halt();
      cancelAnimationFrame(frame);
      list.forEach((s) => s.url && URL.revokeObjectURL(s.url));
    };
    draw();
    animate();
  },
};
