function isOrdinarySettlement(reason) {
  return reason === "review" || reason === "voluntary";
}

function canKeepSect(state, reason) {
  if (state.flags.finalSuccession) return state.legacy > 0;
  if (state.legacy <= 0 || state.morale <= 0) return false;
  if (state.flags.secluded || state.flags.annexed) return true;
  if (!isOrdinarySettlement(reason)) return false;

  return state.fame >= 45 || state.power >= 55 ||
    (state.morale >= 55 && state.legacy >= 45) ||
    (state.treasury >= 50 && state.fame >= 25) ||
    (state.heir !== null && state.legacy >= 45) ||
    (state.flags.review === "expose" && state.flags.evidence);
}

export const relics = [
  {
    id: "jade",
    title: "灵泉玉瓶",
    text: "瓶底还封着一滴温热的灵泉。开局寿元 +5 年。",
    change: { life: 5 },
  },
  {
    id: "seal",
    title: "旧掌门印",
    text: "印底刻着历任掌门的姓氏。开局预计存续 +8 年。",
    change: { legacy: 8 },
  },
  {
    id: "sword",
    title: "折剑残锋",
    text: "三寸断刃仍有剑鸣。开局战力 +6。",
    change: { power: 6 },
  },
  {
    id: "ledger",
    title: "青纸账册",
    text: "封皮里夹着上任掌门的一张兑券。开局财库 +8。",
    change: { treasury: 8 },
  },
];

