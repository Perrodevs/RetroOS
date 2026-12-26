export const $ = (selector, root = document) => root.querySelector(selector);

export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/** label is trusted HTML (icons and fixed text). User text goes in with textContent. */
export function btn(label, onclick, className = 'up') {
  return el('button', { type: 'button', className, innerHTML: label, onclick });
}

/** Runs an action with the Enter key. Real forms are blocked inside some previews, so RetroOS has none. */
export function onEnter(field, action) {
  field.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    action();
  });
}

let timer;
export function toast(message) {
  const box = $('#toast');
  box.textContent = message;
  box.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => {
    box.hidden = true;
  }, 3400);
}
