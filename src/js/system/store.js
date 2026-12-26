import { samples } from '../apps/code/samples.js';

const KEY = 'retroos.v1';

const readme = {
  name: 'Readme.txt',
  body: `Welcome to RetroOS!

Click an icon to open an app. Drag a window by its blue bar, or double-click the bar to maximize it.

A few things to try:
- Open RetroCode and press Run. It runs real JavaScript.
- Type "help" in the Terminal.
- Play one of the three songs in RetroMusic.
- Click the cat.

Your files live in this browser. Download a copy before you clear its data.`,
};

export const data = {
  name: '',
  wallpaper: 'auto',
  motion: true,
  sound: true,
  cat: true,
  boot: true,
  startup: true,
  best: 0,
  mines: {},
  files: [readme],
};

let fresh = true;
try {
  const old = JSON.parse(localStorage.getItem(KEY));
  if (old) {
    fresh = false;
    // RetroOS 1.0 called the wallpapers sun, night and jade.
    if (old.mode) old.wallpaper = { sun: 'sunset', night: 'night', jade: 'teal' }[old.mode] ?? 'auto';
    delete old.mode;
    Object.assign(data, old);
  }
} catch {
  /* no storage: everything still works until the tab is closed */
}
if (!data.samples) {
  for (const f of samples) if (!data.files.some((x) => x.name === f.name)) data.files.push({ ...f });
  data.samples = true;
}
export const firstVisit = fresh;

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export const kind = (file) => (file.png ? 'paint' : /\.(js|html|css|json)$/i.test(file.name) ? 'code' : 'notes');
export const visibleFiles = () => data.files.filter((f) => !f.trash);
export const findFile = (name) => visibleFiles().find((f) => f.name.toLowerCase() === name.toLowerCase());

/** A name nobody is using yet: Note.txt, Note 2.txt… */
export function freeName(base, ext) {
  let name = base,
    i = 1;
  while (data.files.some((f) => f.name === name + ext)) name = `${base} ${++i}`;
  return name + ext;
}

export function download(file) {
  const a = document.createElement('a');
  a.download = file.name;
  a.href = file.png ? file.body : URL.createObjectURL(new Blob([file.body], { type: 'text/plain' }));
  a.click();
  if (!file.png) setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
