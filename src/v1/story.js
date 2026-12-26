export const sects = [
  {
    id: 'sword',
    title: '剑修立宗',
    text: '卖掉库里的药材，先把护山剑阵立起来。',
    change: { treasury: -5, power: 10 },
  },
  {
    id: 'pill',
    title: '丹道立宗',
    text: '重开丹房，靠山下药商的订单养活弟子。',
    change: { treasury: 10, power: -5 },
  },
  {
    id: 'beast',
    title: '灵兽立宗',
    text: '恢复祖师留下的兽栏，让分散的弟子回来驯养灵兽。',
    change: { fame: -5, morale: 10 },
  },
]

function revealEvidence(state) {
  return Boolean(state.flags.blackDebt || state.flags.soldGu || state.flags.gu)
}

function candidate(state) {
  if (state.flags.lin && (state.flags.linMentored || state.morale >= 65)) return 'lin'
  if (state.flags.gu && state.flags.guTrusted) return 'gu'
  return null
}

const successors = {
  su: {
    label: '传位给苏晚晴',
    text: '交出掌门印，由大师姐出面迎审。',
    result: '苏晚晴双手接印，把弟子的名册翻到新的一页。她答应你，十年之后，宗门的第一课仍是认得同门姓名。',
    change: { legacy: 25, morale: 12 },
    flags: { namedHeir: true },
    heir: 'su',
    retired: true,
  },
  gu: {
    label: '传位给顾长风',
    text: '断剑客的旧事仍会跟随青岚宗。',
    result: '顾长风将断剑埋在山门下。他向你行的是弟子礼，站起后挥手召集了第一班守山弟子。',
    change: { legacy: 12, power: 16 },
    flags: { namedHeir: true },
    heir: 'gu',
    retired: true,
  },
  lin: {
    label: '传位给林小满',
    text: '把下一代弟子的去留交给她决定。',
    result: '林小满握住印时，窗纸上闪过一线雷光。她把印收好，转身去教新弟子她第一次试炼时用的避雷诀。',
    change: { legacy: 30, fame: 10, morale: 5 },
    flags: { namedHeir: true, linMentored: true },
    heir: 'lin',
    retired: true,
  },
}

