import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sects } from '../src/story.js';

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

function resolveHeroUrl() {
  const value = process.env.QINGLAN_CARD_HERO_URL?.trim();
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== 'https:') throw new Error('落地页主图需使用平台返回的 HTTPS 素材地址。');
  return value;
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
  if (routing.server_deploy_mode !== 'none' || routing.serverArtifacts?.serverFileEmpty !== true
      || routing.serverArtifacts?.closedDomainServerFileEmpty !== true
      || !Array.isArray(routing.cardData?.routes) || routing.cardData.routes.length !== 0) {
    throw new Error('请使用官方无业务服务端模板，准备好卡面与落地页后再应用。');
  }
  const requirements = [
    'opencard/src/services/card-data.ts', 'src/components/custom-nav-space.tsx',
    `${cardPage}/index.tsx`, `${landingPage}/index.tsx`,
  ];
  for (const file of requirements) {
    if (!await exists(file)) throw new Error(`抖音兴趣卡模板缺少 ${file}`);
  }
  const feed = await readJson('feed/feed-card.json');
  if (feed.TemplateType !== 5 || feed.TemplateStyleType !== 6 || feed.DataFetchMode !== 'dynamic') {
    throw new Error('请选择自定义兴趣卡模板。');
  }
  return feed;
}

function makeCardData() {
  const names = { treasury: '财库', power: '战力', fame: '声望', morale: '人心', life: '寿元', legacy: '香火' };
  return {
    contractVersion: '1',
    displayMode: 'initial',
    views: {
      initial: {
        prompt: '给青岚宗留一门传承',
        situation: '师父渡劫后未归。仙盟给你十年，青岚宗只剩三十块灵石。',
        options: sects.map(({ id, title, change }) => ({
          id,
          title,
          summary: Object.entries(change).map(([key, value]) => `${names[key] ?? key} ${value > 0 ? '+' : ''}${value}`).join(' · '),
        })),
      },
    },
  };
}

try {
  const feed = applying ? await verifyTemplate() : null;
  const heroUrl = resolveHeroUrl();
  const overlayFiles = [
    'DESIGN.md',
    'opencard/card-data/types.ts', 'opencard/src/services/card-data-source.ts',
    `${cardPage}/index.tsx`, `${cardPage}/index.css`, `${cardPage}/open-landing.ts`,
    `${landingPage}/index.tsx`, `${landingPage}/index.css`, `${landingPage}/index.config.ts`, 'src/sect-game/engine.d.ts',
  ];
  for (const file of overlayFiles) await copy(join(overlay, file), file);
  for (const file of ['engine.js', 'story.js', 'endings.js']) {
    await copy(join(project, 'src', file), `src/sect-game/${file}`);
  }
  await write('src/sect-game/hero-art.ts', `export const heroUrl: string | null = ${JSON.stringify(heroUrl)}\n`);
  await write('opencard/card-data/local-data.ts', [
    "import type { CardData } from './types'",
    '',
    `export const localCardData: CardData = ${JSON.stringify(makeCardData(), null, 2)}`,
    '',
  ].join('\n'));

  if (feed) {
    if (await exists('opencard/src/utils/navigate-to-mini-program.ts')) {
      await write(`${cardPage}/open-landing.ts`, [
        "import { navigateToMiniProgram } from '@/utils/navigate-to-mini-program'",
        '',
        'export function openLanding(taro: openCardTaro, path: string) {',
        '  return navigateToMiniProgram(taro, { path })',
        '}',
        '',
      ].join('\n'));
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