export const endings = [
  {
    id: "burnt-vow",
    title: "燃寿殉宗",
    group: "掌门生涯",
    titleOfMaster: "以身镇山",
    hint: "在山门最险的时候，付出最后一点寿元。",
    text: "你付出去的寿元留在了青岚山上。你合眼之后，护山阵从山脚一盏盏亮到祖师殿。此后弟子每夜点灯，第一盏都搁在你用过的蒲团前。",
    match: (s) => s.life <= 0 && s.flags.sacrifice && s.legacy > 0 && s.morale > 0,
    relic: "sword",
  },
  {
    id: "wandering-disciples",
    title: "全宗散修",
    group: "山门余响",
    titleOfMaster: "散修领路人",
    hint: "山门将失时，给弟子们留一条下山路。",
    text: "你让弟子分走库里的口粮，各自下山。多年后，他们有的开医馆，有的教孩子识字。每到旧宗门开山的日子，总有人赶到山脚等一等故人。",
    closesSect: true,
    match: (s) => Boolean(s.flags.evacuated),
  },
  {
    id: "borrowed-banner",
    title: "宗门傀儡",
    group: "山门余响",
    titleOfMaster: "借印掌门",
    hint: "要保住山门，有人会开出接收青岚宗的价码。",
    text: "赤霄门派来一位执事，照例请你坐上主位。账册由他持有，收徒由他点头。祖师殿仍供着青岚宗的牌位，山门的灯每晚要等执事批了才点。",
    match: (s) => Boolean(s.flags.annexed) && !s.flags.secluded,
  },
  {
    id: "hidden-valley",
    title: "隐世无名",
    group: "山门余响",
    titleOfMaster: "雾岭掌门",
    hint: "从仙盟的册子上消失之后，山里还有日子可过。",
    text: "你卸下写着品阶的门匾，和弟子在云雾背面重新开课。三年后，上山求医的孩子学会了青岚呼吸法。仙盟的册子很少有人来翻，山路却被脚步踏得发亮。",
    match: (s, reason) => s.legacy > 0 && s.morale > 0 &&
      (s.flags.secluded || (reason === "review" && s.flags.review === "withdraw")),
    relic: "seal",
  },
  {
    id: "incense-after-death",
    title: "寿尽宗存",
    group: "掌门生涯",
    titleOfMaster: "青岚先师",
    hint: "寿数终有尽头。留下接印的人，或留下愿意继续守山的弟子。",
    text: "你合眼那日，山上的早课照常开始。三声钟后，弟子们打开讲堂，用你留下的木尺教下一批孩子握剑。每当有人问起第一课是谁教的，他们都会说起你。",
    match: (s, reason) => (reason === "life" || s.life <= 0) && s.legacy >= 25 &&
      s.morale > 0 && (s.heir !== null || s.morale >= 55),
    relic: "seal",
  },
  {
    id: "debt-bound",
    title: "债台高筑",
    group: "山门余响",
    titleOfMaster: "押印掌门",
    hint: "账房会记得那笔借款。留意债主上门时库里还剩多少。",
    text: "账房在天亮前把下一年的俸禄改成了赊账。债主搬空了两间库房，带走青岚宗的印契。很久以后，你第一次在市集见到弟子时，他还替你捎回了没寄出的账本。",
    match: (s, reason) => reason === "treasury" ||
      (isOrdinarySettlement(reason) && s.flags.blackDebt && !s.flags.returnedDebt && s.treasury <= 15),
    relic: "ledger",
  },
  {
    id: "last-immortal",
    title: "末代长生客",
    group: "掌门生涯",
    titleOfMaster: "一山故人",
    hint: "自己还有漫长的余生时，看看身后的山门还能撑多久。",
    text: "你仍有许多年可以活。山门倒塌后，你每隔十年回来扫一遍石阶。有一年，山下孩子指着长满芒草的路问你上面曾住过谁，你挨个念出了弟子的名字。",
    closesSect: true,
    match: (s, reason) => s.life >= 52 && !canKeepSect(s, reason),
    relic: "jade",
  },
  {
    id: "body-borrower",
    title: "夺舍新生",
    group: "掌门生涯",
    titleOfMaster: "换影掌门",
    hint: "禁术能续一条命。谁会是醒过来的人？",
    text: "你记得山门里的每一块石头。弟子们听到熟悉的授课声，还是会下意识答一声师父。可每当他们把茶递到你的新手上，总有人迟疑着把杯子收回去。",
    match: (s) => Boolean(s.flags.possession) && s.life > 0,
    relic: "jade",
  },
  {
    id: "red-cloud-exposed",
    title: "赤霄反杀",
    group: "隐秘卷宗",
    titleOfMaster: "执证掌门",
    hint: "查清账房和护山阵的蹊跷，在仙盟面前把凭据摆出来。",
    text: "你在仙盟执事面前摊开契据，一张一张指认花押。赤霄门一席沉默到散场。山门地契发还时，账房特意在最底下压了一份副本。",
    match: (s, reason) => reason === "review" && s.flags.review === "expose" && Boolean(s.flags.evidence),
    relic: "ledger",
  },
  {
    id: "black-robe",
    title: "魔门新主",
    group: "隐秘卷宗",
    titleOfMaster: "黑袍掌门",
    hint: "给断剑客一个位置，在嫌疑落到他身上时继续信他。",
    text: "顾长风把旧日令牌放到你案上，连同当年舍命跟他逃出来的同门。清晨他们换下黑衣，和青岚弟子一道修起山门。自那天起，山下两道的人都来找你说话。",
    match: (s, reason) => canKeepSect(s, reason) && s.flags.gu && s.flags.guTrusted &&
      !s.flags.guBetrayed && (s.heir === "gu" || (s.flags.review === "duel" && s.power >= 70)),
    relic: "sword",
  },
  {
    id: "thunder-heir",
    title: "弟子传宗",
    group: "继业传承",
    titleOfMaster: "识才掌门",
    hint: "护住雷灵根弟子，给她一个站在山门前的机会。",
    text: "林小满接过印，先在练功场多立了三根避雷铜柱。那天她点名时，连最晚入门的弟子也记得。你后来常听见她引雷试剑，总有弟子在檐下替她数。",
    match: (s, reason) => canKeepSect(s, reason) && s.heir === "lin" &&
      s.flags.lin && (s.flags.linMentored || s.flags.review === "heir") && s.morale >= 55,
    relic: "seal",
  },
  {
    id: "shared-seal",
    title: "掌门轮替",
    group: "继业传承",
    titleOfMaster: "授印掌门",
    hint: "师姐守账，顾长风带剑，林小满领练。把印交给愿意一同守山的人。",
    text: "苏晚晴守着账房，顾长风带弟子巡山，林小满接过晨课。你把掌门印交到议事堂，日后轮值的人都要亲自去山脚接新人。十年间，堂前的座位换了好几回。",
    match: (s, reason) => canKeepSect(s, reason) && s.heir === "su" &&
      s.flags.guTrusted && s.flags.lin && s.morale >= 65,
    relic: "seal",
  },
  {
    id: "ancestral-inheritance",
    title: "祖师传承",
    group: "继业传承",
    titleOfMaster: "续脉祖师",
    hint: "把后山旧章交给下一代。弟子辞行时，也可以请继承人留下火种。",
    text: "你把宗门旧章交给了接印人。他照着旧例在门外点灯，天亮时，有两个走远的弟子沿着山路回来了。接印人把扫帚递过去，院里很快有了动静。",
    match: (s, reason) => canKeepSect(s, reason) && s.heir !== null &&
      (s.flags.finalSuccession || ((s.flags.ancestralRelic || s.flags.ancestralClue) && s.life <= 38 && s.legacy >= 65)),
    relic: "seal",
  },
  {
    id: "long-lived-sect",
    title: "长生仙宗",
    group: "掌门生涯",
    titleOfMaster: "长生掌门",
    hint: "替自己添几年寿元，也替青岚宗打下能活很久的根基。",
    text: "山门下第三茬梅树结果时，你正在给孙辈弟子教剑。老账房的曾孙把你早年买回来的药方抄了一份，挂在新药庐里。门上两个字是你亲笔题的，长生。",
    match: (s, reason) => canKeepSect(s, reason) && s.life >= 52 && s.legacy >= 65,
    relic: "jade",
  },
  {
    id: "century-lineage",
    title: "百年传承",
    group: "继业传承",
    titleOfMaster: "百年奠基人",
    hint: "让青岚有百年香火，再把掌门印正式交给可信的人。",
    text: "你交出去的还有一册新门规。灵田怎么分、长老如何选、护山阵坏了由谁来修，每条后面都留着改动的空白。继任掌门在第一页写上了当日的年份。",
    match: (s, reason) => canKeepSect(s, reason) && s.heir !== null &&
      (s.retired || s.flags.namedHeir || s.flags.review === "heir") && s.legacy >= 100,
    relic: "seal",
  },
  {
    id: "warding-the-vein",
    title: "灵脉守护者",
    group: "继业传承",
    titleOfMaster: "镇脉真人",
    hint: "先把山下的灵脉救活，再把它护过这一场风波。",
    text: "新引来的第一汪水沿着石阶淌过了账房门。有弟子欢喜得忘了关水闸，满殿的人一起挽袖去收拾。青岚宗后来扩建时，这条老水渠一直留在原处。",
    match: (s, reason) => canKeepSect(s, reason) && Boolean(s.flags.veinRepaired) && s.legacy >= 72,
    relic: "jade",
  },
  {
    id: "trade-sect",
    title: "商道仙宗",
    group: "隐秘卷宗",
    titleOfMaster: "山门大掌柜",
    hint: "靠买卖把财库做起来。山外的商路也能撑起一座宗门。",
    text: "清晨响起的是商队铃铛，祖师殿外排着来结账的人。你给护山队发过一次年终分红，他们当晚就送来新刻的门匾。字号还是青岚，落款是山下十二家铺子。",
    match: (s, reason) => canKeepSect(s, reason) && Boolean(s.flags.trade) && s.treasury >= 62,
    relic: "ledger",
  },
  {
    id: "alliance-seat",
    title: "仙盟新席",
    group: "宗门兴业",
    titleOfMaster: "仙盟执席",
    hint: "让仙盟亲耳听见邻宗为什么愿意替青岚开口。",
    text: "落霞宗带来的几封信被执事传阅了一圈。仙盟给青岚宗添了一把椅子，你第一回坐上去就提议设一座互救粮仓。往后的会议，山下小宗也跟着来了。",
    match: (s, reason) => canKeepSect(s, reason) && s.flags.review === "alliance" &&
      Boolean(s.flags.luoxia) && s.fame >= 64,
    relic: "seal",
  },
  {
    id: "sword-bastion",
    title: "铁壁剑宗",
    group: "宗门兴业",
    titleOfMaster: "守山剑君",
    hint: "以剑立宗，把山门的去留交给一场堂堂正正的比试。",
    text: "仙盟校剑的钟响了三次，青岚宗门前站着的始终是自己人。你的弟子收剑后，搀着对手下了台。这场比试被写成新的入门课，第一条是看清自己要保护谁。",
    match: (s, reason) => canKeepSect(s, reason) && s.sect === "sword" &&
      s.flags.review === "duel" && s.power >= 78,
    relic: "sword",
  },
  {
    id: "reborn-pill-hall",
    title: "丹鼎复兴",
    group: "宗门兴业",
    titleOfMaster: "丹鼎掌门",
    hint: "以丹开山，备足炉火和药材。口碑传开后会有人排上山门。",
    text: "第一炉丹药出鼎时，药香飘过了八级石阶。你把旧练剑场改成药田，原先来催债的人也拿着药方回来敲门。丹房的账上从此多了一项，留药给山下急病的人。",
    match: (s, reason) => canKeepSect(s, reason) && s.sect === "pill" &&
      s.treasury >= 48 && s.fame >= 48,
    relic: "ledger",
  },
  {
    id: "beasts-bow",
    title: "万兽朝宗",
    group: "宗门兴业",
    titleOfMaster: "万灵山君",
    hint: "以灵兽立宗。弟子和山间的活物都愿意守阵时，山门会有新气象。",
    text: "你带弟子巡山时，灵兽次第从林中探出头。雏鸟在殿檐安了窝，白鹿学会替药堂背箩筐。青岚宗从此每多收一位弟子，山路两侧便留出一棵树。",
    match: (s, reason) => canKeepSect(s, reason) && s.sect === "beast" &&
      s.morale >= 70 && (s.power >= 61 || s.flags.beastBond),
    relic: "jade",
  },
  {
    id: "green-peaks-reborn",
    title: "青云再起",
    group: "宗门兴业",
    titleOfMaster: "中兴掌门",
    hint: "把名声和弟子的信任一并攒起来，青岚会有机会重开山门。",
    text: "重开山门那天，师父留下的旧匾被擦了三回。第一批上山的新弟子站在湿漉漉的台阶上行礼。你望向他们身后，还有一队人正沿山路朝这里来。",
    match: (s, reason) => canKeepSect(s, reason) && s.fame >= 50 && s.morale >= 60,
  },
  {
    id: "barely-nine",
    title: "苟住九品",
    group: "宗门兴业",
    titleOfMaster: "守灯掌门",
    hint: "见好就收。保住山门，先给下一任掌门留个能住的地方。",
    text: "你把有限的灵石先用来补瓦，在门匾底下添了一根结实的立柱。往后的每次雨夜，都有弟子来检查新补的屋顶。祖师殿的晨钟一天都没有落下。",
    match: canKeepSect,
  },
  {
    id: "last-sect",
    title: "山门覆灭",
    group: "山门余响",
    titleOfMaster: "末代掌门",
    hint: "香火散尽之后，还会有人记得青岚吗？",
    text: "最后一位值夜弟子锁上祖师殿，把钥匙留在山门边。第二天风把台阶上的松针吹进了门缝。青岚宗最老的一枚印后来在山下出现，摊主已经说不出它从哪座山来。",
    closesSect: true,
    match: () => true,
  },
];

export function getEnding(state, reason) {
  return endings.find((ending) => ending.match(state, reason));
}
