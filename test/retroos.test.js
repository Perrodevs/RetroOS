import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../src/js/apps/mines-game.js';
import { highlight } from '../src/js/apps/code/highlight.js';
import { samples } from '../src/js/apps/code/samples.js';
import { songs } from '../src/js/system/music.js';
import { tidy, folder, ago } from '../src/js/apps/hub/github.js';
import { data, kind, freeName } from '../src/js/system/store.js';

test('Minesweeper: the first click is safe and every number is right', () => {
  for (let round = 0; round < 200; round++) {
    const first = round % 256, game = newGame(16, 16, 48);
    game.dig(first);
    assert.notEqual(game.state, 'lost');
    assert.equal(game.cells[first].near, 0);
    assert.equal(game.cells.filter((c) => c.mine).length, 48);
    game.cells.forEach((c, i) => {
      let near = 0;
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
        const u = (i % 16) + x, v = Math.floor(i / 16) + y;
        if ((x || y) && u >= 0 && u < 16 && v >= 0 && v < 16 && game.cells[v * 16 + u].mine) near++;
      }
      assert.equal(c.near, near);
    });
  }
});

test('Minesweeper: opening everything else wins, a mine loses, a flag protects', () => {
  const win = newGame(9, 9, 10);
  win.dig(0);
  win.cells.forEach((c, i) => { if (!c.mine && !c.open) win.dig(i); });
  assert.equal(win.state, 'won');
  const lose = newGame(9, 9, 10);
  lose.dig(0);
  const mine = lose.cells.findIndex((c) => c.mine);
  lose.mark(mine); lose.dig(mine);
  assert.equal(lose.state, 'playing');
  lose.mark(mine); lose.dig(mine);
  assert.equal(lose.state, 'lost');
});

test('Highlighting never changes the code and never lets HTML through', () => {
  const plain = (s) => s.replace(/<\/?i[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const tricky = ['<img src=x onerror=alert(1)>', "const a = '<b>' // </i>", '`${1}', '/* open', '<script>let a = "</b>"', '<style>a{color:red', '&lt;'];
  for (const { name, body } of [...samples, ...tricky.flatMap((body) => ['a.js', 'a.html', 'a.css', 'a.txt'].map((name) => ({ name, body })))]) {
    const out = highlight(name, body);
    assert.equal(plain(out), body);
    assert.deepEqual(out.match(/<(?!\/?i\b)[^>]*>/g), null);
  }
});

test('Songs: the melody lasts exactly as long as the chords', () => {
  for (const song of songs) {
    assert.equal(song.steps, song.chords.length * 16, song.title);
    for (const n of song.lead) assert.ok(n.midi > 50 && n.midi < 100, song.title);
  }
});

test('Files: names are never repeated and each one opens in its app', () => {
  assert.equal(freeName('hello', '.js'), 'hello 2.js');
  assert.equal(kind({ name: 'a.png', png: true }), 'paint');
  assert.equal(kind({ name: 'a.html' }), 'code');
  assert.equal(kind({ name: 'a.txt' }), 'notes');
  assert.equal(new Set(data.files.map((f) => f.name)).size, data.files.length);
});

test('RetroHub: only their own public projects, newest first', () => {
  const repo = (name, more = {}) => ({ name, fork: false, private: false, description: null, language: null, stargazers_count: 0, forks_count: 0, pushed_at: '2026-01-01T00:00:00Z', license: null, homepage: null, has_pages: true, ...more });
  const { user, repos } = tidy({ login: 'Ann', name: null, bio: null, blog: '' }, [repo('Ann'), repo('copy', { fork: true }), repo('old'), repo('new', { pushed_at: '2026-02-01T00:00:00Z', homepage: 'javascript:alert(1)' }), repo('ann.github.io'), repo('plain', { has_pages: false, homepage: 'https://a.b/' })]);
  assert.equal(user.name, 'Ann');
  assert.deepEqual(repos.map((r) => [r.name, r.page]), [['new', 'https://ann.github.io/new/'], ['old', 'https://ann.github.io/old/'], ['ann.github.io', 'https://ann.github.io/'], ['plain', 'https://a.b/']]);
});

test('RetroHub: folders come first and dates read well', () => {
  const files = ['z.txt', 'src/a.js', 'src/b/c.js', 'a.md'].map((path) => ({ path, size: 1 }));
  assert.deepEqual(folder(files, '').map((f) => f.path), ['src/', 'a.md', 'z.txt']);
  assert.deepEqual(folder(files, 'src/').map((f) => f.path), ['src/b/', 'src/a.js']);
  const now = Date.parse('2026-03-10T12:00:00Z');
  assert.equal(ago('2026-03-09T12:00:00Z', now), 'yesterday');
  assert.equal(ago('2026-03-10T09:00:00Z', now), '3 hours ago');
  assert.equal(ago('2026-03-10T11:59:50Z', now), 'just now');
});
