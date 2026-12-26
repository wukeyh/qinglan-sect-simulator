// Stable roster identities. Art and biographies are shared; saved slots only store the portrait index and life events.
export const founders = [
  ['陆青衡', '巡山弟子', 21, 92],
  ['许南枝', '丹房弟子', 19, 99],
  ['温行简', '藏经弟子', 20, 94],
  ['唐照雪', '剑堂弟子', 18, 98],
  ['石砺', '器堂弟子', 22, 91],
  ['白芷', '药圃弟子', 17, 101],
];

const gifts = [
  ['金灵根', '果决', '天不亮就去巡山，近来在石壁上记下了山风吹剑的声音。'],
  ['木火双灵根', '热心', '喜欢把试成的药丸包进糖衣，悄悄放在怕苦的同门窗前。'],
  ['木灵根', '沉静', '会在残缺的经卷旁另附一页，记下自己还没想通的问题。'],
  ['风灵根', '好胜', '说要赢过山下第一剑客，每天都请值夜的师兄陪练最后一招。'],
  ['土金双灵根', '坚韧', '打铁时从不戴手套。给小师妹修的第一把剑，剑柄磨了三日。'],
  ['水木双灵根', '细心', '能从叶尖的露水看出药草的长势，随身总带一小包种子。'],
  ['水灵根', '谨慎', '把行功口诀写成了一本袖珍小册，翻得最勤的几页早已起了毛边。'],
  ['木土双灵根', '持重', '每次出门采买都会带回沿途的驿站名单，留给后来下山的弟子。'],
  ['火灵根', '爽朗', '爱在早课前拿树枝比剑，输的人要替全院打一天的水。'],
  ['冰灵根', '清冷', '常独自去听雪。新学的第一道剑诀，取名叫作落梅。'],
  ['土灵根', '笃实', '练功不急不缓，坐在山门前入定时，连松鼠都敢蹲在肩上。'],
  ['风水双灵根', '洒脱', '认得每一只飞过青岚峰的鹤，盼着有一天也能御风去看北海。'],
];
const core = {
  su: ['水木双灵根', '周全', '师父离山后一直管着仓廪。账簿末页另有一行，记着每位同门的生辰。'],
  gu: ['金灵根', '孤直', '断剑从不离身。每逢山雨欲来，都会先去检查最偏远的那段护山阵。'],
  lin: ['雷灵根', '烂漫', '雷雨天最爱往山顶跑。说是要当面问一句，雷声究竟从哪里来。'],
};

export const portraitCount = gifts.length;

export function assignPortrait(people, preferred) {
  const usage = Array(gifts.length).fill(0);
  for (const p of Object.values(people)) if (p.present && Number.isInteger(p.avatar)) usage[p.avatar]++;
  const min = Math.min(...usage);
  for (let offset = 0; offset < usage.length; offset++) {
    const index = (preferred + offset) % usage.length;
    if (usage[index] === min) return index;
  }
}

export function masterPortrait(state) {
  // Realm or experience can change the illustration, but never the actual stats.
  return state.realm >= 5 || state.year >= 80
    ? 'master2'
    : state.realm >= 2 || state.year >= 25
      ? 'master1'
      : 'master0';
}

const portraitIndex = (person) =>
  person.avatar ?? ((Number(person.id.replace('junior', '')) || 0) + 6) % gifts.length;

export function personPortrait(person, year) {
  const last = Math.min(year, person.departed ?? year, person.expires);
  const age = person.initialAge + last - person.met;
  const old = age >= 60;
  if (core[person.id]) return old ? 'senior' + person.id : person.id;
  const index = portraitIndex(person);
  return (old ? 'elder' : 'young') + index;
}

// Each sheet is independent. A view only asks for the sheets its visible portraits use.
export function sprite(kind) {
  const key = /^(young|elder|master)(\d+)$/.exec(kind);
  let source, cols, rows, index;
  if (key) {
    source = key[1];
    index = Number(key[2]);
    cols = source === 'master' ? 3 : 4;
    rows = source === 'master' ? 2 : 3;
  } else {
    source = 'master';
    cols = 3;
    rows = 2;
    index = ['seniorsu', 'seniorgu', 'seniorlin'].indexOf(kind) + 3;
    if (index < 3) return null;
  }
  if (index >= cols * rows) return null;
  return {
    source,
    size: cols * 100 + '% ' + rows * 100 + '%',
    position:
      ((index % cols) * 100) / (cols - 1) + '% ' + (Math.floor(index / cols) * 100) / (rows - 1) + '%',
  };
}

const ranks = ['炼气初期', '炼气中期', '炼气后期', '筑基初期', '筑基中期', '筑基后期', '金丹初期'];
export function discipleStage(p) {
  const start = p.id === 'gu' ? 3 : p.id === 'su' ? 2 : p.id === 'lin' ? 1 : 0;
  return ranks[start + p.progress];
}

export function describePerson(state, p) {
  const year = Math.min(state.year, p.departed ?? state.year, p.expires);
  const age = p.initialAge + year - p.met;
  const [root, trait, bio] = core[p.id] || gifts[portraitIndex(p)];
  const portrait = personPortrait(p, state.year);
  return {
    age,
    root,
    trait,
    bio,
    portrait,
    stage: discipleStage(p),
    remaining: p.present ? Math.max(0, p.expires - state.year) : p.alive ? null : 0,
    status: !p.alive
      ? '已故'
      : p.graduated
        ? '已出师'
        : !p.present
          ? '已离宗'
          : p.id === state.heir
            ? state.retired
              ? '继任掌门'
              : '首徒'
            : p.role,
    history: p.history ?? [],
  };
}
