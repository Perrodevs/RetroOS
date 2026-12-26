import { el, btn } from '../system/ui.js';
import { img } from '../art/icons.js';
import { data, save, kind, download } from '../system/store.js';
import { app, ask, filesChanged, launch } from '../system/windows.js';
import { play } from '../system/sound.js';

const openFile = (f) => launch(kind(f), f);
const fileIcon = (f) => ({ paint: 'paint', code: 'code', notes: 'text' })[kind(f)];

function folder(id, title, icon, inTrash) {
  return {
    id,
    title,
    icon,
    width: 540,
    height: 390,
    open(win) {
      const tools = el('div', { className: 'tools' }),
        list = el('div', { className: 'files down' }),
        status = el('div', { className: 'status' });
      if (inTrash) {
        tools.append(
          btn('Empty trash', async () => {
            const n = data.files.filter((f) => f.trash).length;
            if (!n || (await ask(`Delete ${n} ${n === 1 ? 'file' : 'files'} for good?`, ['Delete', 'Cancel'], { icon: 'trash' })) !== 'Delete') return;
            data.files = data.files.filter((f) => !f.trash);
            save();
            filesChanged();
            play('close');
          }),
        );
      } else
        for (const [label, target] of [
          ['New note', 'notes'],
          ['New drawing', 'paint'],
          ['New program', 'code'],
        ])
          tools.append(btn(label, () => launch(target, null)));
      win.body.append(tools, list, status);
      win.refresh = () => {
        list.replaceChildren();
        const files = data.files.filter((f) => !!f.trash === inTrash);
        for (const f of files) {
          const name = btn(
            img(fileIcon(f), 26),
            () => {
              if (inTrash) {
                f.trash = false;
                save();
                filesChanged();
              } else openFile(f);
            },
            'entry grow',
          );
          name.append(el('span', { textContent: f.name }));
          const row = el('div', { className: 'row' }, name);
          if (inTrash) row.append(btn('Restore', name.onclick));
          else
            row.append(
              btn('Download', () => download(f)),
              btn('Trash', () => {
                f.trash = true;
                save();
                filesChanged();
                play('close');
              }),
            );
          list.append(row);
        }
        if (!files.length) list.append(el('p', { textContent: inTrash ? 'The trash is empty.' : 'Nothing here yet. Make a note, a drawing or a program.' }));
        status.textContent = `${files.length} ${files.length === 1 ? 'file' : 'files'}`;
      };
      win.refresh();
    },
  };
}
export const documents = folder('documents', 'Documents', 'docs', false);
export const trash = folder('trash', 'Trash', 'trash', true);

export const computer = {
  id: 'computer',
  title: 'My Computer',
  icon: 'pc',
  width: 480,
  height: 400,
  open(win) {
    const list = el('div', { className: 'files down' }),
      status = el('div', { className: 'status' });
    for (const id of ['documents', 'hub', 'trash', 'settings', 'welcome'])
      list.append(btn(img(app(id).icon ?? id, 32) + `<span>${app(id).title}</span>`, () => launch(id), 'entry'));
    win.body.append(el('b', { textContent: 'RetroOS 2.0' }), list, status);
    win.refresh = () => {
      status.textContent = `Disk C: ${data.files.length} files, ${Math.ceil(JSON.stringify(data.files).length / 1024)} KB`;
    };
    win.refresh();
  },
};
