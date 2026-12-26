// A small tokenizer: enough to color JavaScript, HTML and CSS while you type.
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const wrap = (name, s) => `<i class="${name}">${escape(s)}</i>`;

const WORDS =
  'async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch this throw try typeof var void while with yield';
const VALUES = 'true false null undefined NaN Infinity';
const keywords = new Set(WORDS.split(' ')),
  values = new Set(VALUES.split(' '));

const JS =
  /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(`(?:\\[\s\S]|[^`\\])*(?:`|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d[\w.]*)|([A-Za-z_$][\w$]*)(?=(\s*\())?/g;
export function javascript(code) {
  let out = '',
    at = 0;
  for (const m of code.matchAll(JS)) {
    out += escape(code.slice(at, m.index));
    at = m.index + m[0].length;
    if (m[1]) out += wrap('comment', m[1]);
    else if (m[2]) out += wrap('string', m[2]);
    else if (m[3]) out += wrap('number', m[3]);
    else out += keywords.has(m[4]) ? wrap('word', m[4]) : values.has(m[4]) ? wrap('number', m[4]) : m[5] !== undefined ? wrap('call', m[4]) : escape(m[4]);
  }
  return out + escape(code.slice(at));
}

const CSS = /(\/\*[\s\S]*?(?:\*\/|$))|("[^"\n]*"?|'[^'\n]*'?)|(#[\da-fA-F]{3,8}\b|-?\d[\d.]*[a-z%]*)|([\w-]+)(?=\s*:)/g;
export function css(code) {
  let out = '',
    at = 0;
  for (const m of code.matchAll(CSS)) {
    out += escape(code.slice(at, m.index));
    at = m.index + m[0].length;
    out += wrap(m[1] ? 'comment' : m[2] ? 'string' : m[3] ? 'number' : 'call', m[0]);
  }
  return out + escape(code.slice(at));
}

const HTML = /(<!--[\s\S]*?(?:-->|$))|(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\3>|$)|(<\/?[a-zA-Z!][^>]*>?)/g;
const tag = (s) =>
  escape(s).replace(/(&lt;\/?!?)([\w-]+)|([\w-]+)(=)("[^"]*"?|'[^']*'?)/g, (_, a, name, key, eq, value) =>
    name ? `${a}<i class="word">${name}</i>` : `<i class="call">${key}</i>${eq}<i class="string">${value}</i>`,
  );
export function html(code) {
  let out = '',
    at = 0;
  for (const m of code.matchAll(HTML)) {
    out += escape(code.slice(at, m.index));
    at = m.index + m[0].length;
    if (m[1]) out += wrap('comment', m[1]);
    else if (m[2]) out += tag(m[2]) + (m[3] === 'script' ? javascript(m[4]) : css(m[4])) + tag(m[5]);
    else out += tag(m[6]);
  }
  return out + escape(code.slice(at));
}

export const highlight = (name, code) => (/\.html$/i.test(name) ? html : /\.css$/i.test(name) ? css : /\.(js|json)$/i.test(name) ? javascript : escape)(code);
