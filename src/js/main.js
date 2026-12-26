import { $ } from './system/ui.js';
import { data } from './system/store.js';
import { register, launch, windows, fit, focus, app } from './system/windows.js';
import { startTaskbar } from './system/taskbar.js';
import { boot } from './system/boot.js';
import { showCat } from './system/cat.js';
import { startWallpaper, paint as paintWallpaper } from './art/wallpaper.js';
import { projects, webApp } from './apps/projects.js';
import { hub } from './apps/hub/index.js';
import { computer, documents, trash } from './apps/files.js';
import { notes, paint } from './apps/editors.js';
import { music } from './apps/music.js';
import { mines } from './apps/mines.js';
import { orbit } from './apps/orbit.js';
import { terminal } from './apps/terminal.js';
import { calculator, settings, welcome } from './apps/small.js';
import { code } from './apps/code/index.js';

register(welcome, computer, documents, trash, notes, paint, music, mines, orbit, terminal, calculator, settings, code, hub, webApp);
startTaskbar(projects);
startWallpaper();
showCat();

$('#wall').addEventListener('pointerdown', () => focus(null));
addEventListener('resize', () => {
  paintWallpaper();
  for (const w of windows.values()) if (!w.el.hidden) fit(w);
});
addEventListener('beforeunload', (e) => {
  if ([...windows.values()].some((w) => w.dirty?.())) e.preventDefault();
});

// A link can go straight to an app or a project: index.html#code, index.html#spaghetti
const target = location.hash.slice(1),
  project = projects.find((p) => p.id === target);
if (project || (target !== 'web' && app(target))) {
  $('#screen').hidden = true;
  data.name ||= 'Guest';
  if (project) launch('web', project);
  else launch(target);
} else boot();
