import { el, btn, toast, onEnter } from '../../system/ui.js';
import { data, save, freeName, visibleFiles, download } from '../../system/store.js';
import { ask, filesChanged } from '../../system/windows.js';
import { play } from '../../system/sound.js';
import { highlight } from './highlight.js';
import { runJavaScript, runPage } from './runner.js';

const isCode = (f) => !f.png && /\.(js|html|css|json|txt)$/i.test(f.name);
const language = (name) => ({ js: 'JavaScript', html: 'HTML', css: 'CSS', json: 'JSON' })[name.split('.').pop().toLowerCase()] ?? 'Text';
const PAIRS = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };

export const code = {
  id: 'code',
  title: 'RetroCode',
  width: 820,
  height: 540,
  open(win, first) {
    const tree = el('div', { className: 'tree' }),
      tabs = el('div', { className: 'tabs' }),
      numbers = el('pre', { className: 'numbers', ariaHidden: 'true' }),
      colors = el('pre', { className: 'colors', ariaHidden: 'true' });
    const text = el('textarea', { spellcheck: false, wrap: 'off', ariaLabel: 'Code' });
    text.setAttribute('autocapitalize', 'off');
    text.setAttribute('autocomplete', 'off');
    const output = el('div', { className: 'output' }),
      preview = el('div', { className: 'preview', hidden: true }),
      ask1 = el('input', { type: 'text', className: 'bare', ariaLabel: 'Console', autocomplete: 'off', spellcheck: false, placeholder: 'Try 2 + 2' });
    const consoleForm = el('div', { className: 'prompt' }, '›', ask1),
      panelTitle = el('b', { textContent: 'Console' });
    const run = btn('▶ Run', start, 'go'),
      stop = btn('■ Stop', halt, 'halt'),
      place = el('span'),
      lang = el('span'),
      note = el('span', { className: 'grow' });
    stop.disabled = true;
    const open = []; // { file, name, body, dirty }
    let tab = null,
      job = null,
      past = [],
      back = 0;

    // ----- Editor -----
    function paint() {
      const body = text.value;
      colors.innerHTML = highlight(tab?.name ?? '', body) + '\n';
      const n = body.split('\n').length;
      if (numbers.dataset.n !== String(n)) {
        numbers.dataset.n = n;
        numbers.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
      }
      scroll();
    }
    function scroll() {
      colors.style.transform = `translate(${-text.scrollLeft}px, ${-text.scrollTop}px)`;
      numbers.style.transform = `translateY(${-text.scrollTop}px)`;
    }
    function cursor() {
      const before = text.value.slice(0, text.selectionStart).split('\n');
      place.textContent = `Ln ${before.length}, Col ${before.at(-1).length + 1}`;
    }
    function edited() {
      if (!tab) return;
      tab.body = text.value;
      const was = tab.dirty;
      tab.dirty = tab.body !== (tab.file?.body ?? '');
      if (was !== tab.dirty) drawTabs();
      paint();
      cursor();
    }
    const insert = (s, move = 0) => {
      text.setRangeText(s, text.selectionStart, text.selectionEnd, 'end');
      if (move) text.selectionStart = text.selectionEnd += move;
      edited();
    };
    text.oninput = edited;
    text.onscroll = scroll;
    text.onkeyup = text.onclick = text.onfocus = cursor;
    text.onkeydown = (e) => {
      const at = text.selectionStart,
        to = text.selectionEnd,
        v = text.value;
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (e.key === 'Tab') {
        e.preventDefault();
        const from = v.lastIndexOf('\n', at - 1) + 1;
        if (at === to && !e.shiftKey) return insert('  ');
        const block = v.slice(from, to),
          next = e.shiftKey ? block.replace(/^ {1,2}/gm, '') : block.replace(/^/gm, '  ');
        text.setRangeText(next, from, to, 'select');
        if (at === to) text.selectionStart = text.selectionEnd = Math.max(from, at + next.length - block.length);
        edited();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const line = v.slice(v.lastIndexOf('\n', at - 1) + 1, at),
          pad = /^\s*/.exec(line)[0],
          opens = /[{[(]$/.test(line.trimEnd()),
          closes = /^[}\])]/.test(v.slice(to));
        if (opens && closes) insert(`\n${pad}  \n${pad}`, -pad.length - 1);
        else insert('\n' + pad + (opens ? '  ' : ''));
        text.blur();
        text.focus(); // keeps the cursor in view
      } else if (at === to && v[at] === e.key && /[)\]}"'`]/.test(e.key)) {
        e.preventDefault();
        text.selectionStart = text.selectionEnd = at + 1;
      } else if (PAIRS[e.key] && (at !== to || (/^[\s)\]};,]?$/.test(v[at] ?? '') && !(/["'`]/.test(e.key) && /\w/.test(v[at - 1] ?? ''))))) {
        e.preventDefault();
        const inside = v.slice(at, to);
        insert(e.key + inside + PAIRS[e.key], -1);
      } else if (e.key === 'Backspace' && at === to && PAIRS[v[at - 1]] && PAIRS[v[at - 1]] === v[at]) {
        e.preventDefault();
        text.setRangeText('', at - 1, at + 1, 'end');
        edited();
      }
    };

    // ----- Files -----
    function show(t) {
      if (tab) tab.spot = [text.selectionStart, text.scrollTop];
      tab = t;
      text.disabled = !t;
      text.value = t?.body ?? '';
      if (t?.spot) {
        text.selectionStart = text.selectionEnd = t.spot[0];
        text.scrollTop = t.spot[1];
      } else text.selectionStart = text.selectionEnd = 0;
      lang.textContent = t ? language(t.name) : '';
      run.disabled = !t || !/\.(js|html)$/i.test(t.name);
      win.title(t ? `${t.name} - RetroCode` : 'RetroCode');
      drawTabs();
      drawTree();
      paint();
      cursor();
    }
    function openFile(file) {
      let t = open.find((x) => x.file === file);
      if (!t) {
        t = { file, name: file.name, body: file.body, dirty: false };
        open.push(t);
      }
      show(t);
    }
    function drawTabs() {
      tabs.replaceChildren(
        ...open.map((t) => {
          const name = btn('', () => show(t), 'tab' + (t === tab ? ' on' : ''));
          name.textContent = t.name + (t.dirty ? ' •' : '');
          const x = btn('×', () => shut(t), 'shut' + (t === tab ? ' on' : ''));
          x.ariaLabel = `Close ${t.name}`;
          return el('span', {}, name, x);
        }),
      );
    }
    function drawTree() {
      tree.replaceChildren(
        el(
          'div',
          { className: 'treeHead' },
          el('b', { textContent: 'Files' }),
          Object.assign(btn('+', create, ''), { ariaLabel: 'New file', title: 'New file' }),
        ),
        ...visibleFiles()
          .filter(isCode)
          .map((f) => {
            const b = btn('', () => openFile(f), 'leaf' + (tab?.file === f ? ' on' : ''));
            b.append(
              el('i', { className: language(f.name), textContent: { JavaScript: 'JS', HTML: '<>', CSS: '#', JSON: '{}' }[language(f.name)] ?? '≡' }),
              f.name,
            );
            return b;
          }),
      );
    }
    async function create() {
      let name = await ask('What’s the new file called? End it with .js or .html to run it.', ['Create', 'Cancel'], {
        title: 'New file',
        icon: 'code',
        input: freeName('program', '.js'),
      });
      if (!name) return;
      name = name.replaceAll('/', '-');
      if (!/\.\w+$/.test(name)) name += '.js';
      if (data.files.some((f) => f.name.toLowerCase() === name.toLowerCase())) return toast('There’s already a file with that name.');
      const file = { name, body: /\.html$/i.test(name) ? '<h1>Hello!</h1>\n' : '' };
      data.files.push(file);
      save();
      filesChanged();
      openFile(file);
      text.focus();
    }
    function store() {
      if (!tab) return;
      if (!data.files.includes(tab.file)) data.files.push(tab.file);
      tab.file.body = tab.body;
      tab.file.trash = false;
      if (save()) {
        tab.dirty = false;
        note.textContent = `Saved ${tab.name}`;
        setTimeout(() => {
          note.textContent = '';
        }, 2500);
      } else toast('Could not save. Download the file so you don’t lose it.');
      drawTabs();
      filesChanged();
    }
    const lose = async (list) =>
      !list.length ||
      (await ask(
        `${list.map((t) => t.name).join(', ')} ${list.length > 1 ? 'have' : 'has'} changes you haven’t saved. Close anyway?`,
        ['Close', 'Keep editing'],
        { icon: 'code' },
      )) === 'Close';
    async function shut(t) {
      if (!(await lose(t.dirty ? [t] : []))) return;
      const i = open.indexOf(t);
      open.splice(i, 1);
      if (t === tab) {
        tab = null;
        show(open[Math.min(i, open.length - 1)] ?? null);
      } else drawTabs();
    }

    // ----- Running -----
    function print({ type, text: message }) {
      if (type === 'clear') return output.replaceChildren();
      const near = output.scrollHeight - output.scrollTop - output.clientHeight < 30;
      const last = output.lastChild;
      if (type !== 'in' && last?.dataset.key === type + message) {
        last.dataset.n = Number(last.dataset.n || 1) + 1;
      } else {
        const row = el('div', { className: 'line ' + type, textContent: message });
        row.dataset.key = type + message;
        output.append(row);
        if (output.children.length > 1000) output.firstChild.remove();
      }
      if (near) output.scrollTop = output.scrollHeight;
    }
    function halt() {
      job?.stop();
      job = null;
      stop.disabled = true;
      if (!preview.hidden) {
        preview.replaceChildren();
        view(false);
      }
    }
    function view(page) {
      preview.hidden = !page;
      output.hidden = consoleForm.hidden = page;
      panelTitle.textContent = page ? 'Preview' : 'Console';
      win.el.classList.toggle('previewing', page);
    }
    function start() {
      if (!tab || run.disabled) return;
      halt();
      output.replaceChildren();
      stop.disabled = false;
      play('click');
      if (/\.html$/i.test(tab.name)) {
        view(true);
        job = runPage(tab.body, preview, (m) => {
          print(m);
          if (m.type === 'error') note.textContent = m.text;
        });
        return;
      }
      view(false);
      job = runJavaScript(tab.body, (m) => {
        if (m.type === 'done') {
          if (m.ok) print({ type: 'done', text: `Ran in ${m.text}` });
        } else print(m);
      });
    }
    onEnter(ask1, () => {
      const line = ask1.value.trim();
      if (!line) return;
      past.push(line);
      back = past.length;
      ask1.value = '';
      print({ type: 'in', text: line });
      if (!job) {
        job = runJavaScript('', (m) => {
          if (m.type === 'done') job?.say(line);
          else print(m);
        });
        stop.disabled = false;
      } else job.say(line);
    });
    ask1.onkeydown = (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        back = Math.max(0, Math.min(past.length, back + (e.key === 'ArrowUp' ? -1 : 1)));
        ask1.value = past[back] ?? '';
      }
    };

    win.el.addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        start();
      }
      if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        store();
      }
    });
    win.body.classList.add('ide');
    win.body.append(
      tree,
      el(
        'div',
        { className: 'main' },
        el(
          'div',
          { className: 'top' },
          tabs,
          el(
            'div',
            { className: 'runner' },
            run,
            stop,
            btn('Save', store, ''),
            btn('Download', () => tab && download({ name: tab.name, body: tab.body }), ''),
          ),
        ),
        el('div', { className: 'editor' }, el('div', { className: 'gutter' }, numbers), el('div', { className: 'paper' }, colors, text)),
        el('div', { className: 'panel' }, el('div', { className: 'panelHead' }, panelTitle), output, consoleForm, preview),
      ),
      el('div', { className: 'bottom' }, note, place, lang),
    );
    win.refresh = () => {
      for (const t of open)
        if (!t.dirty && t.file.body !== t.body) {
          t.body = t.file.body;
          if (t === tab) {
            text.value = t.body;
            paint();
          }
        }
      drawTree();
    };
    win.onlaunch = (f) => {
      if (f) openFile(f);
      else if (f === null) create();
    };
    win.canClose = () => lose(open.filter((t) => t.dirty));
    win.dirty = () => open.some((t) => t.dirty);
    win.onclose = halt;
    const start0 = first ?? visibleFiles().find((f) => f.name === 'hello.js') ?? visibleFiles().find(isCode);
    if (start0) openFile(start0);
    else show(null);
    if (first === null) create();
  },
};
