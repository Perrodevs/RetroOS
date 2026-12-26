import { el, btn, toast } from '../../system/ui.js';
import { img } from '../../art/icons.js';
import { data, save, freeName, kind } from '../../system/store.js';
import { launch, filesChanged } from '../../system/windows.js';
import { highlight } from '../code/highlight.js';
import { projects } from '../projects.js';
import { USER, profile, readme, tree, folder, fileText, rawUrl, repoUrl, ago } from './github.js';

const COLORS = {
  JavaScript: '#e8c51d',
  TypeScript: '#3178c6',
  HTML: '#e34c26',
  CSS: '#663399',
  Python: '#3572a5',
  Rust: '#c98b63',
  Swift: '#f05138',
  'C++': '#f34b7d',
  Lua: '#000080',
  PowerShell: '#012456',
};
const link = (text, href, className = 'up button') => el('a', { className, textContent: text, href, target: '_blank', rel: 'noopener' });
const known = (name) => projects.find((p) => p.id === name.toLowerCase());
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const size = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`);

function language(name) {
  const dot = el('i', { className: 'dot' });
  dot.style.background = COLORS[name] ?? '#777';
  return el('span', {}, dot, name);
}

/** Shows a README in a frame where nothing can run. */
function readmeFrame(html, repo) {
  const page = new DOMParser().parseFromString(html, 'text/html'),
    relative = (u) => u && !/^([a-z][a-z\d+.-]*:|\/\/|#)/i.test(u);
  const clean = (u) => u.replace(/^(\.?\/)+/, '');
  for (const x of page.querySelectorAll('img[src], source[src], video[src]'))
    if (relative(x.getAttribute('src'))) x.setAttribute('src', `https://raw.githubusercontent.com/${USER}/${repo}/HEAD/${clean(x.getAttribute('src'))}`);
  for (const x of page.querySelectorAll('source[srcset]'))
    if (relative(x.getAttribute('srcset')))
      x.setAttribute('srcset', `https://raw.githubusercontent.com/${USER}/${repo}/HEAD/${clean(x.getAttribute('srcset'))}`);
  for (const a of page.querySelectorAll('a[href]')) {
    const to = a.getAttribute('href');
    if (to.startsWith('#')) {
      a.setAttribute('href', '#user-content-' + to.slice(1));
      a.target = '_self';
    } else if (relative(to)) a.setAttribute('href', `${repoUrl(repo)}/blob/HEAD/${clean(to)}`);
  }
  for (const x of page.querySelectorAll('.anchor')) x.remove();
  const frame = el('iframe', { title: `${repo} README`, className: 'down' });
  frame.setAttribute('sandbox', 'allow-popups allow-popups-to-escape-sandbox');
  frame.srcdoc = `<!doctype html><base target="_blank"><style>
    body{margin:0;padding:18px 22px;background:#fff;color:#111;font:15px/1.55 Tahoma,Arial,sans-serif;overflow-wrap:anywhere}
    article{max-width:760px}h1,h2,h3{line-height:1.25}h1{font-size:25px;margin-top:0}h2{font-size:20px;border-bottom:2px groove #fff;padding-bottom:5px}h3{font-size:16px}
    a{color:#0b2fb8}img,video{max-width:100%;height:auto}pre{padding:12px;overflow:auto;background:#1b1d33;color:#d6d9f5}code{font:13px/1.5 Menlo,Consolas,'Courier New',monospace}
    :not(pre)>code{padding:1px 4px;background:#e4e4ea}table{border-collapse:collapse}td,th{padding:6px 10px;border:1px solid #999;text-align:left}blockquote{margin-left:0;padding-left:14px;border-left:4px solid #c6c6c6}svg.octicon{display:none}
  </style>${page.body.innerHTML}`;
  return frame;
}

