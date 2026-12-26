// Announced successors do not count as having received the seal.
function accepted(s) {
  return s.retired && s.heir && s.heirValid
}

export function projectLegacy(s, ending) {
  const details = []
  const add = (label, years) => details.push({ label, years })
  if (ending?.closesSect || s.legacy <= 0 || s.flags.evacuated || (s.morale <= 0 && !s.flags.finalSuccession)) {
    add('山门断代', 0)
    return { future: 0, total: s.year, details }
  }
  add('余下香火', s.legacy)
  if (accepted(s)) add('首徒接印', 20)
  if (s.flags.laws) add('传世门规', 15)
  if (s.morale >= 70) add('人心稳固', 10)
  if (s.flags.blackDebt && !s.flags.returnedDebt) add('未清债契', -15)
  if (s.flags.annexed) add('他宗管辖', -10)
  const net = details.reduce((sum, row) => sum + row.years, 0)
  const future = Math.max(0, net)
  if (net < 0) add('续存最低为零', -net)
  return { future, total: s.year + future, details }
}

const voluntary = (s, reason) => reason === 'voluntary' && s.life > 0 && s.legacy > 0 && s.morale > 0
const retired = (s, reason) => reason === 'retire' && accepted(s) && s.life > 0
const survives = s => projectLegacy(s).future > 0

