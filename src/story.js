import { timeline, milestones, centuries } from './milestones.js'

export { milestones, centuries }

export { sects } from './sects.js'

const atHome = (s, id) => s.people[id]?.present && s.people[id].alive
const canMeetLin = (s) => s.year < 25 && !s.flags.metLin
const canBorrow = (s) => !s.flags.blackDebt && !s.flags.returnedDebt && !s.flags.exposed
const canTraceOrder = ({ flags }) => Boolean(flags.evidence || flags.blackDebt || flags.soldGu || flags.gu || flags.caravan)

// Only stories with actions enter the weighted pool. The engine schedules the rest.
export const story = {
  ledger: {
    id: 'ledger',
    title: '账房告急',
    text: '师父的渡劫玉简碎了。苏晚晴把账簿推到你面前：米只够煮两顿，仙盟十年后来重审山门。',
    options: [
      {
        label: '接下商队悬赏',
        text: '押运赚取灵石，山下商队会记住你。',
        result: '你连夜护送商队过雾岭。回山时，苏晚晴端来的头一碗粥里终于有了米。',
        change: { treasury: 17, fame: 8 },
        flags: { caravan: true },
      },
      {
        label: '以灵脉为抵押借债',
        text: '换取一大笔灵石，债主来路不明。',
        result: '墨色契纸在落款处浮出一个火纹。来人收起印信，约好十年后来取本息。',
        change: { treasury: 35, morale: -12, legacy: -10 },
        flags: { blackDebt: true },
      },
      {
        label: '与弟子共同筹粮',
        text: '变卖掌门私产，弟子也会出力。',
        result: '你先拿出自己的佩玉。次日门前有两袋米，账簿上多了一列自愿捐粮的名字。',
        change: { treasury: 10, morale: 12, legacy: 7 },
      },
    ],
  },
  oreLease: {
    id: 'oreLease', actions: ['business', 'repair'],
    when: (s) => s.year < 10,
    title: '矿场契约',
    text: '旧矿脉只剩三个入口还能通行。商人愿意一次买下十年开采权，账房却查不到落款的真名。',
    options: [
      {
        label: '签下十年矿契',
        text: '现钱最多，矿契以宗门灵脉担保。',
        result: '矿道挂起新灯，财库一夜变得宽裕。苏晚晴带回一张印有赤霄门火纹的押契抄本。',
        change: { treasury: 43, legacy: -15, morale: -10 },
        when: canBorrow,
        flags: { blackDebt: true },
      },
      {
        label: '与山民按月分账',
        text: '让矿脉养活山下几个村落。',
        result: '矿上每次交账，山民都派不同的人来见证。从此山下也有人愿意替青岚宗说话。',
        change: { treasury: 17, fame: 9, legacy: 10 },
        flags: { trade: true },
      },
      {
        label: '封矿保存地脉',
        text: '放弃当年的矿租，维持宗门灵气。',
        result: '你把仅存的三道矿门砌好。第二年，废矿口已经长出只能在灵气充足处活下来的石莲。',
        change: { treasury: -5, legacy: 26, morale: 6 },
        when: (state) => state.treasury >= 5,
      },
    ],
  },
  market: {
    id: 'market', actions: ['business', 'alchemy'],
    when: (s) => s.year < 25 && atHome(s, 'su'),
    title: '山下新集',
    text: '苏晚晴想把空着的外门客院租给药商。有人提醒你，修士给凡人拎货，未免有失体面。',
    options: [
      {
        label: '开放客院设坊市',
        text: '以铺租维持宗门，以后可走经商路线。',
        result: '客院改了三扇门。第一个月收足铺租，记账弟子又在门前加钉了一块公秤。',
        change: { treasury: 23, morale: 8, power: -6 },
        flags: { trade: true },
      },
      {
        label: '以丹房作担保赊货',
        text: '先拿启动资金，债权落在商会手里。',
        result: '灵药当晚就送进丹房，苏晚晴却认出商会执事袖上的火纹。那卷赊账契被她收在最深处。',
        change: { treasury: 32, fame: -6, legacy: -8 },
        when: canBorrow,
        flags: { blackDebt: true, trade: true },
      },
      {
        label: '把客院改成弟子学舍',
        text: '先留人，铺子的事以后再谈。',
        result: '苏晚晴把租牌翻过来写了课表。几名原本打算离山的弟子回来帮忙，教新徒认起第一批草药。',
        change: { treasury: -8, morale: 16, legacy: 15 },
        when: (state) => state.treasury >= 8,
      },
    ],
  },
  swordsman: {
    id: 'swordsman', actions: ['travel', 'recruit'], sect: 'sword',
    when: (s) => s.year < 30,
    title: '断剑客投门',
    text: '雨夜，一名断臂剑修敲响山门。顾长风说赤霄门曾逼他抹去矿场账簿，他拒绝了。',
    options: [
      {
        label: '请他做护山长老',
        text: '付出安家费，换来有经验的护山剑修。',
        result: '顾长风收下钱，把断剑横在膝上。他第一次授课只教一招，如何守住比自己更弱的同门。',
        change: { treasury: -10, power: 18 },
        flags: { gu: true, guElder: true },
        when: (state) => state.treasury >= 10,
      },
      {
        label: '留在外门观察',
        text: '按普通弟子安顿，观察他的为人。',
        result: '顾长风领了外门腰牌。三个月后，一群弟子开始自发跟他学剑。',
        change: { power: 8, morale: 9 },
        flags: { gu: true },
      },
      {
        label: '把行踪报给赤霄门',
        text: '收下赏钱，留下双方交易的收据。',
        result: '赤霄门的人没问他伤得多重，只问他身上有没有账簿。你悄悄留下了收钱时的回执。',
        change: { treasury: 16, fame: -9, morale: -7 },
        flags: { soldGu: true },
      },
    ],
  },
  sealFragment: {
    id: 'sealFragment', actions: ['train', 'repair'],
    when: (s) => s.year < 40,
    title: '折断的祖印',
    text: '师父留下的掌门印忽然裂开。一道残识告诉你，后山封着祖师的遗骨，印背藏有赴约地址。',
    options: [
      {
        label: '依残识所说运转功法',
        text: '借祖师灵力延寿，留下遗骨线索。',
        result: '你第一次听见石印里的呼吸。运转周天后，脉象年轻了不少，印背的旧路也清晰起来。',
        change: { life: 12, legacy: -8 },
        flags: { ancestralClue: true },
      },
      {
        label: '用精血补齐祖印',
        text: '消耗寿元，让护山阵认得新掌门。',
        result: '裂纹从印底一点点合拢。入夜后，荒废多年的侧门重新浮出宗门的护山符。',
        change: { life: -17, power: 15, legacy: 22 },
        flags: { ancestralClue: true, sacrifice: true },
      },
      {
        label: '请阵师临摹印纹',
        text: '给宗门留下一份完整的阵法图样。',
        result: '阵师笼着灯画了一夜，把阵图缝进课本，刚进门的弟子也能学会修补第一个阵眼。',
        change: { fame: 5, morale: 8, legacy: 16 },
        flags: { ancestralClue: true, oldMap: true },
      },
    ],
  },
  beastGate: {
    id: 'beastGate', actions: ['travel', 'recruit'], sect: 'beast',
    title: '白鹿闯山',
    text: '一头伤了角的白鹿站在护山阵外，阵中的每一块灵石都在跟着它的呼吸闪烁。',
    options: [
      {
        label: '用灵药救治白鹿',
        text: '白鹿有机会成为护山灵兽。',
        result: '白鹿舔干药碗，低头用角碰了一下门槛。几天后，失散的山兽开始在宗门外聚拢。',
        change: { treasury: -12, power: 18, morale: 13, legacy: 10 },
        flags: { beastBond: true },
        when: (state) => state.treasury >= 12,
      },
      {
        label: '换一缕灵鹿气息',
        text: '以半仓灵草替白鹿引路，换取延寿。',
        result: '白鹿走过你的手掌，落下几屑玉色的茸毛。炼成药后，每到冬日你都能闻见青草气。',
        change: { treasury: -7, life: 16, legacy: 4 },
        when: (state) => state.treasury >= 7,
      },
      {
        label: '引白鹿回林海',
        text: '安抚途经的山兽，给村民留出山道。',
        result: '你为白鹿清出一条上山的小路。数月间，山民再也没听说谁在雾里遇到失控的野兽。',
        change: { fame: 11, morale: 10 },
      },
    ],
  },
  drought: {
    id: 'drought', actions: ['repair', 'alchemy'], sect: 'pill',
    title: '灵田枯竭',
    text: '灵田一夜枯黄，井底只剩黑泥。再不引来新水，弟子就得去外宗借粮。',
    options: [
      {
        label: '以自身精元镇住灵脉',
        text: '折损寿元，尽快让灵田回春。',
        result: '第一棵返青的灵苗就在你跪过的地方。弟子们取来一床棉被，轻轻铺在田埂上。',
        change: { life: -20, legacy: 31, morale: 13, power: 7 },
        flags: { veinRepaired: true, sacrifice: true },
      },
      {
        label: '以灵药布雨阵',
        text: '引灵雨入经脉，丹道立宗少花 5 灵石。',
        result: '暴雨落进田垄，弟子们跑去接水。你的灵台也在阵中开阔起来，多年未通的经脉接住了雨声。',
        change: { treasury: -20, life: 13, legacy: 8, power: 7 },
        cultivation: 10,
        flags: { veinRepaired: true },
        resolve: (state) => state.sect === 'pill'
          ? { change: { treasury: -15, life: 13, legacy: 8, power: 7 } }
          : {},
      },
      {
        label: '领弟子修引灵渠',
        text: '暂缓练阵，以人力换长久的水源。',
        result: '整整一季，练剑坪上空无一人。引灵渠完工的那晚，护山阵第一次映出了田里的星光。',
        change: { power: -11, morale: 13, legacy: 23 },
        flags: { veinRepaired: true },
      },
    ],
  },
  mistPass: {
    id: 'mistPass', actions: ['repair', 'travel'],
    title: '雾岭漏灵',
    text: '雾岭外的地脉溢出白雾。几名采药弟子迷了路，师父封过的裂口正在他们身后逐寸扩大。',
    options: [
      {
        label: '焚损寿元稳住裂口',
        text: '强行保住灵脉，并接弟子回来。',
        result: '白雾被你收进护山灯。弟子们终于看见下坡的路，灯底亮起的那枚年轮却已经烧完。',
        change: { life: -19, power: 10, morale: 14, legacy: 32 },
        flags: { veinRepaired: true, sacrifice: true },
      },
      {
        label: '分批撤退，另开灵井',
        text: '花钱另找水源，先保弟子周全。',
        result: '裂口一直响到来年开春。新井打通那天，采药弟子送来一张画着每条撤退路线的地图。',
        change: { treasury: -16, morale: 10, legacy: 20 },
        flags: { veinRepaired: true },
        when: (state) => state.treasury >= 16,
      },
      {
        label: '抽取涌出的灵气',
        text: '卖掉凝结的灵晶，换现钱和寿元。',
        result: '白雾凝成了本地最值钱的一批灵晶。收购的人散去后，几条山泉也跟着干了。',
        change: { treasury: 20, life: 8, legacy: -26, morale: -9 },
        flags: { trade: true },
      },
    ],
  },
  alchemist: {
    id: 'alchemist', actions: ['alchemy', 'business'], sect: 'pill',
    title: '头炉新丹',
    text: '丹房复火，炉里只够炼出一枚主丹。山下药行来人等着收货，几名受伤的弟子也在门外等候。',
    options: [
      {
        label: '服主丹，调理经脉',
        text: '由掌门试丹，增长修为和寿元。',
        result: '你等到炉火熄透才吞下主丹。内息运转过一周，丹房梁上的灰烬随你呼出的气息齐齐落地。',
        change: { treasury: -14, life: 18, power: 9 },
        cultivation: 15,
      },
      {
        label: '与药行定下长约',
        text: '用成丹换取灵石和药行声望。',
        result: '药行带走主丹，又按约留下新药材。后来几间铺子的柜头都立了一块青岚宗的牌子。',
        change: { treasury: 25, fame: 10, legacy: 9 },
        flags: { trade: true },
      },
      {
        label: '拆丹为受伤的同门治病',
        text: '只保留几份药引，外门弟子优先。',
        result: '药被兑了六回才够分。复工时，丹房前第一次排起来自愿学医的剑修。',
        change: { morale: 19, fame: 10, legacy: 10 },
      },
    ],
  },
  prodigy: {
    id: 'prodigy', actions: ['recruit', 'teach'], when: canMeetLin,
    title: '雷灵根弟子',
    text: '林小满把折断的测灵尺放在门槛上。赤霄门愿出四十块灵石带她走，她却只问青岚宗收不收徒。',
    options: [
      {
        label: '替她炼制护脉符，收徒',
        text: '付出护脉符成本，培养她的雷灵根。',
        result: '林小满紧张得捏裂了新腰牌。阵师教她怎么认阵，第二天训练场上就多了一根避雷铜杆。',
        change: { treasury: -10, power: 15, morale: 10, legacy: 9 },
        flags: { metLin: true, lin: true },
        when: (state) => state.treasury >= 10,
      },
      {
        label: '收钱，让赤霄门带她走',
        text: '换来现钱，弟子会记住你怎样待同门。',
        result: '林小满把断尺留在山门上。钱入了账，几位弟子却把自己的名帖从门内名册上取了下来。',
        change: { treasury: 40, fame: -8, morale: -25, legacy: -12 },
        flags: { metLin: true, linSold: true },
      },
      {
        label: '留她在外门试炼',
        text: '先一起查护山阵，以后再决定师承。',
        result: '林小满答应先做外门杂役。她在阵房转了一圈，说自己记得哪几块阵石是后来才换上的。',
        change: { fame: 5, power: 5 },
        flags: { metLin: true, linTrial: true },
      },
    ],
  },
  thunderTrial: {
    id: 'thunderTrial', actions: ['recruit', 'break'], when: canMeetLin,
    title: '试雷台失火',
    text: '一名少女在测灵时引来了天雷。林小满握着烧坏的木剑不肯放手，围观弟子都说她的灵根不祥。',
    options: [
      {
        label: '立下护雷阵，亲自收她',
        text: '护雷阵耗费现钱，林小满的灵力会更稳定。',
        result: '林小满在阵中练到能点亮一盏灯。到了晚课，她往你桌上放了一张歪歪扭扭的拜师帖。',
        change: { treasury: -15, power: 19, morale: 12, legacy: 10 },
        flags: { metLin: true, lin: true, linMentored: true }, mentor: 'lin',
        when: (state) => state.treasury >= 15,
      },
      {
        label: '按外门的规矩留一年',
        text: '让她参与修阵，等来年再收作弟子。',
        result: '弟子轮流和她检查阵柱。最后一轮检查，她发现护山阵底座夹着半张外宗订单。',
        change: { fame: 8, morale: 7, power: 4 },
        flags: { metLin: true, linTrial: true },
      },
      {
        label: '收下赤霄门的学费补偿',
        text: '林小满会被送去赤霄门试炼。',
        result: '赤霄门来人只带了一辆空车。林小满上车时，把烧坏的木剑还给了最先教她执剑的弟子。',
        change: { treasury: 40, fame: -10, morale: -26, legacy: -8 },
        flags: { metLin: true, linSold: true },
      },
    ],
  },
  teaching: {
    id: 'teaching', actions: ['teach', 'recruit'],
    when: (s) => s.year < 40 && atHome(s, 'su'),
    title: '灯下传课',
    text: '苏晚晴请你看一份外门名册。师父那辈招了九十多人，今天还能讲课的只剩老阵师一个。',
    options: [
      {
        label: '建书楼，留三门完整课业',
        text: '耗费外门预算，给宗门建立稳定的课业。',
        result: '书楼开门的第一晚，弟子把闻讯赶来的凡人也请进来，听完了阵法的第一课。',
        change: { treasury: -15, legacy: 29, morale: 13, fame: 6 },
        when: (state) => state.treasury >= 15,
      },
      {
        label: '把课业交给苏晚晴',
        text: '请她开始主持门内事务。',
        result: '新课表由苏晚晴签字。弟子发现她比你好说话，但谁迟到都得自己扫完上山的石阶。',
        change: { morale: 15, legacy: 13 },
        flags: { suMentored: true }, mentor: 'su',
      },
      {
        label: '扶持擂台，选拔护山弟子',
        text: '空出讲经时辰，集中培养能守山门的人。',
        result: '擂台很快围满了人。两名阵修在台下看了片刻，收拾竹简去山下另寻师父。',
        change: { power: 22, fame: 8, morale: -13, legacy: -10 },
      },
    ],
  },
  alliance: {
    id: 'alliance', actions: ['travel', 'business'],
    when: (s) => s.year < 10 && !s.flags.luoxia,
    title: '落霞宗求援',
    text: '妖潮封住落霞宗的渡口，他们的掌门带着三名弟子前来借灵石。赤霄门正等着接管那里的灵田。',
    options: [
      {
        label: '拨款救援，缔结盟约',
        text: '落霞宗可在仙盟面前作证。',
        result: '落霞宗保住了渡口。重新通船的第二天，一封带有两宗印信的盟书送到了山上。',
        change: { treasury: -10, fame: 20, legacy: 16, morale: 7 },
        flags: { luoxia: true },
        when: (state) => state.treasury >= 10,
      },
      {
        label: '买下落霞宗的灵田',
        text: '扩充财库，落霞宗会把交易诉至仙盟。',
        result: '你买下灵田的收成权，当年就有了盈余。萧掌门带着盟书来过一次，离开时把它撕成了两半。',
        change: { treasury: 23, fame: -18, legacy: -18 },
        flags: { trade: true, refusedLuoxia: true },
      },
      {
        label: '封山练功，专心破境',
        text: '拒绝求援，运转秘法提升修为。',
        result: '你出关时，等在阵外的弟子已经换了两班。萧掌门仍没有回信，剑阵却比以往多亮起一重。',
        change: { life: -9, power: 23, fame: -6 },
        cultivation: 15, flags: { refusedLuoxia: true },
      },
      {
        label: '封山，让弟子加固剑阵',
        text: '保住现有防御，先行加固山门。',
        result: '弟子把风雨里松动的阵石重新埋实。落霞宗的飞信从半山绕走，没有再飞回来。',
        change: { power: 10, fame: -7 },
        flags: { refusedLuoxia: true },
      },
    ],
  },
  winterTown: {
    id: 'winterTown', actions: ['business', 'alchemy'],
    title: '雪夜借炉',
    text: '山下大雪封道，镇民带孩子来敲偏门。丹房还有一炉火，但添一次灵石就得少练半季剑。',
    options: [
      {
        label: '让客院彻夜烧炉',
        text: '花费灵石安置镇民，积累乡里口碑。',
        result: '从雪地里回来的弟子在屋檐下排开鞋袜。开春后，镇上几家人亲手修齐了上山的石阶。',
        change: { treasury: -12, fame: 19, morale: 10, legacy: 15 },
        when: (state) => state.treasury >= 12,
      },
      {
        label: '以丹火分担风雪',
        text: '越久越伤寿元，护山弟子可保有阵力。',
        result: '你在丹炉前待到雪停。弟子从镇上回来时，才知道你少了的那头青丝被烧进了炉膛。',
        change: { life: -17, fame: 23, morale: 14, legacy: 18 },
        flags: { sacrifice: true },
      },
      {
        label: '用剩粮交换过冬药材',
        text: '供应有限，优先换回能续日常用度的物资。',
        result: '雪停后三天，药商才按约送来药材。镇民没有上山找你，他们在新立的路牌上改写了去落霞宗的路。',
        change: { treasury: 17, fame: -12, morale: -8 },
        flags: { trade: true },
      },
    ],
  },
  oldSect: {
    id: 'oldSect', actions: ['recruit', 'teach', 'travel'],
    title: '顾长风的旧账',
    text: '赤霄门送来一册账页，要用其中顾长风的名字换他下山。顾长风认得印记，承认自己曾是魔门少主。',
    when: (s) => s.year < 30 && atHome(s, 'gu') && !s.flags.guTrusted,
    options: [
      {
        label: '留下顾长风，联手护山',
        text: '承担他的旧事，得到完整账册。',
        result: '顾长风取出藏在断剑柄里的原账。他没求你替过去辩解，出门后便去接了最晚一班岗。',
        change: { power: 16, fame: -12, morale: 8 },
        flags: { guTrusted: true, evidence: true }, mentor: 'gu',
      },
      {
        label: '请他离开，把账页留下',
        text: '公开与他断绝来往，失去一位护山剑修。',
        result: '顾长风把账页逐张压平，留下丹房欠他的一张药签，背起断剑离开。',
        change: { power: -18, fame: 12, morale: -10 },
        flags: { gu: false, guBetrayed: true, evidence: true },
      },
      {
        label: '让他跟苏晚晴共掌阵库',
        text: '建立共同签印的规矩，给长老之间留出监督。',
        result: '顾长风第一次把阵钥交出一半。苏晚晴替他留了座位，让年轻弟子也列席听完交账。',
        change: { power: 9, legacy: 18, morale: 15 },
        flags: { guTrusted: true, sharedCouncil: true }, mentor: 'gu',
        when: (s) => atHome(s, 'su'),
      },
    ],
  },
  traitor: {
    id: 'traitor', actions: ['repair', 'travel'],
    when: (s) => s.year < 10,
    title: '护山阵里的暗手',
    text: (state) => {
      if (state.flags.linTrial) return '林小满查到护山阵被人动过。继续追下去，她的来历也会被摆上青岚宗的议事桌。'
      if (state.flags.linSold) return '一块护山阵石被拿走了。弟子在山下听到消息，有人愿花钱替林小满出口恶气。'
      return '护山阵被人换走了一块阵石。青岚宗的山路图出现在赤霄门手里，阵房最熟的人都有嫌疑。'
    },
    options: [
      {
        label: '请护送过的商队取回收据',
        text: '请掌柜交出赤霄门订购阵石的凭证。',
        result: '掌柜把收据从油纸里揭下来。赤霄门预订阵石的日子，比宗门报失早了整整三个月。',
        change: { fame: 8, morale: 7 },
        flags: { evidence: true, merchantWitness: true, oldMap: true },
        when: (s) => s.flags.caravan,
      },
      {
        label: '召集弟子一起对账',
        text: '厘清疑点，可能拿到赤霄门书证。',
        result: '苏晚晴把阵石记录贴在墙上，轮班弟子逐一补上签名。失踪的阵石在外门商队的箱子里找到了。',
        change: { fame: 11, morale: 5 },
        resolve: (state) => {
          if (state.flags.linTrial) {
            return {
              result: '林小满取来账簿夹页的订单，和苏晚晴一同指认了盗卖阵石的人。你在阵房落下她的入门印。',
              change: { fame: 12, morale: 10, power: 12 },
              flags: { lin: true, linMentored: true, linTrial: false, evidence: canTraceOrder(state) },
            }
          }
          if (canTraceOrder(state)) {
            return {
              result: '被压在阵石下面的收据印着赤霄门的火纹。你把原件交给苏晚晴存好，另外抄了一份留待仙盟复审。',
              flags: { evidence: true },
            }
          }
          return {}
        },
      },
      {
        label: '交给顾长风查清',
        text: '继续信任他的人脉，让他处理旧怨。',
        result: '顾长风回来时把完整的矿场账簿放在案上，坦承自己曾是魔门少主。你让他留在角落坐完那场议事。',
        change: { power: 15, fame: -12, morale: 10 },
        resolve: (state) => state.flags.guElder ? { change: { power: 19, fame: -12, morale: 10 } } : {},
        flags: { guTrusted: true, evidence: true },
        when: (state) => state.flags.gu,
      },
      {
        label: '限令阵房交出内鬼',
        text: '快速恢复防御，严厉处置会让弟子心寒。',
        result: '阵房的门天亮才开，护山阵重新运转。当天离山的弟子，有一半没有领走这个月的俸禄。',
        change: { power: 18, fame: -8, morale: -24, legacy: -12 },
        flags: { ironRule: true },
      },
    ],
  },
  debtDay: {
    id: 'debtDay',
    title: '旧债上山',
    text: '十年期满，债主堵在丹房门前。他拿出专供赤霄门执事通行的铁牌，请你现在交割。',
    when: (state) => state.flags.blackDebt && !state.flags.returnedDebt,
    options: [
      {
        label: '付清本息，拿回地契',
        text: '拿回灵脉抵押，留存借据抄本。',
        result: '账房逐枚点清灵石，拆去借契上的火纹。下次山门招徒，弟子又能用青岚宗自己的印。',
        change: { treasury: -32, legacy: 21, morale: 14 },
        flags: { blackDebt: false, returnedDebt: true, evidence: true },
        when: (state) => state.treasury >= 32,
      },
      {
        label: '接受收编，就此封卷',
        text: '以山门独立为代价，抹去债契。',
        result: '借款被改成供养。赤霄门派来的执事在你旁边坐下，翻到招徒名册第一页就开始圈名字。',
        flags: { annexed: true, blackDebt: false }, end: 'annexed',
      },
      {
        label: '拿矿权抵债，留下账册',
        text: '将地脉让给债主，弟子们得另谋出路。',
        result: '借据尾页有一串参加过山门重审的宗门名字。你拓下那张纸，在矿门上贴了封条。',
        change: { fame: -7, morale: -12, legacy: -15 },
        flags: { evidence: true, blackDebt: false, returnedDebt: true },
      },
    ],
  },
  linAfter: {
    id: 'linAfter', actions: ['teach', 'recruit', 'train'],
    title: '雷响南院',
    text: (state) => {
      if (state.flags.linSold) return '林小满带着赤霄门发给她的试炼名牌回到山下。她托人问青岚宗，旧日的剑课还算不算数。'
      return '林小满练到天明，南院的石灯全亮了。她的双手还在轻颤，直说不打紧。'
    },
    when: (s) => s.year < 40 && (atHome(s, 'lin') || s.flags.linTrial || s.flags.linSold),
    options: [
      {
        label: '替小满撑过雷劫',
        text: '掌门折损寿元，替她护住经脉。',
        result: '最后一道雷打偏了条脊瓦。林小满从阵心下来，先跪着给你绑好伤处，才将拜师的礼行全。',
        change: { life: -18, power: 21, morale: 17, legacy: 15 },
        mentor: 'lin', flags: { lin: true, linMentored: true, linTrial: false, linSold: false, sacrifice: true },
        when: (state) => !state.flags.linSold,
      },
      {
        label: '为小满购置护身阵',
        text: '耗费灵石，给她日常修炼的安全地点。',
        result: '新阵只给修阵弟子留了一把钥匙。林小满接过它，有空就带还未筑基的同门来练阵。',
        change: { treasury: -16, power: 15, morale: 15, legacy: 17 },
        mentor: 'lin', flags: { lin: true, linMentored: true, linTrial: false, linSold: false },
        when: (state) => state.treasury >= 16 && !state.flags.linSold,
      },
      {
        label: '赴山下见她，向她赔礼',
        text: '以青岚宗名义承认当初过错，请她自行去留。',
        result: '林小满听完道歉，把赤霄门给的名牌撇进河里。她说先回来把以前那堂剑课上完。',
        change: { fame: 10, morale: 19, legacy: 8, power: 11 },
        mentor: 'lin', flags: { lin: true, linMentored: true, linSold: false },
        when: (state) => state.flags.linSold,
      },
      {
        label: '让她领队教授外门功课',
        text: '由她自己积累经验，与同门建立信任。',
        result: '她教弟子围着避雷铜杆站一圈，一遍遍让他们打开手掌，直到谁手中的火星都能稳住。',
        change: { morale: 11, fame: 9, power: 5, legacy: 9 },
        mentor: 'lin', flags: { lin: true, linMentored: true, linTrial: false },
        when: (state) => !state.flags.linSold,
      },
      {
        label: '请落霞渡口转递旧剑',
        text: '尊重她留在赤霄门的决定，把她留在山门的木剑还给她。',
        result: '那把木剑过了一次江，又被原样寄回山上。附信只请你不要忘记山门边那根她没来得及教会大家用的铜杆。',
        change: { morale: -8, fame: 5 },
        when: (state) => state.flags.linSold,
      },
    ],
  },
  whiteHair: {
    id: 'whiteHair', actions: ['train', 'break'],
    title: '掌门白发',
    text: '铜镜里多出一缕白发。你伸手去摸，它像一根琴弦，发出了师父失踪那夜的雷声。',
    when: (s) => s.life <= 30,
    options: [
      {
        label: '对镜推演师父的渡劫法',
        text: '冒着折寿的风险，拼合那枚玉简。',
        result: '散在镜面上的字终于连成一行。师父的最后一道法诀，竟是向山门求救。',
        change: { life: -8 }, cultivation: 20, flags: { jade: true },
      },
      {
        label: '续写传承手记',
        text: '记下自己走过的弯路，送到讲堂。',
        result: '翻到第一页，最小的弟子笑了好久。他头一次知道掌门也曾把剑拿反。',
        change: { legacy: 13, morale: 9 },
      },
    ],
  },
  council: {
    id: 'council', actions: ['teach', 'recruit'],
    title: '议事堂里的一把空椅',
    text: '新弟子提议给议事堂添一把轮值的椅子，让管账、练剑、修阵的人都能坐一回。',
    when: (s) => s.year < 60 && !s.flags.sharedCouncil,
    options: [
      {
        label: '准三堂会签，轮流主事',
        text: '正式交印前，你仍掌管青岚宗。',
        result: '掌门印下面多出三方小印。有人反对时，账目得在掌灯前解释给整个议事厅听。',
        change: { morale: 12, legacy: 16, fame: 9 },
        flags: { sharedCouncil: true },
      },
      {
        label: '由首徒试掌一日阵钥',
        text: '交出护山阵的钥匙，让弟子独当一面。',
        when: (s) => s.heirValid,
        result: '首徒把阵钥交还时，讲明了山门最薄弱的三处。你让阵师把新发现全录进旧阵图。',
        change: { power: 14, morale: 6 }, flags: { oldMap: true },
      },
      {
        label: '留一把空椅，等师父归来',
        result: '当年掌门坐过的椅子挪到了窗前。从那里看出去，恰能瞧见旧阵留下的纹路。',
        change: { power: 6, fame: 6 }, flags: { oldMap: true },
      },
    ],
  },
  ancestorVault: {
    id: 'ancestorVault', actions: ['travel', 'train'],
    title: '祖师遗蜕',
    text: (state) => state.flags.ancestralClue
      ? '残印指到后山石室。室中祖师的遗蜕还睁着眼，一封写给末代掌门的字条搁在膝头。'
      : '你翻出师父留下的后山钥匙。石室里的遗蜕已留存百年，只等现任掌门自己决定如何处置。',
    when: (state) => (state.flags.ancestralClue || state.life <= 30),
    options: [
      {
        label: '封存祖师遗骨，留下旧章',
        text: '留下祖师法门，让下一任掌门守住石室。',
        result: '你把那封字条原封不动压在阵图底下。值夜弟子学会了每年检查旧锁，也知道石室的门可以一直关着。',
        change: { legacy: 37, morale: 9, fame: 6 },
        flags: { ancestralClue: true, ancestralRelic: true },
      },
      {
        label: '向遗骨借一口灵气',
        text: '延寿并提升修为，消耗祖师留下的灵气。',
        result: '你在石室坐了三日，出门时觉得肩上的袍子比往年轻。石室的旧锁从此再也没有自己转动过。',
        change: { life: 24, legacy: -15, power: 15 },
        flags: { ancestralClue: true, ancestralRelic: true },
        cultivation: 20,
      },
      {
        label: '夺舍遗蜕，就此封卷',
        text: '换一具身躯，结束这一世。',
        result: '你听见守门弟子轻叩三声。你应了一声，他却在外面拔剑喝问来者何人。',
        end: 'possession',
        flags: { ancestralClue: true, possession: true },
      },
    ],
  },
  peakPass: {
    id: 'peakPass', actions: ['break', 'train'],
    title: '雷云压顶',
    text: '元明台上聚起一重雷云。云中浮出半幅古阵图，正如上次吞没师父的雷云。',
    when: (s) => s.realm >= 1,
    options: [
      {
        label: '独自上台，参悟雷法',
        text: '消耗大量寿元，领悟师父的功法，换取修为和战力。',
        result: '你在阙台上站到雷云散尽。你摸了摸鬓角，一捋头发白得像雪。',
        change: { life: -23, power: 28, fame: 15 },
        cultivation: 30, flags: { jade: true },
      },
      {
        label: '引雷入护山阵',
        text: '保住即将断裂的几个阵眼，驱走雷云。',
        result: '散开的雷光顺着阵缝落进灵渠。你带阵修复查时，还能用手摸到水流里新长的一截石脊。',
        change: { life: -12, legacy: 25, power: 14 },
        flags: { veinRepaired: true, sacrifice: true },
      },
      {
        label: '关阙台，修养旧伤',
        text: '购药调理，延寿之余把渡关机会留给弟子。',
        result: '你每天晨课后喝一汤匙新煎的药。药味很苦，到来年外门再开功课时，你仍能坐在掌门的位置上。',
        change: { treasury: -14, life: 16, legacy: 8 },
        when: (state) => state.treasury >= 14,
      },
    ],
  },
  review: {
    id: 'review',
    title: '仙盟重审',
    text: '仙盟船队在云海上落锚。赤霄门把交割文书摆上长案，执事问青岚宗要拿什么证明，自己还能守住这座山。',
    options: [
      {
        label: '请护山弟子当众比武',
        text: '战力达到 55 即通过。未达标将败阵。',
        result: '校剑钟响了三轮。轮到执事记成绩时，赤霄门的交割文书还整整齐齐压在案底。',
        change: { fame: 12 },
        flags: { review: 'duel' },
        resolve: (state) => state.power >= 55 ? {} : {
          result: '校剑台的护栏断了一根。你领着负伤的弟子退下，听见仙盟执事重新叫了赤霄门的名字。',
          change: { power: -25, fame: -11 }, flags: { review: 'duel', reviewFailed: true },
        },
      },
      {
        label: '开仓赈济，请山民联名',
        text: '人心达到 55 即通过，失利也要付出灵石。',
        result: '从镇上走来的人把连夜写的请愿贴满了长案。苏晚晴核对最后一个名字时，船队还停在山门前。',
        change: { treasury: -15, fame: 13, morale: 9, legacy: 8 },
        flags: { review: 'relief', villages: true },
        resolve: (s) => s.morale >= 55 ? {} : {
          result: '到场的弟子连粮袋都搬不齐。山下来的乡亲迟迟没等到米，慢慢散了。',
          change: { treasury: -15, morale: -4 }, flags: { review: 'relief', reviewFailed: true },
        },
        when: (state) => state.treasury >= 15,
      },
      {
        label: '请落霞宗赴堂作证',
        text: '出示两宗盟约，由盟友为青岚宗陈情。',
        result: '落霞宗的萧掌门带来渡口的巡防簿和历次救灾回执。执事命人给落霞与青岚各添了一张座椅。',
        change: { fame: 23, legacy: 9 },
        flags: { review: 'alliance' },
        when: (state) => state.flags.luoxia,
      },
      {
        label: '公开赤霄门的账契',
        text: '呈递查得的确切书证，要求撤下交割文书。',
        result: '你把书证排到赤霄门的火纹印记旁。仙盟执事握了很久的印，最终落在那份撤销交割的文书上。',
        change: { fame: 16, morale: 8, legacy: 14 },
        flags: { review: 'expose', exposed: true, blackDebt: false, returnedDebt: true },
        when: (state) => state.flags.evidence,
      },
      {
        label: (s) => '请首徒' + s.people[s.heir].name + '代为迎审',
        text: '由首徒代为陈情，掌门仍然在任。',
        result: '首徒禀明师承，接着念出青岚宗还在求学的每一个名字。执事合起审查册，问新弟子明年何时入门。',
        change: { fame: 11, morale: 9, legacy: 15 },
        flags: { review: 'heir' },
        when: (s) => s.heirValid && s.morale >= 50,
      },
      {
        label: '退出仙盟，将讲堂迁入深山',
        text: '归还宗门品阶，保留弟子和课业。',
        result: '执事在仙盟册上圈去青岚宗。师徒依照早已摸好的路线搬空了讲堂，在远山另挂了一串晨课铃。',
        change: { fame: -8, legacy: 3 },
        flags: { review: 'withdraw', secluded: true },
      },
    ],
  },
  ...timeline,
}