export const hub = {
  id: 'hub',
  title: 'RetroHub',
  width: 880,
  height: 580,
  open(win) {
    const side = el('aside', { className: 'who' }),
      main = el('div', { className: 'repos' }),
      status = el('div', { className: 'status' });
    let all = [],
      words = '',
      picked = '',
      turn = 0;
    win.body.append(el('div', { className: 'hub' }, side, main), status);

    // ----- Profile -----
    function drawProfile(user) {
      const face = el('img', { className: 'avatar down', alt: '', width: 128, height: 128, src: img('face', 32).match(/src="([^"]+)"/)[1] });
      if (user.avatar) {
        // A small copy of the picture, enlarged: pixel art for free.
        const photo = new Image();
        photo.onload = () => {
          face.src = photo.src;
        };
        photo.src = user.avatar + (user.avatar.includes('?') ? '&' : '?') + 's=48';
      }
      side.replaceChildren(face, el('div', {}, el('h2', { textContent: user.name }), el('span', { textContent: '@' + user.login })));
      if (user.bio) side.append(el('p', { textContent: user.bio }));
      if (user.followers !== undefined)
        side.append(
          el(
            'p',
            {},
            el('b', { textContent: user.followers }),
            user.followers === 1 ? ' follower, ' : ' followers, ',
            el('b', { textContent: user.following }),
            ' following',
          ),
        );
      side.append(link('Follow on GitHub', `https://github.com/${user.login}`));
      if (/^https:\/\//.test(user.blog ?? '')) side.append(link('Website', user.blog));
    }

    // ----- List -----
    function drawList() {
      turn++;
      win.body.classList.remove('reading');
      const search = el('input', { type: 'text', className: 'grow', value: words, placeholder: 'Find a project', ariaLabel: 'Find a project' });
      const list = el('div', { className: 'files down' }),
        tabs = el('div', { className: 'tools' });
      const counts = {};
      for (const r of all) if (r.language) counts[r.language] = (counts[r.language] ?? 0) + 1;
      for (const name of [
        '',
        ...Object.keys(counts)
          .sort((a, b) => counts[b] - counts[a])
          .slice(0, 5),
      ]) {
        const b = btn(
          '',
          () => {
            picked = name;
            tabs.querySelectorAll('button').forEach((x) => x.classList.toggle('pressed', x === b));
            fill();
          },
          'up' + (name === picked ? ' pressed' : ''),
        );
        b.textContent = name || 'All';
        tabs.append(b);
      }
      function fill() {
        const q = words.trim().toLowerCase(),
          some = all.filter((r) => (!picked || r.language === picked) && `${r.name} ${r.about} ${r.language}`.toLowerCase().includes(q));
        list.replaceChildren(
          ...some.map((r) => {
            const b = btn(img(known(r.name)?.icon ?? (r.page ? 'web' : 'hub'), 34), () => drawRepo(r), 'entry');
            const facts = el('small', { className: 'facts' });
            if (r.language) facts.append(language(r.language));
            if (r.stars) facts.append(el('span', { textContent: `★ ${r.stars}` }));
            if (r.pushed) facts.append(el('span', { textContent: `Updated ${ago(r.pushed)}` }));
            b.append(el('span', {}, el('b', { textContent: r.name }), el('small', { textContent: r.about }), facts));
            return b;
          }),
        );
        if (!some.length) list.append(el('p', { textContent: 'No project matches that.' }));
      }
      search.oninput = () => {
        words = search.value;
        fill();
      };
      main.replaceChildren(
        el(
          'div',
          { className: 'tools' },
          search,
          btn('Reload', () => load(true)),
        ),
        tabs,
        list,
      );
      fill();
    }

    // ----- One repository -----
    function drawRepo(repo) {
      const mine = ++turn,
        view = el('div', { className: 'view' }),
        here = () => mine === turn && win.body.isConnected;
      const app = known(repo.name),
        page = app?.url ?? repo.page;
      const show = (...nodes) => {
        if (here()) view.replaceChildren(...nodes);
      };
      const wait = () => show(el('p', { textContent: 'Loading…' }));
      const fail = (e, retry) =>
        show(el('p', { textContent: e.message }), el('div', { className: 'row' }, btn('Try again', retry), link('Open on GitHub', repoUrl(repo.name))));

      async function openReadme() {
        pick(about);
        wait();
        try {
          const html = await readme(repo.name);
          if (now === about) show(html ? readmeFrame(html, repo.name) : el('p', { textContent: 'This project has no README yet.' }));
        } catch (e) {
          if (now === about) fail(e, openReadme);
        }
      }
      async function openFolder(at = '') {
        pick(files);
        wait();
        try {
          const list = await tree(repo.name);
          if (now !== files) return;
          const box = el('div', { className: 'files down' });
          for (const f of folder(list, at)) {
            const b = btn(
              img(f.folder ? 'docs' : /\.(png|jpe?g|gif|webp|svg|ico)$/i.test(f.name) ? 'paint' : 'text', 22),
              () => (f.folder ? openFolder(f.path) : openFile(f)),
              'entry',
            );
            b.append(el('span', { textContent: f.name }), f.folder ? '' : size(f.size));
            box.append(b);
          }
          show(crumbs(at), box);
        } catch (e) {
          if (now === files) fail(e, () => openFolder(at));
        }
      }
      function crumbs(path) {
        const row = el(
          'div',
          { className: 'crumbs' },
          btn('', () => openFolder(''), ''),
        );
        row.firstChild.textContent = repo.name;
        const parts = path.split('/').filter(Boolean),
          end = path.endsWith('/') ? parts.length : parts.length - 1;
        parts.forEach((part, i) => {
          const b = btn('', () => openFolder(parts.slice(0, i + 1).join('/') + '/'), '');
          b.textContent = part;
          b.disabled = i >= end;
          row.append('/', b);
        });
        return row;
      }
      async function openFile(f) {
        const row = crumbs(f.path),
          away = link('Open on GitHub', `${repoUrl(repo.name)}/blob/HEAD/${f.path.split('/').map(encodeURIComponent).join('/')}`);
        if (/\.(png|jpe?g|gif|webp|svg|ico)$/i.test(f.name)) {
          row.append(away);
          return show(row, el('div', { className: 'picture down' }, el('img', { src: rawUrl(repo.name, f.path), alt: f.name })));
        }
        if (f.size > 400000) {
          row.append(away);
          return show(row, el('p', { textContent: `This file is ${size(f.size)}, too big to show here.` }));
        }
        wait();
        try {
          const body = await fileText(repo.name, f.path);
          if (now !== files) return;
          if (body.includes('\0') || body.includes('\uFFFD')) {
            row.append(away);
            return show(row, el('p', { textContent: 'This isn’t a text file, so there’s nothing to read.' }));
          }
          if (/\.(js|html|css|json|txt)$/i.test(f.name))
            row.append(
              btn('Copy to Documents', () => {
                const dot = f.name.lastIndexOf('.'),
                  copy = { name: freeName(f.name.slice(0, dot), f.name.slice(dot)), body };
                data.files.push(copy);
                if (!save()) {
                  data.files.pop();
                  return toast('This browser has no room left.');
                }
                filesChanged();
                launch(kind(copy), copy);
              }),
            );
          row.append(away);
          show(
            row,
            el('pre', { className: 'source down', tabIndex: 0, innerHTML: highlight(f.name.replace(/\.(mjs|cjs|jsx|tsx?|swift|rs|cpp|c|h)$/i, '.js'), body) }),
          );
        } catch (e) {
          if (now === files) fail(e, () => openFile(f));
        }
      }

      let now;
      const about = btn('README', openReadme),
        files = btn('Files', () => openFolder());
      const pick = (b) => {
        now = b;
        about.classList.toggle('pressed', b === about);
        files.classList.toggle('pressed', b === files);
      };
      const tools = el('div', { className: 'tools' }, btn('◀ Projects', drawList), about, files, el('span', { className: 'grow' }));
      if (page)
        tools.append(
          btn(
            '▶ Open it',
            () => launch('web', app ?? { id: repo.name, title: repo.name, icon: 'web', url: page, repo: repoUrl(repo.name), width: 920, height: 600 }),
            'up go',
          ),
        );
      tools.append(link('GitHub', repoUrl(repo.name)));
      const facts = el('div', { className: 'facts' });
      if (repo.language) facts.append(language(repo.language));
      if (repo.stars) facts.append(el('span', { textContent: plural(repo.stars, 'star') }));
      if (repo.forks) facts.append(el('span', { textContent: plural(repo.forks, 'fork') }));
      if (repo.license) facts.append(el('span', { textContent: `${repo.license} license` }));
      if (repo.pushed) facts.append(el('span', { textContent: `Updated ${ago(repo.pushed)}` }));
      main.replaceChildren(tools, el('div', { className: 'head' }, el('h2', { textContent: repo.name }), el('div', { textContent: repo.about }), facts), view);
      win.body.classList.add('reading');
      openReadme();
    }

    async function load(again) {
      const mine = ++turn;
      status.textContent = 'Asking GitHub…';
      try {
        const got = await profile(again);
        if (mine !== turn) return;
        all = got.repos;
        drawProfile(got.user);
        drawList();
        status.textContent = got.warning ? `${got.warning} This is the copy from ${ago(got.at)}.` : `${plural(all.length, 'public project')}, live from GitHub`;
      } catch (e) {
        if (mine !== turn) return;
        // Without GitHub there are still the projects RetroOS knows by heart.
        all = projects.map((p) => ({ name: p.id, about: p.about, page: p.url, language: '', stars: 0, forks: 0 }));
        drawProfile({ login: USER, name: 'poshoDEV' });
        drawList();
        status.textContent = `${e.message} Showing a few projects saved in RetroOS.`;
      }
    }
    side.append(el('p', { textContent: 'Loading…' }));
    load();
  },
};
