import { copyFile, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sects } from '../src/sects.js';

const project = fileURLToPath(new URL('../', import.meta.url));
const overlay = join(project, 'interest-card');
const [mode, target] = process.argv.slice(2);

if ((mode && mode !== '--apply') || (mode === '--apply' && !target)) {
  console.error('用法：node scripts/prepare-interest-card.mjs [--apply <全新的抖音兴趣卡工程路径>]');
  process.exit(1);
}

const applying = mode === '--apply';
const output = applying ? resolve(target) : join(project, 'build', 'interest-card-overlay');
const cardPage = 'opencard/src/pages/index';
const landingPage = 'src/pages/index';
const shell = {
  Button: '进入青岚宗',
  RecommendReasonPrefix: '宗门',
  RecommendReasonSuffix: '掌门模拟器',
};
const landingAppPlaceholder = 'YOUR_DOUYIN_APP_ID';

function assetUrl(kind) {
  const value = process.env[`QINGLAN_CARD_${kind}_URL`]?.trim();
  if (!value) return undefined;
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error(`${kind} 需使用平台返回的 HTTPS 素材地址。`);
  }
  return url.href;
}

async function write(relativePath, contents) {
  const file = join(output, relativePath);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, contents, 'utf8');
}

async function copy(source, relativePath) {
  const file = join(output, relativePath);
  await mkdir(dirname(file), { recursive: true });
  await copyFile(source, file);
}

async function readJson(file) {
  const contents = await readFile(join(output, file), 'utf8');
  return JSON.parse(contents.replace(/^\uFEFF/, ''));
}

async function exists(relativePath) {
  try {
    return (await stat(join(output, relativePath))).isFile();
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return false;
  }
}

async function verifyTemplate() {
  await readJson('.dycard/project.json');
  const routing = await readJson('config/card-routing.json');
  if (
    routing.server_deploy_mode !== 'none' ||
    routing.serverArtifacts?.serverFileEmpty !== true ||
    routing.serverArtifacts?.closedDomainServerFileEmpty !== true ||
    !Array.isArray(routing.cardData?.routes) ||
    routing.cardData.routes.length !== 0
  ) {
    throw new Error('请使用官方无业务服务端模板，准备好卡面与落地页后再应用。');
  }
  const requirements = [
    'opencard/src/services/card-data.ts',
    'src/components/custom-nav-space.tsx',
    'src/app.css',
    `${cardPage}/index.tsx`,
    `${landingPage}/index.tsx`,
  ];
  for (const file of requirements) {
    if (!(await exists(file))) throw new Error(`抖音兴趣卡模板缺少 ${file}`);
  }
  const feed = await readJson('feed/feed-card.json');
  if (feed.TemplateType !== 5 || feed.TemplateStyleType !== 6 || feed.DataFetchMode !== 'dynamic') {
    throw new Error('请选择自定义兴趣卡模板。');
  }
  return feed;
}

function makeCardData(art) {
  const names = {
    treasury: '财库',
    power: '战力',
    fame: '声望',
    morale: '人心',
    life: '寿元',
    legacy: '香火',
  };
  return {
    contractVersion: '2',
    displayMode: 'initial',
    views: {
      initial: {
        prompt: '这一世，能守青岚宗多少年？',
        situation: '七名弟子，三十块灵石。你以何道立宗？',
        scene: art.hero ?? art.sun,
        sheet: art.choices || art.sheet,
        singleRow: !!art.choices,
        options: sects.map(({ id, title, change }) => ({
          id,
          title: title.replace(/立宗$/, ''),
          changes: Object.entries(change)
            .filter(([, value]) => value)
            .map(([key, value]) => ({ label: names[key] ?? key, value })),
        })),
      },
    },
  };
}

try {
  const feed = applying ? await verifyTemplate() : null;
  const art = {
    hero: assetUrl('HERO'),
    sun: assetUrl('SUN'),
    sheet: assetUrl('SHEET'),
    icons: assetUrl('ICONS'),
    choices: assetUrl('CHOICES'),
    young: assetUrl('YOUNG'),
    elder: assetUrl('ELDER'),
    master: assetUrl('MASTER'),
  };
  const overlayFiles = [
    'DESIGN.md',
    'opencard/card-data/types.ts',
    'opencard/src/services/card-data-source.ts',
    `${cardPage}/index.tsx`,
    `${cardPage}/index.css`,
    `${cardPage}/open-landing.ts`,
    `${landingPage}/index.tsx`,
    `${landingPage}/panels.tsx`,
    `${landingPage}/index.css`,
    `${landingPage}/index.config.ts`,
    'src/sect-game/game.d.ts',
    'src/sect-game/profile.d.ts',
  ];
  for (const file of overlayFiles) await copy(join(overlay, file), file);
  if (applying) {
    const appId = process.env.QINGLAN_CARD_APP_ID?.trim();
    if (appId) {
      const file = cardPage + '/open-landing.ts';
      const source = await readFile(join(output, file), 'utf8');
      await write(file, source.replaceAll(landingAppPlaceholder, appId));
    }
  }
  // Include both rulesets and all shared modules, never the browser DOM entry.
  for (const folder of ['', 'v1']) {
    const source = join(project, 'src', folder);
    for (const file of await readdir(source)) {
      if (!file.endsWith('.js') || ['app.js', 'ui.js', 'feed.js', 'card.js', 'markup.js'].includes(file))
        continue;
      await copy(join(source, file), join('src/sect-game', folder, file));
    }
  }
  const landingArt = { ...art };
  delete landingArt.choices;
  await write(
    'src/sect-game/hero-art.ts',
    `export const art: Partial<Record<'hero' | 'sun' | 'sheet' | 'icons' | 'young' | 'elder' | 'master', string>> = ${JSON.stringify(landingArt, null, 2)}\n`,
  );
  await write(
    'opencard/card-data/local-data.ts',
    [
      "import type { CardData } from './types'",
      '',
      `export const localCardData: CardData = ${JSON.stringify(makeCardData(art), null, 2)}`,
      '',
    ].join('\n'),
  );

  if (feed) {
    // Keep the SDK theme and process our type scale through the template's Tailwind entry.
    const css = (await readFile(join(output, 'src/app.css'), 'utf8')).replace(/^\uFEFF/, '');
    if (!/@import\s+['"]\.\/pages\/index\/index\.css['"]/.test(css)) {
      await write('src/app.css', css.trimEnd() + '\n@import "./pages/index/index.css";\n');
    }
    if (await exists('opencard/src/utils/navigate-to-mini-program.ts')) {
      await write(
        `${cardPage}/open-landing.ts`,
        [
          "import { navigateToMiniProgram } from '@/utils/navigate-to-mini-program'",
          '',
          'export function openLanding(taro: openCardTaro, path: string) {',
          '  return navigateToMiniProgram(taro, { path })',
          '}',
          '',
        ].join('\n'),
      );
    }
    await write('feed/feed-card.json', `${JSON.stringify({ ...feed, ...shell }, null, 2)}\n`);
  } else {
    await write('feed-labels.json', `${JSON.stringify(shell, null, 2)}\n`);
  }

  console.log(`${applying ? '已应用兴趣卡源代码' : '已准备兴趣卡适配源代码'} ${output}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
