import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
const art = await readFile(new URL('assets/sect.webp', root));
const sourceStyle = await readFile(new URL('src/style.css', root), 'utf8');
const css = sourceStyle.replaceAll('../assets/sect.webp', 'data:image/webp;base64,' + art.toString('base64'));
const { outputFiles } = await build({
  absWorkingDir: fileURLToPath(root),
  entryPoints: ['src/app.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
  format: 'iife',
  charset: 'utf8',
});

await mkdir(output, { recursive: true });
for (const file of ['index.html', 'card.html']) {
  const shell = await readFile(new URL(file, root), 'utf8');
  const html = shell
    .replace('<link rel="stylesheet" href="./src/style.css">', () => '<style>' + css + '</style>')
    .replace('<script type="module" src="./src/app.js"></script>',
      () => '<script>' + outputFiles[0].text.replaceAll('</script', '<\\/script') + '</script>');
  await writeFile(new URL(file, output), html);
  process.stdout.write('dist/' + file + ' ' + Buffer.byteLength(html) + ' bytes\n');
}
