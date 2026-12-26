import { getPeople } from './people.js'

export const milestones = {
  10: 'review', 20: 'tournament', 30: 'crossroads', 40: 'ruins', 50: 'ebb',
  60: 'inheritance', 80: 'schism', 100: 'centenary', 200: 'cataclysm', 500: 'severance',
}
export const centuries = ['compact', 'river', 'homecoming']

function option(label, result, change = {}, extra = {}) {
  return { label, result, change, ...extra }
}

const present = (s, id) => s.people[id]?.present && s.people[id].alive
const candidate = s => getPeople(s).find(p => p.eligible && p.id !== s.heir)
const graduate = s => getPeople(s).find(p => p.present && p.progress && p.id !== s.heir)
const masterFound = s => s.flags.jade && s.flags.oldMap && s.flags.token
const canAscendTogether = s => s.flags.ark && s.morale >= 70 && s.power >= 70 && s.disciples > 0

export const timeline = {
  afterReview: {
    id: 'afterReview', title: '山门内外',
    text: (s) => {
      const letter = s.flags.luoxia ? '落霞宗的盟书下压着一封急信。渡口被淹，盟友等我们回援。'
        : s.flags.refusedLuoxia ? '落霞宗弟子又来求救。这一回，老掌门没有来。'
        : '落霞宗渡口告急，等我们去救。'
      return '仙盟撤下封山令。后山水渠漏得厉害，库里还剩' + s.treasury + '块灵石。' + letter
    },
    options: [
      { action: 'repair', label: '先修后山灵脉', text: s => s.flags.luoxia ? '留下灵石修渠，落霞盟约将失效。' : '留下灵石修渠，暂缓援助。',
        flags: { refusedLuoxia: true, luoxia: false },
        result: '水流进青岚宗的灵田。山下渡口，落霞宗的船已经解了缆绳。' },
      { action: 'aid', label: s => s.flags.luoxia ? '履约回援落霞宗' : '援助落霞宗',
        text: '修好渡口，约定百宗大比时两家互助。', flags: { aidedLuoxia: true, refusedLuoxia: false },
        result: '弟子在渡口打下最后一根桩。落霞宗送来一面船旗，约好大比时来为你助阵。' },
      { action: 'travel', label: '亲自下山历练', text: s => s.flags.luoxia ? '赚取灵石，错过救援将失去盟友。' : '为山门赚取灵石，会赶不及救援。',
        flags: { movedLuoxia: true, luoxia: false },
        result: '你带回两箱灵石，旧渡口只剩几根空缆。岸上的孩子说，那些穿霞衣的人已经迁走了。' },
    ],
  },
  tournament: {
    id: 'tournament', title: s => s.flags.secluded ? '山中试剑' : '百宗大比',
    text: (s) => {
      if (s.flags.secluded) return '山口的大比招幡被风吹进后院。弟子围了一圈，说自家也该有个论剑的日子。'
      if (s.flags.exposed) return '比试前夜，赤霄门把和解书和一箱阵石送到了营帐。十年前那叠书证还在你袖中。'
      if (s.flags.soldGu) return '赤霄门捏着你当年出卖剑客的契书，暗示青岚宗最好让出头名。'
      if (s.flags.aidedLuoxia) return '渡口船旗迎风展开，落霞宗的队伍穿过人群站到了你身后。'
      return '诸宗的试剑旗从河心一直排到岸上。守擂台的弟子问你，谁来打头阵？'
    },
    options: [
      option('首徒出战，争夺魁首', '首徒把最后一剑停在对手衣襟上。执事举起青岚宗的旗，百宗第一次高声念出你们的名字。',
        { fame: 22, morale: 9 }, { when: s => !s.flags.secluded && s.heirValid,
          text: '战力达到 60 即可夺魁。', flags: { champion: true },
          resolve: s => s.power >= 60 ? {} : { flags: {}, change: { power: -8, morale: 6 },
            result: '最后一场输在守势上。首徒把对手的剑路全画下来，交给下一届上场的弟子。' } }),
      option('亲自带队摆阵争魁', '青岚七剑首尾相衔，逼得守擂人拱手认输。头名的朱签插在了你们的旗上。',
        { power: -8, fame: 20 }, { when: s => !s.flags.secluded,
          text: s => s.flags.aidedLuoxia ? '落霞宗助阵，战力达到 60 可夺魁。' : '战力达到 70 可夺魁。',
          flags: { champion: true },
          resolve: s => s.power >= (s.flags.aidedLuoxia ? 60 : 70) ? {} : { flags: {}, change: { power: -9, fame: 3 },
            result: '阵势在最后一场露了破绽。虽未夺魁，几位宗主还是来讨教你们的合剑之法。' } }),
      option('留在山中，重演旧阵', '最后一剑落下，草叶上的露水沿着旧阵眼排成了字。你照原样抄进了阵谱。',
        { power: 14, legacy: 16 }, { when: s => s.flags.secluded, flags: { oldMap: true } }),
      option('收下赤霄门的和解书', '旧账结清。赤霄门弟子第一次从正门上山，按旧图补好他们动过的三块阵石。',
        { treasury: 20, legacy: 15 }, { when: s => !s.flags.secluded && s.flags.exposed, flags: { oldMap: true, reconciled: true } }),
      option('请商队掌柜作证', s => s.flags.merchantWitness
        ? '掌柜带着十年前的收据来了。赤霄门收回旧账，青岚宗的弟子得以堂堂正正登台。'
        : '掌柜认得当年护送他的剑。商队为青岚宗的护山剑术作保，引来满场喝彩。',
        { fame: 15, morale: 10 }, { when: s => !s.flags.secluded && s.flags.caravan && !s.flags.soldGu }),
      option('让新人上场练手', '入门最晚的孩子在台上摔了三回，第四回，他站稳了。掌声从台下一直响到散场。',
        { power: 9, morale: 10 }),
      option('让出头名，取回旧契', '赤霄门履约送回旧纸。弟子们看着那笔赏金，谁也没来问你为何弃赛。',
        { treasury: 22, morale: -12, fame: -9 }, { when: s => !s.flags.secluded && s.flags.soldGu && !s.flags.exposed }),
    ],
  },
  crossroads: {
    id: 'crossroads', title: '正魔之争',
    text: s => present(s, 'gu')
      ? '顾长风的旧部在山下放下兵器。追兵送来通牒，只要交出昔日少主，就放过所有人。'
      : '正魔两道在关外开战。逃难的人在山脚支起一片帐篷，追兵说，里面藏着魔门的孩子。',
    options: [
      option('收留旧部，与顾长风共誓', '顾长风将旧主令交给你。上面刻着的鬼面，被新来的弟子磨成了一朵山茶。',
        { power: 23, fame: -14, morale: 8 }, { when: s => present(s, 'gu'), mentor: 'gu',
          flags: { guTrusted: true, blackBanner: true } }),
      option('交出顾长风，换众人平安', '他把自己的剑留在山门下，迈过石阶时，向你郑重行了最后一次礼。',
        { fame: 18, power: -15, morale: -15 }, { when: s => present(s, 'gu'),
          flags: { gu: false, guTrusted: false, guBetrayed: true } }),
      option('开山安置逃难者', '山脚的帐篷撤了。新来的孩子挨个领了饭碗，念完名册时，有人悄悄哭出声。',
        { treasury: -12, morale: 14, legacy: 23 }, { when: s => !present(s, 'gu') }),
      option('居中调停，划出一条生路', '两边各退三里。每到日落前，总有人带着走散的亲人从小路上回来。',
        { power: -6, fame: 12 }, { resolve: s => present(s, 'gu') ? { flags: { guTrusted: true } } : {} }),
    ],
  },
  ruins: {
    id: 'ruins', title: '上古秘境',
    text: '沉入雾海的旧道再现。密室中有一瓶金髓、一卷护脉法，石门背后还挂着师父从不离身的剑穗。',
    options: [
      option('取金髓，参悟破境之法', '金髓散入丹田，一条滞涩多年的经络缓缓舒展开来。', {}, { cultivation: 30 }),
      option('抄回护脉法', '阵师把新法铺在旧渠上。桃花开时，断流十年的泉眼也冒出了水。', { legacy: 48, power: 9 },
        { flags: { veinRepaired: true, oldMap: true } }),
      option('取下师父的剑穗', '你一碰到剑穗，雾里传来三声叩门。你照着声音往回敲，有人在另一头笑了。',
        { fame: 6 }, { text: '寻找师父的信物。还需渡劫玉简和旧阵记录。', flags: { token: true } }),
    ],
  },
  ebb: {
    id: 'ebb', title: '灵气衰退',
    text: '灵泉缩成一条细线。几个老弟子在后山等你，手里拿着铺子的地契和新画的迁山图。',
    options: [
      option('变卖铺子，修复山根', '药铺摘下青岚的招牌，换回一套镇脉石。灵泉终于够山上的人喝了。', { treasury: -16, legacy: 52 },
        { flags: { veinRepaired: true } }),
      option('选一名弟子带队开山', '新山门离青岚三百里。出发前，领队弟子拿出一截竹子，量好了故乡门槛的高度。',
        { power: -6, legacy: 32 }, { graduate: true, when: s => !!graduate(s),
          label: s => '让' + graduate(s).name + '自立门户' }),
      option('分流弟子，开辟山下别院', '两地共用一本课册。每月初一，山下的钟声会比山上的早响半刻。', { power: -9, legacy: 26 }),
      option('请受过赈济的乡亲帮忙引水', '上了年纪的乡亲领着一群孩子，循着当年挑粮的老路，把水引回青岚山。',
        { morale: 8, legacy: 35 }, { when: s => s.flags.villages, flags: { veinRepaired: true } }),
    ],
  },
  inheritance: {
    id: 'inheritance', title: '传承之议',
    text: s => s.heir ? s.people[s.heir].name + '将首徒的腰牌放上长案。议事堂里，众人在等你开口。'
      : '六十年过去，讲堂已翻修了三回。弟子们请你定下规矩，日后这枚印要由谁来接？',
    options: [
      option('推举新首徒', '你把腰牌交到新首徒手中。堂上的众人起身行礼，山门仍由你亲自执掌。',
        { morale: 8 }, { when: s => !!candidate(s),
          resolve: s => ({ label: (s.heir ? '改立' : '推举') + candidate(s).name + '为首徒', heir: candidate(s).id,
            text: s.heir ? s.people[s.heir].name + '将交还首徒腰牌。' : '掌门继续留任。' }) }),
      option('仍由首徒代掌诸事', '你没有去拿那枚腰牌。首徒重新系好它，开始宣读今年的招徒章程。', { morale: 12, fame: 8 },
        { when: s => s.heirValid }),
      option('三堂共议，轮流用印', '三份议事录各存一堂。此后，即便掌门闭关，执事也须向全宗讲清每笔用度。',
        { morale: 8, legacy: 26 }, { flags: { sharedCouncil: true } }),
      option('各自出师，独守祖庭', '弟子们行完出师礼，带走山上的火种。你在门楣刻下誓约，百年之内，祖庭灯火不灭。',
        { legacy: 48 }, { when: s => s.morale >= 60 && !s.flags.blackDebt, solo: true,
          text: '送走包括首徒在内的所有门人，立下百年守山誓约。', flags: { soloLaw: true } }),
    ],
  },
  schism: {
    id: 'schism', title: '仙盟内乱',
    text: s => s.flags.secluded ? '入夜，山外接连燃起烽火。一队小宗的弟子逃到你的石门前。'
      : s.flags.champion ? '昔日百宗大比的对手带着联名书来访。盟主之位悬空，他们愿意推举你。'
        : '仙盟争权，镇守边城的修士已经三月没有领到俸禄。两边都邀你赴会。',
    options: [
      option('受诸宗推举，执掌仙盟', '旧对手把盟主令交给你，笑说这回终于输得心服口服。百宗之首，今日起姓青岚。',
        { fame: 24, morale: 10 }, { when: s => s.flags.champion && !s.flags.secluded,
          text: '当年夺魁，今日登顶。此刻封卷可收录「天下第一宗」。', flags: { elected: true } }),
      option('庇护小宗，开放山道', '各宗小辈在山谷里分到了热饭。第二天，有人替你把山道的雪扫了。', { treasury: -14, fame: 21, morale: 8 }),
      option('封山避战，潜心修行', '烽火熄灭后，你出门收起避战的白幡。幡上已经筑了一窝燕子。', { fame: -7, legacy: 23 },
        { cultivation: 20 }),
    ],
  },
  centenary: {
    id: 'centenary', title: '百年大典',
    text: s => '你执掌青岚宗已有百年。台上放着空白门规，台下有人问起你的师父。' +
      (s.flags.jade || s.flags.oldMap || s.flags.token ? '已寻回' +
        [s.flags.jade && '渡劫玉简', s.flags.oldMap && '旧阵记录', s.flags.token && '秘境信物'].filter(Boolean).join('、') + '。'
        : '还没找到能循迹的信物。'),
    options: [
      option('立传世门规', '第一条门规只有五个字，山门不拒人。最后一页留了白，等后来人添写。', { morale: 12, fame: 12 },
        { flags: { laws: true }, text: '交印后宗门预计多续存 15 年。' }),
      option('救出师父，归还掌门印', '剑穗穿过旧阵，玉简上的字亮了一遍。师父跌出门来，笑着问你，这一阵子可有偷懒？',
        {}, { when: masterFound, end: 'returnMaster', text: '循三件信物破开劫阵，正式归还印信，结束这一世。' }),
      option('照着剑穗上的结寻找师父', '你循着那声叩门找到了劫阵。阵中散着几枚玉片，只差重绘当年的阵眼。',
        { power: 8 }, { when: s => s.flags.token && !masterFound(s), flags: { jade: true, searching: true },
          text: '集齐旧阵记录和渡劫玉简后，还有营救的机会。' }),
      option('整理师父的旧物', '你把玉简残片一一嵌回木匣，盖上盖子时，窗外响起春雷。',
        { legacy: 35 }, { when: s => !s.flags.token, flags: { jade: true }, cultivation: 20 }),
    ],
  },
  cataclysm: {
    id: 'cataclysm', title: '天地大劫',
    text: '四野雷火烧到了山脚。护山灯中心只剩一颗火种。你听见门外挤满了逃来的人。',
    options: [
      option('燃寿撑开护山大阵', '结界越过最后一户人家的屋脊。火光退下去时，满山的树都开了白花。',
        { life: -65, legacy: 125, morale: 18 }, { flags: { sacrifice: true, ark: true }, text: '以寿元护山，悟得共渡大阵。' }),
      option('倾财造舟，渡尽山民', '最后一条船靠岸，船上的孩子记得每个摆渡人的名字。数百张船图合成了一座大阵。',
        { treasury: -32, morale: 18, fame: 16 }, { flags: { ark: true }, text: '记下共渡大阵，为全宗渡劫做准备。' }),
      option('率众远迁，另寻灵山', '旧山门在背后慢慢塌了。走在前面的弟子回过头，举起一把带着水气的新泥。',
        { power: -12, fame: -10, legacy: 90 }),
    ],
  },
  severance: {
    id: 'severance', title: '绝地天通',
    text: '最后一道天梯在你眼前碎裂。还有一处缺口能通往仙界，守住它，山下的灵气就会慢慢散尽。',
    options: [
      option('抢下缺口，续接仙路', '阵石在空中首尾相接。你留下最后一步，等同门一起来走。', { power: 10, fame: 10 },
        { cultivation: 40, flags: { ark: true } }),
      option('放弃仙路，独守最后的传承', '你一掌拍散天梯，灵气落进人间。山河重归平凡，藏经阁里只剩你一个人还读得懂旧经。',
        {}, { end: 'lastCultivator', text: '送走弟子，守住最后一卷真经，结束这一世。' }),
      option('开辟洞天，留住人间灵气', '洞天开时，故乡的鸟声从身后传来。弟子把山门挪进林子，给后来人留了一盏灯。', { legacy: 175, morale: 10 }),
    ],
  },
  compact: {
    id: 'compact', title: '百年旧约',
    text: '一块石碑从古井里浮出来，上一次刻下名字的修士早已不在人间。邻宗携新契登门，想再借百年山道。',
    options: [
      option('重订互市之约', '两边各在碑上添了一笔。下山货郎把今年的第一担货挑进了青岚宗。', { treasury: 22, fame: 8 }, { flags: { trade: true } }),
      option('退还田契，共守灵泉', '石碑重新沉入井底。水声传来，两宗便算立了誓。', { legacy: 75, morale: 9 }),
    ],
  },
  river: {
    id: 'river', title: '旧灵脉改道',
    text: '旧时流向山门的暗河忽然转了向。你踩过干涸的河床，发现石头上还刻着一代代弟子留下的水位线。',
    options: [
      option('刻下新的水位线，随河迁阵', '护山灯沿着新河道一盏盏亮起来。', { power: -6, legacy: 85 }, { flags: { veinRepaired: true } }),
      option('取河底灵玉重铸阵门', '灵玉照亮整座山门。下次涨潮，弟子隔着百里也能看见归途。', { power: 15, treasury: 14 }),
    ],
  },
  homecoming: {
    id: 'homecoming', title: '隔代弟子返山',
    text: '来人捧着一张泛黄的入门帖。落款上的名字你还认得，眼前这张脸却陌生得很。',
    options: [
      option('认回这一脉，请他开坛讲学', '你在台下听完他整堂课。隔了好几代，收剑时仍有一个熟悉的停顿。', { morale: 12, legacy: 65 }),
      option('请他演示失传的引雷法', '你跟着他踏完七步，雷声落进掌心。书上缺了几百年的半句话，终于接上了。', { power: 12 }, { cultivation: 20 }),
    ],
  },
  receipt: {
    id: 'receipt', title: '掌柜的两份收据', actions: ['business', 'travel', 'repair'],
    when: s => s.year < 10 && s.flags.caravan && !s.flags.evidence,
    text: '受过你护送的掌柜趁夜敲门。同一车阵石开了两份收据，一份盖着青岚印，另一份画着赤霄门的火纹。',
    options: [
      option('请他作证，抄下阵石去向', '掌柜取出原件。对照护山阵旧图，每笔数目都能对上。重审时，这张纸或许比十把剑更有用。',
        { morale: 7 }, { flags: { evidence: true, merchantWitness: true, oldMap: true } }),
      option('让掌柜带走收据，保全商路', '纸被藏进车底。掌柜亲自把第一批货送到了山上。', { treasury: 21, fame: 4 }, { flags: { trade: true } }),
    ],
  },
  letter: {
    id: 'letter', title: '账簿最后一页', actions: ['business', 'teach'],
    when: s => s.year >= 10 && present(s, 'su'),
    text: '苏晚晴在账本最后一页写了一张药方。见你进来，她赶忙撕下那页，折成一只纸鹤。',
    options: [
      option('陪她挨家送去汤药', '直到天黑，苏晚晴才说起，当年她也是靠这样一帖药活到上山的。', { treasury: -8, morale: 12, fame: 11 },
        { mentor: 'su', flags: { villages: true } }),
      option('把外门的钥匙交给她', '账本有了新规矩。此后每逢风雪，账房都会留足一炉药的钱。', { morale: 7, legacy: 16 }, { mentor: 'su' }),
    ],
  },
  swordOath: {
    id: 'swordOath', title: '断剑重铸', actions: ['teach', 'train'],
    when: s => s.flags.guTrusted && present(s, 'gu'),
    text: '顾长风抱着断剑在炉边坐了一夜。他说重铸容易，只是从前许过的誓，还作数吗？',
    options: [
      option('熔剑铸钟，立下新誓', '钟鸣震落了檐上的雪。顾长风第一次正大光明地向来人报了师门。', { fame: 10, morale: 10 }, { mentor: 'gu' }),
      option('照原样接上断刃', '剑身仍留着一条细线。顾长风让弟子看清那处伤痕，再教他们如何挡下这一剑。', { power: 18 }, { mentor: 'gu' }),
    ],
  },
  lanterns: {
    id: 'lanterns', title: '百盏雷灯', actions: ['teach', 'repair'],
    when: s => s.flags.linMentored && present(s, 'lin'),
    text: '林小满从阵房抱出一筐小灯，一掌雷光便能点亮。她想把灯送给山下的孩子。',
    options: [
      option('送灯下山，教孩子避雷', '入夜后，山下的灯排成了一道河。林小满指着最亮的一盏说，那里是她长大的地方。',
        { fame: 15, morale: 9 }, { mentor: 'lin' }),
      option('循雷光重画阵眼', '旧阵纹在满院的灯影中一一复现。林小满郑重落款，把图交到你手里。',
        { power: 13, legacy: 12 }, { mentor: 'lin', flags: { oldMap: true } }),
    ],
  },
  branches: {
    id: 'branches', title: '行囊里的掌门印', actions: ['teach', 'recruit'], repeat: true,
    when: s => s.year >= 20 && s.flags.alumni < 3 && !!graduate(s),
    text: s => graduate(s).name + '捧来一块亲手磨出的木印，想下山开宗收徒。你看了看，背面还刻着一座小小的青岚山。',
    options: [
      option('准予出师，自立门户', '第一封报平安的信很短。信纸反面，是一长列刚入门的弟子名。', { fame: 12, legacy: 18 },
        { graduate: true, text: '此人将离开青岚宗。三人自立后可重聚。' }),
      option('再教一课，暂留山门', '木印暂时摆在讲台上。来年开课，台上的身影又沉稳了几分。', { morale: 9 },
        { resolve: s => ({ mentor: graduate(s).id }) }),
    ],
  },
  rescue: {
    id: 'rescue', title: '雾中的叩门声', actions: ['travel', 'repair', 'train'],
    when: s => s.flags.searching,
    text: '三下叩门声穿过百年雾海。你将剑穗垂在玉简前，旧阵的记录顺着丝线浮了出来。门那边，是师父的声音。',
    options: [
      option('重合阵眼，迎师父归山', '师父从门中踉跄出来。你把掌门印放回他手心，摊开手，还是多年前那个等他查功课的弟子。',
        {}, { end: 'returnMaster', text: '交还掌门印，结束这一世。', flags: { oldMap: true } }),
      option('先把阵图交给下代弟子', '隔着雾，你答应师父照管好山门。叩门声渐渐低了下去。', { legacy: 65, power: 15 },
        { flags: { oldMap: true, searching: false } }),
    ],
  },
  innerDemon: {
    id: 'innerDemon', title: '心魔叩关', actions: ['train', 'break'],
    when: s => s.realm >= 1,
    text: '闭眼后，你又回到接印那天。门外只剩一碗粥。坐在对面的另一个你问，还想再接一次吗？',
    options: [
      option('把粥分成两半', '门外响起七个人的脚步。再睁开眼，你已把困了多年的心法想明白了。', { morale: 8 }, { cultivation: 15 }),
      option('推门出关，陪大家吃饭', '厨房备足了八副碗筷。你数了两遍，坐在了最靠近门口的地方。', { morale: 14, legacy: 24 }),
    ],
  },
  manuscript: {
    id: 'manuscript', title: '玉简中的雷声', actions: ['break', 'train'],
    when: s => s.year < 100 && !s.flags.jade,
    text: '师父碎裂的渡劫玉简在袖中发烫。裂口里映出一座石门，门环还在晃。',
    options: [
      option('拼回玉简，循声记下方位', '最后一道裂纹合拢，石门上的阵眼一闪而逝。你将玉简贴身收好。', {}, { flags: { jade: true }, cultivation: 12 }),
      option('取出一缕雷火炼剑', '剑上光华流转，石门沉入云海。', { power: 17, legacy: 8 }),
    ],
  },
  ark: {
    id: 'ark', title: '一张渡劫图', actions: ['train', 'repair', 'teach'],
    when: s => s.realm >= 4 && !s.flags.ark,
    text: '历代渡劫图上都只画了一个人。年轻的阵修在旁边加了几笔，问若把山门画进去，会怎样？',
    options: [
      option('合众人之力修共渡大阵', '你把自己的阵位往旁边挪了一尺。以此为始，图上多了许多人的名字。', { treasury: -25, morale: 12 },
        { flags: { ark: true }, text: '渡劫时战力、人心同时达到 70，便可举宗飞升。' }),
      option('守住阵眼，专心参道', '图又卷了起来。你从那几笔中另悟出一式引雷诀。', { power: 9 }, { cultivation: 30 }),
    ],
  },
  tribulation: {
    id: 'tribulation', title: '终劫 · 天门一线',
    text: s => canAscendTogether(s) ? '共渡大阵应声而起。所有弟子自愿入阵，众生劫只等你迈出最后一步。'
      : s.flags.ark ? '雷光里，阵眼一明一灭。共渡须有门人同行，战力、人心均满七十。现在还能送一人登天。'
        : '雷光只给一人留出一条窄路。没有共渡大阵，强行逆转天劫会令你身死道消。',
    options: [
      option('携全宗共渡众生劫', '众人同时往前踏了一步。雷声在脚下散尽，祖师殿的晨钟第一次响在云上。', {},
        { when: canAscendTogether, end: 'ascendAll', text: '全宗渡劫，结束这一世。' }),
      option('留下掌门印，独自登天', '你把最后一缕剑意留在山门。天门将合时，还能听见人间的钟声。', {},
        { end: 'ascend', text: '留下护山法门，独自飞升。' }),
      option('散功交印，留在人间', '雷光被你散入山川。你把掌门印交给首徒，沿着最初上山的小径走了下去。',
        { legacy: 100 }, { when: s => s.heirValid, end: 'retire', text: '首徒正式接掌，结束这一世。' }),
      option('强行逆转最后一道劫雷', '雷霆贯穿掌心。你只来得及把劫火引向无人之处。', {},
        { end: 'thunderDeath', text: '此举必将身陨。宗门另计存续。' }),
    ],
  },
  swordArray: {
    id: 'swordArray', title: '七柄旧剑', actions: ['repair', 'train'], sect: 'sword',
    when: s => s.sect === 'sword',
    text: '演武场底下挖出七柄锈剑。剑柄朝向七处山隘，像一张旧日阵图。',
    options: [
      option('依剑柄所指重绘阵图', '你挨个走过山隘，在最后一处找到了刻着师父名字的阵石。', { power: 14 }, { flags: { oldMap: true } }),
      option('熔掉旧剑，铸一批练习剑', '弟子们一人挑走一柄。留在剑架上的那把最轻，是特意给你留的。', { morale: 13, legacy: 12 }),
    ],
  },
  pillFire: {
    id: 'pillFire', title: '丹房一夜火', actions: ['business', 'alchemy'], sect: 'pill',
    when: s => s.sect === 'pill',
    text: '一炉药丸滚进冷灰，偏偏有一颗开出花来。药商肯用整车灵草来换。',
    options: [
      option('用花换药，开设义诊', '开诊那天来的人太多，药商也挽起袖子坐在堂下分药。', { treasury: 18, fame: 16 }, { flags: { trade: true } }),
      option('留种，传下丹方', '最后一瓣花落下，弟子们在灰中找到了七粒种子。', { morale: 14, legacy: 23 }),
    ],
  },
  beasts: {
    id: 'beasts', title: '山兽夜奔', actions: ['travel', 'recruit'], sect: 'beast',
    when: s => s.sect === 'beast',
    text: '滚石截断兽道，惊兽直奔山门。小弟子认出领头母兽颈上的铜铃，轻轻哼起喂养时唱的小调。',
    options: [
      option('随他安抚兽群，保住剑阵', '母兽带着幼崽伏了下来。此后每逢风雨，你都能听见它在山门边轻摇铜铃。', { morale: 14, legacy: 13 },
        { flags: { beastBond: true } }),
      option('撤开剑阵，打通兽道', '兽群穿山而过，为采药人踩出了一条小路。', { power: -8, fame: 17, treasury: 15 }),
    ],
  },
  graves: {
    id: 'graves', title: '故人两冢',
    text: '你亲手教过的弟子，已有两人长眠山中。故居门扇半掩，案上摆着两副旧笔墨。',
    options: [
      option('守在故居，就此归隐', '你扫净院里的落叶，给两座墓前各添一杯热茶。', {}, { end: 'graves', text: '卸下掌门之位，结束这一世。' }),
      option('再开讲堂，续写师承', '旧笔墨交到了新弟子手中。屋外有两棵新栽的松树，恰好替他们挡住日头。', { morale: 10, legacy: 32 }),
    ],
  },
  orchard: {
    id: 'orchard', title: '三封开山帖',
    text: '三封开山帖同时送到。三个不同的门派，牌匾左下角都刻着同一座小山。',
    options: [
      option('卸印，走访三家山门', '走到第三座山脚时，迎接你的小徒孙已经排到渡口。', {}, { end: 'orchard', text: '三位弟子自立门户，结束这一世。' }),
      option('约定三家轮流讲学', '山上多开了三门课。第一课，你也坐到了最后一排。', { fame: 15, legacy: 45 }),
    ],
  },
  soloEnd: {
    id: 'soloEnd', title: '祖庭百年灯',
    text: '独守祖庭整整百年，誓约最后一笔渐渐消隐。你推开殿门，山下点点灯火与山上遥相照应。',
    options: [
      option('守誓圆满，封存宗谱', '你将独守门规压在最后一页。山外自有千家灯火，山上这一盏仍由你看着。', {},
        { end: 'solo', text: '完成百年守山誓，结束这一世。' }),
    ],
  },
  eternity: {
    id: 'eternity', title: '千年一瞬',
    text: '你接印那年栽的树空了树心，新芽从老根上冒出来。守山童子说，人间已过千年。',
    options: [
      option('留在人间，卸印长游', '你解下千年来一直系在腰间的印绶。走出山门时，云还是接印那天的模样。', {},
        { end: 'eternity', text: '放下飞升执念，结束这一世。' }),
      option('把新芽栽下，继续修行', '山门两边各有一株新树。你问童子，愿不愿意陪它长大。', { legacy: 95 }, { cultivation: 30 }),
    ],
  },
}
