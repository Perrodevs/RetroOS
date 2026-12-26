// Puts everything in src/ into a single index.html that also works offline.
import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const root = new URL('..', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

const js = await build({
  entryPoints: [new URL('src/js/main.js', root).pathname],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  charset: 'utf8',
  write: false,
});
const css = (await Promise.all(['base', 'desktop', 'windows', 'apps', 'code', 'hub'].map((name) => read(`src/styles/${name}.css`)))).join('\n');
const styles = await build({ stdin: { contents: css, loader: 'css' }, minify: true, charset: 'utf8', write: false });

const page = (await read('src/index.html'))
  .replace('/*STYLES*/', () => styles.outputFiles[0].text.trim())
  // "</script" inside the code would close the tag that holds it.
  .replace('/*SCRIPT*/', () =>
    js.outputFiles[0].text
      .trim()
      .replace(/<\/script/gi, '<\\/script')
      .replace(/<!--/g, '<\\!--'),
  );
await writeFile(new URL('index.html', root), page);
console.log(`index.html, ${(Buffer.byteLength(page) / 1024).toFixed(1)} KB`);
