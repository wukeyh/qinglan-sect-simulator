import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { endingRoutes, replayRoute } from './ending-routes.mjs';
import { act, advance, choose, newGame, nominate } from '../src/game.js';

// All samples are produced through player inputs, never by patching a saved state.
function snapshots() {
  const game = newGame({ sect: 'sword', seed: 42 });
  const first = choose(game, 0);
  const samples = { game, first, manage: advance(first) };
  const checkpoint = (id, markers = {}) => {
    samples[id] = replayRoute(
      endingRoutes.find((r) => r.id === id),
      (s, command) => {
        if (markers[command]) samples[markers[command]] = s;
      },
    );
  };
  checkpoint('thunder-heir', { 'nominate:lin': 'trained', retire: 'handover' });
  checkpoint('debt-bound', { 'treasury:2': 'treasury' });
  // Keep an eligible heir through the full first lifespan to show both final choices.
  let elder = advance(choose(newGame({ sect: 'beast', seed: 11, randomEvents: false }), 0));
  for (const step of ['teach', 'teach', 'teach', 'nominate', 'repair', 'travel']) {
    elder = advance(step === 'nominate' ? nominate(elder, 'su') : act(elder, step, 'su'));
  }
  for (let i = 0; i < 60 && elder.phase !== 'crisis'; i++) {
    if (elder.phase === 'feedback') elder = advance(elder);
    else if (elder.phase === 'event') elder = choose(elder, elder.eventId === 'review' ? 1 : 0);
    else elder = act(elder, 'travel');
  }
  if (elder.crisis !== 'life' || !elder.heirValid) throw new Error('未能重现临终传位');
  samples.life = elder;
  checkpoint('beasts-bow');
  checkpoint('master-returns');
  checkpoint('ascend-together', { 'tribulation:0': 'storm' });

  let s = advance(choose(newGame({ sect: 'sword', seed: 42, randomEvents: false }), 0));
  for (const id of ['train', 'repair', 'train', 'travel', 'break']) {
    const completed = act(s, id);
    if (id === 'break') samples.breakthrough = completed;
    s = advance(completed);
  }
  samples.review = s;
  samples.passed = choose(s, 0);

  return samples;
}

export async function buildShowcase(root, output, style, license) {
  const js = await build({
    absWorkingDir: fileURLToPath(root),
    entryPoints: ['scripts/showcase-ui.js'],
    bundle: true,
    write: false,
    minify: true,
    format: 'iife',
    target: 'es2020',
    charset: 'utf8',
    define: { SAMPLES: JSON.stringify(snapshots()) },
  });
  const board = await readFile(new URL('scripts/showcase.css', root), 'utf8');
  const html =
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>青岚宗 · 分屏试玩</title><!-- ' +
    license +
    ' --><style>' +
    style +
    board +
    '</style></head>' +
    '<body><main id="board"><nav id="nav" aria-label="查看游戏界面"></nav><div id="pair"></div><p id="note"></p></main>' +
    '<script>' +
    js.outputFiles[0].text.replaceAll('</script', '<\\/script') +
    '</script></body></html>';
  await writeFile(new URL('showcase.html', output), html);
  console.log('dist/showcase.html', Buffer.byteLength(html), 'bytes');
}
