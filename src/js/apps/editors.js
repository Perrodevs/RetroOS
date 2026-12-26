import { el, btn, toast } from '../system/ui.js';
import { data, save, freeName, download } from '../system/store.js';
import { ask, filesChanged } from '../system/windows.js';
import { play } from '../system/sound.js';
import { canvas, pen } from '../art/pen.js';

/** What Notes and Pixel Paint share: a name, New, Save, Download, and not losing work. */
function documentEditor(win, { ext, base, surface, read, write }) {
  const name = el('input', { type: 'text', className: 'grow', maxLength: 70, ariaLabel: 'File name' }),
    status = el('div', { className: 'status' });
  let file = null,
    dirty = false;
  const changed = () => {
    dirty = true;
    status.textContent = 'Unsaved changes';
  };
  const current = () => {
    let n = name.value.trim().replaceAll('/', '-') || base;
    if (!n.toLowerCase().endsWith(ext)) n += ext;
    return { name: n, png: ext === '.png', body: read() };
  };
  const keep = async () => !dirty || (await ask('Throw away the changes you haven’t saved?', ['Throw away', 'Keep editing'])) === 'Throw away';
  async function load(f) {
    if (!(await keep())) return;
    file = f;
    dirty = false;
    name.value = f?.name ?? freeName(base, ext);
    write(f?.body);
    status.textContent = f ? 'Saved in Documents' : 'New file. Ctrl + S to save.';
  }
  async function store() {
    const next = current(),
      same = data.files.find((x) => x.name === next.name);
    if (same && same !== file && (await ask(`Replace ${next.name}?`, ['Replace', 'Cancel'])) !== 'Replace') return;
    if (same) Object.assign(same, next, { trash: false });
    else data.files.push(next);
    file = same ?? next;
    name.value = next.name;
    dirty = !save();
    status.textContent = dirty ? 'Not saved: this browser has no room left. Use Download.' : `Saved in Documents as ${next.name}`;
    if (dirty) toast('Could not save. Download the file so you don’t lose it.');
    else play('notify');
    filesChanged();
  }
  name.oninput = changed;
  win.body.append(
    el(
      'div',
      { className: 'tools' },
      name,
      btn('New', () => load(null)),
      btn('Save', store),
      btn('Download', () => download(current())),
    ),
    ...surface,
    status,
  );
  win.el.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      store();
    }
  });
  win.canClose = keep;
  win.dirty = () => dirty;
  win.onlaunch = (f) => {
    if (f !== undefined && f !== file) load(f);
  };
  return { load, changed };
}

export const notes = {
  id: 'notes',
  title: 'Notes',
  width: 540,
  height: 420,
  open(win, file) {
    const text = el('textarea', { placeholder: 'Write something…', ariaLabel: 'Note' });
    const doc = documentEditor(win, {
      ext: '.txt',
      base: 'Note',
      surface: [text],
      read: () => text.value,
      write: (v) => {
        text.value = v ?? '';
        text.focus();
      },
    });
    text.oninput = doc.changed;
    doc.load(file ?? null);
  },
};

const COLORS = ['#111126', '#76768a', '#ffffff', '#ea3759', '#ff942a', '#ffda41', '#19bd78', '#14e5eb', '#225add', '#9635c5', '#ff71bd', '#7a4a2b'];
export const paint = {
  id: 'paint',
  title: 'Pixel Paint',
  width: 670,
  open(win, file) {
    const W = 320,
      H = 180,
      board = canvas(W, H),
      c = board.getContext('2d', { willReadFrequently: true }),
      { line } = pen(c);
    board.className = 'board';
    let color = COLORS[0],
      size = 3,
      tool = 'brush',
      undo = [];
    const blank = () => {
      c.fillStyle = 'white';
      c.fillRect(0, 0, W, H);
    };
    const checkpoint = () => {
      undo.push(c.getImageData(0, 0, W, H));
      if (undo.length > 20) undo.shift();
      doc.changed();
    };
    const tools = el('div', { className: 'tools' });
    const pick = (group, b) => {
      tools.querySelectorAll(group).forEach((x) => x.classList.toggle('selected', x === b));
    };
    for (const col of COLORS) {
      const b = btn(
        '',
        () => {
          color = col;
          pick('.swatch', b);
        },
        'up swatch' + (col === color ? ' selected' : ''),
      );
      b.style.backgroundColor = col;
      b.title = b.ariaLabel = col === '#ffffff' ? 'White (eraser)' : col;
      tools.append(b);
    }
    const width = btn('3 px', () => {
      size = { 1: 3, 3: 7, 7: 1 }[size];
      width.textContent = size + ' px';
    });
    const fill = btn('Fill', () => {
      tool = tool === 'fill' ? 'brush' : 'fill';
      fill.classList.toggle('pressed', tool === 'fill');
    });
    tools.append(
      width,
      fill,
      btn('Undo', () => {
        if (undo.length) {
          c.putImageData(undo.pop(), 0, 0);
          doc.changed();
        }
      }),
      btn('Clear', () => {
        checkpoint();
        blank();
      }),
    );
    function flood(x, y) {
      const im = c.getImageData(0, 0, W, H),
        px = new Uint32Array(im.data.buffer),
        from = px[y * W + x];
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)),
        to = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
      if (from === to) return;
      for (const stack = [[x, y]]; stack.length;) {
        const [u, v] = stack.pop();
        if (u < 0 || v < 0 || u >= W || v >= H || px[v * W + u] !== from) continue;
        px[v * W + u] = to;
        stack.push([u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]);
      }
      c.putImageData(im, 0, 0);
    }
    board.onpointerdown = (e) => {
      const at = (ev) => {
        const r = board.getBoundingClientRect();
        return [Math.floor(((ev.clientX - r.left) * W) / r.width), Math.floor(((ev.clientY - r.top) * H) / r.height)];
      };
      checkpoint();
      if (tool === 'fill') return flood(...at(e));
      board.setPointerCapture(e.pointerId);
      let last;
      const draw = (ev) => {
        const [x, y] = at(ev).map((n) => n - (size >> 1));
        last ??= [x, y];
        line(...last, x, y, color, size);
        last = [x, y];
      };
      draw(e);
      board.onpointermove = draw;
      board.onlostpointercapture = () => {
        board.onpointermove = null;
      };
    };
    const doc = documentEditor(win, {
      ext: '.png',
      base: 'Drawing',
      surface: [tools, board],
      read: () => board.toDataURL(),
      write: (v) => {
        undo = [];
        blank();
        if (v) {
          const im = new Image();
          im.onload = () => c.drawImage(im, 0, 0);
          im.src = v;
        }
      },
    });
    doc.load(file ?? null);
  },
};
