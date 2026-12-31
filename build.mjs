// Bundles src/ into one self-contained page, dist/index.html. It is the website and also the
// page inside the Android app. The files beside it only make the website installable.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';

const OUTPUT = 'dist/index.html';
const FONTS = 'src/fonts';
const WEB = 'src/web';
const WEB_FILES = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

async function bundle(entry) {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    minify: true,
    write: false,
    charset: 'utf8',
    format: 'iife',
    target: 'es2020',
    loader: { '.woff2': 'dataurl' },
  });
  return result.outputFiles[0].text.trim();
}

/** The fonts end up inside the page, and their licence asks to travel with them. */
async function fontLicences() {
  const files = (await readdir(FONTS)).filter((name) => name.endsWith('.txt')).sort();
  const texts = await Promise.all(files.map((name) => readFile(`${FONTS}/${name}`, 'utf8')));
  return `<!--\nThe fonts in this page are used under these licences.\n\n${texts.join('\n\n').replaceAll('-->', '')}\n-->`;
}

/** The worker's version follows what it stores, so any change to the site reaches those who installed it. */
async function writeWorker(html) {
  const contents = await Promise.all(WEB_FILES.map((name) => readFile(`${WEB}/${name}`)));
  const version = [html, ...contents].reduce((hash, content) => hash.update(content), createHash('sha256')).digest('hex').slice(0, 12);
  const worker = (await readFile(`${WEB}/sw.js`, 'utf8'))
    .replace('__VERSION__', version)
    .replace('__FILES__', JSON.stringify(['./', ...WEB_FILES]));
  await writeFile('dist/sw.js', worker);
}

const [template, script, styles, licences] = await Promise.all([
  readFile('src/index.html', 'utf8'),
  bundle('src/ui/main.js'),
  bundle('src/ui/style.css'),
  fontLicences(),
]);

// Function replacements, because `$&` in minified code is special in a string one.
const html = template
  .replaceAll('\r\n', '\n')
  .replace('<!-- styles -->', () => `<style>${styles}</style>`)
  .replace('<!-- script -->', () => `<script>${script.replaceAll('</script', '<\\/script')}</script>\n${licences}`);

await mkdir('dist', { recursive: true });
await writeFile(OUTPUT, html);
await Promise.all([writeWorker(html), ...WEB_FILES.map((name) => copyFile(`${WEB}/${name}`, `dist/${name}`))]);
console.log(`${OUTPUT}: ${(html.length / 1024).toFixed(0)} KB`);
