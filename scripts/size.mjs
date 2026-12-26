// Local checks are regression budgets, not platform upload limits.
// Optional arguments: a compiled Douyin project and a directory with its two ZIPs.
import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
const compact = join(root, 'assets', 'compact');
const dist = join(root, 'dist');
const [nativeRoot, archives] = process.argv.slice(2);
const size = async (file) => (await stat(file)).size;
async function measure(path) {
  let bytes = 0,
    maps = 0;
  const files = await readdir(path, { recursive: true, withFileTypes: true });
  for (const file of files) {
    if (!file.isFile()) continue;
    const amount = await size(join(file.parentPath ?? file.path, file.name));
    bytes += amount;
    if (file.name.endsWith('.map')) maps += amount;
  }
  return { total: bytes, maps, withoutMaps: bytes - maps };
}

const web = {};
for (const name of ['card', 'index', 'showcase']) web[name] = await size(join(dist, name + '.html'));
const images = {};
for (const name of (await readdir(compact)).filter((n) => n.endsWith('.webp'))) {
  images[name] = await size(join(compact, name));
}
const firstImages = images['sect.webp'] + images['choices.webp'];
const card = await readFile(join(dist, 'card.html'), 'utf8');
const used = [...card.matchAll(/data:[^,]+?;base64,([a-zA-Z0-9+/=]+)/g)].map((m) => m[1]);
const expected = await Promise.all(
  ['choices.webp', 'sect.webp', 'card.woff2'].map((name) => readFile(join(compact, name), 'base64')),
);
assert.ok(
  used.length === expected.length && expected.every((data) => used.includes(data)),
  '卡面只能内嵌山门、流派图和标题字形',
);
assert.doesNotMatch(card, /qinglan-sect-v2|账房告急|许南枝|门中纪事/, '卡面不应打入落地页逻辑');
const report = { unit: 'bytes', web, images, firstImages };
if (nativeRoot) {
  report.native = {};
  for (const [key, dir] of [
    ['opencard', 'opencard/dist'],
    ['microapp', 'dist-tt'],
  ]) {
    const path = join(nativeRoot, dir);
    const details = await measure(path);
    if (archives) details.zip = await size(join(archives, key + '.zip'));
    assert.ok(details.withoutMaps > 0, '未找到构建文件 ' + path);
    if (key === 'opencard') {
      const page = await readFile(join(path, 'pages/index/index.js'), 'utf8');
      assert.doesNotMatch(page, /data:image\/|qinglan-sect-v2|门人册|账房告急/, '原生卡面意外引入游戏资源');
    }
    report.native[key] = details;
  }
}
console.log(JSON.stringify(report, null, 2));
await writeFile(join(dist, 'size.json'), JSON.stringify(report, null, 2) + '\n');
for (const [key, value] of Object.entries(images))
  if (value > 100000) console.warn('建议复核单张图片体积', key, value);
assert.ok(web.card <= 125000, 'H5 卡面超出项目 125 KB 预算');
assert.ok(firstImages <= 80000, '选派两图合计超出项目 80 KB 预算');