const trainAtThreshold = {
  label: '留任，冒险破境',
  text: '还能掌权一程，渡关会折损寿元。',
  result: '你熬过了一整夜雷声。天明时，你已能徒手拢住护山阵的阵眼，却认不出自己在铜镜里的脸。',
  change: { life: -15, power: 20, fame: 12 },
  realm: 1,
  when: (state) => !state.retired && state.realm < 3,
}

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
      },
      {
        label: '以灵脉为抵押借债',
        text: '换取一大笔灵石，债主来路不明。',
        result: '墨色契纸在落款处浮出一个火纹。来人收起印信，说十年太长，总会有机会提前见面。',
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
    id: 'oreLease',
    title: '矿场契约',
    text: '旧矿脉只剩三个入口还能通行。商人愿意一次买下十年开采权，账房却查不到落款的真名。',
    options: [
      {
        label: '签下十年矿契',
        text: '现钱最多，矿契以宗门灵脉担保。',
        result: '矿道挂起新灯，财库一夜变得宽裕。苏晚晴带回一张印有赤霄门火纹的押契抄本。',
        change: { treasury: 43, legacy: -15, morale: -10 },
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
    id: 'market',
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
    id: 'swordsman',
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
    id: 'sealFragment',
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
        label: '请苏晚晴临摹印纹',
        text: '给宗门留下一份完整的阵法图样。',
        result: '苏晚晴笼着灯画了一夜。她把阵图缝进课本，刚进门的弟子也能学会修补第一个阵眼。',
        change: { fame: 5, morale: 8, legacy: 16 },
        flags: { ancestralClue: true },
      },
    ],
  },
  beastGate: {
    id: 'beastGate',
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
    id: 'drought',
    title: '灵田枯竭',
    text: '灵田一夜枯黄，井底只剩黑泥。再不引来新水，弟子就得去外宗借粮。',
    options: [
      {
        label: '以自身精元镇住灵脉',
        text: '折损寿元，尽快让灵田回春。',
        result: '第一棵返青的灵苗就在你跪过的地方。苏晚晴让人把那里围了起来，逼你先回屋休息。',
        change: { life: -20, legacy: 31, morale: 13, power: 7 },
        flags: { veinRepaired: true, sacrifice: true },
        when: (state) => !state.retired,
      },
      {
        label: '购灵药破境，再布雨阵',
        text: '花灵石突破境界，顺带延寿。',
        result: '暴雨落进田垄，弟子们跑去接水。你的灵台也在阵中开阔起来，多年未通的经脉接住了雨声。',
        change: { treasury: -20, life: 13, legacy: 8, power: 7 },
        realm: 1,
        when: (state) => !state.retired && state.realm < 3 && state.treasury >= (state.sect === 'pill' ? 15 : 20),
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
    id: 'mistPass',
    title: '雾岭漏灵',
    text: '雾岭外的地脉溢出白雾。几名采药弟子迷了路，师父封过的裂口正在他们身后逐寸扩大。',
    options: [
      {
        label: '焚损寿元稳住裂口',
        text: '强行保住灵脉，并接弟子回来。',
        result: '白雾被你收进护山灯。弟子们终于看见下坡的路，灯底亮起的那枚年轮却已经烧完。',
        change: { life: -19, power: 10, morale: 14, legacy: 32 },
        flags: { veinRepaired: true, sacrifice: true },
        when: (state) => !state.retired,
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
    id: 'alchemist',
    title: '头炉新丹',
    text: '丹房复火，炉里只够炼出一枚主丹。山下药行来人等着收货，几名受伤的弟子也在门外等候。',
    options: [
      {
        label: '服主丹冲开一关',
        text: '由掌门试丹，提升境界和寿元。',
        result: '你等到炉火熄透才吞下主丹。内息运转过一周，丹房梁上的灰烬随你呼出的气息齐齐落地。',
        change: { treasury: -14, life: 18, power: 9 },
        realm: 1,
        when: (state) => !state.retired && state.treasury >= 14 && state.realm < 3,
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
    id: 'prodigy',
    title: '雷灵根弟子',
    text: '林小满把折断的测灵尺放在门槛上。赤霄门愿出四十块灵石带她走，她却只问青岚宗收不收徒。',
    options: [
      {
        label: '替她炼制护脉符，收徒',
        text: '付出护脉符成本，培养她的雷灵根。',
        result: '林小满紧张得捏裂了新腰牌。苏晚晴教她怎么认阵，第二天训练场上就多了一根避雷铜杆。',
        change: { treasury: -10, power: 15, morale: 10, legacy: 9 },
        flags: { lin: true },
        when: (state) => state.treasury >= 10,
      },
      {
        label: '收钱，让赤霄门带她走',
        text: '换来现钱，弟子会记住你怎样待同门。',
        result: '林小满把断尺留在山门上。钱入了账，几位弟子却把自己的名帖从门内名册上取了下来。',
        change: { treasury: 40, fame: -8, morale: -25, legacy: -12 },
        flags: { linSold: true },
      },
      {
        label: '留她在外门试炼',
        text: '先一起查护山阵，以后再决定师承。',
        result: '林小满答应先做外门杂役。她在阵房转了一圈，说自己记得哪几块阵石是后来才换上的。',
        change: { fame: 5, power: 5 },
        flags: { linTrial: true },
      },
    ],
  },
  thunderTrial: {
    id: 'thunderTrial',
    title: '试雷台失火',
    text: '一名少女在测灵时引来了天雷。林小满握着烧坏的木剑不肯放手，围观弟子都说她的灵根不祥。',
    options: [
      {
        label: '立下护雷阵，亲自收她',
        text: '护雷阵耗费现钱，林小满的灵力会更稳定。',
        result: '林小满在阵中练到能点亮一盏灯。到了晚课，她往你桌上放了一张歪歪扭扭的拜师帖。',
        change: { treasury: -15, power: 19, morale: 12, legacy: 10 },
        flags: { lin: true, linMentored: true },
        when: (state) => state.treasury >= 15,
      },
      {
        label: '按外门的规矩留一年',
        text: '让她参与修阵，等来年再收作弟子。',
        result: '弟子轮流和她检查阵柱。最后一轮检查，她发现护山阵底座夹着半张外宗订单。',
        change: { fame: 8, morale: 7, power: 4 },
        flags: { linTrial: true },
      },
      {
        label: '收下赤霄门的学费补偿',
        text: '林小满会被送去赤霄门试炼。',
        result: '赤霄门来人只带了一辆空车。林小满上车时，把烧坏的木剑还给了最先教她执剑的弟子。',
        change: { treasury: 40, fame: -10, morale: -26, legacy: -8 },
        flags: { linSold: true },
      },
    ],
  },
  teaching: {
    id: 'teaching',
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
        flags: { suMentored: true },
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
    id: 'alliance',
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
        flags: { trade: true },
      },
      {
        label: '封山练功，专心破境',
        text: '停止援助，年份流逝之外还要额外耗寿。',
        result: '你出关时，等在阵外的弟子已经换了两班。萧掌门仍没有回信，剑阵却比以往多亮起一重。',
        change: { life: -9, power: 23, fame: -6 },
        realm: 1,
        when: (state) => !state.retired && state.realm < 3,
      },
      {
        label: '封山，让弟子加固剑阵',
        text: '保住现有防御，耗时加固山门。',
        result: '弟子把风雨里松动的阵石重新埋实。落霞宗的飞信从半山绕走，没有再飞回来。',
        change: { power: 10, fame: -7 },
        when: (state) => state.retired || state.realm === 3,
      },
    ],
  },
  winterTown: {
    id: 'winterTown',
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
        when: (state) => !state.retired,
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
    id: 'oldSect',
    title: '顾长风的旧账',
    text: '赤霄门送来一册账页，要用其中顾长风的名字换他下山。顾长风认得印记，承认自己曾是魔门少主。',
    when: (state) => state.flags.gu,
    options: [
      {
        label: '留下顾长风，联手护山',
        text: '承担他的旧事，得到完整账册。',
        result: '顾长风取出藏在断剑柄里的原账。他没求你替过去辩解，出门后便去接了最晚一班岗。',
        change: { power: 16, fame: -12, morale: 8 },
        flags: { guTrusted: true, evidence: true },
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
        flags: { guTrusted: true, sharedCouncil: true },
      },
    ],
  },
  traitor: {
    id: 'traitor',
    title: '护山阵里的暗手',
    text: (state) => {
      if (state.flags.linTrial) return '林小满查到护山阵被人动过。继续追下去，她和顾长风的来历都可能被摆上青岚宗的议事桌。'
      if (state.flags.linSold) return '一块护山阵石被拿走了。弟子在山下听到消息，有人愿花钱替林小满出口恶气。'
      return '护山阵被人换走了一块阵石。青岚宗的山路图出现在赤霄门手里，阵房最熟的人都有嫌疑。'
    },
    options: [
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
              flags: { lin: true, linMentored: true, linTrial: false, evidence: revealEvidence(state) },
            }
          }
          if (revealEvidence(state)) {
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
        flags: { ironRule: true, linTrial: false },
      },
    ],
  },
  debtDay: {
    id: 'debtDay',
    title: '旧债上山',
    text: '借据还没到期，债主已堵在丹房门前。他拿出专供赤霄门执事通行的铁牌，请你现在交割。',
    when: (state) => state.flags.blackDebt && !state.flags.returnedDebt,
    options: [
      {
        label: '付清本息，拿回地契',
        text: '拿回灵脉抵押，留存借据抄本。',
        result: '苏晚晴逐枚点清灵石，拆去借契上的火纹。下次山门招徒，弟子又能用青岚宗自己的印。',
        change: { treasury: -32, legacy: 21, morale: 14 },
        flags: { returnedDebt: true, evidence: true },
        when: (state) => state.treasury >= 32,
      },
      {
        label: '收取宽限费，做赤霄旁支',
        text: '短期拿到资源，宗门要交出独立印信。',
        result: '借款被改成供养。赤霄门派来的执事在你旁边坐下，翻到招徒名册第一页就开始圈名字。',
        change: { treasury: 25, power: 10, fame: -15, morale: -20, legacy: -14 },
        flags: { annexed: true },
      },
      {
        label: '扣下账册，约仙盟来查',
        text: '债务仍在，能拿到赤霄门施压的书证。',
        result: '借据尾页有一串参加过山门重审的宗门名字。你抄完它们，把新的催缴日期记进给仙盟的呈文。',
        change: { fame: 10, morale: 5, legacy: -7 },
        flags: { evidence: true },
      },
    ],
  },
  linAfter: {
    id: 'linAfter',
    title: '雷响南院',
    text: (state) => {
      if (state.flags.linSold) return '林小满带着赤霄门发给她的试炼名牌回到山下。她托人问青岚宗，旧日的剑课还算不算数。'
      return '林小满练到天明，南院的石灯全亮了。苏晚晴把课表递给你，问要不要挑一年专门教她。'
    },
    when: (state) => state.flags.lin || state.flags.linTrial || state.flags.linSold,
    options: [
      {
        label: '替小满撑过雷劫',
        text: '掌门折损寿元，替她护住经脉。',
        result: '最后一道雷打偏了条脊瓦。林小满从阵心下来，先跪着给你绑好伤处，才将拜师的礼行全。',
        change: { life: -18, power: 21, morale: 17, legacy: 15 },
        flags: { lin: true, linMentored: true, linTrial: false, linSold: false, sacrifice: true },
        when: (state) => !state.retired && !state.flags.linSold,
      },
      {
        label: '为小满购置护身阵',
        text: '耗费灵石，给她日常修炼的安全地点。',
        result: '新阵只给修阵弟子留了一把钥匙。林小满接过它，有空就带还未筑基的同门来练阵。',
        change: { treasury: -16, power: 15, morale: 15, legacy: 17 },
        flags: { lin: true, linMentored: true, linTrial: false, linSold: false },
        when: (state) => state.treasury >= 16 && !state.flags.linSold,
      },
      {
        label: '赴山下见她，向她赔礼',
        text: '以青岚宗名义承认当初过错，请她自行去留。',
        result: '林小满听完道歉，把赤霄门给的名牌撇进河里。她说先回来把以前那堂剑课上完。',
        change: { fame: 10, morale: 19, legacy: 8, power: 11 },
        flags: { lin: true, linMentored: true, linSold: false },
        when: (state) => state.flags.linSold,
      },
      {
        label: '让她领队教授外门功课',
        text: '由她自己积累经验，与同门建立信任。',
        result: '她教弟子围着避雷铜杆站一圈，一遍遍让他们打开手掌，直到谁手中的火星都能稳住。',
        change: { morale: 11, fame: 9, power: 5, legacy: 9 },
        flags: { lin: true, linMentored: true, linTrial: false },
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
    id: 'whiteHair',
    title: '掌门白发',
    text: (state) => {
      if (state.retired) return '苏晚晴把重审那天要用的印信和账卷摆进议事堂。退位之后，你仍可以帮他们决定最后要守住什么。'
      if (state.life < 12) return '你在案上摊开空白的传位玉简。苏晚晴看着你握笔的手，说审查只剩一年，她能替你过去。'
      if (state.flags.ironRule) return '清洗之后的第一次议事会没有坐满。苏晚晴留着几把空椅，把该由谁出面迎审的事写在黑板上。'
      return '你在铜镜里看见一缕白发。苏晚晴把传位玉简放在桌上，问仙盟来时，是你迎审，还是下一任掌门迎审。'
    },
    options: [
      {
        ...successors.su,
        when: (state) => !state.retired,
        resolve: (state) => state.flags.suMentored ? { change: { legacy: 32, morale: 12 } } : {},
      },
      {
        label: '请首徒接掌',
        result: '',
        when: (state) => !state.retired && Boolean(candidate(state)),
        resolve: (state) => successors[candidate(state)] ?? {},
      },
      trainAtThreshold,
      {
        label: '补完门规，准备迎审',
        text: '把招徒、用钱、修阵的规矩写清楚。',
        result: '你把玉简翻过来当作门规底稿，先请最晚拜师的弟子提一条意见。收上来的第一条是让新徒也能跟着修阵。',
        change: { legacy: 13, fame: 6, morale: 9 },
        when: (state) => state.retired || !candidate(state) || state.realm === 3,
      },
    ],
  },
  council: {
    id: 'council',
    title: '山门交印',
    text: (state) => {
      if (state.flags.guTrusted && state.flags.lin) return '顾长风把剑横在桌上，林小满把练雷课表卷了三次才拿来。苏晚晴留出掌门的位置，问大家十年后各想做什么。'
      return '苏晚晴召集愿意接任的人，请他们带一件最想留给青岚宗的东西。天黑之后，议事厅的座位换了一轮。'
    },
    when: (state) => !state.retired,
    options: [
      {
        ...successors.su,
        resolve: (state) => state.flags.guTrusted && state.flags.lin
          ? {
              flags: { namedHeir: true, sharedCouncil: true },
              result: '苏晚晴执印，顾长风教剑，林小满传雷法。新规矩是三人每隔一季换一张椅子，好记得别人眼里的宗门是什么样。',
            }
          : {},
      },
      {
        ...successors.gu,
        when: (state) => state.flags.gu && state.flags.guTrusted,
      },
      {
        ...successors.lin,
        when: (state) => state.flags.lin && (state.flags.linMentored || state.morale >= 65),
      },
      {
        label: '留任，按三堂会签治宗',
        text: '暂缓交印，让账房、阵楼和讲堂共同议事。',
        result: '掌门印下面多出三方小印。有人反对时，账目得在掌灯前解释给整个议事厅听。',
        change: { morale: 12, legacy: 16, fame: 9 },
        flags: { sharedCouncil: true },
        when: (state) => !state.flags.guTrusted || !state.flags.lin,
      },
    ],
  },
  ancestorVault: {
    id: 'ancestorVault',
    title: '祖师遗蜕',
    text: (state) => state.flags.ancestralClue
      ? '残印指到后山石室。室中祖师的遗蜕还睁着眼，一封写给末代掌门的字条搁在膝头。'
      : '苏晚晴翻出师父留下的后山钥匙。石室里的遗蜕已留存百年，只等现任掌门自己决定如何处置。',
    when: (state) => !state.retired && (state.flags.ancestralClue || state.life <= 30),
    options: [
      {
        label: '封存祖师遗骨，传位守脉',
        text: '留下祖师法门，让下一任掌门守住石室。',
        result: '你把那封字条原封不动压在阵图底下。接印的人学会了每年检查旧锁，也知道石室的门可以一直关着。',
        change: { legacy: 37, morale: 9, fame: 6 },
        flags: { ancestralClue: true, ancestralRelic: true, namedHeir: true },
        retired: true,
        resolve: (state) => ({ heir: candidate(state) ?? 'su' }),
      },
      {
        label: '向遗骨借一口灵气',
        text: '延寿并推进境界，消耗祖师留下的灵气。',
        result: '你在石室坐了三日，出门时觉得肩上的袍子比往年轻。石室的旧锁从此再也没有自己转动过。',
        change: { life: 24, legacy: -15, power: 15 },
        flags: { ancestralClue: true, ancestralRelic: true },
        realm: 1,
      },
      {
        label: '以遗蜕施展夺舍禁术',
        text: '保全个人寿元，弟子会发现掌门变了样子。',
        result: '你听见苏晚晴在门外轻叩三声，那是多年的暗号。等你开口说出她的名字，她没有把门推开。',
        change: { life: 35, fame: -22, morale: -19, legacy: -10 },
        flags: { ancestralClue: true, possession: true },
      },
    ],
  },
  peakPass: {
    id: 'peakPass',
    title: '雷云压顶',
    text: '元明台上聚起一重雷云。顾长风说那是破境的兆头，苏晚晴则认出上次吞掉师父的雷也聚在这里。',
    when: (state) => !state.retired,
    options: [
      {
        label: '独自上台渡关',
        text: '消耗大量寿元，换取一重境界和山门战力。',
        result: '你在阙台上站到雷云散尽。顾长风在最下一级阶梯等你，看第一眼就把准备好的寿礼换成了白发梳。',
        change: { life: -23, power: 28, fame: 15 },
        realm: 1,
        when: (state) => !state.retired && state.realm < 3,
      },
      {
        label: '引雷入护山阵',
        text: '保住即将断裂的几个阵眼，驱走雷云。',
        result: '散开的雷光顺着阵缝落进灵渠。苏晚晴带阵修复查时，还能用手摸到水流里新长的一截石脊。',
        change: { life: -12, legacy: 25, power: 14 },
        flags: { veinRepaired: true, sacrifice: true },
        when: (state) => !state.retired,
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
        text: '以战力迎审。战力不足时，弟子受伤可能导致山门失守。',
        result: '校剑钟响了三轮。轮到执事记成绩时，赤霄门的交割文书还整整齐齐压在案底。',
        change: { fame: 12 },
        flags: { review: 'duel' },
        resolve: (state) => state.power >= 55 ? {} : {
          result: '校剑台的护栏断了一根。你领着负伤的弟子退下，听见仙盟执事重新叫了赤霄门的名字。',
          change: { power: -25, fame: -11 },
        },
      },
      {
        label: '开仓赈济，请山民联名',
        text: '用灵石支援山民，依靠声望和弟子人心迎审。',
        result: '从镇上走来的人把连夜写的请愿贴满了长案。苏晚晴核对最后一个名字时，船队还停在山门前。',
        change: { treasury: -15, fame: 13, morale: 9, legacy: 8 },
        flags: { review: 'relief' },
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
        result: '你把借契与阵石订单排到赤霄门的火纹印记旁。仙盟执事握了很久的印，最终落在那份撤销交割的文书上。',
        change: { fame: 16, morale: 8, legacy: 14 },
        flags: { review: 'expose', annexed: false, returnedDebt: true },
        when: (state) => state.flags.evidence,
      },
      {
        label: '由继任掌门出面',
        text: '呈上交印文书，用宗门的传承迎审。',
        result: '接印的人先禀明师承，接着念出青岚宗还在求学的每一个名字。执事合起审查册，问新弟子明年何时入门。',
        change: { fame: 11, morale: 9, legacy: 15 },
        flags: { review: 'heir' },
        when: (state) => Boolean(state.heir) || Boolean(candidate(state)),
        resolve: (state) => {
          const next = state.heir ? {} : { heir: candidate(state), retired: true }
          if (state.flags.sharedCouncil) next.change = { fame: 11, morale: 14, legacy: 20 }
          return next
        },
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
}

export const stages = [
  ['ledger', 'oreLease', 'market'],
  ['swordsman', 'sealFragment', 'beastGate'],
  ['drought', 'mistPass', 'alchemist'],
  ['prodigy', 'thunderTrial', 'teaching'],
  ['alliance', 'winterTown', 'oldSect'],
  ['traitor', 'debtDay', 'linAfter'],
  ['whiteHair', 'council', 'ancestorVault', 'peakPass'],
  ['review'],
]
