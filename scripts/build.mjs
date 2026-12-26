import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { buildShowcase } from './showcase.mjs';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
const license = await readFile(new URL('assets/OFL.txt', root), 'utf8');
const options = {
  absWorkingDir: fileURLToPath(root),
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
  charset: 'utf8',
};

async function styles(entry, standalone = true) {
  let contents = await readFile(new URL('src/' + entry + '.css', root), 'utf8');
  if (!standalone) contents = contents.replace(/@import\s+['"]\.\/game-shell\.css['"];/, '');
  const result = await build({
    ...options,
    stdin: { contents, resolveDir: fileURLToPath(new URL('src/', root)), loader: 'css' },
    loader: { '.webp': 'dataurl', '.woff2': 'dataurl' },
  });
  return result.outputFiles[0].text;
}
await mkdir(output, { recursive: true });
for (const [file, entry, style] of [
  ['index', 'app', 'style'],
  ['card', 'card', 'card'],
]) {
  const shell = await readFile(new URL(file + '.html', root), 'utf8');
  const [{ outputFiles }, css] = await Promise.all([
    build({ ...options, entryPoints: ['src/' + entry + '.js'], format: 'iife' }),
    styles(style),
  ]);
  const html = shell
    .replace(
      '<link rel="stylesheet" href="./src/' + style + '.css">',
      () => '<!-- ' + license + ' -->\n<style>' + css + '</style>',
    )
    .replace(
      '<script type="module" src="./src/' + entry + '.js"></script>',
      () => '<script>' + outputFiles[0].text.replaceAll('</script', '<\\/script') + '</script>',
    );
  if (html.includes('./src/') || html.includes('../assets/')) throw Error('离线包仍有外部依赖 ' + file);
  await writeFile(new URL(file + '.html', output), html);
  console.log('dist/' + file + '.html', Buffer.byteLength(html), 'bytes');
}
await buildShowcase(root, output, await styles('style', false), license);
