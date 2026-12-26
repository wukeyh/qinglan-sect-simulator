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
];
