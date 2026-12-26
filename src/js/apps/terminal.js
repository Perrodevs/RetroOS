import { el, onEnter } from '../system/ui.js';
import { img } from '../art/icons.js';
import { data, visibleFiles, findFile } from '../system/store.js';
import { launch } from '../system/windows.js';
import { shutDown } from '../system/boot.js';
import { runJavaScript } from './code/runner.js';
import { projects } from './projects.js';

const APPS = {
  code: 'code',
  notes: 'notes',
  paint: 'paint',
  music: 'music',
  mines: 'mines',
  orbit: 'orbit',
  calc: 'calculator',
  files: 'documents',
  github: 'hub',
  settings: 'settings',
};
const HELP = `dir              list your files
type NAME        read a file
run NAME.js      run a program
js CODE          run one line of JavaScript
projects         things poshoDEV has made
date, whoami, echo TEXT, neofetch, cls, shutdown

Apps: ${Object.keys(APPS).join(', ')}`;

export const terminal = {
  id: 'terminal',
  title: 'Terminal',
  icon: 'term',
  width: 560,
  height: 380,
  open(win) {
    const log = el('pre'),
      field = el('input', { type: 'text', className: 'bare', autocomplete: 'off', spellcheck: false, ariaLabel: 'Command' });
    field.setAttribute('autocapitalize', 'off');
    const form = el('div', { className: 'row' }, 'C:>', field),
      screen = el('div', { className: 'term down' }, log, form);
    const past = [];
    let at = 0,
      job = null;
    const print = (text, className = '') => {
      log.append(el('span', { className, textContent: text + '\n' }));
      screen.scrollTop = screen.scrollHeight;
    };
    function run(code) {
      job?.stop();
      job = runJavaScript(code, (m) => {
        if (m.type !== 'done') print(m.text, m.type === 'error' ? 'bad' : '');
      });
    }
    function command(line) {
      const [word, ...rest] = line.split(' '),
        name = word.toLowerCase(),
        text = rest.join(' ').trim();
      if (name === 'cls' || name === 'clear') return log.replaceChildren();
      if (name === 'help') return print(HELP);
      if (name === 'dir' || name === 'ls')
        return print(
          visibleFiles()
            .map((f) => f.name)
            .join('\n') || 'Nothing here.',
        );
      if (name === 'type' || name === 'cat') {
        const f = findFile(text);
        if (name === 'cat' && !text) return print('Mochi says: meow.');
        return print(f ? (f.png ? 'That’s a drawing. Open it with paint.' : f.body) : `There’s no file called ${text || '…'}. Try dir.`);
      }
      if (name === 'run' || name === 'node') {
        const f = findFile(text) ?? findFile(text + '.js');
        if (!f || !/\.js$/i.test(f.name)) return print('Give me a .js file, like: run hello.js');
        return run(f.body);
      }
      if (name === 'js') return run(`const __r = eval(${JSON.stringify(text)}); if (__r !== undefined) console.log(__r)`);
      if (name === 'projects') return print(projects.map((p) => p.id.padEnd(18) + p.about).join('\n') + '\n\nType a name to open it.');
      if (name === 'date') return print(new Date().toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'medium' }));
      if (name === 'whoami') return print(data.name);
      if (name === 'echo') return print(text);
      if (name === 'neofetch') {
        log.append(
          el(
            'div',
            { className: 'fetch', innerHTML: img('face', 96) },
            el('pre', {
              textContent: `${data.name}@retroos\n------------------\nOS:      RetroOS 2.0\nShell:   this one\nScreen:  ${innerWidth} x ${innerHeight}\nCores:   ${navigator.hardwareConcurrency ?? '?'}\nFiles:   ${data.files.length}\nCat:     ${data.cat ? 'Mochi' : 'on vacation'}`,
            }),
          ),
        );
        return;
      }
      if (name === 'shutdown' || name === 'exit') return shutDown();
      if (APPS[name]) {
        print(`Opening ${name}…`);
        return launch(APPS[name]);
      }
      const project = projects.find((p) => p.id === name);
      if (project) {
        print(`Opening ${project.title}…`);
        return launch('web', project);
      }
      print(`I don’t know "${word}". Type help.`);
    }
    onEnter(field, () => {
      const line = field.value.trim();
      print('C:> ' + line);
      field.value = '';
      if (line) {
        past.push(line);
        command(line);
      }
      at = past.length;
      screen.scrollTop = screen.scrollHeight;
    });
    field.onkeydown = (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
        field.value = past[at] ?? '';
      }
      if (e.ctrlKey && e.key === 'c' && job) {
        job.stop();
        job = null;
        print('^C');
      }
    };
    screen.onclick = () => {
      if (!getSelection().toString()) field.focus();
    };
    win.body.classList.add('tight');
    win.body.append(screen);
    win.onlaunch = () => field.focus();
    win.onclose = () => job?.stop();
    print('RetroOS Terminal. Type help to see what it can do.\n');
    field.focus();
  },
};