// Resolve the final act first. A merit acquired early cannot replace a later death.
export const endings = [
  {
    id: "ascend-together",
    title: "举宗飞升",
    group: "掌门生涯",
    titleOfMaster: "众生渡主",
    hint: "修成共渡大阵，门人同行，战力和人心都达到七十。",
    text: "云上第一座山门落成那天，众人请你题字。你提笔写的还是青岚二字。山下那个收过你一碗粥的孩子，也在这里给新弟子添饭。",
    match: (_, reason) => reason === "ascendAll",
  },
  {
    id: "heavens-gate",
    title: "独登天门",
    group: "掌门生涯",
    titleOfMaster: "天门过客",
    hint: "修至渡劫，把掌门印留在人间。",
    text: "天门在身后合拢。你听见人间晨钟响了三遍，又等了一会儿，第四声迟迟没有来。那一声，往日都是由你去敲的。",
    match: (_, reason) => reason === "ascend",
  },
  {
    id: "ashes-of-thunder",
    title: "渡劫成灰",
    group: "掌门生涯",
    titleOfMaster: "引雷真人",
    hint: "踏入渡劫，强行逆转最后一道劫雷。",
    text: "雷火沿着你的手臂爬上云端，离山门远了又远。许多年后，青岚山顶仍有一道焦黑的掌印。大雨落下去，恰能蓄一捧清水。",
    match: (_, reason) => reason === "thunderDeath",
  },
  {
    id: "master-returns",
    title: "师父归山",
    group: "隐秘卷宗",
    titleOfMaster: "守约掌门",
    hint: "搜寻渡劫玉简、旧阵记录和秘境信物。百年大典再寻师父。",
    text: "师父接过那枚磨掉了棱角的印，指着账簿问你，为何多出这么多页。你翻到他失踪的那天，坐下来，从第一碗粥讲起。",
    match: (_, reason) => reason === "returnMaster",
  },
  {
    id: "everlasting",
    title: "万古长生",
    group: "掌门生涯",
    titleOfMaster: "人间长客",
    hint: "亲历千年，在千年大典决定留下。",
    text: "人间第一千零一个春天，你在山下茶摊歇脚。说书人正讲青岚老祖的事。你花了两枚铜钱，请他把开头讲得慢一些。",
    match: (_, reason) => reason === "eternity",
  },
  {
    id: "old-friends",
    title: "白发故人",
    group: "掌门生涯",
    titleOfMaster: "守陵人",
    hint: "亲自指点的两名门人都在山中寿尽时，回到故居。",
    text: "你搬回最早的那间小院，窗前能看见两座墓。风起时，松涛从左边响到右边。你把茶分成三杯，照旧听他们争论剑法。",
    match: (_, reason) => reason === "graves",
  },
  {
    id: "many-schools",
    title: "桃李满天下",
    group: "继业传承",
    titleOfMaster: "万家师表",
    hint: "让三位受过指点、尚未立为首徒的门人出师自立。",
    text: "你从山北走到江南。每到一处山门，都有人将第一课背给你听。末尾那两句总有些变化，你知道那是自己的弟子添的。",
    match: (_, reason) => reason === "orchard",
  },
  {
    id: "one-sect",
    title: "一人一宗",
    group: "继业传承",
    titleOfMaster: "独守山君",
    hint: "六十年议事时人心至少六十，清偿债务，送弟子出师后独守百年。",
    text: "你把山门钥匙挂回原处。山中只有你一个人，山下家家户户年夜饭前都要点一盏青岚灯。灯火连成一线，比当年的护山阵还要长。",
    match: (_, reason) => reason === "solo",
  },
  {
    id: "last-cultivator",
    title: "最后的修仙者",
    group: "隐秘卷宗",
    titleOfMaster: "末法守经人",
    hint: "五百年后，决定放下仙路，留下最后一卷真经。",
    text: "凡人从此再没见过御剑的仙人。只有一个山中老人，每年在私塾教孩子认字。教到仙字时，他会在山旁画一个小小的人。",
    match: (_, reason) => reason === "lastCultivator",
  },
  {
    id: "body-borrower",
    title: "夺舍新生",
    group: "掌门生涯",
    titleOfMaster: "换影掌门",
    hint: "禁术能续一条命。谁会是醒过来的人？",
    text: "你记得山门里的每一块石头。弟子们听到熟悉的授课声，还是会下意识答一声师父。可每当他们把茶递到你的新手上，总有人迟疑着把杯子收回去。",
    match: (_, reason) => reason === 'possession',
  },
  {
    id: "borrowed-banner",
    title: "宗门傀儡",
    group: "山门余响",
    titleOfMaster: "借印掌门",
    hint: "要保住山门，有人会开出接收青岚宗的价码。",
    text: "赤霄门派来一位执事，照例请你坐上主位。账册由他持有，收徒由他点头。祖师殿仍供着青岚宗的牌位，山门的灯每晚要等执事批了才点。",
    match: (s, reason) => reason === 'annexed' || !!s.flags.annexed,
  },
  {
    id: "wandering-disciples",
    title: "全宗散修",
    group: "山门余响",
    titleOfMaster: "散修领路人",
    hint: "山门将失时，给弟子们留一条下山路。",
    text: "你让弟子分走库里的口粮，各自下山。多年后，他们有的开医馆，有的教孩子识字。每到旧宗门开山的日子，总有人赶到山脚等一等故人。",
    closesSect: true,
    match: s => !!s.flags.evacuated,
  },
  {
    id: "burnt-vow",
    title: "燃寿殉宗",
    group: "掌门生涯",
    titleOfMaster: "以身镇山",
    hint: "在山门最险的时候，付出最后一点寿元。",
    text: "你付出去的寿元留在了青岚山上。你合眼之后，护山阵从山脚一盏盏亮到祖师殿。此后弟子每夜点灯，第一盏都搁在你用过的蒲团前。",
    match: (s, reason) => reason === 'life' && s.flags.fatalSacrifice && survives(s),
  },
  {
    id: "incense-after-death",
    title: "寿尽宗存",
    group: "掌门生涯",
    titleOfMaster: "青岚先师",
    hint: "寿数终有尽头。留下接印的人，或留下愿意继续守山的弟子。",
    text: "你合眼那日，山上的早课照常开始。三声钟后，弟子们打开讲堂，用你留下的木尺教下一批孩子握剑。每当有人问起第一课是谁教的，他们都会说起你。",
    match: (s, reason) => reason === 'life' && survives(s),
  },
  {
    id: "deep-retreat",
    closesSect: true,
    title: "闭关不知年",
    group: "山门余响",
    titleOfMaster: "梦醒故人",
    hint: "闭关八年或更久，中途香火耗尽时封存祖师殿。",
    text: "你推开石门，草长得比山门还高。弟子留下的最后一张纸条压在石头下，墨迹已淡，只有最后一笔还认得，是让你珍重。",
    match: (s, reason) => reason === 'legacy' && s.flags.closedDoor && s.pending?.years >= 8,
  },
  {
    id: "last-immortal",
    title: "末代长生客",
    group: "掌门生涯",
    titleOfMaster: "一山故人",
    hint: "自己还有漫长的余生时，看看身后的山门还能撑多久。",
    text: "你仍有许多年可以活。山门倒塌后，你每隔十年回来扫一遍石阶。有一年，山下孩子指着长满芒草的路问你上面曾住过谁，你挨个念出了弟子的名字。",
    closesSect: true,
    match: (s, reason) => reason === 'legacy' && s.life >= 52,
  },
  {
    id: "debt-bound",
    title: "债台高筑",
    group: "山门余响",
    titleOfMaster: "押印掌门",
    hint: "账房会记得那笔借款。留意债主上门时库里还剩多少。",
    text: "账房在天亮前把下一年的俸禄改成了赊账。债主搬空了两间库房，带走青岚宗的印契。很久以后，你第一次在市集见到弟子时，他还替你捎回了没寄出的账本。",
    match: (s, reason) => reason === 'treasury' || (voluntary(s, reason) && s.flags.blackDebt && s.treasury <= 15),
  },
  {
    id: "eternal-founder",
    title: "千古祖师",
    group: "继业传承",
    titleOfMaster: "开山祖师",
    hint: "在百年大典立传世门规，正式交印时预计传承至少一千年。",
    text: "你把门规摊在讲堂。最后一页原本空着，继任者添了一行，凡后人有更好的办法，尽可以改。千年以后，这行字还留着。",
    match: (s, reason) => retired(s, reason) && s.year >= 100 && s.flags.laws && projectLegacy(s).total >= 1000,
  },
  {
    id: "thunder-heir",
    title: "弟子传宗",
    group: "继业传承",
    titleOfMaster: "识才掌门",
    hint: "化解林小满的雷灵根隐患，立为首徒，再正式交印。",
    text: "林小满接过印，先在练功场多立了三根避雷铜柱。那天她点名时，连最晚入门的弟子也记得。你后来常听见她引雷试剑，总有弟子在檐下替她数。",
    match: (s, reason) => retired(s, reason) && s.heir === 'lin',
  },
  {
    id: "ancestral-inheritance",
    title: "祖师传承",
    group: "继业传承",
    titleOfMaster: "续脉祖师",
    hint: "把后山旧章交给下一代。弟子辞行时，也可以请继承人留下火种。",
    text: "你把宗门旧章交给了接印人。他照着旧例在门外点灯，天亮时，有两个走远的弟子沿着山路回来了。接印人把扫帚递过去，院里很快有了动静。",
    match: (s, reason) => retired(s, reason) && (s.flags.ancestralRelic || s.flags.finalSuccession),
  },
  {
    id: "century-lineage",
    title: "百年传承",
    group: "继业传承",
    titleOfMaster: "百年奠基人",
    hint: "正式交印时，确保宗门自接印起预计传承至少一百年。",
    text: "你把宗谱翻到第一天。那时七个弟子的名字占不满一页，如今光是续写师承就用尽了一匣墨。接印人又搬来一个空匣，放在你面前。",
    match: (s, reason) => retired(s, reason) && projectLegacy(s).total >= 100,
  },
  {
    id: "shared-seal",
    title: "掌门轮替",
    group: "继业传承",
    titleOfMaster: "授印掌门",
    hint: "培养一名合格首徒，早早将印交给可信的门人。",
    text: "你把掌门印交了出去，又习惯性地伸手去接明日的账簿。新掌门笑起来，往你手心里放了一枚下山的通行符。",
    match: retired,
  },
  {
    id: "first-sect",
    title: "天下第一宗",
    group: "宗门兴业",
    titleOfMaster: "百宗之首",
    hint: "百宗大比夺魁，八十年时受推举执掌仙盟，登顶当年封卷。",
    text: "当年拿来审查青岚宗的长案，如今摆在你面前。你收起案上的封山令，请最后一排那家九品小宗，先说说山里的难处。",
    match: (s, reason) => voluntary(s, reason) && s.year === 80 && s.flags.champion && s.flags.elected,
  },
  {
    id: "hidden-valley",
    title: "隐世无名",
    group: "山门余响",
    titleOfMaster: "雾岭掌门",
    hint: "从仙盟的册子上消失之后，山里还有日子可过。",
    text: "你卸下写着品阶的门匾，和弟子在云雾背面重新开课。三年后，上山求医的孩子学会了青岚呼吸法。仙盟的册子很少有人来翻，山路却被脚步踏得发亮。",
    match: (s, reason) => (voluntary(s, reason) || reason === 'fame') && s.flags.secluded,
  },
  {
    id: "black-robe",
    title: "魔门新主",
    group: "隐秘卷宗",
    titleOfMaster: "黑袍掌门",
    hint: "收留顾长风，在正魔之争时与他的旧部共誓。",
    text: "顾长风把旧日令牌放到你案上，连同当年舍命跟他逃出来的同门。清晨他们换下黑衣，和青岚弟子一道修起山门。自那天起，山下两道的人都来找你说话。",
    match: (s, reason) => voluntary(s, reason) && s.flags.blackBanner && !s.flags.guBetrayed,
  },
  {
    id: "red-cloud-exposed",
    title: "赤霄反杀",
    group: "隐秘卷宗",
    titleOfMaster: "执证掌门",
    hint: "查清账房和护山阵的蹊跷，在仙盟面前把凭据摆出来。",
    text: "你在仙盟执事面前摊开契据，一张一张指认花押。赤霄门一席沉默到散场。山门地契发还时，账房特意在最底下压了一份副本。",
    match: (s, reason) => voluntary(s, reason) && s.flags.exposed,
  },
  {
    id: "alliance-seat",
    title: "仙盟新席",
    group: "宗门兴业",
    titleOfMaster: "仙盟执席",
    hint: "让仙盟亲耳听见邻宗为什么愿意替青岚开口。",
    text: "落霞宗带来的几封信被执事传阅了一圈。仙盟给青岚宗添了一把椅子，你第一回坐上去就提议设一座互救粮仓。往后的会议，山下小宗也跟着来了。",
    match: (s, reason) => voluntary(s, reason) && s.review?.method === 'alliance' && s.review.passed,
  },
  {
    id: "sword-bastion",
    title: "铁壁剑宗",
    group: "宗门兴业",
    titleOfMaster: "守山剑君",
    hint: "以剑立宗，把山门的去留交给一场堂堂正正的比试。",
    text: "仙盟校剑的钟响了三次，青岚宗门前站着的始终是自己人。你的弟子收剑后，搀着对手下了台。这场比试被写成新的入门课，第一条是看清自己要保护谁。",
    match: (s, reason) => voluntary(s, reason) && s.sect === 'sword' && s.review?.method === 'duel' && s.review.passed && s.review.power >= 55,
  },
  {
    id: "reborn-pill-hall",
    title: "丹鼎复兴",
    group: "宗门兴业",
    titleOfMaster: "丹鼎掌门",
    hint: "以丹开山，备足炉火和药材。口碑传开后会有人排上山门。",
    text: "第一炉丹药出鼎时，药香飘过了八级石阶。你把旧练剑场改成药田，原先来催债的人也拿着药方回来敲门。丹房的账上从此多了一项，留药给山下急病的人。",
    match: (s, reason) => voluntary(s, reason) && s.sect === 'pill' && s.treasury >= 48 && s.fame >= 48,
  },
  {
    id: "beasts-bow",
    title: "万兽朝宗",
    group: "宗门兴业",
    titleOfMaster: "万灵山君",
    hint: "以灵兽立宗。弟子和山间的活物都愿意守阵时，山门会有新气象。",
    text: "你带弟子巡山时，灵兽次第从林中探出头。雏鸟在殿檐安了窝，白鹿学会替药堂背箩筐。青岚宗从此每多收一位弟子，山路两侧便留出一棵树。",
    match: (s, reason) => voluntary(s, reason) && s.sect === 'beast' && s.morale >= 70 && (s.power >= 61 || s.flags.beastBond),
  },
  {
    id: "warding-the-vein",
    title: "灵脉守护者",
    group: "继业传承",
    titleOfMaster: "镇脉真人",
    hint: "先把山下的灵脉救活，再把它护过这一场风波。",
    text: "新引来的第一汪水沿着石阶淌过了账房门。有弟子欢喜得忘了关水闸，满殿的人一起挽袖去收拾。青岚宗后来扩建时，这条老水渠一直留在原处。",
    match: (s, reason) => voluntary(s, reason) && s.flags.veinRepaired && s.legacy >= 72,
  },
  {
    id: "trade-sect",
    title: "商道仙宗",
    group: "隐秘卷宗",
    titleOfMaster: "山门大掌柜",
    hint: "靠买卖把财库做起来。山外的商路也能撑起一座宗门。",
    text: "清晨响起的是商队铃铛，祖师殿外排着来结账的人。你给护山队发过一次年终分红，他们当晚就送来新刻的门匾。字号还是青岚，落款是山下十二家铺子。",
    match: (s, reason) => voluntary(s, reason) && s.flags.trade && s.treasury >= 62,
  },
  {
    id: "long-lived-sect",
    title: "长生仙宗",
    group: "掌门生涯",
    titleOfMaster: "长生掌门",
    hint: "替自己添几年寿元，也替青岚宗打下能活很久的根基。",
    text: "山门下第三茬梅树结果时，你正在给孙辈弟子教剑。老账房的曾孙把你早年买回来的药方抄了一份，挂在新药庐里。门上两个字是你亲笔题的，长生。",
    match: (s, reason) => voluntary(s, reason) && s.life >= 52 && s.legacy >= 65,
  },
  {
    id: "green-peaks-reborn",
    title: "青云再起",
    group: "宗门兴业",
    titleOfMaster: "中兴掌门",
    hint: "把名声和弟子的信任一并攒起来，青岚会有机会重开山门。",
    text: "重开山门那天，师父留下的旧匾被擦了三回。第一批上山的新弟子站在湿漉漉的台阶上行礼。你望向他们身后，还有一队人正沿山路朝这里来。",
    match: (s, reason) => voluntary(s, reason) && s.fame >= 50 && s.morale >= 60,
  },
  {
    id: "barely-nine",
    title: "苟住九品",
    group: "宗门兴业",
    titleOfMaster: "守灯掌门",
    hint: "见好就收。保住山门，先给下一任掌门留个能住的地方。",
    text: "你把有限的灵石先用来补瓦，在门匾底下添了一根结实的立柱。往后的每次雨夜，都有弟子来检查新补的屋顶。祖师殿的晨钟一天都没有落下。",
    match: voluntary,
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
]

// The last cultivator sends the disciples away but leaves a scripture behind.
export function dispersesDisciples(ending) {
  return ending?.closesSect || ending?.id === 'last-cultivator'
}

export function getEnding(state, reason) {
  return endings.find(ending => ending.match(state, reason))
}
