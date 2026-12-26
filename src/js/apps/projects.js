import { el, btn } from '../system/ui.js';

const site = 'https://perrodevs.github.io/',
  repo = 'https://github.com/Perrodevs/';

/** The projects with their own icon. RetroHub reads all the others from GitHub. */
export const projects = [
  { id: 'spaghetti', title: 'Spaghetti', about: 'Drop a black hole on any web page', url: site + 'spaghetti/en/', desktop: true },
  { id: 'gravitylab', title: 'GravityLab', about: 'Fling planets and break orbits (in Spanish)', url: site + 'gravitylab/', desktop: true },
  { id: 'pixelcat', title: 'PixelCat', about: 'Mochi’s own apartment (in Spanish)', url: site + 'pixelcat/', desktop: true },
  { id: 'just-the-minimum', title: 'Just the Minimum', about: 'What the minimum payment really costs', url: site + 'just-the-minimum/', desktop: true },
  { id: 'flyscope', title: 'FlyScope', about: 'A 3D atlas of a fly’s brain', url: site + 'flyscope/' },
  { id: 'atomlab', title: 'AtomLab', about: 'Atoms and the periodic table (in Spanish)', url: site + 'atomlab/' },
  { id: 'drafty', title: 'Drafty', about: 'Claude writes the post, you publish it', url: site + 'drafty/en/' },
  { id: 'patchdawn', title: 'PatchDawn', about: 'A local AI agent for your terminal', url: site + 'patchdawn/#/en' },
].map((p) => ({ ...p, icon: p.id, repo: repo + p.id, width: 920, height: 600 }));

export const webApp = {
  id: 'web',
  title: 'Web',
  many: true,
  open({ body }, p) {
    const frame = el('iframe', { src: p.url, title: p.title });
    const address = el('span', { className: 'address down', textContent: p.url.replace('https://', '') });
    const link = (text, href) => el('a', { className: 'up button', textContent: text, href, target: '_blank', rel: 'noopener' });
    body.append(
      el(
        'div',
        { className: 'tools' },
        btn('Reload', () => {
          frame.src = p.url;
        }),
        address,
        link('New tab', p.url),
        link('Code', p.repo),
      ),
      frame,
    );
    body.classList.add('tight');
  },
};
