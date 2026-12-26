import { mount } from '../src/ui.js';
import { commitProfile, readProfile, saveProfile } from '../src/profile.js';

const samples = SAMPLES;
const chapters = [
  [
    '总览',
    ['山门 · 初次接印'],
    ['经营 · 掌门事务', 'manage', 'resume'],
    '两屏均可试玩，一屏从山门接印开始，另一屏从护送商队归来后开始。切换章节或复位不会改动正式存档。',
  ],
  [
    '兴趣卡',
    ['信息流卡面', 'card'],
    ['落地页 · 账房告急', 'game', 'resume'],
    '选流派后点击立宗，另一屏会进入对应的第一幕。小、中、大可切换卡槽尺寸，窄屏下按比例缩放。',
  ],
  [
    '开局',
    ['开山 · 选择流派', null, 'new'],
    ['首幕 · 护送商队的结果', 'first', 'resume'],
    '流派改变开局资源和机缘。再次接印从 36 岁开始，保留结局图鉴与个人纪录。',
  ],
  [
    '经营',
    ['宗务 · 修缮与经营', 'manage', 'resume', 'group:宗务'],
    ['修行 · 筑基成功', 'breakthrough', 'resume'],
    '行动列出耗时与净变化，已经扣除岁月消耗。点手札可以查看门人、债契和大事。',
  ],
  [
    '门人',
    ['门人册 · 七名初始弟子', 'manage', 'resume', 'people'],
    ['门人小传 · 亲授心法', 'manage', 'resume', 'people', 'person:founder1'],
    '点开门人查看余寿、资质与门中纪事。亲授三次并满足条件，可立为首徒。离宗和离世后，小传会保存在旧人一栏。',
  ],
  [
    '重审',
    ['第十年 · 仙盟重审', 'review', 'resume'],
    ['重审通过 · 去留自定', 'passed', 'resume'],
    '这两屏采用关闭随机插曲的样局。选择继续执掌可回应落霞宗求援，或就此封卷，收录本局结局。',
  ],
  [
    '危机',
    ['财库归零 · 账房封门', 'treasury', 'resume'],
    ['寿元归零 · 临终抉择', 'life', 'resume'],
    '第 42 年寿尽时，苏晚晴仍在山上。可以将宗谱交给她，也可以留下最后一道剑意，看看两种选择如何影响宗门续存。',
  ],
  [
    '终局',
    ['第 2213 年 · 渡劫', 'storm', 'resume'],
    ['举宗飞升 · 分享预览', 'ascend-together', 'resume', 'share'],
    '这是从灵兽立宗一路经营到渡劫的实局。试试三种选择，看看掌门和宗门各自的去向。',
  ],
  [
    '图鉴',
    ['宗门志 · 已解锁与线索', 'collection', 'archive'],
    ['交印结局 · 后世推演', 'thunder-heir', 'resume', 'projection'],
    '点开已收录的结局看当年的手札，也可以翻看未解之卷的线索。结局的传承年数包含实际执掌和预计续存两部分。',
  ],
  [
    '传承',
    ['林小满 · 首徒候选', 'trained', 'resume', 'people', 'person:lin'],
    ['苏晚晴 · 白首相守', 'life', 'resume', 'book', 'people', 'person:su'],
    '林小满达到接任条件，可立为首徒。另一局里，苏晚晴在山门相伴四十二年，掌门已到最后一息。',
  ],
  [
    '手札',
    ['接印之初 · 掌门手札', 'manage', 'resume', 'book'],
    ['渡劫之际 · 掌门手札', 'storm', 'resume', 'book'],
    '随着境界和执掌年数变化，掌门会经历三个阶段。手札记录修行和大事，也能翻阅门人册。',
  ],
];
const byId = (id) => document.getElementById(id);
let selected = 0,
  size = 0;
const slots = [
  [343, 300],
  [370, 442],
  [398, 481],
];
const artboard = byId('pair');

function fit() {
  const widget = byId('slot');
  if (!widget) return;
  const [w, h] = slots[size];
  const scale = Math.min(1, (widget.parentNode.clientWidth - 2) / w);
  widget.style.cssText = 'width:' + w + 'px;height:' + h + 'px;transform:scale(' + scale + ')';
  byId('dimensions').textContent = w + ' × ' + h;
  for (const b of document.querySelectorAll('[data-size]'))
    b.setAttribute('aria-pressed', String(Number(b.dataset.size) === size));
}

function start(i, override) {
  const [title, key, ...steps] = chapters[selected][i + 1];
  const card = key === 'card';
  const slot = byId('screen' + i);
  const tools = card
    ? '<div class="sizebox"><span id="dimensions"></span>' +
      ['小', '中', '大']
        .map((label, j) => '<button class="size" data-size="' + j + '">' + label + '</button>')
        .join('') +
      '</div>'
    : '<button class="reset" data-reset="' + i + '">复位</button>';
  slot.innerHTML =
    '<div class="caption"><strong>' +
    (override ? '落地页 · 账房告急' : title) +
    '</strong>' +
    tools +
    '</div><div class="stage ' +
    (card ? 'landscape' : '') +
    '"><div class="device ' +
    (card ? 'feedwrap' : '') +
    '" id="' +
    (card ? 'slot' : 'game' + i) +
    '"></div></div>';
  const root = slot.querySelector('.device');
  const storage = new Map();
  let profile = readProfile(storage);
  if (key === 'collection') {
    for (const id of ['thunder-heir', 'master-returns', 'beasts-bow'])
      profile = commitProfile(profile, samples[id]);
  } else if (samples[key] && !override) profile = commitProfile(profile, samples[key]);
  saveProfile(storage, profile);
  mount(root, {
    storage,
    card,
    query: new URLSearchParams(override ? { sect: override } : {}),
    onEnter: (sect) => {
      start(1, sect);
      if (artboard.clientWidth < 610) byId('screen1').scrollIntoView({ block: 'start', behavior: 'smooth' });
    },
  });
  if (card) fit();
  else if (!override)
    for (const step of steps) {
      const [act, id] = step.split(':');
      const el =
        act === 'projection'
          ? root.querySelector('.projection summary')
          : root.querySelector('[data-act="' + act + '"]' + (id ? '[data-id="' + id + '"]' : ''));
      el.click();
    }
}

function show(index) {
  selected = index;
  size = 0;
  byId('nav').innerHTML = chapters
    .map(
      ([name], i) =>
        '<button class="nav-item" data-tab="' +
        i +
        '" aria-pressed="' +
        (selected === i) +
        '">' +
        name +
        '</button>',
    )
    .join('');
  byId('note').textContent = chapters[index][3];
  artboard.innerHTML =
    '<section class="demo" id="screen0"></section><section class="demo" id="screen1"></section>';
  start(0);
  start(1);
}
byId('board').addEventListener('click', (ev) => {
  const d = ev.target.dataset;
  if (d.tab != null) show(+d.tab);
  if (d.reset != null) start(+d.reset);
  if (d.size != null) {
    size = +d.size;
    fit();
  }
});
window.addEventListener('resize', fit);
show(location.hash === '#people' ? 4 : 0);
