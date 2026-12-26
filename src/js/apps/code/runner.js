// Programs run far away from RetroOS: JavaScript in a worker, inside a sandboxed
// frame with no access to this page or its files. An endless loop can't freeze
// the desktop, and Stop simply throws the frame away.

function insideWorker() {
  const show = (v, deep = 0, seen = []) => {
    if (typeof v === 'string') return deep ? JSON.stringify(v) : v;
    if (typeof v === 'function') return `[Function ${v.name || 'anonymous'}]`;
    if (typeof v === 'bigint') return v + 'n';
    if (v === null || typeof v !== 'object') return String(v);
    if (v instanceof Error) return v.stack?.includes(v.message) ? `${v.name}: ${v.message}` : String(v);
    if (seen.includes(v)) return '[Circular]';
    if (deep > 3) return Array.isArray(v) ? '[…]' : '{…}';
    const next = [...seen, v],
      few = (list) => (list.length > 100 ? [...list.slice(0, 100), `… ${list.length - 100} more`] : list);
    if (Array.isArray(v)) return '[' + few(v.map((x) => show(x, deep + 1, next))).join(', ') + ']';
    if (v instanceof Map) return `Map(${v.size}) {` + few([...v].map(([k, x]) => show(k, deep + 1, next) + ' => ' + show(x, deep + 1, next))).join(', ') + '}';
    if (v instanceof Set) return `Set(${v.size}) {` + few([...v].map((x) => show(x, deep + 1, next))).join(', ') + '}';
    if (v instanceof Date) return v.toISOString();
    if (v instanceof RegExp || v instanceof Promise) return String(v);
    const type = v.constructor && v.constructor !== Object ? v.constructor.name + ' ' : '',
      keys = few(Object.keys(v).map((k) => `${k}: ${show(v[k], deep + 1, next)}`));
    return type + (keys.length ? '{ ' + keys.join(', ') + ' }' : '{}');
  };
  let sent = 0;
  const send = (type, args) => {
    if (++sent > 5000) {
      if (sent === 5001) postMessage({ type: 'error', text: 'Too much output. The rest is hidden.' });
      return;
    }
    postMessage({ type, text: args.map((a) => show(a)).join(' ') });
  };
  const clocks = {};
  self.console = {
    log: (...a) => send('log', a),
    info: (...a) => send('log', a),
    debug: (...a) => send('log', a),
    warn: (...a) => send('warn', a),
    error: (...a) => send('error', a),
    table: (v) => send('log', [Array.isArray(v) ? v.map((r, i) => i + '  ' + show(r, 1)).join('\n') : v]),
    clear: () => postMessage({ type: 'clear', text: '' }),
    time: (n = 'default') => {
      clocks[n] = performance.now();
    },
    timeEnd: (n = 'default') => send('log', [`${n}: ${(performance.now() - clocks[n]).toFixed(2)} ms`]),
    assert: (ok, ...a) => {
      if (!ok) send('error', ['Assertion failed:', ...a]);
    },
  };
  self.print = console.log;
  self.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const line = (e) => (e.lineno ? ` (line ${e.lineno})` : '');
  self.onerror = (message, _file, lineno) => {
    postMessage({ type: 'error', text: String(message).replace(/^Uncaught /, '') + line({ lineno }) });
    return true;
  };
  self.onunhandledrejection = (e) => {
    e.preventDefault();
    send('error', [e.reason]);
  };
  // The browser hides the line of a syntax error, except when a worker fails to load.
  function broken(url, e) {
    const finish = (at) => {
      postMessage({ type: 'error', text: `SyntaxError: ${e.message.replace(/^Failed to execute.*?: /, '')}` + line({ lineno: at }) });
      postMessage({ type: 'done', text: '', ok: false });
    };
    try {
      const probe = new Worker(url);
      probe.onerror = (x) => {
        x.preventDefault();
        probe.terminate();
        finish(x.lineno);
      };
    } catch {
      finish();
    }
  }
  self.onmessage = async ({ data }) => {
    if (data.run !== undefined) {
      const start = performance.now(),
        url = URL.createObjectURL(new Blob([data.run], { type: 'text/javascript' }));
      let ok = true;
      try {
        importScripts(url);
      } catch (e) {
        ok = false;
        if (e.name === 'SyntaxError') return broken(url, e);
        const at = /:(\d+):\d+/.exec((e.stack ?? '').split('\n').find((l) => l.includes(url)) ?? '');
        postMessage({ type: 'error', text: `${e.name}: ${e.message}` + (at ? ` (line ${at[1]})` : '') });
      }
      postMessage({ type: 'done', text: `${(performance.now() - start).toFixed(1)} ms`, ok });
    } else {
      try {
        let value = (0, eval)(data.say);
        if (value instanceof Promise) value = await value;
        postMessage({ type: 'value', text: show(value, 1) });
      } catch (e) {
        postMessage({ type: 'error', text: `${e.name}: ${e.message}` });
      }
    }
  };
}

function sandbox(srcdoc, onmessage) {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.srcdoc = srcdoc;
  const listen = (e) => {
    if (e.source === frame.contentWindow && e.data?.retro) onmessage(e.data.retro);
  };
  addEventListener('message', listen);
  return {
    frame,
    stop() {
      removeEventListener('message', listen);
      frame.remove();
    },
  };
}
const inline = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

/** Runs a program. onmessage gets { type: log | warn | error | value | clear | done, text }. */
export function runJavaScript(code, onmessage) {
  const box = sandbox(
    `<script>
    const w = new Worker(URL.createObjectURL(new Blob([${inline(`(${insideWorker})()`)}], { type: 'text/javascript' })));
    w.onmessage = (e) => parent.postMessage({ retro: e.data }, '*');
    w.onerror = (e) => { e.preventDefault(); parent.postMessage({ retro: { type: 'error', text: (e.message || 'Something went wrong').replace(/^Uncaught /, '') + (e.lineno ? ' (line ' + e.lineno + ')' : '') } }, '*'); };
    onmessage = (e) => w.postMessage(e.data);
    w.postMessage({ run: ${inline(code)} });
  </script>`,
    onmessage,
  );
  box.frame.hidden = true;
  document.body.append(box.frame);
  return { stop: box.stop, say: (line) => box.frame.contentWindow.postMessage({ say: line }, '*') };
}

/** Shows a web page. Its console messages come back the same way. */
export function runPage(code, holder, onmessage) {
  const bridge = `<script>{const send=(type,a)=>parent.postMessage({retro:{type,text:a.map(v=>{try{return typeof v==='object'&&v?JSON.stringify(v):String(v)}catch{return String(v)}}).join(' ')}},'*');for(const t of['log','info','warn','error']){const old=console[t];console[t]=(...a)=>{old(...a);send(t==='info'?'log':t,a)}}addEventListener('error',e=>send('error',[e.message]));addEventListener('unhandledrejection',e=>send('error',[e.reason]))}</script>`;
  const box = sandbox('<!doctype html>' + bridge + code, onmessage);
  box.frame.title = 'Preview';
  holder.replaceChildren(box.frame);
  return { stop: box.stop };
}
