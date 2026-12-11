/* 《残响：锚点》原型数值配置表 —— 全部来自设计模板起始值 */
window.GAME_CONFIG = (function () {
  'use strict';

  // 剧情角色（不可抽）：主角 + 白鹿 + 绥，开局即上阵
  // art 指向 assets/char 下已去背的立绘；主角按性别切换两张
  var storyCharacters = [
    {
      id: 'mc', name: '零', title: '第 00 号锚定者', rarity: 5, element: '律', role: '主C·锚定',
      c1: '#dbe7f0', c2: '#1a2028', story: true, mc: true,
      artM: 'assets/char/mc_m.png', artF: 'assets/char/mc_f.png',
      hook: '你忘了自己是谁，所以世界选了你。'
    },
    {
      id: 'bailu', name: '白鹿', title: '回声带的药剂贩子', rarity: 5, element: '生', role: '治疗·引毒',
      c1: '#c3b6f2', c2: '#2b2540', story: true, art: 'assets/char/bailu.png',
      hook: '他卖的每一瓶药，都掺了一点自己的记性。'
    },
    {
      id: 'sui', name: '绥', title: '溺域最底层的黑衣', rarity: 5, element: '暗', role: '主C·溃蚀',
      c1: '#9a8bd8', c2: '#15121f', story: true, art: 'assets/char/sui.png',
      hook: '他把自己的名字留在了第七层，换你上来。'
    }
  ];

  // 16 名首发可抽角色（立绘位于 assets/char，按角色 id 命名）
  var characters = storyCharacters.concat([
    { id: 'chenzhong', name: '沉钟', title: '溺域第七层的守夜人', rarity: 5, element: '时', role: '主C·爆发', c1: '#4fd1c5', c2: '#123b45', art: 'assets/char/chenzhong.png', hook: '她在等换班，已经等了四百年。' },
    { id: 'zhishuang', name: '织霜', title: '会把名字缝进衣服的女人', rarity: 5, element: '霜', role: '辅助·复活', c1: '#9fd8ef', c2: '#2a4159', art: 'assets/char/zhishuang.png', hook: '她缝的东西都有名字，除了她自己。' },
    { id: 'nilv', name: '逆旅', title: '走错方向的送葬人', rarity: 5, element: '风', role: '主C·连击', c1: '#c3b6f2', c2: '#312a4d', art: 'assets/char/nilv.png', hook: '他送葬从不走直线，因为直线上全是他认识的人。' },
    { id: 'liao', name: '燎', title: '烧档案的孩子', rarity: 5, element: '焰', role: '主C·点燃', c1: '#f6a177', c2: '#5a2c2c', art: 'assets/char/liao.png', hook: '第四天有人来感谢他。' },
    { id: 'banfen', name: '半分', title: '只有半个影子的人', rarity: 5, element: '暗', role: '辅助·转移', c1: '#c58de0', c2: '#332345', art: 'assets/char/banfen.png', hook: '照镜子时，旁边空了一块。' },
    { id: 'sicheng', name: '司秤', title: '锚定局第三科清点官', rarity: 5, element: '律', role: '控制·群体', c1: '#e6cf8a', c2: '#4a4029', art: 'assets/char/sicheng.png', hook: '她至今认为自己做对了。' },
    { id: 'shiyin', name: '拾音', title: '收集最后一句话的人', rarity: 5, element: '声', role: '治疗·增益', c1: '#7fd6c8', c2: '#244b47', art: 'assets/char/shiyin.png', hook: '三百个瓶子，每个里面是一句遗言。' },
    { id: 'wuyan', name: '无言', title: '不说话的那一个', rarity: 5, element: '无', role: '主C·异常', c1: '#9aa5b8', c2: '#252a35', art: 'assets/char/wuyan.png', hook: '我其实一直在说话，是你们听不见了。' },
    { id: 'cigu', name: '慈姑', title: '种菜的老妇人', rarity: 4, element: '生', role: '治疗·种菜', c1: '#a7d18a', c2: '#2f4229', art: 'assets/char/cigu.png', hook: '每块地里埋着一个人。' },
    { id: 'chengtuo', name: '秤砣', title: '黑市搬运工', rarity: 4, element: '土', role: '坦克·反伤', c1: '#c9a97b', c2: '#463b2c', art: 'assets/char/chengtuo.png', hook: '他能报出每个死者的斤两。' },
    { id: 'zhiyuan', name: '纸鸢', title: '在回声带放风筝的少女', rarity: 4, element: '风', role: '副C·聚怪', c1: '#d9d2a5', c2: '#45412b', art: 'assets/char/zhiyuan.png', hook: '风筝线那头，已经没人握着了。' },
    { id: 'louke', name: '漏刻', title: '记错了时间的钟表匠', rarity: 4, element: '时', role: '辅助·减CD', c1: '#8fb4d9', c2: '#2b3b4f', art: 'assets/char/louke.png', hook: '他这辈子迟到了所有该到的地方。' },
    { id: 'yannv', name: '盐女', title: '用盐腌住尸体的女人', rarity: 4, element: '霜', role: '控制·减速', c1: '#d8e2e8', c2: '#3b464e', art: 'assets/char/yannv.png', hook: '她说盐能留住味道。' },
    { id: 'kongweng', name: '空瓮', title: '背着一口大缸的少年', rarity: 4, element: '水', role: '坦克·护盾', c1: '#79bcd6', c2: '#234452', art: 'assets/char/kongweng.png', hook: '缸里装的是他全家。' },
    { id: 'moxi', name: '末席', title: '缄默会的第七个席位', rarity: 4, element: '暗', role: '主C·献祭', c1: '#b98ab4', c2: '#3d2a3d', art: 'assets/char/moxi.png', hook: '他一直在等那个位置空出来。' },
    { id: 'fusong', name: '复诵', title: '把法律背下来的机器', rarity: 4, element: '律', role: '辅助·复制', c1: '#b5c3cc', c2: '#333d45', art: 'assets/char/fusong.png', hook: '它读了117年，从没漏过一天。' }
  ]);

  // 大世界 / 立绘对照：NPC 名字 -> assets/char 下的立绘文件名
  var npcArt = {
    '柘': 'zhe', '艾拉': 'aila', '莉娅': 'liya', '维德': 'weide',
    '塞西尔': 'cesier', '莫娜': 'mona', '莱伦': 'lailun',
    '终焉守望者': 'boss', '深潜引导员 · 枢': 'boss',
    '收购员 · 衡': 'liya', '慈姑': 'cigu', '白鹿': 'bailu'
  };

  // 拾遗账房：生活产出 → 工房加工 → 销赃换缄默币 → 取货回投生产链
  // 前期只做 NPC 收购，不做自由摆摊；缄默币与黑市票都不能换锚石 / 抽卡资源
  var trade = {
    npc: { name: '白鹿', x: 10.6, z: -6.8, color: '#c3b6f2' },
    sell: {
      rawCrop: 60, rawFish: 90, seasoning: 40, ore: 50, herb: 35,
      capPerItem: 8, capWeekCoin: 8000
    },
    recipes: [
      { key: 'jerky', name: '静默鱼干', desc: '把残响鱼挂在阴影里风干，苦味会变成钱。', cost: { fish: 2 }, value: 320 },
      { key: 'soup', name: '慈姑汤', desc: '慈姑的方子。汤里有什么，最好不要问。', cost: { crop: 2, seasoning: 1 }, value: 420 },
      { key: 'bandage', name: '锚定绷带', desc: '药草与矿石压成的绷带，止血也止记忆。', cost: { herb: 2, ore: 1 }, value: 680, blueprint: true }
    ],
    shop: [
      { key: 'bait', name: '鱼饵', kind: 'bait', costCoin: 120, desc: '抛竿时消耗 1 个，大幅提高稀有鱼概率' },
      { key: 'fert', name: '腐殖肥', kind: 'fert', costCoin: 150, desc: '施肥时消耗 1 个，收获时额外 +1 作物' },
      { key: 'blueprint', name: '锚定绷带图纸', kind: 'blueprint', costCoin: 800, desc: '解锁「锚定绷带」工房配方' },
      { key: 'sand', name: '锚固砂', kind: 'sand', costTicket: 2, desc: '兑换锚固结晶 ×1（不可换抽卡资源）' },
      { key: 'seedpack', name: '黑市种子包', kind: 'seedpack', costTicket: 2, desc: '随机获得 3 包高阶种子' }
    ],
    commissions: [
      { key: 'fish', name: '交鱼 · 静默的晚餐', need: { fish: 2 }, reward: { coin: 300, ticket: 1 } },
      { key: 'crop', name: '交菜 · 慈姑的汤底', need: { crop: 2 }, reward: { coin: 250, ticket: 1 } },
      { key: 'ore', name: '交矿 · 账房的零头', need: { ore: 2 }, reward: { coin: 400, ticket: 1 } }
    ],
    weekly: { minEarn: 1000, coin: 1200, ticket: 2 },
    quote: '白鹿不卖东西，她只让不该存在的东西继续流通。至于它们最后去了谁的阁楼、地窖、床底，你最好不要问。'
  };

  // 主角命名与性别（性别决定使用的立绘）
  var mc = { name: '零', gender: 'f', nameMax: 8 };

  // 置换仪式（抽卡）：陡峭软保底曲线，综合期望约 58 抽
  var gacha = {
    cost: 160,
    tenCost: 1600,
    baseRate: 0.008,
    softRates: {
      63: 0.04, 64: 0.08, 65: 0.12, 66: 0.16, 67: 0.20, 68: 0.24, 69: 0.28, 70: 0.32,
      71: 0.40, 72: 0.48, 73: 0.56, 74: 0.64, 75: 0.72, 76: 0.80,
      77: 0.90, 78: 0.95, 79: 0.98, 80: 1.00
    },
    hardPity: 80,
    upChance: 0.50,
    lossAutoCorrect: 0.10,
    lossCompensation: 40,
    consecLossLimit: 2,
    fourStarGuarantee: 10,
    exchangeCost: 200,
    // 普通置换：以四星为主，80 抽必得「任选五星」
    standard: {
      cost: 160, tenCost: 1600, baseRate: 0.004, fourRate: 0.22, hardPity: 80,
      guaranteeFour: 8, pickName: '任选五星'
    }
  };

  // 锚石：品质与副词条权重（来自模板 8.4）
  var stone = {
    qualities: [
      { key: 'C', name: '残', mult: 0.55, subs: [2, 2], color: '#8b95ab' },
      { key: 'B', name: '疵', mult: 0.72, subs: [2, 3], color: '#4fd1c5' },
      { key: 'A', name: '澄', mult: 0.88, subs: [3, 4], color: '#7f9cf5' },
      { key: 'S', name: '净', mult: 1.00, subs: [4, 4], color: '#f6c177' }
    ],
    mainTypes: ['攻击力%', '生命值%', '防御力%', '暴击率', '暴击伤害', '职阶增伤%'],
    subStats: [
      { key: 'crit', name: '暴击率', weight: 4, a: [2.7, 3.9], color: '#f6c177' },
      { key: 'critdmg', name: '暴击伤害', weight: 4, a: [5.4, 7.8], color: '#f6c177' },
      { key: 'ele', name: '职阶增伤', weight: 5, a: [5.0, 7.5], color: '#e5677a' },
      { key: 'atk', name: '攻击力%', weight: 6, a: [4.1, 5.8], color: '#4fd1c5' },
      { key: 'charge', name: '锚定效率', weight: 6, a: [4.5, 6.5], color: '#7f9cf5' },
      { key: 'hp', name: '生命值%', weight: 6, a: [4.1, 5.8], color: '#a7d18a' },
      { key: 'def', name: '防御力%', weight: 7, a: [5.1, 7.3], color: '#8b95ab' },
      { key: 'react', name: '反应强度', weight: 5, a: [4.0, 6.0], color: '#b794f4' },
      { key: 'break', name: '破韧效率', weight: 7, a: [4.5, 6.5], color: '#8b95ab' },
      { key: 'flat', name: '固定攻击', weight: 10, a: [14, 19], color: '#5d687e' }
    ],
    pityLimit: 40,
    cost: {
      reroll: { polish: 1, coin: 20000 },
      lock: { polish: 3, coin: 50000 },
      target: { polish: 6, coin: 100000 },
      shape: { polish: 2, coin: 30000 }
    },
    targetWeekly: 5
  };

  // 农场：独立区块，无小怪；买种子 → 播种 → 施肥 → 浇水 → 等待成熟 → 收获
  var farm = {
    zone: {
      id: 'farm', name: '静默田垄', sub: '额外区块 · 农场 / 无小怪',
      desc: '这里没有游荡的无名众。土地只按你给它的时间生长，收成可以换回三种培养材料。',
      ground: 0x25332b, fog: 0x0d1713, accent: 0x9fd88a, pollution: 0, npc: '慈姑', pos: { x: 1.6, z: -8.4 }
    },
    // 不同作物成熟时间 1~10 分钟；exchange 为收购员处「几份作物换多少材料」
    seeds: [
      { key: 'grain', name: '灰麦种子', crop: '灰麦', cost: 600, grow: 60000, color: '#d8df9a', exchange: { mat: 'expBook', qty: 1, amount: 1 } },
      { key: 'fungus', name: '残响菌孢子', crop: '残响菌', cost: 1200, grow: 120000, color: '#8fd8c8', exchange: { mat: 'talentMat', qty: 2, amount: 2 } },
      { key: 'melon', name: '忘川瓜种', crop: '忘川瓜', cost: 2400, grow: 300000, color: '#f6a177', exchange: { mat: 'ascMat', qty: 3, amount: 2 } },
      { key: 'vine', name: '挽歌藤苗', crop: '挽歌藤', cost: 4800, grow: 600000, color: '#b794f4', exchange: { mat: 'expBook', qty: 3, amount: 6 } },
      { key: 'salt', name: '盐花种', crop: '盐花', cost: 9600, grow: 900000, color: '#d8e2e8', exchange: { mat: 'talentMat', qty: 3, amount: 6 } },
      { key: 'core', name: '锚石胚种', crop: '锚石胚', cost: 19200, grow: 600000, color: '#4fd1c5', exchange: { mat: 'ascMat', qty: 4, amount: 6 } }
    ],
    plots: [
      { id: 'f1', x: -6, z: -4 }, { id: 'f2', x: -3.5, z: -4 },
      { id: 'f3', x: -1, z: -4 }, { id: 'f4', x: 1.5, z: -4 },
      { id: 'f5', x: -6, z: -1.5 }, { id: 'f6', x: -3.5, z: -1.5 },
      { id: 'f7', x: -1, z: -1.5 }, { id: 'f8', x: 1.5, z: -1.5 }
    ],
    buyer: { name: '收购员 · 衡', x: 7.6, z: -1.2, color: '#f6c177', art: 'liya' },
    // 钓鱼：抛竿后等待，收竿随机产出鱼获；鱼也可换培养材料
    fishing: {
      spots: [
        { id: 'w1', x: 6, z: 5 }, { id: 'w2', x: 9.5, z: 3.5 }
      ],
      wait: [3000, 8000],
      species: [
        { key: 'silent', name: '静默鱼', color: '#7f9cf5', exchange: { mat: 'expBook', qty: 1, amount: 2 } },
        { key: 'echo', name: '回声鲤', color: '#4fd1c5', rare: true, exchange: { mat: 'talentMat', qty: 2, amount: 3 } },
        { key: 'anchor', name: '锚底鲟', color: '#f6c177', rare: true, exchange: { mat: 'ascMat', qty: 3, amount: 3 } }
      ]
    }
  };

  // 五个区块（不做无缝大地图，门/电梯过渡；农场为新增独立区块）
  var zones = [
    { id: 'surface', name: '缄默地', sub: '表层 · 人类聚居区', desc: '一切都在腐烂，包括信息。字迹会自己淡掉，人脸需要每天用炭笔重画。', ground: 0x1b202b, fog: 0x0a0c12, accent: 0x4fd1c5, pollution: 0, npc: '柘', pos: { x: 5.6, z: -4.6 } },
    { id: 'echo', name: '回声带', sub: '中层 · 残响体游荡地', desc: '唯一还能挖出旧世界遗物的地方。锚点据点靠锚定者维持稳定。污染 1：进入后每秒流失锚体。', ground: 0x1d2631, fog: 0x101a20, accent: 0x7f9cf5, pollution: 1, npc: '白鹿', pos: { x: 5.8, z: -5.2 } },
    { id: 'abyss', name: '溺域', sub: '深层 · 记忆重写物理', desc: '城市烧毁前和烧毁后的样子重叠在一起。越往下越接近静默当天。污染 3：每秒大量流失锚体。', ground: 0x241d2c, fog: 0x160f1d, accent: 0xb794f4, pollution: 3, npc: '绥', pos: { x: -6.6, z: 5.6 } },
    { id: 'corridor', name: '残响回廊', sub: '解谜区 · 补全残缺', desc: '谜题不是找钥匙，是把残缺的东西补回去。', ground: 0x20242a, fog: 0x0d1015, accent: 0xf6c177, pollution: 2, npc: '复诵', pos: { x: -2.0, z: 8.6 } },
    farm.zone
  ];

  // 采集点：ms 刷新；chest 为一次性
  var gatherNodes = [
    { id: 'n1', zone: 'surface', type: 'herb', label: '灰麦', x: -6, z: -3, respawn: 180000, reward: { coin: 1200 } },
    { id: 'n2', zone: 'surface', type: 'herb', label: '残响菌', x: 5, z: -6, respawn: 180000, reward: { polish: 1 } },
    { id: 'n3', zone: 'surface', type: 'ore', label: '遗物矿', x: 8, z: 4, respawn: 86400000, reward: { crystal: 160 } },
    { id: 'n4', zone: 'surface', type: 'chest', label: '褪色宝箱', x: -8, z: 6, respawn: 0, reward: { crystal: 320, coin: 5000 } },
    { id: 'n5', zone: 'echo', type: 'herb', label: '忘川瓜', x: -5, z: -5, respawn: 180000, reward: { coin: 2600 } },
    { id: 'n6', zone: 'echo', type: 'ore', label: '回声矿', x: 6, z: 3, respawn: 86400000, reward: { crystal: 320 } },
    { id: 'n7', zone: 'echo', type: 'chest', label: '未登记遗物', x: -7, z: 7, respawn: 0, reward: { polish: 3, crystal: 160 } },
    { id: 'n8', zone: 'abyss', type: 'ore', label: '溺域锚石胚', x: 4, z: -4, respawn: 86400000, reward: { polish: 2, coin: 12000 } },
    { id: 'n9', zone: 'abyss', type: 'chest', label: '前任的遗物', x: -6, z: 5, respawn: 0, reward: { crystal: 480, echo: 40 } },
    { id: 'n10', zone: 'corridor', type: 'herb', label: '挽歌藤', x: 3, z: 6, respawn: 180000, reward: { coin: 4000 } },
    { id: 'n11', zone: 'corridor', type: 'chest', label: '补全的残响', x: -4, z: -6, respawn: 0, reward: { crystal: 160, polish: 2 } }
  ];

  // 肉鸽：独立于大世界，由 NPC 入口进入
  // 卡牌 fx 为局内实时生效的属性修正；desc 保留设计原文要点
  var rogueCards = [
    // Ⅰ 锚定系 · 锚固卡（生存向）
    { id:'A01', name:'锚心硬化', cls:'anchor', kind:'passive', rarity:'common', desc:'最大生命+15%，受击时减伤+5%', fx:{ hp:.15, dr:.05 } },
    { id:'A02', name:'残响护壁', cls:'anchor', kind:'attack', rarity:'common', desc:'普攻命中生成护盾，吸收量=攻击力80%', fx:{ shield:.8 } },
    { id:'A03', name:'记忆缓冲', cls:'anchor', kind:'passive', rarity:'common', desc:'每次升级额外获得最大生命+3%', fx:{ hp:.03 } },
    { id:'A04', name:'溺域呼吸', cls:'anchor', kind:'special', rarity:'rare', desc:'每30秒自动回复10%生命', fx:{ regen:.0033 } },
    { id:'A05', name:'晶化甲壳', cls:'anchor', kind:'passive', rarity:'common', desc:'防御+25%，移速-10%', fx:{ def:.25, spd:-.10 } },
    { id:'A06', name:'锚链牵引', cls:'anchor', kind:'attack', rarity:'rare', desc:'闪避后下次普攻伤害+60%并眩晕', fx:{ dd:.6 } },
    { id:'A07', name:'遗忘之愈', cls:'anchor', kind:'special', rarity:'common', desc:'每击杀10个小怪，全队回复8%生命', fx:{ regen:.0012 } },
    { id:'A08', name:'锚定共鸣', cls:'anchor', kind:'passive', rarity:'rare', desc:'护盾存在时全队攻击+12%', fx:{ atk:.12 } },
    { id:'A09', name:'沉钟余响', cls:'anchor', kind:'attack', rarity:'rare', desc:'大招后4秒免疫一次致命伤害', fx:{ dr:.12 } },
    { id:'A10', name:'碎锚重组', cls:'anchor', kind:'special', rarity:'epic', desc:'生命低于30%时清除负面并回复25%生命（每局1次）', fx:{ hp:.1, dr:.08 } },
    { id:'A11', name:'盐渍皮肤', cls:'anchor', kind:'passive', rarity:'common', desc:'被近战攻击时攻击者减速30%', fx:{ dr:.06 } },
    { id:'A12', name:'锚胫疾步', cls:'anchor', kind:'attack', rarity:'common', desc:'普攻命中后5秒移速+20%', fx:{ spd:.20 } },
    { id:'A13', name:'缄默守誓', cls:'anchor', kind:'special', rarity:'epic', desc:'队友倒下时获得其50%攻击加成', fx:{ atk:.5 } },
    { id:'A14', name:'记忆锚点', cls:'anchor', kind:'passive', rarity:'epic', desc:'每次升级额外获得一次三选一机会', fx:{ hp:.08, atk:.08 } },
    { id:'A15', name:'第七层壁垒', cls:'anchor', kind:'attack', rarity:'epic', desc:'大招展开全场护盾，吸收量=全队生命30%', fx:{ shield:.6, dr:.1 } },
    // Ⅱ 残响系 · 残响卡（伤害向）
    { id:'B01', name:'残响增幅', cls:'echo', kind:'passive', rarity:'common', desc:'攻击+18%，暴击率+5%', fx:{ atk:.18, crit:.05 } },
    { id:'B02', name:'时之斩', cls:'echo', kind:'attack', rarity:'common', desc:'命中叠时痕，满5层下次普攻伤害×2.5', fx:{ atk:.1, final:.12 } },
    { id:'B03', name:'溺域侵蚀', cls:'echo', kind:'special', rarity:'common', desc:'攻击15%概率附加真实伤害（每秒10%，持续5秒）', fx:{ final:.1 } },
    { id:'B04', name:'错步连击', cls:'echo', kind:'passive', rarity:'common', desc:'闪避成功后3秒普攻速度+30%', fx:{ spd:.1, dd:.2 } },
    { id:'B05', name:'晶化爆裂', cls:'echo', kind:'attack', rarity:'rare', desc:'大招命中后溅射50%伤害', fx:{ aoe:.5 } },
    { id:'B06', name:'拾遗之怒', cls:'echo', kind:'special', rarity:'rare', desc:'每吸收经验珠攻击+2%，溢出转暴伤', fx:{ atk:.2, critdmg:.1 } },
    { id:'B07', name:'缄默锋刃', cls:'echo', kind:'passive', rarity:'common', desc:'暴击伤害+35%，暴击率-8%', fx:{ critdmg:.35, crit:-.08 } },
    { id:'B08', name:'逆旅之踏', cls:'echo', kind:'attack', rarity:'rare', desc:'闪避变突进，路径敌人受120%伤害', fx:{ dd:.7, spd:.1 } },
    { id:'B09', name:'焚档余烬', cls:'echo', kind:'special', rarity:'rare', desc:'击杀10%概率爆炸，造成80%溅射', fx:{ aoe:.4 } },
    { id:'B10', name:'残响超载', cls:'echo', kind:'passive', rarity:'epic', desc:'每次大招后下次普攻+40%（可叠3次）', fx:{ atk:.4 } },
    { id:'B11', name:'无声之击', cls:'echo', kind:'attack', rarity:'rare', desc:'普攻无前摇伤害-20%，第4击×3', fx:{ atk:.25, final:.1 } },
    { id:'B12', name:'记忆碎片刃', cls:'echo', kind:'special', rarity:'epic', desc:'升级时复制一张已拥有卡牌50%效果', fx:{ atk:.25, crit:.08 } },
    { id:'B13', name:'轮回斩', cls:'echo', kind:'passive', rarity:'common', desc:'击杀后3秒攻速+50%移速+30%', fx:{ spd:.3, final:.1 } },
    { id:'B14', name:'锚定穿透', cls:'echo', kind:'attack', rarity:'common', desc:'普攻20%概率无视30%防御', fx:{ final:.12 } },
    { id:'B15', name:'终焉余波', cls:'echo', kind:'special', rarity:'epic', desc:'每获得一张残响卡，全队最终伤害+3%（上限30%）', fx:{ final:.3 } },
    // Ⅲ 记忆系 · 记忆卡（机制向）
    { id:'C01', name:'记忆回响', cls:'memory', kind:'passive', rarity:'rare', desc:'三选一中至少1张稀有度提升一级', fx:{ atk:.1, crit:.05 } },
    { id:'C02', name:'拾音之瓶', cls:'memory', kind:'attack', rarity:'common', desc:'命中收集喊声，集满5个大招+50%', fx:{ atk:.1, critdmg:.2 } },
    { id:'C03', name:'遗忘诅咒', cls:'memory', kind:'special', rarity:'common', desc:'攻击12%概率使敌人3秒无法攻击', fx:{ dr:.1 } },
    { id:'C04', name:'时间错位', cls:'memory', kind:'passive', rarity:'rare', desc:'技能CD-15%，但有概率随机重置', fx:{ cdr:.15 } },
    { id:'C05', name:'复诵之法', cls:'memory', kind:'attack', rarity:'rare', desc:'大招后5秒普攻复制上个技能', fx:{ atk:.18 } },
    { id:'C06', name:'空镜倒影', cls:'memory', kind:'special', rarity:'common', desc:'场上每有1敌人闪避CD-5%', fx:{ spd:.12 } },
    { id:'C07', name:'织霜之缝', cls:'memory', kind:'passive', rarity:'rare', desc:'每击杀获得缝线+2%全属性，死亡丢失', fx:{ atk:.12, def:.12, hp:.06 } },
    { id:'C08', name:'漏刻之拨', cls:'memory', kind:'attack', rarity:'epic', desc:'大招刷新全队CD，5秒内技能伤害-20%', fx:{ cdr:.3, atk:.15 } },
    { id:'C09', name:'盐女之腌', cls:'memory', kind:'special', rarity:'common', desc:'敌人被控制时额外受最大生命5%伤害', fx:{ final:.08 } },
    { id:'C10', name:'纸鸢之线', cls:'memory', kind:'passive', rarity:'common', desc:'敌人越密集攻击范围+20%伤害+15%', fx:{ aoe:.2, atk:.15 } },
    { id:'C11', name:'司秤之估', cls:'memory', kind:'attack', rarity:'rare', desc:'估值满100敌人受最大生命8%伤害', fx:{ final:.14 } },
    { id:'C12', name:'无言之书', cls:'memory', kind:'special', rarity:'epic', desc:'所有卡牌效果+10%，但无法查看下张描述', fx:{ final:.1, atk:.1, def:.1 } },
    { id:'C13', name:'秤砣之重', cls:'memory', kind:'passive', rarity:'common', desc:'防御每高于敌人10%，伤害+8%', fx:{ def:.2, final:.1 } },
    { id:'C14', name:'末席挽歌', cls:'memory', kind:'attack', rarity:'epic', desc:'生命低于20%普攻偷取3%最大生命', fx:{ ls:.1, atk:.2 } },
    { id:'C15', name:'复诵全文', cls:'memory', kind:'special', rarity:'epic', desc:'每获得3张记忆卡，本局卡牌效果+5%', fx:{ final:.15, atk:.1 } },
    // Ⅳ 缄默系 · 缄默卡（高风险高回报）
    { id:'D01', name:'缄默献祭', cls:'silent', kind:'passive', rarity:'common', desc:'最大生命-20%，攻击+35%', fx:{ hp:-.20, atk:.35 } },
    { id:'D02', name:'安魂之刃', cls:'silent', kind:'attack', rarity:'common', desc:'普攻消耗2%当前生命，伤害×1.8', fx:{ atk:.5, ls:-.05 } },
    { id:'D03', name:'遗忘之价', cls:'silent', kind:'special', rarity:'rare', desc:'升级时可遗忘一张卡换更高稀有度', fx:{ atk:.15, crit:.06 } },
    { id:'D04', name:'溺域同化', cls:'silent', kind:'passive', rarity:'common', desc:'击杀回复3%生命，但下次受伤+15%', fx:{ regen:.001, atk:.1 } },
    { id:'D05', name:'残响反噬', cls:'silent', kind:'attack', rarity:'rare', desc:'大招伤害+60%，释放后5秒防御-40%', fx:{ atk:.6, def:-.4 } },
    { id:'D06', name:'缄默赌局', cls:'silent', kind:'special', rarity:'epic', desc:'赌到史诗×2，赌到普通攻击-10%', fx:{ atk:.3, crit:.1 } },
    { id:'D07', name:'锚定代价', cls:'silent', kind:'passive', rarity:'rare', desc:'护盾破碎时反伤最大生命15%', fx:{ shield:.5, atk:.15 } },
    { id:'D08', name:'拾遗之失', cls:'silent', kind:'attack', rarity:'common', desc:'闪避扣1%最大生命，3秒内伤害+25%', fx:{ dd:.35, hp:-.05 } },
    { id:'D09', name:'轮回债务', cls:'silent', kind:'special', rarity:'epic', desc:'每获得一卡结算+5%，通关残血奖励减半', fx:{ atk:.2, final:.2 } },
    { id:'D10', name:'第七席之空', cls:'silent', kind:'passive', rarity:'rare', desc:'队伍每空一位，上阵角色攻击+20%', fx:{ atk:.4 } },
    { id:'D11', name:'缄默吞噬', cls:'silent', kind:'attack', rarity:'epic', desc:'击杀吞噬残响：回血或攻击+5%，每秒流失1%', fx:{ ls:.15, atk:.3 } },
    { id:'D12', name:'盐渍自缚', cls:'silent', kind:'passive', rarity:'common', desc:'防御+40%，被击中10%概率冻结1秒', fx:{ def:.4, spd:-.05 } },
    { id:'D13', name:'逆旅之错', cls:'silent', kind:'special', rarity:'rare', desc:'闪避后下次攻击必暴，但2秒受伤+25%', fx:{ dd:.4, crit:.12, dr:-.06 } },
    { id:'D14', name:'终焉预支', cls:'silent', kind:'attack', rarity:'epic', desc:'预支30%结算奖励转攻击力', fx:{ atk:.6 } },
    { id:'D15', name:'缄默终章', cls:'silent', kind:'special', rarity:'epic', desc:'最后一张卡效果×3，通关额外耗1张许可', fx:{ final:.45, atk:.3 } }
  ];
  var rogue = {
    npc: { name: '深潜引导员 · 枢', x: -9.2, z: -2.4, color: '#b794f4' },
    zone: { id: 'rogue', name: '回声深潜', sub: '独立肉鸽 · 与大世界分离', desc: '这里没有锄大地，只有一层层往下。', ground: 0x1b1626, fog: 0x0b0812, accent: 0xb794f4, pollution: 2, npc: '枢' },
    waves: [100, 100, 100, 100, 100],
    perLayer: 100,
    // 小怪数值：以「玩家进本时的数值」为基准，每层成长 = 玩家成长的 1.5 倍
    enemy: { hpBase: .058, dmgBase: .012, layerGrow: .34, playerMul: 1.5, speed: 2.35, atkCd: 1.6 },
    // 深潜内升级：攻击 / 锚体同时提升，出本后回退到进本数值
    levelGain: { hp: .07, atk: .07 },
    ticketCost: 1,
    orbExp: 20,
    levelExpBase: 60,
    shardsElite: 25,
    shardsPerWave: 15,
    rerollMax: 3,
    rarity: {
      common: { name: '普通', color: '#cbd5e1', weight: 60 },
      rare:   { name: '稀有', color: '#60a5fa', weight: 28 },
      epic:   { name: '史诗', color: '#fbbf24', weight: 12 }
    },
    classes: {
      anchor: { name: '锚定系', color: '#4fd1c5' },
      echo:   { name: '残响系', color: '#f6c177' },
      memory: { name: '记忆系', color: '#b794f4' },
      silent: { name: '缄默系', color: '#e5677a' }
    },
    cards: rogueCards,
    shop: [
      { key:'potion',  name:'静默药水',   price:30,  limit:3, desc:'回复30%生命' },
      { key:'bandage', name:'锚定绷带',   price:50,  limit:2, desc:'清除负面并回复15%生命' },
      { key:'bomb',    name:'溺域炸弹',   price:40,  limit:3, desc:'对全场敌人造成200%攻击伤害' },
      { key:'reroll',  name:'重roll卡牌', price:60,  limit:3, desc:'替换当前三选一为新的三张' },
      { key:'key',     name:'隐藏房间钥匙', price:80, limit:1, desc:'解锁隐藏精英房，必掉1张史诗' },
      { key:'bless',   name:'缄默祝福',   price:100, limit:1, desc:'本局所有卡牌效果+8%' }
    ],
    rewards: [
      { wave:1, name:'入门',   crystal:10,  echo:0,  polish:0, ascMat:0, blue:0, note:'护装锚铸材料' },
      { wave:2, name:'普通',   crystal:25,  echo:0,  polish:0, ascMat:50, blue:0, note:'护装强化材料' },
      { wave:3, name:'困难',   crystal:50,  echo:0,  polish:0, ascMat:0, blue:1, note:'护装升星材料' },
      { wave:4, name:'深渊',   crystal:100, echo:0,  polish:0, ascMat:0, blue:1, note:'高品阶护装图纸' },
      { wave:5, name:'溺域底层', crystal:200, echo:40, polish:3, ascMat:0, blue:2, note:'武器精炼材料' }
    ],
    reward: { crystal: 480, echo: 40, polish: 3, coin: 20000 }
  };

  // 锄大地：程序化自然点位（每次进入区块按种子稳定生成，不写入地图 UI）
  var procNodeTemplates = {
    herb: { labels: ['灰麦', '残响菌', '忘川瓜', '挽歌藤', '盐花'], respawn: 180000, reward: { coin: 900 } },
    ore: { labels: ['遗物矿', '回声矿', '锚石胚', '结晶簇'], respawn: 86400000, reward: { crystal: 120 } },
    chest: { labels: ['褪色宝箱', '未登记遗物', '前任的遗物'], respawn: 0, reward: { crystal: 160, coin: 3500 } }
  };

  // 程序化纸片人兜底参数（真实立绘已覆盖全部角色，此分支基本不触发）
  var appearance = {
    colorNames: ["霜青", "海雾", "霜蓝", "藤紫", "琥珀", "绯樱", "月白", "雾灰", "苔绿", "鸦青", "赤铜", "暮金", "霞粉", "靛蓝", "松绿", "梅红", "烟紫", "银灰", "湖蓝", "蜜橙", "墨黑", "雪青", "丁香", "孔雀", "珊瑚", "橄榄", "勃艮第", "星空", "薄荷", "玫瑰", "青金石", "焦糖", "深海", "象牙", "曜石", "极光"],
    hairColors: (function () { var a = []; for (var i = 0; i < 36; i++) a.push('hsl(' + ((i * 137 + 18) % 360) + ' 62% ' + (46 + (i % 5) * 6) + '%)'); return a; })(),
    outfitColors: (function () { var a = []; for (var i = 0; i < 36; i++) a.push('hsl(' + ((i * 137 + 18) % 360) + ' 40% ' + (22 + (i % 5) * 5) + '%)'); return a; })(),
    eyeColors: (function () { var a = []; for (var i = 0; i < 36; i++) a.push('hsl(' + ((i * 137 + 18) % 360) + ' 70% ' + (26 + (i % 5) * 8) + '%)'); return a; })(),
    hairStyles: (function () {
      var base = [
        ['短发','short'],['长直','long'],['双马尾','twin'],['丸子头','bun'],['波浪','wave'],
        ['编发','braid'],['寸头','crop'],['刺猬','spiky'],['高马尾','pony'],['波波头','bob'],
        ['碎发','wispy'],['束发','tie']
      ];
      var a = [];
      for (var v = 0; v < 3; v++) for (var i = 0; i < base.length; i++) {
        a.push({ key: 'h' + v + i, name: ['','浅·','深·'][v] + base[i][0], shape: base[i][1], len: 1 + v * .18, wide: 1 + (v === 2 ? .22 : 0) });
      }
      return a;
    })(),
    accessories: (function () {
      var base = [
        ['无','none'],['发簪','pin'],['围巾','scarf'],['兜帽','hat'],['眼镜','glasses'],
        ['光环','halo'],['耳坠','earring'],['颈环','choker'],['面罩','mask'],['面纱','veil'],
       ['缎带','ribbon'],['冠冕','crown']
      ];
      var a = [];
      for (var v = 0; v < 3; v++) for (var i = 0; i < base.length; i++) {
        a.push({ key: 'a' + v + i, name: ['','素·','金·'][v] + base[i][0], type: base[i][1], color: ['#f6c177','#cbd5e1','#e6cf8a'][v] });
      }
      return a;
    })()
  };

  // 烹饪：调料来自同名采集物，任意材料组合随机出餐
  var cooking = {
    npc: { name: '灶火 · 拾味', x: 4.2, z: 6.6, color: '#f6a177' },
    effects: [
      { key: 'atk', name: '锐味', desc: '普攻伤害提升', min: .12, max: .45, dur: [45, 240] },
      { key: 'speed', name: '疾行', desc: '移动速度提升', min: .12, max: .35, dur: [40, 180] },
      { key: 'regen', name: '回锚', desc: '持续恢复锚体', min: 1, max: 4, dur: [30, 150] },
      { key: 'anti', name: '净浊', desc: '污染增长减缓', min: .2, max: .7, dur: [60, 300] },
      { key: 'coin', name: '丰饶', desc: '采集缄默币加成', min: .1, max: .5, dur: [60, 300] }
    ],
    names: ['杂烩', '浓汤', '烤串', '腌菜', '馅饼', '炖锅', '凉拌', '糊糊']
  };

  // 主线跑腿：玩法行为达标后回 NPC 交差，逐章解锁剧情
  var quests = [
    {
      id: 'prologue', chapter: '序章 · 残响苏醒', zone: 'surface', npc: '艾拉', x: 6.4, z: 2.4,
      title: '跟随艾拉，收集篝火边的记忆晶石',
      objective: { type: 'gather', count: 3, label: '采集任意 3 处采集点' },
      line: '你被选为锚定者，是因为你忘了自己是谁。先把篝火边散落的记忆晶石捡回来。',
      story: '艾拉把一块晶石按进你的掌心：“每一次置换，世界都要忘掉一个人。你手里这块，本来属于我。”',
      reward: { coin: 5000, polish: 2 }
    },
    {
      id: 'ch1a', chapter: '第一章 · 晶化森林', zone: 'echo', npc: '莱伦', x: -6.2, z: -6.0,
      title: '替莱伦清理营地周围的游荡无名众',
      objective: { type: 'kill', count: 8, label: '击倒 8 只无名众（任意区域）' },
      line: '“晶化怪不追人，你走近它们才会醒来。别把它们引到营地里。”',
      story: '莱伦数着倒下的影子：“我妹妹回来那天，全世界都忘了她长什么样。只有我记得。”',
      reward: { coin: 8000, polish: 3 }
    },
    {
      id: 'ch1b', chapter: '第一章 · 采集的代价', zone: 'echo', npc: '莱伦', x: -6.2, z: -6.0,
      title: '深入森林，采回 5 份晶化根茎',
      objective: { type: 'gatherEcho', count: 5, label: '在回声带采集 5 处点位' },
      line: '“根茎是锚石的底子。你采的每一份，都是别人的一段记忆。”',
      story: '根茎在炉里熬出第一枚锚石。莱伦没有说话，只是把火拨小了一点。',
      reward: { crystal: 480, coin: 6000 }
    },
    {
      id: 'ch2', chapter: '第二章 · 词条与遗忘', zone: 'corridor', npc: '莫娜', x: -8.2, z: 4.2,
      title: '协助莫娜完成 3 次锚石洗练',
      objective: { type: 'reroll', count: 3, label: '在锚石洗练面板执行 3 次洗练' },
      line: '“词条越强，置换仪式吞掉的记忆越多。你真的想看清它的脸吗？”',
      story: '莫娜的手在洗练台上停了很久：“我洗了四百次，最后连他的名字都想不起来了。”',
      reward: { polish: 6, crystal: 320 }
    },
    {
      id: 'ch3', chapter: '第三章 · 三选一', zone: 'corridor', npc: '莫娜', x: -8.2, z: 4.2,
      title: '在钟楼密室做出记忆抉择',
      objective: { type: 'choice', count: 1, label: '与莫娜交谈，进入记忆囚笼' },
      line: '三个囚笼，只能放走一个。另外两个，从此没有人会记得。',
      story: '钟声敲了一下，世界安静了一瞬。',
      reward: { coin: 12000 }
    },
    {
      id: 'ch4', chapter: '第四章 · 虚空回廊', zone: 'corridor', npc: '凯', x: 7.4, z: 4.2,
      title: '完成一次回声深潜',
      objective: { type: 'rogue', count: 1, label: '从 NPC「枢」进入深潜并通关' },
      line: '“裂隙里每一层，都是一段被人丢掉的人生。你能活着回来再说。”',
      story: '凯看了一眼你手上的深潜印记：“你也听见里面有人叫你的名字了？”',
      reward: { perm: 2, crystal: 640 }
    },
    {
      id: 'ch5', chapter: '第五章 · 灶火与生存', zone: 'surface', npc: '维德', x: -7.4, z: 5.6,
      title: '用采集调料烹饪出 3 份食物',
      objective: { type: 'cook', count: 3, label: '找「灶火 · 拾味」烹饪并食用 3 次' },
      line: '“土地不会说谎。你用多少记忆换了多少收成，它都记着。”',
      story: '维德咬了一口你做的杂烩：“味道一般，但至少是真的。这世界里真的东西不多了。”',
      reward: { coin: 15000, polish: 5 }
    },
    {
      id: 'ch6', chapter: '第六章 · 记忆迷宫', zone: 'corridor', npc: '塞西尔', x: 8.6, z: -3.2,
      title: '与谜语人塞西尔对质',
      objective: { type: 'choice', count: 1, label: '与塞西尔交谈，听完迷宫真相' },
      line: '“你以为你是被选中的锚定者？不，你是上一轮被抹掉的那个人。”',
      story: '塞西尔把一面碎镜递给你。镜子里的人张嘴，却没有声音。',
      reward: { echo: 80, crystal: 480 }
    },
    {
      id: 'ch7', chapter: '第七章 · 终焉锚点', zone: 'abyss', npc: '终焉守望者', x: 0, z: -9.2,
      title: '清除最后 5 只无名众，抵达规则核心',
      objective: { type: 'killAbyss', count: 5, label: '在溺域击倒 5 只无名众' },
      line: '“走到这里的人，都以为自己能打破规则。你也要试试吗？”',
      story: '守望者站在锚点中央，声音和你一模一样：“顺从轮回，还是让一切归零？”',
      reward: { echo: 200, crystal: 1200 }
    }
  ];

  // 角色培养：锚定深度（等级）/ 深度锚固（突破）/ 锚定技艺（技能）
  var training = {
    levelCapBase: 20,
    levelCapStep: 10,
    maxAsc: 6,
    expPerBook: 900,
    skillMax: 10,
    cost: { ascendCoin: 12000, ascendMatBase: 2, skillMatBase: 1 },
    materials: {
      expBook: { name: '记忆沉淀', icon: '❖', desc: '提升锚定深度' },
      ascMat: { name: '锚固结晶', icon: '⬢', desc: '深度锚固突破材料' },
      talentMat: { name: '记忆残响', icon: '❈', desc: '提升锚定技艺' }
    },
    // 三个副本固定出现在不同区块，每个区块只出现 1 个
    dungeons: [
      {
        id: 'd_exp', name: '沉淀之庭', kind: 'exp', material: 'expBook', zone: 'surface',
        x: -3.2, z: -6.8, cost: 30, color: '#7f9cf5', power: 32, count: 5,
        desc: '把被遗忘的时间压成书页。产出记忆沉淀。',
        reward: { expBook: 6 }, sweep: { expBook: 4 }
      },
      {
        id: 'd_asc', name: '锚固回廊', kind: 'asc', material: 'ascMat', zone: 'echo',
        x: 7.2, z: -5.2, cost: 30, color: '#4fd1c5', power: 42, count: 6,
        desc: '在反复的锚定里把身体固定下来。产出锚固结晶。',
        reward: { ascMat: 3 }, sweep: { ascMat: 2 }
      },
      {
        id: 'd_tal', name: '残响讲堂', kind: 'talent', material: 'talentMat', zone: 'corridor',
        x: -7.4, z: -3.6, cost: 30, color: '#f6c177', power: 52, count: 6,
        desc: '听一段不属于你的记忆，然后学会它。产出记忆残响。',
        reward: { talentMat: 3 }, sweep: { talentMat: 2 }
      }
    ]
  };

  var dungeonZone = {
    id: 'dungeon', name: '锚固试炼', sub: '独立副本 · 消耗锚定力',
    desc: '一间会被反复重置的房间。', ground: 0x1a1e28, fog: 0x090b11,
    accent: 0x7f9cf5, pollution: 1, npc: '试炼'
  };

  // ============================================================
  // 记忆囚笼：第三章主线专属地图，一条直线、无限延伸、越走越暗
  // 只在「三选一」之后开放；开放期间其余区块地图全部锁死
  // ============================================================
  var cageZone = {
    id: 'cage', name: '记忆囚笼', sub: '主线地图 · 单向走廊',
    desc: '一条没有岔路的走廊。两侧浮着不属于你的记忆，往前走，别回头。',
    ground: 0x14161c, fog: 0x04050a, accent: 0x9a8bd8, pollution: 0, npc: '莫娜'
  };
  // 走廊深度触发：走到 depth 时，屏幕左右边缘浮出 2D 记忆文字
  var cageNotes = [
    { depth: 12, side: 'left', text: '第一次置换那天，锚定局说：忘掉一个人，世界就能多活一天。' },
    { depth: 26, side: 'right', text: '我记得她的手是凉的。我记得她说过别回头。别的都想不起来了。' },
    { depth: 42, side: 'left', text: '第七层的钟每天敲十三下。第十三下是给还没死的人敲的。' },
    { depth: 58, side: 'right', text: '柘在档案里写：第 00 号锚定者，来源不明，记忆为零，建议继续观察。' },
    { depth: 76, side: 'left', text: '白鹿的药掺了记性。她说喝下去会想起一个名字，我喝了三百瓶。' },
    { depth: 94, side: 'right', text: '溺域底没有水。那些“溺水”的人，是被自己的记忆压住的。' },
    { depth: 112, side: 'left', text: '莱伦的妹妹回来那天，全世界都忘了她长什么样。只有他记得。' },
    { depth: 132, side: 'right', text: '莫娜洗了四百次锚石，最后连他的名字都想不起来了。她说值得。' },
    { depth: 152, side: 'left', text: '绥把自己的名字留在第七层，换我上来。我一直没敢问他疼不疼。' },
    { depth: 172, side: 'right', text: '三个囚笼，只能放走一个。另外两个，从此没有人会记得。' },
    { depth: 190, side: 'left', text: '走廊尽头没有门。只有一面镜子，镜子里的人和我同一张脸。' }
  ];

  // 锚体成长：每个角色独立上限，队伍总和显示
  var growth = {
    hpBase: 96, hpPerLevel: 9, hpPerAsc: 34, hpPerRank: 26,
    rankMax: 6, rankShardsBase: 1, rankShardsStep: 1,
    rankPower: .09, rankNeedExpBook: 4
  };

  // 锚痕（命座）：重复角色转化碎片，升痕加战力与锚体上限
  var imprint = {
    name: '锚痕', shardName: '锚痕碎片',
    names: ['初痕','回响','折光','渐显','共鸣','归位'],
    desc: '重复的置换会留下锚痕。每道锚痕都在把角色从遗忘里往回拉。'
  };

  // 残响遗物（圣遗物）：3 个部位，用记忆残响强化
  var relics = {
    slots: [
      { key: 'crown', name: '残响之冠', stat: '攻击', base: 12 },
      { key: 'core', name: '残响之核', stat: '锚体', base: 40 },
      { key: 'trace', name: '残响之痕', stat: '暴击', base: 3 }
    ],
    cost: { talentMat: 1, coin: 4000 }, maxLevel: 10
  };

  // 锚器（武器）
  var anchors = {
    cost: { expBook: 1, coin: 6000 }, maxLevel: 10, atkPerLevel: 7,
    weapons: {
      mc: '第零号锚', bailu: '窃手短刀', sui: '溺域黑衣', chenzhong: '第七层钟锤',
      zhishuang: '缝名银针', nilv: '错步送葬杖', liao: '焚档火页', banfen: '半面镜',
      sicheng: '清点天平', shiyin: '遗言瓶', wuyan: '无字手写板', cigu: '种植铲',
      chengtuo: '黑市货箱', zhiyuan: '断线风筝', louke: '错位怀表', yannv: '腌盐罐',
      kongweng: '存伤大缸', moxi: '第七席挽歌', fusong: '法典残页'
    }
  };

  // 记忆羁绊（好感）：上阵战斗 / 赠礼提升
  var bonds = {
    max: 10, giftCoin: 5000, giftAffinity: 1, killAffinity: 1, powerPerBond: .015
  };

  // 每角色技能与 Three.js 特效形态（来自「Three.js 角色技能特效实现方案」）
  var skills = {
    mc: { color: '#dbe7f0', vfx: 'law', weapon: '第零号锚',
      basic: { name: '锚定·斩', desc: '以锚刃劈开记忆的表层，命中留下律纹。', fx: '律纹沿贝塞尔曲线飞出，命中时法阵一闪' },
      skill: { name: '零号律令', desc: '展开第零号法阵，阵内敌人受到律纹穿刺。', fx: '旋转 Plane 法阵 + 发光文字粒子' },
      burst: { name: '归零锚定', desc: '全场时间短暂凝固，随后一次性结算锚定伤害。', fx: '定帧 0.25s + 全屏波纹 Ring + 碎裂 Shader' } },
    bailu: { color: '#c3b6f2', vfx: 'shadow', weapon: '窃手短刀',
      basic: { name: '普攻·窃手', desc: '偷来的制式短刀三连刺，第三击偷取增益。', fx: '刀刃拖尾 Line，第三击金色光球飞向白鹿' },
      skill: { name: '盗火', desc: '从敌人身上抽离增益，转为自身强化。', fx: 'QuadraticBezierCurve3 抽离光环 + Bloom 闪光' },
      burst: { name: '寄养', desc: '给全队套未登记护盾，破碎时返还随机增益。', fx: '黑色市集法阵 + 半透明球体护盾 + 瓶子碎片粒子' } },
    sui: { color: '#9a8bd8', vfx: 'shadow', weapon: '溺域黑衣',
      basic: { name: '溃蚀', desc: '黑衣边缘析出记忆碎片，刺穿目标。', fx: '黑色碎片 Plane 贴地滑向敌人' },
      skill: { name: '挽歌', desc: '沿路径展开黑色符纸，持续侵蚀敌人。', fx: 'Plane 符纸沿路径排列 + Shader 溶解' },
      burst: { name: '第七层', desc: '半透明化，记忆碎片从身体飘散，全场结算。', fx: 'opacity 渐变 + 碎片粒子雨 + 定帧' } },
    chenzhong: { color: '#4fd1c5', vfx: 'bell', weapon: '第七层钟锤',
      basic: { name: '普攻·撞钟', desc: '挥动巨钟砸地，存储敌人的时间。', fx: '钟体 Mesh 缩放位移 + 地面时间涟漪 Torus 扩散' },
      skill: { name: '存时', desc: '把存储的时间压缩成时间弹投出。', fx: '发光球体 + 时钟数字粒子拖尾 + 倒放像素偏移' },
      burst: { name: '第七层', desc: '全场时间停滞 2 秒，结算 400 年伤害。', fx: '全屏蓝色覆盖 + 多重 Ring + 数字雨 + 地面炸裂' } },
    zhishuang: { color: '#9fd8ef', vfx: 'thread', weapon: '缝名银针',
      basic: { name: '普攻·缝线', desc: '甩出冰霜丝线穿刺敌人。', fx: 'TubeGeometry 丝线 + 命中缠绕 Line' },
      skill: { name: '缝名', desc: '给队友缝一个名字，死亡时原地复活。', fx: '沿队友轮廓缝合 + 发光名字 Sprite' },
      burst: { name: '忘名', desc: '把名字缝进全场敌人，冰封并持续霜伤。', fx: '丝线粒子雨 + 冰晶透明材质 + Bloom' } },
    nilv: { color: '#c3b6f2', vfx: 'wind', weapon: '错步送葬杖',
      basic: { name: '普攻·错步', desc: '攻击后自动侧滑，闪避成功叠加错步。', fx: 'Tween 侧滑 + 克隆 Mesh 残影' },
      skill: { name: '绕行', desc: '绕到敌人背后，无视防御。', fx: '贝塞尔曲线绕行 + TubeGeometry 风带' },
      burst: { name: '送葬', desc: '折线冲刺，路径汇成风暴。', fx: '多段 Curve 拼接 + 插地旗帜 Plane + 粒子漩涡' } },
    liao: { color: '#f6a177', vfx: 'fire', weapon: '焚档火页',
      basic: { name: '普攻·焚页', desc: '投掷燃烧档案纸页，留下燃烧地面。', fx: 'Plane 抛物线飞行 + 序列帧 UV 火焰' },
      skill: { name: '烧记忆', desc: '点燃敌人存储的记忆，使其茫然。', fx: '火焰 Points + 燃烧文字 Sprite + 动画停帧' },
      burst: { name: '焚档', desc: '全场档案库燃烧 8 秒。', fx: '地面火焰 shader + 灰烬粒子雨' } },
    banfen: { color: '#c58de0', vfx: 'shadow', weapon: '半面镜',
      basic: { name: '普攻·缺影', desc: '影子分裂出去缠绕敌人。', fx: '黑色 Plane 贴地滑行 + 黑色枷锁 Line' },
      skill: { name: '对半', desc: '一半属性给队友，一半化为敌人枷锁。', fx: 'Mesh 沿中线分离位移 + 双色泛光' },
      burst: { name: '空镜', desc: '镜中人走出攻击全场后消散。', fx: '竖立 Plane 镜面 + 克隆倒影 + 碎裂 Shader' } },
    sicheng: { color: '#e6cf8a', vfx: 'scale', weapon: '清点天平',
      basic: { name: '普攻·填表', desc: '扔出评估单，叠加估值层数。', fx: 'Plane 抛物线 + 头顶数字 Sprite 递增' },
      skill: { name: '估值', desc: '估值越高伤害越高，队友攻击加速估值。', fx: '天平法阵旋转 + 数字粒子跳动' },
      burst: { name: '决算', desc: '最终评估表一次性结算全部伤害。', fx: '巨型 Plane 下落 + UV 划名 + Bloom' } },
    shiyin: { color: '#7fd6c8', vfx: 'sound', weapon: '遗言瓶',
      basic: { name: '普攻·采声', desc: '收集敌人受伤的喊声存入瓶子。', fx: '声波 Points 沿曲线飞入 Cylinder 瓶' },
      skill: { name: '回放', desc: '摇晃瓶子，把喊声转为全队治疗。', fx: 'Ring 扩散 + 绿色治疗数字 Sprite' },
      burst: { name: '遗唱', desc: '打开所有瓶子，全场回响遗言。', fx: 'Sphere 膨胀光环 + 金色声波 Tube 缠绕' } },
    wuyan: { color: '#9aa5b8', vfx: 'silent', weapon: '无字手写板',
      basic: { name: '普攻·默击', desc: '无 CD 攻击，叠加沉默层数。', fx: '刻意无特效，仅手写板翻页 UV' },
      skill: { name: '手写', desc: '板上文字使敌人混乱。', fx: 'Plane 放大 + Shader 文字扰动' },
      burst: { name: '无声', desc: '全场静止，按沉默层数巨额伤害。', fx: '静音 + 灰度后处理 + 全屏碎裂 Shader' } },
    cigu: { color: '#a7d18a', vfx: 'seed', weapon: '种植铲',
      basic: { name: '普攻·播种', desc: '投掷晶化种子，生长为治疗植物。', fx: 'Sphere 抛物线 + 晶化花缩放生长' },
      skill: { name: '浇灌', desc: '加速植物生长与治疗。', fx: '水滴 Points 重力下落 + 治疗数字' },
      burst: { name: '丰收', desc: '墓地绽放，全队巨额持续治疗。', fx: 'Plane 碎裂 + 花朵 Mesh 喷涌 + 花瓣粒子雨' } },
    chengtuo: { color: '#c9a97b', vfx: 'scale', weapon: '黑市货箱',
      basic: { name: '普攻·扛击', desc: '硬接攻击，受击增加重量层数。', fx: 'BoxGeometry 货箱堆叠 + 头顶重量数字' },
      skill: { name: '卸货', desc: '把重量砸向敌人。', fx: '货箱抛物线 + 相机抖动' },
      burst: { name: '秤平', desc: '一次性砸出全部防御值。', fx: 'Mesh 倒下 + 货箱爆炸 + 地面压痕 Plane' } },
    zhiyuan: { color: '#d9d2a5', vfx: 'wind', weapon: '断线风筝',
      basic: { name: '普攻·牵线', desc: '风筝线穿刺并拉扯敌人。', fx: 'Line 从风筝延伸到敌人 + Tween 拉扯' },
      skill: { name: '收线', desc: '把散开的敌人牵成一串。', fx: '多 Line 同时汇聚' },
      burst: { name: '断线', desc: '风筝飞走，空握把释放风刃。', fx: 'Plane 升空 + Cylinder 旋转 + 刀光拖尾' } },
    louke: { color: '#8fb4d9', vfx: 'bell', weapon: '错位怀表',
      basic: { name: '普攻·拨针', desc: '拨动怀表缩短全队技能 CD。', fx: '怀表 Mesh 开合 + 表针 Tween' },
      skill: { name: '错位', desc: '随机加速或延迟一个技能。', fx: 'Shader 像素偏移 + CD 条跳动' },
      burst: { name: '六分钟后', desc: '全队时间调快 6 分钟。', fx: 'Sphere 加速光环 + 全技能图标闪烁' } },
    yannv: { color: '#d8e2e8', vfx: 'ice', weapon: '腌盐罐',
      basic: { name: '普攻·撒盐', desc: '地面盐渍持续减速。', fx: 'Points 重力下落 + 白色盐渍 Plane' },
      skill: { name: '腌渍', desc: '盐粒覆盖敌人，冻结行动。', fx: 'Points 附着 + Shader 颜色过渡' },
      burst: { name: '盐葬', desc: '全场盐田，敌人被晶体包裹。', fx: 'Plane 覆盖 + 粒子雨 + Mesh 膨胀' } },
    kongweng: { color: '#79bcd6', vfx: 'water', weapon: '存伤大缸',
      basic: { name: '普攻·存伤', desc: '受到的伤害存入缸中。', fx: '伤害数字 Sprite 飞入 Cylinder + 缸体发光' },
      skill: { name: '封缸', desc: '缸盖合上，伤害转为护盾。', fx: 'Cylinder 盖合 + 半透明水球 Sphere' },
      burst: { name: '倾缸', desc: '把存储伤害一次反吐。', fx: 'Mesh 旋转 180° + Tube 水柱 + 水花粒子' } },
    moxi: { color: '#b98ab4', vfx: 'shadow', weapon: '第七席挽歌',
      basic: { name: '普攻·挽歌', desc: '消耗自身血量，血越低伤害越高。', fx: '黑色符纸 Plane 飘散 + 伤害数字渐深紫' },
      skill: { name: '安魂', desc: '献祭血量给全队挽歌护盾。', fx: '多 Plane 环绕 + 黑色半透明球体' },
      burst: { name: '第七席', desc: '低于 10% 血量时唱完最后一首挽歌。', fx: '符纸剥落飞散 + 全屏变黑 + 粒子爆炸 + 透明化' } },
    fusong: { color: '#b5c3cc', vfx: 'law', weapon: '法典残页',
      basic: { name: '普攻·宣读', desc: '朗读法律条文攻击敌人。', fx: '文字 Sprite 沿曲线飞出 + Line 缠绕' },
      skill: { name: '复写', desc: '复制队友上一个技能，效果衰减 30%。', fx: '半透明 Mesh 投影 + 灰色 Tween 位移' },
      burst: { name: '全文背诵', desc: '同时复制全场技能一次性释放。', fx: '多组投影叠加 + 粒子爆发 + 文字 shader' } }
  };

  // ============================================================
  // 残响收容：把游荡的残响体从轮回里暂时保住（不是抓宠，是收容）
  // ============================================================
  var resonance = {
    netName: '锚定网',
    netShop: { coin: 400, ticket: 1 },
    // 世界裂隙：走近按 E 进入收容，抛网降低「记忆完整度」
    rift: { respawn: 600000, integrity: 100, netCost: 1 },
    shopNet: { coin: 400, ticket: 0 },
    // 记忆修复四阶段，用三星碎片（记忆残片）填充
    stages: [
      { pct: 30, dust: 5, key: 'passive', name: '解锁被动残响' },
      { pct: 60, dust: 15, key: 'collect', name: '解锁自动采集' },
      { pct: 90, dust: 30, key: 'assist', name: '解锁深潜协战' },
      { pct: 100, dust: 50, key: 'true', name: '恢复生前样貌' }
    ],
    rarity: {
      common: { name: '游魂', color: '#cbd5e1', dustMul: 1, atk: .03, hp: .02, weight: 62 },
      rare: { name: '执念', color: '#60a5fa', dustMul: 1.4, atk: .05, hp: .035, weight: 30 },
      epic: { name: '残王', color: '#fbbf24', dustMul: 2, atk: .08, hp: .06, weight: 8 }
    },
    fusion: { maxStar: 5, dust: [10, 25, 50, 100], gain: [.15, .30, .50, .80] },
    // 被动按「完整度 × 星级」缩放；produce 为寄养笼产物
    species: [
      { key: 'lamp', name: '守灯萤', rarity: 'common', color: '#8be9d8', zone: 'surface',
        lore: '它生前是灯塔的守夜人。灯灭了，它还在原地举着手。',
        passive: { name: '微光', atk: .02, hp: .01 }, assist: { name: '提灯照路', dmg: .55 },
        produce: { mat: 'wool', amount: 1, every: 480000 } },
      { key: 'moth', name: '蚀页蛾', rarity: 'common', color: '#c9b6e8', zone: 'echo',
        lore: '它吃掉档案的边缘，把被删掉的名字重新咬出毛边。',
        passive: { name: '啃噬', atk: .025, hp: 0 }, assist: { name: '蚀页', dmg: .6 },
        produce: { mat: 'wool', amount: 1, every: 420000 } },
      { key: 'hooker', name: '溺钩客', rarity: 'common', color: '#79bcd6', zone: 'farm',
        lore: '它一直在钓一个不会上钩的人。钩子上没有饵，只有名字。',
        passive: { name: '沉钩', atk: 0, hp: .025 }, assist: { name: '拖钩', dmg: .5 },
        produce: { mat: 'salt', amount: 1, every: 540000 } },
      { key: 'child', name: '无名童', rarity: 'common', color: '#e6cf8a', zone: 'surface',
        lore: '没有人记得他的生日，所以他的残响永远停在七岁。',
        passive: { name: '稚声', atk: .015, hp: .02 }, assist: { name: '牵衣角', dmg: .45 },
        produce: { mat: 'egg', amount: 1, every: 600000 } },
      { key: 'bell', name: '残钟侍', rarity: 'rare', color: '#4fd1c5', zone: 'corridor',
        lore: '他负责敲第七层的钟。钟早就碎了，他还在按时刻抬手。',
        passive: { name: '余钟', atk: .03, hp: .02 }, assist: { name: '钟鸣', dmg: .85 },
        produce: { mat: 'salt', amount: 1, every: 420000 } },
      { key: 'scribe', name: '抄碑人', rarity: 'rare', color: '#b5c3cc', zone: 'corridor',
        lore: '他把墓碑上的字抄进自己的皮肤，怕有一天石头也会忘。',
        passive: { name: '誊录', atk: .02, hp: .03 }, assist: { name: '碑压', dmg: .8 },
        produce: { mat: 'egg', amount: 1, every: 480000 } },
      { key: 'hound', name: '逐声犬', rarity: 'rare', color: '#d8a06a', zone: 'abyss',
        lore: '它在追一个声音。声音的主人早就被置换走了，它还在追。',
        passive: { name: '嗅忆', atk: .04, hp: 0 }, assist: { name: '撕咬', dmg: 1.0 },
        produce: { mat: 'wool', amount: 1, every: 360000 } },
      { key: 'weaver', name: '织霜者', rarity: 'rare', color: '#9fd8ef', zone: 'echo',
        lore: '她用霜织布，布上全是别人没说完的话。',
        passive: { name: '霜织', atk: .025, hp: .025 }, assist: { name: '霜线', dmg: .9 },
        produce: { mat: 'wool', amount: 2, every: 600000 } },
      { key: 'judge', name: '断名人', rarity: 'epic', color: '#e5677a', zone: 'abyss',
        lore: '他手里有一把没有刃的刀，专门用来切断名字。',
        passive: { name: '断名', atk: .05, hp: .02 }, assist: { name: '断名斩', dmg: 1.35 },
        produce: { mat: 'salt', amount: 2, every: 600000 } },
      { key: 'choir', name: '无声合唱', rarity: 'epic', color: '#b794f4', zone: 'abyss',
        lore: '十二个人张嘴，没有声音。他们的歌被删掉了，只剩下口型。',
        passive: { name: '合声', atk: .035, hp: .045 }, assist: { name: '无声音浪', dmg: 1.2 },
        produce: { mat: 'egg', amount: 2, every: 660000 } },
      { key: 'warden', name: '第七席守望', rarity: 'epic', color: '#f6c177', zone: 'corridor',
        lore: '最后一个座位上坐着的人，从来没有名字，只有编号。',
        passive: { name: '守席', atk: .03, hp: .06 }, assist: { name: '席间裁决', dmg: 1.15 },
        produce: { mat: 'wool', amount: 2, every: 720000 } },
      { key: 'tide', name: '溺潮之母', rarity: 'epic', color: '#7f9cf5', zone: 'echo',
        lore: '所有溺死在回声带的人，最后都回到她怀里。她自己却上不了岸。',
        passive: { name: '潮息', atk: .04, hp: .05 }, assist: { name: '溺潮', dmg: 1.5 },
        produce: { mat: 'salt', amount: 2, every: 660000 } }
    ]
  };

  // 晶化牧场：寄养已修复的残响体，产出工房高级材料
  var ranch = {
    cages: [
      { id: 'r1', x: -9.4, z: -3.4 }, { id: 'r2', x: -9.4, z: -.4 },
      { id: 'r3', x: -9.4, z: 2.6 }, { id: 'r4', x: -9.4, z: 5.6 }
    ],
    maxStore: 3,
    products: {
      wool: { name: '记忆毛', icon: '❋', color: '#d9c9f0' },
      salt: { name: '骨盐', icon: '◇', color: '#e6eef4' },
      egg: { name: '温热蛋', icon: '◍', color: '#f6c177' }
    },
    exchange: [
      { mat: 'wool', qty: 3, to: 'expBook', amount: 5 },
      { mat: 'salt', qty: 3, to: 'talentMat', amount: 3 },
      { mat: 'egg', qty: 3, to: 'ascMat', amount: 2 }
    ],
    recipes: [
      { key: 'thread', name: '记忆缝线', desc: '把记忆毛搓成线，缝住快要散开的锚体。', cost: { wool: 2, salt: 1 }, value: 1200 },
      { key: 'tonic', name: '骨盐补剂', desc: '骨盐与温热蛋调成的补剂，喝下去会想起一个名字。', cost: { salt: 2, egg: 1 }, value: 1400 }
    ]
  };

  // 锚定局档案：记录行为，集齐一套发档案奖励
  var archive = {
    categories: [
      { key: 'explore', name: '探索', color: '#4fd1c5' },
      { key: 'battle', name: '战斗', color: '#e5677a' },
      { key: 'life', name: '生活', color: '#9fd88a' },
      { key: 'rogue', name: '深潜', color: '#b794f4' },
      { key: 'contain', name: '收容', color: '#fbbf24' }
    ],
    entries: [
      { id: 'ex1', cat: 'explore', name: '档案 001 · 五个区块', desc: '走遍缄默地、回声带、溺域、残响回廊、静默田垄', type: 'zones', target: 5, reward: { crystal: 320 } },
      { id: 'ex2', cat: 'explore', name: '档案 002 · 锄大地', desc: '累计采集 20 处点位', type: 'gathers', target: 20, reward: { coin: 8000 } },
      { id: 'ex3', cat: 'explore', name: '档案 003 · 回声事件', desc: '处理 3 次回声带事件', type: 'echo', target: 3, reward: { dust: 6 } },
      { id: 'ex4', cat: 'explore', name: '档案 004 · 深潜许可', desc: '累计获得 6 张深潜许可', type: 'perm', target: 6, reward: { crystal: 480 } },
      { id: 'bt1', cat: 'battle', name: '档案 011 · 初次击倒', desc: '击倒 10 只无名众', type: 'kills', target: 10, reward: { coin: 6000 } },
      { id: 'bt2', cat: 'battle', name: '档案 012 · 清场', desc: '击倒 80 只无名众', type: 'kills', target: 80, reward: { crystal: 480, ascMat: 3 } },
      { id: 'bt3', cat: 'battle', name: '档案 013 · 置换者', desc: '累计置换 20 次', type: 'pulls', target: 20, reward: { polish: 4 } },
      { id: 'bt4', cat: 'battle', name: '档案 014 · 五星记录', desc: '锚回 2 位五星', type: 'five', target: 2, reward: { crystal: 640 } },
      { id: 'bt5', cat: 'battle', name: '档案 015 · 深度锚定', desc: '任一角色达到 20 级', type: 'level', target: 20, reward: { expBook: 8 } },
      { id: 'lf1', cat: 'life', name: '档案 021 · 第一茬', desc: '收获 1 次作物', type: 'harvest', target: 1, reward: { coin: 4000 } },
      { id: 'lf2', cat: 'life', name: '档案 022 · 农夫', desc: '累计收获 15 次作物', type: 'harvest', target: 15, reward: { expBook: 6, ticket: 1 } },
      { id: 'lf3', cat: 'life', name: '档案 023 · 垂钓', desc: '钓上 5 条鱼', type: 'fish', target: 5, reward: { coin: 6000 } },
      { id: 'lf4', cat: 'life', name: '档案 024 · 工房学徒', desc: '完成 3 次工房加工', type: 'crafts', target: 3, reward: { ticket: 2 } },
      { id: 'lf5', cat: 'life', name: '档案 025 · 牧场主', desc: '在寄养笼收取 5 次产物', type: 'ranch', target: 5, reward: { ascMat: 4, dust: 4 } },
      { id: 'rg1', cat: 'rogue', name: '档案 031 · 初次深潜', desc: '通关回声深潜 1 次', type: 'rogueWins', target: 1, reward: { crystal: 480 } },
      { id: 'rg2', cat: 'rogue', name: '档案 032 · 反复下潜', desc: '通关回声深潜 5 次', type: 'rogueWins', target: 5, reward: { crystal: 1200, polish: 4 } },
      { id: 'rg3', cat: 'rogue', name: '档案 033 · 卡牌收藏', desc: '单局获得 8 张卡牌', type: 'cards', target: 8, reward: { dust: 8 } },
      { id: 'ct1', cat: 'contain', name: '档案 041 · 第一次收容', desc: '收容 1 只残响体', type: 'captures', target: 1, reward: { dust: 5 } },
      { id: 'ct2', cat: 'contain', name: '档案 042 · 收容名录', desc: '收容 5 种不同残响体', type: 'species', target: 5, reward: { crystal: 640, ticket: 2 } },
      { id: 'ct3', cat: 'contain', name: '档案 043 · 记忆修复', desc: '完成 4 次记忆修复', type: 'repairs', target: 4, reward: { dust: 10 } },
      { id: 'ct4', cat: 'contain', name: '档案 044 · 完整个体', desc: '把 1 只残响体修复到 100%', type: 'trueOne', target: 1, reward: { crystal: 800 } },
      { id: 'ct5', cat: 'contain', name: '档案 045 · 五星星痕', desc: '任意残响体融合到 5 星', type: 'star', target: 5, reward: { crystal: 1200, dust: 12 } }
    ],
    sets: {
      explore: { name: '探索者档案', reward: { crystal: 800, perm: 2 } },
      battle: { name: '战斗员档案', reward: { polish: 8, ascMat: 5 } },
      life: { name: '生活科档案', reward: { ticket: 5, coin: 20000 } },
      rogue: { name: '深潜者档案', reward: { crystal: 1500, dust: 10 } },
      contain: { name: '收容科档案', reward: { crystal: 1500, dust: 20 } }
    }
  };

  // 回声带事件链：随机遭遇，选择决定结果
  var echoEvents = [
    { id: 'ee1', name: '远处的哭声', x: -6.4, z: 6.6, cd: 21600000,
      intro: '哭声从断裂的水管里渗出来，像有人把嗓子塞进了金属。',
      steps: [
        { text: '你循着声音走过去。一个孩子蹲在墙根，脸被水泡得发白，抬头看你。',
          choices: [
            { label: '蹲下来，听完他说的话', gain: { dust: 3 }, capture: 'common', next: 1, log: '回声事件：听完了无名童的话' },
            { label: '把声音放逐回水里', gain: { coin: 2400 }, next: 1, log: '回声事件：放逐了哭声' }
          ] },
        { text: '声音停了。墙根只剩下一小片没有干的水痕，像谁刚从这里被擦掉。',
          choices: [{ label: '起身离开', gain: { crystal: 160 }, end: true }] }
      ] },
    { id: 'ee2', name: '倒着走的钟', x: 6.8, z: 5.4, cd: 21600000,
      intro: '一座钟在倒着走。每退一格，附近就少一样东西。',
      steps: [
        { text: '钟面上的数字在融化。你伸手碰了一下，指尖传来一段不属于你的童年。',
          choices: [
            { label: '把指针掰停', gain: { polish: 2 }, capture: 'rare', next: 1, log: '回声事件：掰停了倒走的钟' },
            { label: '跟着钟声退回去', gain: { crystal: 320 }, next: 1, log: '回声事件：跟着钟声走了一段' }
          ] },
        { text: '钟停了。你发现自己少了一颗纽扣，但记不起它原本是什么颜色。',
          choices: [{ label: '继续赶路', gain: { dust: 2 }, end: true }] }
      ] },
    { id: 'ee3', name: '没有名字的墓碑', x: -7.2, z: -5.6, cd: 28800000,
      intro: '一排墓碑，全是空白。有人蹲在最后一排，用指甲往下刻。',
      steps: [
        { text: '他抬头：“你记得自己叫什么吗？”你张了张嘴，发现自己也不确定。',
          choices: [
            { label: '报出现在的名字', gain: { ticket: 2 }, capture: 'rare', next: 1, log: '回声事件：在空白墓碑前报出了名字' },
            { label: '沉默，替他刻完那个字', gain: { dust: 5 }, next: 1, log: '回声事件：替陌生人刻完了名字' }
          ] },
        { text: '石粉落进土里。你回头时，那排墓碑最前面多了一块，上面是你的字迹。',
          choices: [{ label: '不去看那块碑', gain: { crystal: 240 }, end: true }] }
      ] },
    { id: 'ee4', name: '溺水的合唱', x: 7.4, z: -6.2, cd: 28800000,
      intro: '水洼里有十二个人在唱歌，没有声音，只有口型。',
      steps: [
        { text: '他们同时转向你，口型整齐地变成一个词：留下。',
          choices: [
            { label: '跟着口型唱完最后一句', gain: { dust: 6 }, capture: 'epic', next: 1, log: '回声事件：和无声合唱唱完了最后一句' },
            { label: '捂住耳朵退开', gain: { coin: 3600 }, next: 1, log: '回声事件：退开了溺水的合唱' }
          ] },
        { text: '水面平静下来。你的倒影慢了半拍才抬头，然后对你笑了一下。',
          choices: [{ label: '假装没看见', gain: { crystal: 320 }, end: true }] }
      ] },
    { id: 'ee5', name: '卖影子的人', x: -2.6, z: 7.6, cd: 21600000,
      intro: '一个没有影子的人蹲在路边，面前摆着一排用线拴住的小影子。',
      steps: [
        { text: '“挑一个吧。都是别人不要的。”线头在你手里轻轻动了动。',
          choices: [
            { label: '买下最安静的那个', gain: { coin: -3000, crystal: 480 }, next: 1, log: '回声事件：买下了一个安静的小影子' },
            { label: '问他自己的影子去哪了', gain: { dust: 4 }, capture: 'common', next: 1, log: '回声事件：问了一个不该问的问题' }
          ] },
        { text: '他把空着的那根线塞进你手心：“替我牵一会儿。就一会儿。”',
          choices: [{ label: '牵到下一个路口', gain: { ticket: 1 }, end: true }] }
      ] },
    { id: 'ee6', name: '雨里的第七层', x: 2.4, z: -7.4, cd: 28800000,
      intro: '这里没有下雨，但你的肩膀是湿的。远处有人在数楼层。',
      steps: [
        { text: '数到第七层时，声音停了。你脚下的影子开始往上走，像在爬一段看不见的楼梯。',
          choices: [
            { label: '跟影子上去', gain: { polish: 2 }, capture: 'epic', next: 1, log: '回声事件：跟着影子爬上了第七层' },
            { label: '踩住影子的脚', gain: { crystal: 400 }, next: 1, log: '回声事件：踩住了往上走的影子' }
          ] },
        { text: '影子回到脚下，湿意消失了。你听见有人在你背后说：下次别跟上来。',
          choices: [{ label: '记住这句话', gain: { dust: 3 }, end: true }] }
      ] }
  ];

  // 每日补给：数量固定，按网络时间在本地 0 点刷新（不可作弊：存档带签名 + 时间回拨检测）
  var daily = { crystal: 6000, interval: 86400000, resetHour: 0 };

  // 锚定局补给站：结晶只买时间效率与便利，不卖角色/卡牌/护装成品
  var supply = {
    tonic: { cost: 30, gain: 30, dayLimit: 10 },          // 锚定醒液：每瓶回 30 锚定力，每日 10 瓶，每周不限
    perm: { cost: 1000, cap: 6 },                         // 深潜许可：肉鸽门票
    pass: { cost: 3000, days: 14, freePermDaily: 1 },     // 深潜通行令：14 天，付费后每天 0 点领 1 张免费许可
    contract: {                                           // 锚定月契：30 天，不奖励结晶
      cost: 3000, days: 30,
      daily: { tonic: 3, coin: 100000, polish: 10 }
    }
  };

  // 溺域衣装：只做视觉主题，不带任何战斗数值；男女各一张立绘
  var skins = [
    { id: 'spring', name: '春分 · 记忆萌芽', price: 5000, theme: 1, color: '#8fd8a8', accent: '#4fd1c5', desc: '枯枝抽出灰色的新芽，新芽也是灰的。', fx: '萌芽光点 · 藤蔓符文', mood: '淡青流光 / 灰绿上升光点' },
    { id: 'summer', name: '夏日祭 · 残响花火', price: 5000, theme: 2, color: '#7fd6e8', accent: '#9a8bd8', desc: '记忆燃烧成花火，花火是溺域底的冷磷火。', fx: '冷蓝磷火 · 花火脚印', mood: '暖金转冷蓝 / 磷火脉冲' },
    { id: 'eclipse', name: '蚀月祭 · 残响裹尸', price: 5000, theme: 3, color: '#d98a5a', accent: '#8b5f4a', desc: '残响体在蚀月夜挣脱收容，记忆碎片变成绷带。', fx: '暗橙鬼火 · 阴影残影', mood: '绷带遮罩 / 正弦浮动鬼火' },
    { id: 'christmas', name: '圣诞 · 沉没钟声', price: 5000, theme: 4, color: '#9fd8ef', accent: '#d8e2e8', desc: '溺域底没有雪，只有冰晶和溺死的钟声。', fx: '冰晶凝结 · 脚边冷雾', mood: '冰蓝棱面 / 缓慢旋转冰晶' },
    { id: 'newyear', name: '新年 · 无人祭奠', price: 5000, theme: 5, color: '#c46b6b', accent: '#3d2a2f', desc: '锚定局的新年不是庆祝，是又一年没人被记住。', fx: '灰烬流光 · 暗红符文', mood: '暗红脉动 / 飘落纸灰' }
  ];

  // 锚定足印：脚下的光环特效（补给站售卖 · 每个角色可单独穿戴）
  var footprints = [
    { id: 'ring',  name: '溺域锚定环', price: 8000, color: '#6fd6e8', kind: 'ring',  desc: '主推光环。锚链在脚边缓慢收束，像溺域仍在呼吸。' },
    { id: 'seal',  name: '源初印记',   price: 8000, color: '#9b6bff', kind: 'seal',  desc: '限定款。记忆最初被刻下的那道圆印。' },
    { id: 'trail', name: '残响环迹',   price: 8000, color: '#8fd0ff', kind: 'trail', desc: '基础款。走过的每一步都会留下微弱的回声点。' },
    { id: 'halo',  name: '回声归处之印', price: 8000, color: '#ffe0a0', kind: 'halo', desc: '归处不是终点，是仍有人记得你。' },
    { id: 'rift',  name: '根源裂隙环', price: 8000, color: '#7a3bd8', kind: 'rift',  desc: '暗黑款。裂隙从脚底张开，又被锚定压回去。' },
    { id: 'scar',  name: '锚定残痕',   price: 8000, color: '#ff8a5c', kind: 'scar',  desc: '脚印触发。踏过的地面会短暂浮起裂纹。' }
  ];

  // 回响背载：背上的披风/光翼（补给站售卖 · 每角色可单独穿戴与换色）
  var backs = [
    { id: 'light',     name: '残响浮缕', price: 6000, kind: 'light',     desc: '薄如雾的光缕贴着背脊展开，走动时才会显形。',
      colors: ['#6fc4d8', '#a8d8e8', '#8fa8e8', '#d8e8f0'] },
    { id: 'feather',   name: '暂存残翼', price: 6000, kind: 'feather',   desc: '羽毛早已残缺，只剩轮廓还被记忆托着。',
      colors: ['#b8b0a0', '#d8d0c0', '#8a8a96', '#6a7a8a'] },
    { id: 'energy',    name: '源初浮翼', price: 6000, kind: 'energy',    desc: '未成形的能量棱片，像一段没写完的源代码。',
      colors: ['#6a5ad8', '#3aa8c8', '#d05a9a', '#8a7ae8'] },
    { id: 'butterfly', name: '溺域薄翼', price: 6000, kind: 'butterfly', desc: '溺域里唯一还会扇动的东西，轻得不像活物。',
      colors: ['#c07ab0', '#7a8ad8', '#d8a070', '#70c0a8'] },
    { id: 'stardust',  name: '空白悬缕', price: 6000, kind: 'stardust',  desc: '数千粒光尘悬在背后，拼成一对没有实体的翼。',
      colors: ['#d8b878', '#c8c8e8', '#a8d8c8', '#d8a8a8'] }
  ];

  // 锚定载具：溺域浮筏的坐骑皮肤（含上坐骑动作与特效）
  var mounts = [
    { id: 'boat',  name: '溺域残舟', price: 8000,  pose: 'sit',   desc: '小船。船底叠着数层圆形波纹，像还没沉下去的记忆。上坐骑后改为坐姿。' },
    { id: 'swing', name: '空白悬千', price: 12000, pose: 'swing', desc: '秋千。顶上悬着透明小人，移动时身后飘落白色星光。坐在秋千木板上。' },
    { id: 'eye',   name: '断裂残骸', price: 15000, pose: 'lotus', desc: '环形残骸，中央红黑色大眼会缓慢眨眼。盘坐于环上并浮空。' }
  ];

  // 每张地图的天空三段色 + 氛围粒子（与昼夜系数叠加）
  var zoneMood = {
    surface: { top: 0x8fa39b, horizon: 0xc6d3cb, bottom: 0x4d5a55, particle: 0x9fe0c0, density: 60, motion: 'drift', label: '薄雾浮尘' },
    echo: { top: 0x8b9a86, horizon: 0xd8dcc2, bottom: 0x5a6858, particle: 0xe8d79a, density: 90, motion: 'rise', label: '残响浮尘' },
    abyss: { top: 0x123130, horizon: 0x2f6c64, bottom: 0x081817, particle: 0x5fe0cf, density: 110, motion: 'swim', label: '溺域磷光' },
    corridor: { top: 0x211a30, horizon: 0x54466a, bottom: 0x0c0912, particle: 0x8fe6ff, density: 70, motion: 'fall', label: '遗落纸灰' },
    farm: { top: 0x93a79f, horizon: 0xe0c88f, bottom: 0x6a5a3e, particle: 0xd8e2a0, density: 50, motion: 'drift', label: '田垄萤光' },
    rogue: { top: 0x0b0710, horizon: 0x2a0f18, bottom: 0x050308, particle: 0xf2656b, density: 120, motion: 'fall', label: '裂隙红光' },
    dungeon: { top: 0x10151c, horizon: 0x29313a, bottom: 0x07090d, particle: 0x4fd1c5, density: 60, motion: 'rise', label: '训练场残响' },
    cage: { top: 0x07060c, horizon: 0x14101f, bottom: 0x040308, particle: 0x9a8bd8, density: 70, motion: 'rise', label: '囚笼记忆尘' }
  };

  // 家园建造：铺满 171×171 地图边界（场景地表同步为 171），每格 1.5 单位
  var home = {
    gridSize: 114, cell: 1.5, originX: -85.5, originZ: -85.5,
    // 房子内部：每层 30×30 格（45×45 m），地下室 / 一层 / 二层，总高 15 格
    room: { w: 30, h: 30, wall: .35, wallH: 7.5, levels: 3, levelH: 7.5, height: 15 },
    // 各类家具的碰撞半宽/半深（与低模外形对应）
    hitbox: {
      fence: { hx: .62, hz: .2 }, lantern: { hx: .17, hz: .17 },
      statue: { hx: .5, hz: .5 }, planter: { hx: .68, hz: .6 }, bench: { hx: .68, hz: .32 },
      chandelier: { hx: .26, hz: .26 }, lamp: { hx: .2, hz: .2 },
      waterfall: { hx: 0, hz: 0 }, arch: { hx: .22, hz: .22 },
      house: { hx: 2.15, hz: 2.15 }, table: { hx: .62, hz: .44 },
      chair: { hx: .3, hz: .3 }, window: { hx: .46, hz: .14 }
    },
    builds: [
      { key: 'fence', name: '锈蚀栅栏', cost: { coin: 800 }, color: 0x6b7784, shape: 'fence', foot: { w: 1, d: 1 }, collide: 'full', desc: '挡不住残响体，但能挡住风。' },
      { key: 'lantern', name: '溺域灯笼', cost: { coin: 1500 }, color: 0xf6c177, shape: 'lantern', foot: { w: 1, d: 1 }, collide: 'full', light: true, desc: '灯芯泡在记忆里，光是冷的。' },
      { key: 'statue', name: '残响雕像', cost: { dust: 5 }, color: 0xb794f4, shape: 'statue', foot: { w: 1, d: 1 }, collide: 'full', desc: '刻的是谁，没人记得。' },
      { key: 'planter', name: '灰麦花坛', cost: { coin: 1200 }, color: 0x8fd8c8, shape: 'planter', foot: { w: 1, d: 1 }, collide: 'full', desc: '花坛里的麦子永远长不高。' },
      { key: 'bench', name: '无名长椅', cost: { coin: 2000 }, color: 0x8b6b52, shape: 'bench', foot: { w: 1, d: 1 }, collide: 'full', desc: '坐上去会想起一个忘了名字的人。' },
      { key: 'table', name: '旧木桌', cost: { coin: 1500 }, color: 0x9a7350, shape: 'table', foot: { w: 1, d: 1 }, collide: 'full', desc: '桌面上的划痕是同一句话写了一百遍。' },
      { key: 'chair', name: '矮背木椅', cost: { coin: 800 }, color: 0x86603f, shape: 'chair', foot: { w: 1, d: 1 }, collide: 'full', desc: '椅子比桌子矮一截，像是给谁留的。' },
      { key: 'chandelier', name: '回声吊灯', cost: { coin: 4200, dust: 4 }, color: 0xf6c177, shape: 'chandelier', foot: { w: 1, d: 1 }, collide: 'full', light: true, desc: '吊在半空，灯罩里悬着一小段没说完的话。' },
      { key: 'lamp', name: '记忆台灯', cost: { coin: 1600 }, color: 0xffd9a0, shape: 'lamp', foot: { w: 1, d: 1 }, collide: 'full', light: true, desc: '开关要按两次才亮，第二次是给走夜路的人。' },
      { key: 'window', name: '窄框长窗', cost: { coin: 2600, polish: 2 }, color: 0x9fd8ef, shape: 'window', foot: { w: 1, d: 1 }, collide: 'mount', mount: true, desc: '只能装在别的家具上。窗外永远下着同一场雨。' },
      { key: 'arch', name: '残响拱门', cost: { coin: 5400, dust: 6 }, color: 0xc9b8f0, shape: 'arch', foot: { w: 3, d: 1 }, collide: 'sides', desc: '三格宽：左右两根立柱会挡人，中间可以走过去。' },
      { key: 'waterfall', name: '静默瀑布', cost: { coin: 6800, crystal: 2 }, color: 0x7fc8e8, shape: 'waterfall', foot: { w: 1, d: 1 }, collide: 'none', fx: 'water', desc: '水一直在流，但听不见声音。没有碰撞体积。' },
      { key: 'house', name: '灰壁小屋·三层', cost: { coin: 14000, dust: 15, crystal: 3 }, color: 0x8e93a3, shape: 'house', foot: { w: 4, d: 3 }, collide: 'walls', door: true, desc: '四格宽三层小屋，除门以外全是实墙。门内每层 30×30 格，三层总高 15 格；通过楼梯切换地下室、一层与二层，每层都能独立建造。' }
    ],
    // 我的世界式方块：用黑市币购买，挖掘返还，无限 Y 轴（正负层都可放）
    blockMats: [
      { key: 'grass', name: '草方块', color: 0x6f9c5a, price: 40 },
      { key: 'dirt', name: '泥土', color: 0x8b6b4a, price: 20 },
      { key: 'stone', name: '石块', color: 0x8f96a3, price: 60 },
      { key: 'wood', name: '橡木', color: 0x9a7350, price: 80 },
      { key: 'brick', name: '灰壁砖', color: 0xa3a6b4, price: 120 },
      { key: 'glass', name: '回声玻璃', color: 0x9fd8ef, price: 100, transparent: true },
      { key: 'glow', name: '锚光石', color: 0xf6c177, price: 240, emissive: true },
      { key: 'dark', name: '缄默石', color: 0x3d4254, price: 160 }
    ]
  };

  // 残响小游戏：卡牌对对碰 + 缄默赌局飞行棋（奖励全部来自现有资源池）
  var minigames = {
    staminaCost: 10,           // 每局消耗锚定力
    dayMaxTop: 3,              // 每日最高奖励次数，之后只给保底
    card: {
      levels: [
        { pairs: 8, time: 60, min: 'coin:200' },
        { pairs: 12, time: 50, min: 'dust:2' },
        { pairs: 16, time: 45, min: 'polish:2' },
        { pairs: 20, time: 40, min: 'dust:5' },
        { pairs: 24, time: 35, min: 'dust:5' }
      ],
      speedStep: 5,            // 每剩余 5 秒 +1 dust
      speedCap: 3,
      perfect: 'wool:3',
      endlessStep: 10          // 每 10 关难度 +1
    },
    dice: {
      cells: 50,
      lapMin: 'coin:300',      // 走完一圈保底（200~500 随机取中值配置）
      lapCoin: [200, 500],
      sixStreak: 3, sixReward: 'dust:2',
      winStreak: 3, winReward: 'wool:3',
      finish: 'dust:5',
      pickup: 'perm:1',        // 拾遗格
      maxLaps: 5,              // 无限模式圈数上限
      betCost: 300, betPay: 600 // 赌局押注
    },
    // 记忆序列：四色回响按钮，每轮多一步；按轮次结算
    seq: {
      rounds: 12, startLen: 3, stepTime: 620,
      perRound: 'dust:1', base: 'coin:180',
      perfect: 'polish:1', cap: 6
    },
    // 锚点速击：30 秒内点掉浮现的锚点，连击越高倍率越高
    tap: {
      time: 30, life: 1100, maxOn: 3,
      hitCoin: 40, perfectHits: 26, perfect: 'dust:4', base: 'coin:200', cap: 5
    },
    // 斗地主：完整三人对局（54 张 / 叫抢地主 / 加倍 / 真实牌型 / 炸弹王炸）
    doudizhu: {
      stamina: 10, base: 300,
      win: { ascMat: 2, talentMat: 1, expBook: 2 },
      lose: { ascMat: 1, expBook: 1 }
    },
    // 蜘蛛纸牌：复刻 Windows 单花色 10 列 / 两副牌 / 5 次发牌 / K→A 收牌
    spider: {
      stamina: 10, tableau: 10, decks: 8, redeals: 5, win: { ascMat: 2, expBook: 3 },
      perColumn: 'talentMat:1', base: 'coin:260'
    }
  };

  // ---------- 橙光式回声续章 ----------
  // 承接原第一章「三选一」与记忆囚笼之后的主线：第二至第六章 + 终章。
  // 节点结构：{who,text,choices:[{t,rw,reply,gain,flag,next}]}
  // gain 的键：zhe/bailu/sui/shu 为角色好感，anchor/memory/hush 为三项世界数值。
  var vn = {
    stats: [
      { k: 'anchor', name: '锚定值', color: '#4fd1c5' },
      { k: 'memory', name: '记忆值', color: '#7f9cf5' },
      { k: 'hush', name: '缄默值', color: '#e5677a' }
    ],
    chars: {
      zhe: { name: '柘', role: '锚定局第七科 · 记录员', art: 'assets/char/zhe.png', color: '#c9b8f0' },
      bailu: { name: '白鹿', role: '拾遗人 · 黑市牙人', art: 'assets/char/bailu.png', color: '#f6c177' },
      sui: { name: '绥', role: '缄默会 · 唱挽歌的人', art: 'assets/char/sui.png', color: '#b794f4' },
      shu: { name: '枢', role: '锚定局 · 编号 00 之前的那一位', art: 'assets/char/boss.png', color: '#e5677a' },
      mc: { name: '锚', role: '第七执行科 · 唯一在编锚定者', art: 'assets/char/mc_f.png', color: '#8fd8f5' },
      none: { name: '旁白', role: '', art: '', color: '#8b95ab' }
    },
    chapters: [
      {
        id: 'ch2', name: '第二章 · 失败的那一次深潜', hint: '完成一次深潜通关后开启', need: 'rogue',
        nodes: [
          {
            who: 'zhe', text: '你下去四十分钟，回来的时候老了两天。仪器说你根本没动过。我把这件事写在本子上了——现在只有我记得，所以念给你听。',
            choices: [
              { t: '那你就多记一遍。明天忘了，我再讲给你听。', rw: 'zhe', reply: '……好。你说，我写。', gain: { zhe: 2, memory: 1, hush: -1 } },
              { t: '别写了。写下来的东西也会被收走。', rw: 'zhe', reply: '笔尖在纸上戳出一个洞。她看着那个洞："那我至少知道这里空过。"', gain: { hush: 2, anchor: -1 } },
              { t: '我看见下面有一座城，烧毁前和烧毁后叠在一起。', rw: 'zhe', reply: '她的笔停了。"……那是第三层。你才第一层。"', gain: { memory: 2, anchor: 1 } }
            ]
          },
          {
            who: 'bailu', text: '账房里，白鹿在算盘上拨了一颗不该存在的珠子。深潜许可从你手里过一遍，就少一点温度。你那张单子她记着——不记在脑子里，脑子不可靠，记在袖口。',
            choices: [
              { t: '你记不住脸，怎么记住我的单子？', rw: 'bailu', reply: '"我不记脸。我记手感。你递东西的时候，会用左手。"', gain: { bailu: 2, memory: 1 } },
              { t: '把单子还我，我自己拿回去。', rw: 'bailu', reply: '"拿回去？你连自己欠谁都记不住。"', gain: { anchor: 2, bailu: -1 } },
              { t: '袖口写满了怎么办？', rw: 'bailu', reply: '"换件衣服。人不能换，衣服能。"', gain: { bailu: 1, hush: 1 } }
            ]
          },
          {
            who: 'sui', text: '走廊尽头有人在唱。绥坐在台阶上，右手的裂纹里透出紫色的光。"你回来得太早。下面那段路，我唱到第三句就该你接。"',
            choices: [
              { t: '我不会唱。', rw: 'sui', reply: '"你不会，但你听得懂。上次你听懂了。"', gain: { sui: 1, memory: 1 } },
              { t: '你下去过几次？', rw: 'sui', reply: '"每唱一次忘一段。数不清了。反正要带一个人到那儿。"', gain: { sui: 2, anchor: 1 } },
              { t: '我接。唱吧。', rw: 'sui', reply: '他起了个头。你接了第二句。你不知道自己什么时候学会的。', gain: { sui: 2, hush: 2 } }
            ]
          },
          {
            who: 'shu', text: '局长办公室的门开着。里面没有人，只有一把椅子朝着门口。椅背刻着编号——那道刻痕比"00"旧得多。',
            choices: [
              { t: '走进去，坐上那把椅子。', rw: 'shu', reply: '"坐上去之前，先想清楚你要替谁记着。"', gain: { shu: 2, anchor: 2 } },
              { t: '不进去，把门带上。', rw: 'shu', reply: '"你带上门的样子，和上一个一样。"', gain: { hush: 2, shu: -1 } },
              { t: '摸了一下椅背的刻痕。', rw: 'shu', reply: '"那是我的。现在没人记得了——除了你。"', gain: { shu: 1, memory: 2 } }
            ]
          }
        ]
      },
      {
        id: 'ch3', name: '第三章 · 柘的暂存记录', hint: '第二章完成后开启', need: 'ch2',
        nodes: [
          {
            who: 'zhe', text: '她把记录本翻到最后一页，字只剩半行。"我死过一次。你可能听说了。其实我记下来了，关于你，我——"',
            choices: [
              { t: '关于我什么？说完。', rw: 'zhe', reply: '她张了张嘴。那一句又循环回开头。"……今天天气很好。"', gain: { zhe: 3, memory: 1 } },
              { t: '没关系。你写到哪，我从哪接。', rw: 'zhe', reply: '她笑了。这是她死前那天也会做的表情。', gain: { zhe: 2, anchor: 1 } },
              { t: '你不记得了，对吗。', rw: 'zhe', reply: '"我记得你问过我这句话。你问过三次。"', gain: { zhe: 1, hush: 2 } }
            ]
          },
          {
            who: 'zhe', text: '"置换律说，锚回一个人，世界上就有人忘掉关于他的一件事。我先试试——你最不想忘的是什么？"',
            choices: [
              { t: '你写字的声音。', rw: 'zhe', reply: '"那是笔尖蹭纸。我录不下来，但我再写一遍给你听。"', gain: { zhe: 2, memory: 2 } },
              { t: '我自己忘了也没关系。', rw: 'zhe', reply: '"这话我记下了。你自己会忘，所以我替你记。"', gain: { hush: 2, anchor: -1 } },
              { t: '那碗你没喝完的汤。', rw: 'zhe', reply: '"……那碗汤凉了。我以为没人注意到。"', gain: { zhe: 3, hush: -1 } }
            ]
          },
          {
            who: 'zhe', text: '"第四幕他们会让你进装置。你说不定会答应。"',
            choices: [
              { t: '我不会答应。', rw: 'zhe', reply: '"上一个也这么说过。"', gain: { anchor: 2, zhe: 1 } },
              { t: '如果答应，能让你们都留下呢？', rw: 'zhe', reply: '"那我就每天站在你后面，看着你变成一张表。"', gain: { zhe: 2, hush: 2 } },
              { t: '你别替我决定。', rw: 'zhe', reply: '"我从来没替你决定过。我只是把你说的话写下来。"', gain: { zhe: 1, memory: 1 } }
            ]
          }
        ]
      },
      {
        id: 'ch4', name: '第四章 · 白鹿的作废收容单', hint: '第三章完成后开启', need: 'ch3',
        nodes: [
          {
            who: 'bailu', text: '账房柜子底层压着一张单子。姓名栏写着"枢"，其余全是空的。"这张单子我留了六年。上面写着：已暂存，但暂存者也不在了。"',
            choices: [
              { t: '暂存者是谁？', rw: 'bailu', reply: '"我。我签的字。"', gain: { bailu: 2, memory: 2 } },
              { t: '你为什么留着？', rw: 'bailu', reply: '"我记不住他的脸。单子上有名字，我就还有个东西能攥着。"', gain: { bailu: 3, hush: 1 } },
              { t: '烧了吧。', rw: 'bailu', reply: '她把单子折起来塞回袖口。"我不烧。烧了就真的没了。"', gain: { bailu: -1, hush: 2 } }
            ]
          },
          {
            who: 'bailu', text: '"我的黑市不是黑市，是寄养所。阁楼、地窖、床底，死人继续在家。他们不用吃饭，也不会长大。"',
            choices: [
              { t: '你收钱吗？', rw: 'bailu', reply: '"收一点点。收多了就成了买卖。收一点点，家里人还能睡得着。"', gain: { bailu: 1, anchor: 1 } },
              { t: '你自己家里一个都没有。', rw: 'bailu', reply: '"我记不住脸。留着也是陌生人。"', gain: { bailu: 3, memory: 1 } },
              { t: '这样对他们公平吗？', rw: 'bailu', reply: '"公平是锚定局的词。我只管他们晚上有没有人说话。"', gain: { bailu: 1, hush: 2 } }
            ]
          },
          {
            who: 'bailu', text: '"第七轮要来了。我手上有一张单子，能让你俩都留下。代价是另一个名字从世界上消失。"',
            choices: [
              { t: '给我。名字我来填。', rw: 'bailu', reply: '她递过来。笔尖在你手上停了很久。"写吧。写完了别看我。"', gain: { bailu: 2, anchor: 2 } },
              { t: '不填。换别的办法。', rw: 'bailu', reply: '"没有别的办法。但你要试，我陪你试。"', gain: { bailu: 2, hush: -1 } },
              { t: '填我的名字。', rw: 'bailu', reply: '"……你以为我没想过吗。你填了，我也记不住你是谁。"', gain: { bailu: 3, memory: 1, hush: 1 } }
            ]
          }
        ]
      },
      {
        id: 'ch5', name: '第五章 · 绥的挽歌变调', hint: '第四章完成后开启', need: 'ch4',
        nodes: [
          {
            who: 'sui', text: '溺域第三层。第六轮静默的现场：一座城同时烧毁前和烧毁后。绥每唱一段，右手就少一块。"我唱到这里的时候，忘了我为什么要带你来。"',
            choices: [
              { t: '你说过：要带一个人到这里。', rw: 'sui', reply: '"那应该就是你。幸好我记下了这一句。"', gain: { sui: 3, memory: 2 } },
              { t: '想不起来就别想了。', rw: 'sui', reply: '"不行。我想不起来，这首歌就白唱了。"', gain: { sui: 1, hush: 2 } },
              { t: '开关是谁按的？', rw: 'sui', reply: '"我的上一个。她叫……"他停了，"她没名字。这个词第五轮丢了。"', gain: { sui: 2, anchor: 2 } }
            ]
          },
          {
            who: 'sui', text: '"缄默会是对的。轮回每转一次，世界就薄一层。我送他们走，是让他们少疼一轮。"',
            choices: [
              { t: '那你也想被送走？', rw: 'sui', reply: '"我留到最后。总得有人唱到最后一句。"', gain: { sui: 3, hush: 1 } },
              { t: '你凭什么替他们决定？', rw: 'sui', reply: '"凭我记得他们叫什么。哪怕只记得一秒。"', gain: { sui: 1, anchor: 2 } },
              { t: '我替你记。你别唱了。', rw: 'sui', reply: '他第一次没接拍子。"那我唱给你一个人听。"', gain: { sui: 3, memory: 2, hush: -1 } }
            ]
          },
          {
            who: 'sui', text: '"到现场了。你把名字说出来，我就知道我为了谁忘掉这些。"',
            choices: [
              { t: '说出自己的名字。', rw: 'sui', reply: '"……好。我记住了。写进你的档案，别写我的。"', gain: { sui: 2, memory: 1 } },
              { t: '说出他"上一个"的名字。', rw: 'sui', reply: '他愣了一下。"她没有名字。可你念出来的时候，我好像听见了。"', gain: { sui: 3, anchor: 1 } },
              { t: '什么都不说。', rw: 'sui', reply: '"那我就当作是你。反正我也不知道自己为什么要问。"', gain: { sui: 1, hush: 2 } }
            ]
          }
        ]
      },
      {
        id: 'ch6', name: '第六章 · 枢的空栏档案', hint: '第五章完成后开启', need: 'ch5',
        nodes: [
          {
            who: 'shu', text: '无面的人坐在椅子对面。桌上摊着你的档案：编号 00，内容空白。"这份是我写的。空白也是我写的。"',
            choices: [
              { t: '为什么不填？', rw: 'shu', reply: '"填了你就成了我。空着，你还能自己写。"', gain: { shu: 2, memory: 2 } },
              { t: '你养大我，就为了这个？', rw: 'shu', reply: '"是。也是因为我想有个人记得我。这两件事都是真的。"', gain: { shu: 1, anchor: 2 } },
              { t: '你救过的人，比我见过的多。', rw: 'shu', reply: '"你终于会说人话了。那你也回答我：你凭什么？"', gain: { shu: 3, hush: 1 } }
            ]
          },
          {
            who: 'shu', text: '"第七轮开始时装置要换核心。你可以接，世界再撑一轮；可以不接，所有残响体七天内消散。"',
            choices: [
              { t: '我接。', rw: 'shu', reply: '"好。那我坐这边。看着你。"', gain: { shu: 2, anchor: 3 } },
              { t: '我不接。', rw: 'shu', reply: '"那七天之后，我也没了。我一直想看看那天。"', gain: { hush: 3, shu: -1 } },
              { t: '还有第三条路吗？', rw: 'shu', reply: '"有。但没人走过。你得同时记得所有人，还要装作什么都没发生。"', gain: { shu: 1, memory: 3 } }
            ]
          },
          {
            who: 'shu', text: '"我救过的人比你见过的多。你凭什么觉得你比我更配被记住？"',
            choices: [
              { t: '我不配。但我记得他们。', rw: 'shu', reply: '"……这句话，上一个也说过。原来是真的。"', gain: { shu: 2, memory: 2 } },
              { t: '凭我现在还站在这儿。', rw: 'shu', reply: '"站着的未必留下。她站了六轮。"', gain: { shu: 1, anchor: 2 } },
              { t: '我们不比这个。', rw: 'shu', reply: '他第一次摘下自己的面具——下面什么都没有。"那比什么？"', gain: { shu: 3, hush: -1 } }
            ]
          }
        ]
      },
      {
        id: 'ch7', name: '第七章 · 溺域裂隙回响', hint: '第六章完成后开启', need: 'ch6',
        nodes: [
          {
            who: 'none', text: '第七次深潜结束的第二天，三楼会议室的玻璃上浮出一层水痕。没有人碰过它。收容科说墙后有人在回话——可那间屋子从轮值表第一天起就是空的。柘把这件事写进本子，标题只有四个字：裂隙在长。',
            choices: [
              { t: '摸那层水痕，看它写了什么。', rw: 'zhe', reply: '指尖凉得像井水。玻璃内侧浮出一行字：你终于来了。柘抄下来，笔迹比平时重。', gain: { zhe: 2, memory: 2, hush: 1 } },
              { t: '让收容科把会议室封起来。', rw: 'zhe', reply: '封条贴上去的当晚，字换了一行：封得住门，封不住回话。', gain: { anchor: 3, zhe: -1 } },
              { t: '问它想要什么。', rw: 'sui', reply: '走廊尽头传来半句歌。绥说：“它在学我们说话。学会了就该讨价还价了。”', gain: { sui: 2, hush: 2 } }
            ]
          },
          {
            who: 'zhe', text: '她把本周第十四份「自动出现」的记录摊在你面前。每一份的开头都一样：柘的记录，第七科。中间空缺，结尾只有一句——请不要把我写回去。她说这不是她写的，可笔迹是她的。',
            choices: [
              { t: '那就别写回去。让它自己说完。', rw: 'zhe', reply: '她把笔放下，第一次没有记录。“那我算什么？”', gain: { zhe: 3, memory: 2 } },
              { t: '烧掉这些记录。', rw: 'zhe', reply: '火烧到一半灭了。纸角留着一句：你烧的是我，不是它。', gain: { hush: 3, zhe: -1 } },
              { t: '把空白处填成你记得的事。', rw: 'zhe', reply: '她看着你写完，轻声说：“这是第一次有人往空白处放东西，而不是拿走。”', gain: { zhe: 2, anchor: 2, memory: 1 } }
            ]
          },
          {
            who: 'bailu', text: '黑市阁楼的门自己开了。寄养在那儿的残响体一个挨一个走下楼梯，不吵不闹，只问同一句话：我家里人呢。白鹿站在楼梯口，袖口上的字被汗洇开。',
            choices: [
              { t: '告诉他们：这里就是家。', rw: 'bailu', reply: '她愣了一下，然后把阁楼的灯打开了。“……那今晚都别睡，怕他们又忘了门在哪。”', gain: { bailu: 3, memory: 1 } },
              { t: '把他们赶回笼子里。', rw: 'bailu', reply: '她没动手，只是把账本合上。那些人自己回去了，但谁都没再看她一眼。', gain: { anchor: 2, bailu: -2 } },
              { t: '一个个问他们的名字。', rw: 'bailu', reply: '问到第十三个时她说：“别问了。你记得住，我就记得住；你记不住，我就白问了。”', gain: { bailu: 2, hush: 2, memory: 1 } }
            ]
          },
          {
            who: 'sui', text: '裂隙里有人在唱他的调子，一字不差。绥把右手插进袖子里：“那是我的歌。可我从来没教过别人。”他抬头看你，“除非——我教过的是另一个我。”',
            choices: [
              { t: '跟着一起唱，把它引出来。', rw: 'sui', reply: '两个声音叠在一起，玻璃上的水痕退了半寸。他说：“你唱得比我从前好。”', gain: { sui: 3, memory: 2 } },
              { t: '堵住耳朵，别听。', rw: 'sui', reply: '歌声停了。他在沉默里说：“它不唱了，但它学会了等。”', gain: { hush: 3 } },
              { t: '问它叫什么。', rw: 'sui', reply: '回话的是绥自己的声音：“我叫绥。”他脸色变了——那是他忘掉的名字。', gain: { sui: 2, anchor: 2 } }
            ]
          }
        ]
      },
      {
        id: 'ch8', name: '第八章 · 缄默赌局残局', hint: '第七章完成后开启', need: 'ch7',
        nodes: [
          {
            who: 'bailu', text: '缄默赌局的残局摆在账房后门。桌上押的不是钱，是“谁记得谁”。一枚残响碎片换一个名字，赢家把名字收进袖口，输家连自己输过什么都不知道。白鹿说：“这桌子比深潜深。”',
            choices: [
              { t: '坐下来，押一枚自己的记忆。', rw: 'bailu', reply: '她替你翻开筹码盒：“你想清楚。输了，连我都不知道你输的是哪一段。”', gain: { bailu: 2, memory: 2, hush: 1 } },
              { t: '掀桌子。', rw: 'bailu', reply: '筹码滚了一地，每一枚都在小声报名字。她蹲下去捡，捡到自己那枚时停住了。', gain: { anchor: 2, bailu: 1 } },
              { t: '只看，不下注。', rw: 'bailu', reply: '“看得最久的人，”她说，“往往是最后被押上去的那个。”', gain: { hush: 2, memory: 1 } }
            ]
          },
          {
            who: 'zhe', text: '柘被叫来做赌局记录。规矩很怪：记录员只能写赢家，输家在纸上不存在。她写到第七行，笔停了——那一行赢家栏里，写着你的名字，而你从没上过桌。',
            choices: [
              { t: '把那一行划掉。', rw: 'zhe', reply: '“划不掉的。”她把纸翻过来，“背面还有一份。有人提前替你写好了赢。”', gain: { zhe: 2, anchor: 1 } },
              { t: '让柘把输家也写下来。', rw: 'zhe', reply: '她写了第一个名字，纸上立刻空了一块。“原来这才是他们要我记的——空。”', gain: { zhe: 3, memory: 2 } },
              { t: '问是谁替我写的。', rw: 'zhe', reply: '她指了指桌角。那儿放着枢的旧钢笔，笔尖是干的。', gain: { shu: 2, zhe: 1 } }
            ]
          },
          {
            who: 'bailu', text: '白鹿在账本夹层里翻出一笔旧账：某年某月，第七科卖出过一枚“编号 00 的记忆拓印”，买家签名一栏，是她自己的名字。可她记不住自己签过。',
            choices: [
              { t: '告诉她：签名是真的。', rw: 'bailu', reply: '她把袖口撸起来，那行字下面果然有她自己的笔迹。“那我至少买回来过。”', gain: { bailu: 3, memory: 1 } },
              { t: '撕掉那一页。', rw: 'bailu', reply: '撕口很齐。“你撕得太熟练了，”她说，“像是撕过很多次。”', gain: { hush: 3, bailu: -1 } },
              { t: '拿这页去质问高层。', rw: 'bailu', reply: '“高层不会否认，”她把账本合上，“他们会说那是你签的。”', gain: { anchor: 3, bailu: 1 } }
            ]
          },
          {
            who: 'none', text: '赌局散了，筹码却还在增殖。每一枚碎片里都封着一句没说完的话。柘说这叫“残局”：没人赢，也没人能离桌，因为桌上放着你欠所有人的那一句。',
            choices: [
              { t: '把欠的话一句句说完。', rw: 'zhe', reply: '说到最后一句时，桌面空了。柘在记录本上写：今日无输家。', gain: { zhe: 2, memory: 3, hush: -1 } },
              { t: '把碎片全部收容。', rw: 'shu', reply: '枢不知道什么时候站在门边：“收容不是结束。你只是把账暂时压住了。”', gain: { shu: 2, anchor: 2 } },
              { t: '谁也不欠，转身走。', rw: 'bailu', reply: '身后的筹码一起轻声念你的名字。白鹿没拦你，只说：“它们比你记性好。”', gain: { hush: 3 } }
            ]
          }
        ]
      },
      {
        id: 'ch9', name: '第九章 · 记忆毛与拓印之殇', hint: '第八章完成后开启', need: 'ch8',
        nodes: [
          {
            who: 'zhe', text: '回收上来的记忆毛开始长出别人的记忆。有一根里住着柘小时候的雨天，可她记得自己是在冬天出生的。她把那根毛放在玻璃片上：“它在给我补一个我没过过的童年。”',
            choices: [
              { t: '帮她分出哪段是真的。', rw: 'zhe', reply: '你挑出那根雨天的毛。她看了很久：“谢谢。你连我都没告诉过的事也记得。”', gain: { zhe: 3, memory: 2 } },
              { t: '假的也留着，说不定有用。', rw: 'zhe', reply: '“留着它，”她轻声说，“就等于承认有人可以替我活一遍。”', gain: { zhe: 1, hush: 2 } },
              { t: '全部烧毁。', rw: 'zhe', reply: '烧到那根雨天时她伸手拦住：“……这个我留。就算是假的，我也想有过。”', gain: { anchor: 2, zhe: -1, memory: 1 } }
            ]
          },
          {
            who: 'none', text: '一张记忆拓印里，你正对着镜头笑。那笑容很松，像是不知道接下来会发生什么。档案写着拍摄日期：你入职前三年。可那三年你还没出生在这座城里。',
            choices: [
              { t: '把拓印贴身带着。', rw: 'shu', reply: '枢看了一眼：“那是溺域伪造的。但它笑得很像你——这才难办。”', gain: { shu: 2, memory: 2 } },
              { t: '当场销毁。', rw: 'shu', reply: '灰烬在桌上拼出一行字：你确定那不是你？', gain: { anchor: 3, hush: 1 } },
              { t: '拿去问柘。', rw: 'zhe', reply: '她翻遍记录：“没有这一天。可我写过的每件事里，你都在笑。”', gain: { zhe: 2, memory: 1 } }
            ]
          },
          {
            who: 'bailu', text: '白鹿从袖口摸出一张边角发脆的拓印，画面是你十一岁，站在一家已经拆掉的面馆门口。“这张是从溺域回收的。”她说，“可我记得你十一岁那天，是我带你去的。”',
            choices: [
              { t: '相信自己的记忆，不信拓印。', rw: 'bailu', reply: '她把拓印翻过来，背面写着她的字：那天我也在。她也记不住自己的脸。', gain: { bailu: 2, memory: 2 } },
              { t: '相信拓印。我的记忆不可靠。', rw: 'bailu', reply: '“你这句话，”她收起拓印，“我记在袖口了。以后你说什么我都先问一遍。”', gain: { bailu: 1, hush: 3 } },
              { t: '去那家面馆遗址看一眼。', rw: 'bailu', reply: '废墟里只剩一根筷子。白鹿说：“你那天把筷子折了。为什么折，你忘了，我也忘了。”', gain: { bailu: 3, anchor: 1 } }
            ]
          },
          {
            who: 'sui', text: '同一段挽歌出现了三个版本。第一个版本里你活着，第二个版本里你不在，第三个版本没有你也没有歌。绥说，伪造的比原唱更动听，因为它知道听的人想要哪个结局。',
            choices: [
              { t: '让绥唱原版。', rw: 'sui', reply: '原版走音了。他说：“这才是真的。假的不会走音。”', gain: { sui: 3, memory: 2 } },
              { t: '三个版本都听完。', rw: 'sui', reply: '听到第三个时你发现自己哭了。你不知道是为哪一个。', gain: { sui: 1, hush: 2 } },
              { t: '把伪造的版本封存为证据。', rw: 'sui', reply: '“证据？”他笑了，“溺域最会做的事，就是让你拿着它去告自己。”', gain: { anchor: 2, sui: 1 } }
            ]
          }
        ]
      },
      {
        id: 'ch10', name: '第十章 · 收容室集体异变', hint: '第九章完成后开启', need: 'ch9',
        nodes: [
          {
            who: 'none', text: '凌晨两点，整层收容室的屏障同时松动。不是被撞开的——是从里面被“想”开的。所有笼门朝同一方向敞开，像有人挨个问过它们：要不要出来。被关押的残响体全部站了起来。',
            choices: [
              { t: '先去堵住最深那间。', rw: 'shu', reply: '枢已经站在那儿：“最深的不是最危险的。最危险的是最像人的。”', gain: { shu: 2, anchor: 2 } },
              { t: '把所有人放回笼里。', rw: 'zhe', reply: '柘没动：“你放不回去。他们已经记起自己有脚了。”', gain: { anchor: 3, hush: 2 } },
              { t: '让开，看他们要去哪。', rw: 'bailu', reply: '他们整齐地走向楼梯口。白鹿低声说：“他们不是逃，是回家。”', gain: { bailu: 2, memory: 2 } }
            ]
          },
          {
            who: 'zhe', text: '最深那间笼子里站着另一个柘。她戴着同样的眼镜，手里却没有笔。“我是不必写下来的那个她，”她说，“她把疼的都给了我。”柘站在笼外，一句话也说不出来。',
            choices: [
              { t: '让柘进去，和另一个自己谈。', rw: 'zhe', reply: '两个人在笼里坐了一夜。天亮时只有一个走出来——她手里多了一支笔。', gain: { zhe: 3, memory: 2 } },
              { t: '隔开她们，先保柘。', rw: 'zhe', reply: '另一个柘没有反抗，只说：“你保住的那一半，也不会写字了。”', gain: { zhe: 1, anchor: 2 } },
              { t: '问另一个柘：你记得我吗？', rw: 'zhe', reply: '“记得。”她说，“她每写一次你，我就疼一次。”', gain: { zhe: 2, hush: 2 } }
            ]
          },
          {
            who: 'bailu', text: '寄养所的“家人们”堵住了楼梯口，问的还是那句话：我家里人呢。白鹿站在他们中间，袖口上的名字被挤得看不清。她说：“今晚我不记脸了，我记声音。”',
            choices: [
              { t: '挨个把他们领回房间。', rw: 'bailu', reply: '你领到最后一个时，发现那是白鹿自己的房门。她说：“我一直也住在那儿。”', gain: { bailu: 3, memory: 1 } },
              { t: '告诉他们这里不是家。', rw: 'bailu', reply: '他们一起安静下来。白鹿第一次凶你：“你说了实话，可他们只剩这一句可听。”', gain: { bailu: -2, hush: 2 } },
              { t: '让白鹿对他们说自己的名字。', rw: 'bailu', reply: '她说了七遍。第七遍时有人接话：“白鹿，我在。”她没回头，怕被看见在哭。', gain: { bailu: 3, anchor: 1 } }
            ]
          },
          {
            who: 'sui', text: '躁动的人群里，绥认出一个残响体——那是他的“上一个”。她还在唱那首歌，只是唱到第三句就停，像在等谁接。绥的手停在半空：“我把她送走了。她还记得要等我。”',
            choices: [
              { t: '让绥把歌接完。', rw: 'sui', reply: '两个声音合起来，整层楼的躁动停了三秒。三秒之后，她忘掉了他。', gain: { sui: 3, memory: 2 } },
              { t: '阻止他，别再忘。', rw: 'sui', reply: '他把手放下：“那她就白等了。你觉得哪种更疼？”', gain: { sui: 1, anchor: 2 } },
              { t: '替绥唱最后一句。', rw: 'sui', reply: '你唱错了一个音。她笑了——那是她记得的唯一一个你。', gain: { sui: 2, hush: 1, memory: 1 } }
            ]
          }
        ]
      },
      {
        id: 'ch11', name: '第十一章 · 锚定与暂存的抉择', hint: '第十章完成后开启', need: 'ch10',
        nodes: [
          {
            who: 'zhe', text: '第七科的会议室里，三份方案摊在桌上。柘在第一行画了线：锚定——把记忆永久封存，谁也不会再疼，谁也不会再回来。她说：“疼是会传染的。封住它，至少下一代不用学怎么系鞋带。”',
            choices: [
              { t: '封存。不能再有人疼了。', rw: 'zhe', reply: '她把笔递给你：“签字吧。写你名字，不写他们的。”', gain: { zhe: 2, anchor: 3 } },
              { t: '你凭什么替下一代决定？', rw: 'zhe', reply: '“凭我记得上一代怎么疼的。”她第一次没有让步。', gain: { zhe: 1, memory: 2 } },
              { t: '先听完另外两份。', rw: 'bailu', reply: '她合上本子：“好。但你听完就会知道，另外两份更疼。”', gain: { memory: 2 } }
            ]
          },
          {
            who: 'bailu', text: '白鹿把第二份推过来：暂存——保住残响体复苏的希望，让他们继续住在阁楼、地窖和床底。代价是溺域可能顺着这些缝隙造出更多“假的”。她说：“我分不出真假。但我知道谁晚上会说话。”',
            choices: [
              { t: '暂存。留着希望。', rw: 'bailu', reply: '她把袖口翻给你看：“上面记着十九个名字。你今天替我记第二十个。”', gain: { bailu: 3, memory: 2 } },
              { t: '假的怎么处理？', rw: 'bailu', reply: '“假的也住在家里。”她说，“你分得出，就告诉我；分不出，就先别拆穿。”', gain: { bailu: 1, hush: 2 } },
              { t: '先听完第三份。', rw: 'sui', reply: '她把纸推过去，没说话。', gain: { memory: 1 } }
            ]
          },
          {
            who: 'sui', text: '绥没有带文件，只带了一支旧录音笔。第三份是缄默——把所有人送走，包括他自己。“轮回每转一次，世界就薄一层。”他按下播放键，里面是空的，“听到没有？最后一轮，连歌都没了。所以我更愿意现在就唱完。”',
            choices: [
              { t: '我站柘这边：锚定。', rw: 'zhe', reply: '柘抬起头：“你想清楚了。签了字，她就不能再写字了。”', gain: { zhe: 2, anchor: 3 }, next: 3 },
              { t: '我站白鹿这边：暂存。', rw: 'bailu', reply: '白鹿把第二份折好塞进你口袋：“那你得替我记着，哪天我忘了为什么留他们。”', gain: { bailu: 2, memory: 3 }, next: 4 },
              { t: '我站绥这边：缄默。', rw: 'sui', reply: '绥把录音笔给你：“那你来唱最后一句。我不唱了。”', gain: { sui: 2, hush: 3 }, next: 5 }
            ]
          },
          {
            who: 'zhe', text: '你签了锚定。柘在旁边写记录，写到“执行人”那一栏时停住——她写的是你，却怎么也写不稳。“我以后不能再替你记了，”她说，“你得自己记得你签过。”',
            choices: [
              { t: '我会记得。', rw: 'zhe', reply: '她把本子合上：“这句话我会写进去。就算你忘了，本子也在。”', gain: { zhe: 2, anchor: 1 }, next: 6 },
              { t: '我签的是我自己，不是他们。', rw: 'zhe', reply: '“字是我替你写的，”她说，“但按手印的是你。”', gain: { zhe: 1, hush: 2 }, next: 6 },
              { t: '把执行人改成柘。', rw: 'zhe', reply: '她把笔握得很紧：“……那你就得替我记着，我是自愿的。”', gain: { zhe: 3, memory: 2 }, next: 6 }
            ]
          },
          {
            who: 'bailu', text: '你选了暂存。白鹿带你上阁楼，十九个名字整整齐齐排在袖口上。她说：“你今天站过来，以后他们忘了自己是谁，我就说是你留的。”',
            choices: [
              { t: '那就都算我的。', rw: 'bailu', reply: '她笑了：“你比我更像拾遗人。拾遗人就是替别人扛着名字的人。”', gain: { bailu: 3, memory: 1 }, next: 6 },
              { t: '别把名字给我，我怕忘。', rw: 'bailu', reply: '“怕忘也得扛。”她把袖口的一段线拆下来，系在你手腕上。', gain: { bailu: 2, hush: 1 }, next: 6 },
              { t: '先去找那个假的。', rw: 'bailu', reply: '阁楼尽头有个人背对着你，穿着白鹿的衣服，袖口也是空的。', gain: { bailu: 1, anchor: 2, memory: 1 }, next: 6 }
            ]
          },
          {
            who: 'sui', text: '你选了缄默。绥把录音笔收起来，第一次没有再唱。“你不用替我记，”他说，“你只要记得我唱过就够了。剩下的我带走。”',
            choices: [
              { t: '我记得你唱过。', rw: 'sui', reply: '他点头：“那这一轮就不算白过。”', gain: { sui: 3, memory: 2 }, next: 6 },
              { t: '我不要你带走。', rw: 'sui', reply: '“那你想怎样？”他看着你，“把我再写回那张单子上？”', gain: { sui: 1, anchor: 2 }, next: 6 },
              { t: '最后一句，我替你唱。', rw: 'sui', reply: '你开口的时候，整座楼都安静了。他没听完就忘了自己为什么站在这儿。', gain: { sui: 2, hush: 3 }, next: 6 }
            ]
          }
        ]
      },
      {
        id: 'ch12', name: '第十二章 · 深潜五层·根源之底', hint: '第十一章完成后开启', need: 'ch11',
        nodes: [
          {
            who: 'none', text: '五层。从来没有人回来过的那一层。你们四个一起往下：柘带着记录本，白鹿带着袖口，绥带着那支空白录音笔，枢走最后——他说他得看着所有人的后背。底下没有怪物，只有一台仍在运转的机器，和一本没合上的档案。',
            choices: [
              { t: '先看档案。', rw: 'zhe', reply: '第一页写着：残响诞生于一次没人承认的遗忘。柘念出声，机器转快了一点。', gain: { zhe: 2, memory: 3 } },
              { t: '先关机器。', rw: 'shu', reply: '枢按住开关：“关不掉的。它不是开关，是有人一直没松手。”', gain: { shu: 2, anchor: 2 } },
              { t: '先问枢：你早来过吧。', rw: 'shu', reply: '“来过六次。”他说，“前五次我都没敢往下看。”', gain: { shu: 3, hush: 1 } }
            ]
          },
          {
            who: 'shu', text: '枢翻到档案最后一页，上面是六种笔迹，每一轮一个名字，最后一个名字被涂掉了。“残响不是死人变的，”他说，“是活人不肯承认自己忘了，于是把忘了的那部分塞进别人身上。塞得多了，就有人满出来了。”',
            choices: [
              { t: '那我就是那个满出来的人？', rw: 'shu', reply: '“编号 00 本来就是空的。”他把档案推给你，“空的意思是——谁都可以填。”', gain: { shu: 2, memory: 2 } },
              { t: '把所有名字念出来。', rw: 'zhe', reply: '你念一个，机器就慢一格。念到第六个时，柘的记录本自己翻开了。', gain: { zhe: 2, memory: 2, anchor: 1 } },
              { t: '合上档案，不看。', rw: 'shu', reply: '“合上它就是第七轮。”枢说，“你确定？”', gain: { hush: 3 } }
            ]
          },
          {
            who: 'zhe', text: '另一个柘站在机器旁边，手里拿着那半页永远写不完的记录。“关于你，我——”她念到这儿就停住，“后半句在她那儿。我们分开的时候，谁都没拿全。”两个柘同时看向你。',
            choices: [
              { t: '让她们合回去。', rw: 'zhe', reply: '字迹在纸上接上了。柘读完那句：“关于你，我不想再忘一次。”', gain: { zhe: 3, memory: 2 } },
              { t: '让两个她都留下。', rw: 'zhe', reply: '“那记录本要写两份。”她说，“我写你，她写疼。”', gain: { zhe: 2, hush: 2 } },
              { t: '把后半句改成你自己的话。', rw: 'zhe', reply: '你说：关于我，我记得你们。两个柘一起安静了。', gain: { zhe: 2, anchor: 2, memory: 1 } }
            ]
          },
          {
            who: 'sui', text: '绥终于听清了那首歌的最后一句——它不是挽歌，是倒数。第六轮静默时，他的“上一个”按下开关，不是为了毁掉城市，是为了给这座城留七年的缓冲。她唱到最后一句时，忘了自己为什么这么做。',
            choices: [
              { t: '替她把最后一句唱完。', rw: 'sui', reply: '声音落下，机器停了一格。绥说：“她等这句等了六轮。”', gain: { sui: 3, memory: 2 } },
              { t: '告诉绥：她没做错。', rw: 'sui', reply: '他摇头：“她知道自己没做错。她忘的是自己叫过我的名字。”', gain: { sui: 2, hush: 1 } },
              { t: '把倒数改成别的歌。', rw: 'sui', reply: '机器不受影响。绥说：“改不了的。能改的是谁站在开关旁边。”', gain: { sui: 1, anchor: 2 } }
            ]
          },
          {
            who: 'bailu', text: '白鹿从袖口最里层抽出那张作废单。在五层的水光下，背面终于显出字：签署人，枢。被暂存的人，也是枢。日期是第七轮开始前六年——她把单子留了六年，却一直没看清背面。',
            choices: [
              { t: '把单子还给枢。', rw: 'shu', reply: '他接过去，看都没看：“我知道背面写了什么。我只是想有个人替我看见。”', gain: { shu: 3, bailu: 1 } },
              { t: '先给白鹿看清楚。', rw: 'bailu', reply: '她盯着那行字看了很久：“所以我留了六年的，是一张我自己签过又忘掉的单子。”', gain: { bailu: 3, memory: 2 } },
              { t: '撕掉作废单。', rw: 'bailu', reply: '纸碎成两半，两半上都有枢的名字。她说：“你撕不掉的。他就在你手里。”', gain: { hush: 2, anchor: 1 } }
            ]
          },
          {
            who: 'mc', text: '机器停下来的时候，档案自己翻到新的一页。上面只有一句话：第七轮的锚定者，自愿。你抬手，掌心有一道旧痕——不是伤，是有人很早以前握过你的手，怕你走丢。',
            choices: [
              { t: '按下手印，自愿。', rw: 'shu', reply: '枢站到你身后：“第六次我替你按过。这次你自己来。”', gain: { shu: 2, anchor: 3 } },
              { t: '不按。把掌心给人看。', rw: 'zhe', reply: '柘把那道痕描进本子：“这是你唯一没被伪造过的东西。”', gain: { zhe: 2, memory: 3 } },
              { t: '问枢：我到底是谁？', rw: 'shu', reply: '“你是那个愿意替所有人记着的人。”他说，“包括替我。”', gain: { shu: 3, hush: 1 } }
            ]
          }
        ]
      },
      {
        id: 'ch13', name: '第十三章 · 回声的审判', hint: '第十二章完成后开启', need: 'ch12',
        nodes: [
          {
            who: 'none', text: '审判设在锚定局中庭。三方到齐：高层坐在高处，溺域意识借着裂隙里的水说话，残响体站在你身后。高层说你私自篡改记忆；溺域说你欠它一个名字；你身后的人什么都没说，只是等你回头。',
            choices: [
              { t: '先回应高层。', rw: 'zhe', reply: '柘把记录本举起来：“记录员在此。他有罪，但罪名叫替人记着。”', gain: { zhe: 2, anchor: 2 } },
              { t: '先回应溺域。', rw: 'sui', reply: '水声里传出绥的调子：“它问你要名字，是因为它没有。”', gain: { sui: 2, hush: 2 } },
              { t: '先回头看身后的人。', rw: 'bailu', reply: '白鹿也在看你：“你终于看他们了。那就别再转回去。”', gain: { bailu: 2, memory: 2 } }
            ]
          },
          {
            who: 'zhe', text: '柘开始宣读你的全部选择。她一条一条念：你替谁记着，你让谁安静下去，你在哪张单子上签了名，你又把哪一段记忆留给了自己。念到最后一条时她停住——“这一条，是你替所有人填了空白。”',
            choices: [
              { t: '认。这些都是我做的。', rw: 'zhe', reply: '她把笔放下：“记录完毕。被告不申辩。”', gain: { zhe: 2, anchor: 2 } },
              { t: '要求把她的名字也写上。', rw: 'zhe', reply: '“写我干什么？”她笑了一下，“我只是写字的。”', gain: { zhe: 3, memory: 1 } },
              { t: '请她念得更慢一点。', rw: 'zhe', reply: '她从头念起，这一次每个字都咬得很清楚。你听见了很多自己忘掉的事。', gain: { zhe: 1, memory: 3 } }
            ]
          },
          {
            who: 'bailu', text: '白鹿把账本摊开，对着高层念出每一笔残响碎片的去向。最后一页写着第七科自己的名字。高层说账本可以作废，白鹿说：“可以。那我也作废。”她把袖口上的十九个名字一条条念出来。',
            choices: [
              { t: '替她念完剩下的名字。', rw: 'bailu', reply: '你念到最后一个时，中庭的水声停了。她说：“原来还有人听得完。”', gain: { bailu: 3, memory: 2 } },
              { t: '抢过账本，当众毁掉。', rw: 'bailu', reply: '纸灰飘上去，高层笑了。白鹿低声说：“你毁的是唯一能证明他们的东西。”', gain: { hush: 3, bailu: -1 } },
              { t: '把账本交给柘做记录。', rw: 'zhe', reply: '柘接过去：“这份我不写赢家。这次所有名字都写。”', gain: { zhe: 2, bailu: 2, anchor: 1 } }
            ]
          },
          {
            who: 'sui', text: '裂隙里的水开始唱绥的歌，可唱的是伪造的第三个版本——那个没有你的版本。绥站在水前，右手已经透明。“它在替我选一个没有你的结局。”他说，“它以为这样我就不疼了。”',
            choices: [
              { t: '唱原版，把假的压下去。', rw: 'sui', reply: '两个声音在中庭撞在一起。你的声音先哑了，他的还在。', gain: { sui: 3, memory: 2 } },
              { t: '让水唱完。', rw: 'sui', reply: '唱完了，中庭安静得没有一点回音。绥说：“这就是缄默的样子。你确定要吗？”', gain: { hush: 3 } },
              { t: '说出那个“上一个”的名字。', rw: 'sui', reply: '水声乱了一拍。绥愣住：“你从哪里知道的？……她叫过我。”', gain: { sui: 2, anchor: 2, memory: 1 } }
            ]
          },
          {
            who: 'none', text: '三方都问完了。剩下最后一个问题，不问高层，不问溺域，也不问你身后的人——问的是这本档案本身：这个世界，还要不要记得。柘、白鹿、绥同时看向你。枢没有看，他一直看着你手心那道旧痕。',
            choices: [
              { t: '要记得。全部都记。', rw: 'zhe', reply: '档案翻到最后一页，空白开始长出字。柘说：“够写很久了。”', gain: { zhe: 1, memory: 3, hush: -1 } },
              { t: '不要了。让它安静。', rw: 'sui', reply: '字在纸上淡下去。绥没有拦，只是把录音笔放进了口袋。', gain: { hush: 3, memory: -1 } },
              { t: '让它自己选。', rw: 'shu', reply: '枢终于抬头：“那是第七轮第一次，有人不替它做决定。”', gain: { shu: 2, anchor: 1, memory: 1 } }
            ]
          }
        ]
      },
      {
        id: 'ch14', name: '第十四章 · 残响终焉（半终章）', hint: '第十三章完成后开启', need: 'ch13',
        nodes: [
          {
            who: 'none', text: '大战没有想象中响。裂隙收拢成一道很细的线，一部分残响体在早晨之前散了，一部分留了下来，被安放进新的档案。高层散会，溺域不说话了，中庭地上留着一圈水痕，像谁来过又走了。',
            choices: [
              { t: '把散掉的名字一个个念完。', rw: 'zhe', reply: '念到最后，柘说：“只剩一个没念。那是枢的。”', gain: { zhe: 2, memory: 3 } },
              { t: '去把水痕擦掉。', rw: 'sui', reply: '擦到一半，绥说：“别擦了。总得留个地方让他们回来。”', gain: { sui: 2, hush: 1 } },
              { t: '什么也不做，坐到天亮。', rw: 'shu', reply: '枢在你旁边坐下：“你终于学会不替所有人忙了。”', gain: { hush: 2, shu: 1 } }
            ]
          },
          {
            who: 'zhe', text: '柘的记录本还在，但字只剩她自己能认。她说这不是坏事：“从前谁都能改，现在只有我改不了——我写什么就是什么。”她把最后一页留给你，上面写着：关于你，我记得。',
            choices: [
              { t: '在本子上补一句：我也记得。', rw: 'zhe', reply: '她看了很久，把本子收进怀里：“这句我不归档。归我自己。”', gain: { zhe: 3, memory: 2 } },
              { t: '让她把本子交出去存档。', rw: 'zhe', reply: '“交出去就没了。”她说，“你想清楚。”', gain: { anchor: 2, zhe: -1 } },
              { t: '把笔留给另一个柘。', rw: 'zhe', reply: '她愣住：“你还记得她。……那就让她也写一句。”', gain: { zhe: 2, hush: 1, memory: 1 } }
            ]
          },
          {
            who: 'bailu', text: '白鹿换了一件袖口更长的衣服。那张作废单没有再出现，账房柜子底层只剩一枚旧棋子。她说：“我把名字都记在袖子内侧了。别人看不见，我也懒得找。”',
            choices: [
              { t: '帮你翻袖口，我来看。', rw: 'bailu', reply: '她把手伸过来。上面密密麻麻，最后一个名字是你。', gain: { bailu: 3, memory: 2 } },
              { t: '不看了。你留着就好。', rw: 'bailu', reply: '“你终于不问了。”她把袖口放下来，“那我也就不必怕忘了。”', gain: { bailu: 2, hush: 1 } },
              { t: '把账房改成真正的寄养所。', rw: 'bailu', reply: '她把算盘推到一边：“那我得重新学记账。这次记人，不记钱。”', gain: { bailu: 2, anchor: 2 } }
            ]
          },
          {
            who: 'sui', text: '绥忘掉了自己的名字，但仍记得你的。他把那支空白录音笔放在桌上：“里面什么都没录。你路过的时候，随便说一句什么都行。”他停了停，“别说是告别。”',
            choices: [
              { t: '说一句明天见。', rw: 'sui', reply: '他把录音笔收好：“那我明天还得来拿。你记得叫我。”', gain: { sui: 3, memory: 1 } },
              { t: '把名字告诉他。', rw: 'sui', reply: '他认真记了一遍，又忘了。最后他说：“算了，我写下来。”', gain: { sui: 2, hush: 2 } },
              { t: '什么也不说。', rw: 'sui', reply: '录音笔空着。他说：“也好。空白的我能听一辈子。”', gain: { sui: 1, hush: 2 } }
            ]
          },
          {
            who: 'shu', text: '枢的椅子空了。桌上留着一张纸，上面只有一行字：编号 00 之前的那一栏，我写完了。白鹿说她去看了，椅子对着门，像有人刚坐下又站起来。',
            choices: [
              { t: '坐上那把椅子。', rw: 'shu', reply: '椅背的刻痕比“00”旧得多。你摸到一道新刻的横线——旁边写着你的名字。', gain: { shu: 3, anchor: 2 } },
              { t: '把椅子搬到窗边。', rw: 'shu', reply: '你说不清为什么。窗户装在别的家具上才稳，椅子靠窗就能看见整条街。', gain: { shu: 2, memory: 2 } },
              { t: '不去。留着那张纸。', rw: 'shu', reply: '纸在口袋里放了一整天。晚上你拿出来，背面多了一行字：谢谢你还记得。', gain: { shu: 2, hush: 1 } }
            ]
          },
          {
            who: 'none', text: '大冲突结束了。有人在收拾档案，有人在重新挂封条，有人把灯一盏一盏点亮。可灰原上还留着一道很细的裂隙，像没写完的句子。终章的早晨要来了——那时候，法律照例要念一遍，而所有人都在等你开口。',
            choices: [
              { t: '把今天的事先记下来。', rw: 'zhe', reply: '柘接过本子：“写长一点。写到明天也不用忘。”', gain: { zhe: 1, memory: 2 } },
              { t: '让今天就这样过去。', rw: 'sui', reply: '夜里没有歌，也没有水声。你睡得很沉。', gain: { hush: 2 } },
              { t: '去看那道裂隙最后一眼。', rw: 'shu', reply: '细线里映出很多张脸，其中一张是你。它好像也在等你先说话。', gain: { shu: 1, memory: 2, anchor: 1 } }
            ]
          }
        ]
      },
      {
        id: 'finale', name: '终章 · 回声归处', hint: '十四章完成后开启，按好感度结算结局', need: 'ch14',
        nodes: [
          {
            who: 'zhe', text: '第七轮的早晨，法律照例要念一遍。复诵念到一半停了，因为没人记得下一条是什么。所有你记得的人，都在等你开口。',
            choices: [
              { t: '站出来，把记得的一切说出来。', rw: 'zhe', reply: '柘把本子摊开："你说，我写。这次写久一点。"', gain: { anchor: 2, memory: 1 } },
              { t: '把名字一个一个写进自己的档案。', rw: 'zhe', reply: '写得满出来。档案 00 终于不再空白。', gain: { memory: 2, zhe: 1 } },
              { t: '什么都不做，听它安静下去。', rw: 'zhe', reply: '字在纸上淡掉。她没有拦你。', gain: { hush: 2 } }
            ]
          }
        ]
      }
    ],
    endings: {
      zhe: { name: '结局一 · 暂存者之路', who: 'zhe', text: '你走进裂隙，和柘一起面对"另一半"。深潜五层，你们看见彼此的记忆碎片。她在最后一层说："这次，我不会再切自己了。"第二天，记录本上的字没有淡。', reward: { dust: 8, echo: 60 }, unlock: '柘专属回声岔路' },
      bailu: { name: '结局二 · 记录者之路', who: 'bailu', text: '你从浅层开始。白鹿在账房给你记了一笔"特殊收容"，她说："你比我想的稳。"柜子底层的单子没再出现——她换了一件袖口更长的衣服。', reward: { coin: 8000, echo: 40 }, unlock: '白鹿账房小游戏入口' },
      sui: { name: '结局三 · 挽歌之路', who: 'sui', text: '绥带你听了那段变调的挽歌。他说："你碰了那块碎片，它就认你了。"最后一句唱完，他把忘掉的名字交给你。从此深潜里你会听到他的调子。', reward: { dust: 6, crystal: 480 }, unlock: '绥专属回声岔路' },
      shu: { name: '结局四 · 无面守望', who: 'shu', text: '你坐上了那把椅子。枢站在你身后，像过去六年一样看着。你想明白了一件事：他不是想留住世界，他只是想有个人记得他。你记得。', reward: { echo: 100, dust: 10 }, unlock: '枢的空白档案页' },
      void: { name: '隐藏结局 · 作废单', who: 'shu', text: '白鹿把那张作废单推到你面前，上面只有枢的名字。"已暂存，但暂存者也不在了。"你翻到背面，看见自己的笔迹——那是我写的。原来我早就知道。', reward: { dust: 12, crystal: 800, echo: 120 }, unlock: '枢隐藏线 · 第七轮旁听' },
      anchor: { name: '世界结局 · 锚定', who: 'none', text: '你选择接下装置。世界再撑一轮，所有已锚回的残响体留下。锚定局把你的名字刻在墙上，第二天没人记得那行字，但墙还在。', reward: { echo: 80 }, unlock: '锚定结局' },
      keep: { name: '世界结局 · 暂存', who: 'none', text: '你拒绝装置。七天里你一个个去找他们，把没说完的话听完。第七天，城安静了。你还记得所有人——这就是你剩下的全部。', reward: { dust: 8 }, unlock: '暂存结局' },
      hush: { name: '世界结局 · 缄默', who: 'none', text: '你什么都没说。字淡下去，声音停下去，世界终于安静得毫无痛苦。没有人再需要被记住，也没有人记得曾经有人消失过。', reward: { echo: 120 }, unlock: '缄默结局' },
      together: { name: '世界结局 · 全员共存', who: 'none', text: '你想出了第三条路：同时记得所有人，又装作什么都没发生。你每天早上重新学一遍他们的名字，每天晚上重新忘一遍。他们留下来了。', reward: { echo: 100, dust: 10 }, unlock: '全员共存结局' },
      alone: { name: '世界结局 · 孤独守望', who: 'none', text: '你谁也没能留下。你站在灰原上，把记得的每一件事说给风听。风不记得，但你说完了。', reward: { crystal: 600 }, unlock: '孤独守望结局' }
    },
    // 结局判定：隐藏 > 角色好感 > 三项数值。判定顺序即下方数组顺序。
    endingRules: [
      { key: 'void', test: 'zhe>=4&&bailu>=4&&sui>=3&&memory>=5&&hush<=2' },
      { key: 'zhe', test: 'zhe>=6&&zhe>bailu&&zhe>sui&&zhe>shu' },
      { key: 'bailu', test: 'bailu>=6&&bailu>zhe&&bailu>sui&&bailu>shu' },
      { key: 'sui', test: 'sui>=6&&sui>zhe&&sui>bailu&&sui>shu' },
      { key: 'shu', test: 'shu>=6&&shu>zhe&&shu>bailu&&shu>sui' }
    ]
  };

  // 主线改为《残响锚点_完整剧情脚本》文字版，移除原有收集跑腿
  if (typeof window !== 'undefined' && window.C_STORY && window.C_STORY.chapters) {
    quests = window.C_STORY.chapters.map(function (ch) {
      return {
        id: 'story_' + ch.id, storyId: ch.id, chapter: ch.name,
        zone: 'surface', npc: '主线', x: 0, z: 0,
        title: ch.name, objective: { type: 'story', count: 1, label: '进入文字剧情 · ' + ch.name },
        line: ch.hint || '', story: '', reward: {}
      };
    });
  }

  return {
    vn: vn,
    minigames: minigames,
    cageZone: cageZone,
    cageNotes: cageNotes,
    characters: characters,
    mc: mc,
    npcArt: npcArt,
    gacha: gacha,
    stone: stone,
    zones: zones,
    gatherNodes: gatherNodes,
    procNodeTemplates: procNodeTemplates,
    rogue: rogue,
    farm: farm,
    trade: trade,
    cooking: cooking,
    appearance: appearance,
    training: training,
    dungeonZone: dungeonZone,
    quests: quests,
    growth: growth,
    imprint: imprint,
    relics: relics,
    anchors: anchors,
    bonds: bonds,
    skills: skills,
    daily: daily,
    supply: supply,
    skins: skins,
    footprints: footprints,
    backs: backs,
    mounts: mounts,
    zoneMood: zoneMood,
    home: home,
    resonance: resonance,
    ranch: ranch,
    archive: archive,
    echoEvents: echoEvents
  };
})();
