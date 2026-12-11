/* 《残响：锚点》可玩原型 —— 第一阶段地基 + 核心循环 + 第二阶段最小验证 */
(function () {
  'use strict';

  var C = window.GAME_CONFIG;
  // 原画场景模块：提前开始加载 5 张场景原画，避免进入区块时还没加载完
  if (window.SceneArt && window.THREE) window.SceneArt.init(window.THREE);
  // 配置兼容层：浏览器若缓存了旧版 config.js，补齐新增字段，避免角色页渲染抛异常
  (function ensureConfig() {
    if (!C) C = window.GAME_CONFIG = {};
    function fill(obj, key, val) { if (obj[key] === undefined) obj[key] = val; }
    function fillAll(obj, defaults) {
      if (!obj || typeof obj !== 'object') return;
      Object.keys(defaults).forEach(function (k) {
        var d = defaults[k];
        if (obj[k] === undefined) obj[k] = d;
        else if (d && typeof d === 'object' && !Array.isArray(d) && typeof obj[k] === 'object') fillAll(obj[k], d);
      });
    }
    fillAll(C, {
      vn: { stats: [], chars: {}, chapters: [], endings: {}, endingRules: [] },
      growth: { hpBase: 96, hpPerLevel: 9, hpPerAsc: 34, hpPerRank: 26, rankMax: 6, rankPower: .03, rankNeedExpBook: 40 },
      training: { levelCapBase: 20, levelCapStep: 10, cost: { ascendMatBase: 6, skillMatBase: 4 } },
      relics: { slots: [{ key: 'core', base: 8, name: '核心' }] },
      bonds: { max: 10, giftCoin: 5000, giftAffinity: 1, killAffinity: 1, powerPerBond: .015 },
      daily: { crystal: 5000, interval: 86400000 },
      imprint: { names: ['楔', '痕', '印', '契', '纹', '环'] },
      appearance: { hairStyles: [{ key: 'h00', name: '默认发型' }], accessories: [{ key: 'a00', name: '无' }] },
      farm: {
        zone: { id: 'farm', name: '静默田垄', sub: '额外区块 · 农场 / 无小怪', desc: '一块不会被遗忘的地。', ground: 0x25332b, fog: 0x0d1713, accent: 0x9fd88a, pollution: 0, npc: '慈姑' },
        seeds: [{ key: 'grain', name: '灰麦种子', crop: '灰麦', cost: 600, grow: 60000, color: '#d8df9a', exchange: { mat: 'expBook', qty: 1, amount: 1 } }],
        plots: [{ id: 'f1', x: -6, z: -4 }],
        buyer: { name: '收购员 · 衡', x: 5.5, z: -2.6, color: '#f6c177', art: 'liya' },
        fishing: { spots: [{ id: 'w1', x: 6, z: 5 }], wait: [3000, 8000], species: [{ key: 'silent', name: '静默鱼', color: '#7f9cf5', exchange: { mat: 'expBook', qty: 1, amount: 2 } }] }
      },
      skills: {},
      trade: {
        npc: { name: '白鹿', x: 8.4, z: -4.4, color: '#c3b6f2' },
        sell: { rawCrop: 60, rawFish: 90, seasoning: 40, ore: 50, herb: 35, capPerItem: 8, capWeekCoin: 8000 },
        recipes: [{ key: 'jerky', name: '静默鱼干', cost: { fish: 2 }, value: 320 }],
        shop: [{ key: 'bait', name: '鱼饵', kind: 'bait', costCoin: 120, desc: '' }],
        commissions: [{ key: 'fish', name: '交鱼', need: { fish: 2 }, reward: { coin: 300, ticket: 1 } }],
        weekly: { minEarn: 1000, coin: 1200, ticket: 2 },
        quote: ''
      }
    });
    if (!C.zones) C.zones = [];
    if (!C.zones.some(function (x) { return x && x.id === 'farm'; })) C.zones.push(C.farm.zone);
    if (!C.npcArt) C.npcArt = {};
    if (!C.npcArt['收购员 · 衡']) C.npcArt['收购员 · 衡'] = 'liya';
    // 角色对象字段兜底（老缓存里角色缺少技能/羁绊字段时不至于崩）
    (C.characters || []).forEach(function (ch) {
      fill(ch, 'story', false);
      fill(ch, 'c1', '#7fd8c8');
      fill(ch, 'c2', '#2b3a4a');
      fill(ch, 'hook', '残响中的陌生人。');
      fill(ch, 'element', '未定');
      fill(ch, 'role', '未定');
      fill(ch, 'rarity', 4);
      fill(ch, 'title', '锚定者');
    });
  })();
  var UP_ID = 'chenzhong'; // 本期 UP：沉钟
  var SAVE_KEY = 'echo_anchor_save_v1';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
  var fmt = function (n) {
    if (typeof n !== 'number' || !isFinite(n)) return String(n);
    n = Math.floor(n);
    if (n >= 100000000) return (n / 100000000).toFixed(2) + '亿';
    if (n >= 10000) return (n / 10000).toFixed(1) + '万';
    return n.toLocaleString('zh-CN');
  };
  var byId = function (id) { return C.characters.filter(function (c) { return c.id === id; })[0]; };
  var uid = function () { return 's' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36); };
  // 固定种子随机：同一区块每次进入，自然点位分布一致
  function seeded(seed) {
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6D2B79F5; var t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var getZone = function (id) {
    if (id === 'rogue') return C.rogue.zone;
    if (id === 'dungeon') return C.dungeonZone;
    if (id === 'farm') return C.farm.zone;
    if (id === 'cage') return C.cageZone;
    return C.zones.filter(function (x) { return x.id === id; })[0] || C.zones[0];
  };

  // ============================================================
  // 键位：全部走 KeyboardEvent.code，Delete / Home / 小键盘都能绑
  // ============================================================
  var KEY_ACTIONS = [
    ['forward', '前进'], ['back', '后退'], ['left', '左移'], ['right', '右移'],
    ['interact', '交互 / 采集'], ['dodge', '闪避'], ['dodgeAlt', '闪避（备用键）'],
    ['burst', '大招'], ['switchChar', '切换角色'], ['build', '家园建造'],
    ['rotate', '旋转家具 45°'], ['jump', '跳跃'],
    ['radial', '环形菜单（按住展开）'],
    ['ui', '隐藏 / 显示界面']
  ];
  var DEFAULT_KEYMAP = {
    forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD',
    interact: 'KeyE', dodge: 'Space', dodgeAlt: 'ShiftLeft',
    burst: 'KeyQ', switchChar: 'KeyX', build: 'KeyB', rotate: 'KeyR',
    jump: 'KeyC', radial: 'Tab', ui: 'KeyH'
  };
  function cloneKeys(src) {
    var o = {};
    KEY_ACTIONS.forEach(function (a) { o[a[0]] = (src && src[a[0]]) || DEFAULT_KEYMAP[a[0]]; });
    return o;
  }
  function keyLabel(code) {
    if (!code) return '未绑定';
    var m = {
      Space: '空格', ShiftLeft: '左 Shift', ShiftRight: '右 Shift', ControlLeft: '左 Ctrl', ControlRight: '右 Ctrl',
      AltLeft: '左 Alt', AltRight: '右 Alt', Tab: 'Tab', CapsLock: 'CapsLock', Enter: '回车', Escape: 'Esc',
      Backspace: '退格', Delete: 'Delete', Insert: 'Insert', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown',
      ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Backquote: '`', Minus: '-', Equal: '=',
      BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/'
    };
    if (m[code]) return m[code];
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit[0-9]$/.test(code)) return code.slice(5);
    if (/^Numpad/.test(code)) {
      var n = code.slice(6);
      return '小键盘 ' + ({ Add: '+', Subtract: '-', Multiply: '*', Divide: '/', Decimal: '.', Enter: '回车' }[n] || n);
    }
    if (/^F\d{1,2}$/.test(code)) return code;
    return code;
  }

  // ============================================================
  // 存档与状态
  // ============================================================
  function freshState() {
    var s = {
      v: 1,
      res: { crystal: 3200, contract: 0, echo: 0, stamina: 200, coin: 45000, flowCoin: 3000, black: 2000, perm: 3, polish: 10, dust: 0, expBook: 6, ascMat: 2, talentMat: 3, ticket: 0 },
      pity: { count: 0, guaranteeUP: false, loseStreak: 0, total: 0, fourCount: 0 },
      pityStd: { count: 0, fourCount: 0, total: 0 },
      gachaPool: 'featured',
      owned: {
        mc: { copies: 1, level: 1, exp: 0, asc: 0, skill: 1 },
        bailu: { copies: 1, level: 1, exp: 0, asc: 0, skill: 1 },
        sui: { copies: 1, level: 1, exp: 0, asc: 0, skill: 1 }
      },
      team: ['mc', 'bailu', 'sui'],
      active: 0,
      mc: { name: C.mc.name, gender: C.mc.gender },
      charSel: 'mc',
      stones: [],
      selStone: 0,
      expect: ['crit', 'critdmg'],
      gather: {},
      zone: 'surface',
      hp: 360, maxHp: 360, san: 0,
      energy: 0, dailyClaim: 0, dailyDay: '',
      supply: { tonicDay: '', tonicBought: 0, passUntil: 0, passDay: '', contractUntil: 0, contractDay: '' },
      skin: { owned: {}, equipped: '' },
      fp: { owned: {}, worn: {} },
      bk: { owned: {}, worn: {} },
      mt: { owned: {}, equipped: '', colors: {} },
      home: { items: [], nextId: 1, built: 0, blocks: [], blockNextId: 1, blockInv: {}, layer: 0, gridVersion: 2 },
      relics: {}, weapons: {}, bonds: {},
      farm: { seeds: {}, plots: {}, crops: {}, casts: {}, catches: {}, bait: 0, fert: 0, baitUsed: {} },
      trade: {
        goods: {}, mats: { ore: 0, herb: 0 }, blueprints: {},
        daily: { day: '', done: {} },
        week: { key: '', sold: {}, bought: {}, earned: 0, claimed: false }
      },
      weeklyTarget: 0,
      rogueWins: 0,
      // 残响收容：owned[speciesKey] = { pct, star, dupes, at }
      contain: { owned: {}, active: '', nets: 3, lastCollect: 0, rifts: {}, claimed: {} },
      // 晶化牧场：cages[rId] = { key, last }
      ranch: { cages: {}, mats: { wool: 0, salt: 0, egg: 0 } },
      // 锚定局档案
      archive: { done: {}, sets: {} },
      // 回声带探索：done 已处理事件 / cd 下次可触发时间 / explored 探索度
      echo: { done: {}, cd: {}, explored: 0, visited: {} },
      appearance: {},
      minigame: {
        card: { day: '', cleared: 0, claims: 0, endless: 0 },
        dice: { day: '', laps: 0, claims: 0, wins: 0 },
        seq: { day: '', claims: 0, best: 0 },
        tap: { day: '', claims: 0, best: 0 },
        affection: {}
      },
      seasonings: {},
      foods: [],
      buffs: [],
      quest: {
        step: 0, progress: {}, choice: null, ending: null, done: false,
        cage: { open: false, depth: 0, done: false, seen: [] },
        // 橙光式回声续章：done 已完成章节 / aff 四人好感 / stat 世界数值 / picks 选择记录 / ending 结局 key
        vn: { done: [], aff: { zhe: 0, bailu: 0, sui: 0, shu: 0 }, stat: { anchor: 0, memory: 0, hush: 0, echo: 0 }, picks: {}, ending: null }
      },
      keymap: cloneKeys(null),
      // 环形菜单自定义：world=探索 / build=建造，[动作] = { angle: 角度(0=右,顺时针), color: '#hex' }
      radial: { world: {}, build: {} },
      cage: { best: 0 },
      train: { cleared: {} },
      staminaAcc: 0,
      staminaTs: 0,
      uiHidden: false,
      logs: [],
      stats: { pulls: 0, five: 0, rerolls: 0, gathered: 0, kills: 0, harvest: 0, fish: 0, captures: 0, repairs: 0, crafts: 0, echo: 0, ranch: 0, starMax: 1, cardsMax: 0 }
    };
    s.stones = [genStone('C'), genStone('B'), genStone('A')];
    log(s, '锚定者档案 00 已建立。柘说：你终于来了。', 'g');
    return s;
  }

  function genStone(qualityKey) {
    var q = C.stone.qualities.filter(function (x) { return x.key === qualityKey; })[0] || C.stone.qualities[0];
    var n = Math.round(rand(q.subs[0], q.subs[1]));
    var pool = C.stone.subStats.slice();
    var subs = [];
    for (var i = 0; i < n; i++) {
      var total = pool.reduce(function (a, b) { return a + b.weight; }, 0);
      var r = Math.random() * total, idx = 0;
      for (var j = 0; j < pool.length; j++) { r -= pool[j].weight; if (r <= 0) { idx = j; break; } }
      var st = pool.splice(idx, 1)[0];
      subs.push({ k: st.key, t: st.name, v: Math.round(rand(st.a[0], st.a[1]) * q.mult * 10) / 10 });
    }
    var m = pick(C.stone.mainTypes);
    var mv = Math.round(rand(4.2, 7.2) * q.mult * 10) / 10;
    return { id: uid(), q: q.key, main: { t: m, v: mv }, subs: subs, resonance: 0, lock: -1 };
  }

  function log(s, text, cls) {
    var d = new Date();
    s.logs.unshift({ t: String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), text: text, cls: cls || '' });
    if (s.logs.length > 80) s.logs.length = 80;
  }

  var tampered = false;
  var SIGN_SALT = 'echo-anchor::v2::9f3c1a7d';
  function hashOf(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function signOf(obj) {
    var copy = JSON.parse(JSON.stringify(obj));
    delete copy.__sig;
    return hashOf(JSON.stringify(copy) + SIGN_SALT);
  }
  function wipeSave(reason) {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
    tampered = true;
    log(freshState(), reason, 'r');
  }
  function load() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return freshState();
      var s = JSON.parse(raw);
      // 防作弊：带签名的存档一旦被改，或系统时间被回拨，直接格式化
      if (s.__sig !== undefined && s.__sig !== signOf(s)) { wipeSave('存档校验失败 · 已格式化'); return freshState(); }
      // 领取时间戳来自网络校准后的时间，本机时钟偏慢时不能误伤，故留 6 小时容差
      if (s.dailyClaim && s.dailyClaim > Date.now() + 6 * 3600000) { wipeSave('检测到时间回拨 · 已格式化'); return freshState(); }
      delete s.__sig;
      var base = freshState();
      Object.keys(base).forEach(function (k) { if (s[k] === undefined) s[k] = base[k]; });
      Object.keys(base.res).forEach(function (k) { if (s.res[k] === undefined) s.res[k] = base.res[k]; });
      Object.keys(base.pity).forEach(function (k) { if (s.pity[k] === undefined) s.pity[k] = base.pity[k]; });
      if (!s.pityStd) s.pityStd = base.pityStd;
      Object.keys(base.pityStd).forEach(function (k) { if (s.pityStd[k] === undefined) s.pityStd[k] = base.pityStd[k]; });
      // 当前卡池随存档保存；切池后保底计数跟着切换
      if (s.gachaPool !== 'standard') s.gachaPool = 'featured';
      Object.keys(base.stats).forEach(function (k) { if (s.stats[k] === undefined) s.stats[k] = base.stats[k]; });
      Object.keys(base.farm).forEach(function (k) { if (s.farm[k] === undefined) s.farm[k] = base.farm[k]; });
      if (!s.trade) s.trade = base.trade;
      Object.keys(base.trade).forEach(function (k) { if (s.trade[k] === undefined) s.trade[k] = base.trade[k]; });
      Object.keys(base.trade.mats).forEach(function (k) { if (s.trade.mats[k] === undefined) s.trade.mats[k] = base.trade.mats[k]; });
      Object.keys(base.trade.daily).forEach(function (k) { if (s.trade.daily[k] === undefined) s.trade.daily[k] = base.trade.daily[k]; });
      Object.keys(base.trade.week).forEach(function (k) { if (s.trade.week[k] === undefined) s.trade.week[k] = base.trade.week[k]; });
      ['seasonings', 'foods', 'buffs', 'appearance', 'relics', 'weapons', 'bonds'].forEach(function (k) { if (s[k] === undefined) s[k] = base[k]; });
      if (!s.fp) s.fp = { owned: {}, worn: {} };
      if (!s.fp.owned) s.fp.owned = {};
      if (!s.fp.worn) s.fp.worn = {};
      if (!s.bk) s.bk = { owned: {}, worn: {} };
      if (!s.bk.owned) s.bk.owned = {};
      if (!s.bk.worn) s.bk.worn = {};
      if (!s.mt) s.mt = { owned: {}, equipped: '', colors: {} };
      if (!s.mt.owned) s.mt.owned = {};
      if (!s.mt.colors) s.mt.colors = {};
      // 新系统存档迁移：缺字段补齐，容器内部字段单独兜底
      // dye 为历史遗留字段，freshState 已不再生成；缺失时跳过而不是 JSON.parse(undefined)
      ['contain', 'ranch', 'archive', 'echo', 'minigame'].forEach(function (k) {
        if (!s[k]) s[k] = base[k] !== undefined ? JSON.parse(JSON.stringify(base[k])) : {};
      });
      if (!s.minigame.card) s.minigame.card = { day: '', cleared: 0, claims: 0, endless: 0 };
      if (!s.minigame.dice) s.minigame.dice = { day: '', laps: 0, claims: 0, wins: 0 };
      if (!s.minigame.seq) s.minigame.seq = { day: '', claims: 0, best: 0 };
      if (!s.minigame.tap) s.minigame.tap = { day: '', claims: 0, best: 0 };
      if (!s.minigame.affection) s.minigame.affection = {};
      if (!s.contain.owned) s.contain.owned = {};
      if (!s.contain.rifts) s.contain.rifts = {};
      if (!s.contain.claimed) s.contain.claimed = {};
      if (s.contain.nets === undefined) s.contain.nets = 3;
      if (s.contain.lastCollect === undefined) s.contain.lastCollect = 0;
      if (!s.ranch.cages) s.ranch.cages = {};
      if (!s.ranch.mats) s.ranch.mats = { wool: 0, salt: 0, egg: 0 };
      ['wool', 'salt', 'egg'].forEach(function (k) { if (s.ranch.mats[k] === undefined) s.ranch.mats[k] = 0; });
      if (!s.archive.done) s.archive.done = {};
      if (!s.archive.sets) s.archive.sets = {};
      if (!s.echo.done) s.echo.done = {};
      if (!s.echo.cd) s.echo.cd = {};
      if (s.echo.explored === undefined) s.echo.explored = 0;
      if (!s.echo.visited) s.echo.visited = {};
      if (s.stats.harvest === undefined) s.stats.harvest = 0;
      if (s.stats.fish === undefined) s.stats.fish = 0;
      if (s.stats.captures === undefined) s.stats.captures = 0;
      if (s.stats.repairs === undefined) s.stats.repairs = 0;
      if (s.stats.crafts === undefined) s.stats.crafts = 0;
      if (s.stats.echo === undefined) s.stats.echo = 0;
      if (s.stats.ranch === undefined) s.stats.ranch = 0;
      if (s.stats.starMax === undefined) s.stats.starMax = 1;
      if (s.stats.cardsMax === undefined) s.stats.cardsMax = 0;
      if (s.energy === undefined) s.energy = 0;
      if (s.dailyClaim === undefined) s.dailyClaim = 0;
      if (s.dailyDay === undefined) s.dailyDay = '';
      if (!s.supply) s.supply = {};
      ['tonicDay', 'passDay', 'contractDay'].forEach(function (k) { if (s.supply[k] === undefined) s.supply[k] = ''; });
      ['tonicBought', 'passUntil', 'contractUntil'].forEach(function (k) { if (s.supply[k] === undefined) s.supply[k] = 0; });
      if (!s.skin) s.skin = {};
      if (!s.skin.owned) s.skin.owned = {};
      if (s.skin.equipped === undefined) s.skin.equipped = '';
      if (!s.home) s.home = {};
      // 旧存档：grid/rot 结构迁移成家具实例数组
      if (!Array.isArray(s.home.items)) {
        var _items = [], _n = 1;
        if (s.home.grid) {
          Object.keys(s.home.grid).forEach(function (k) {
            _items.push({ id: _n++, key: s.home.grid[k], cell: k, rot: (s.home.rot && s.home.rot[k]) || 0, floor: 'farm', host: null });
          });
        }
        s.home.items = _items;
      }
      if (!s.home.nextId) {
        var _max = 0;
        s.home.items.forEach(function (it) { if (it.id > _max) _max = it.id; });
        s.home.nextId = _max + 1;
      }
      s.home.items.forEach(function (it) {
        if (!it.floor) it.floor = 'farm';
        if (it.host === undefined) it.host = null;
      });
      s.home.built = s.home.items.filter(function (it) { return it.cell != null; }).length;
      if (!s.home.blocks) s.home.blocks = [];
      if (!s.home.blockNextId) s.home.blockNextId = 1;
      if (!s.home.blockInv || typeof s.home.blockInv !== 'object') s.home.blockInv = {};
      // 46×46 → 114×114：原点向负方向移动 51，等于旧格号 +34。
      // 室外格子必须迁移；室内格子是房间局部坐标，保持不变，仅更新所属房子的 key。
      if (!s.home.gridVersion || s.home.gridVersion < 2) {
        var _cellMap = {};
        s.home.items.forEach(function (it) {
          if (it.floor !== 'farm' || it.cell == null) return;
          var p = it.cell.split(','), old = it.cell;
          it.cell = (+p[0] + 34) + ',' + (+p[1] + 34);
          _cellMap[old] = it.cell;
        });
        var _remapHomeFloor = function (floor) {
          return String(floor).replace(/^room:([^:#]+)/, function (all, key) {
            return _cellMap[key] ? 'room:' + _cellMap[key] : all;
          });
        };
        s.home.items.forEach(function (it) {
          if (it.floor === 'farm' && it.host && _cellMap[it.host]) it.host = _cellMap[it.host];
          if (String(it.floor).indexOf('room:') === 0) it.floor = _remapHomeFloor(it.floor);
        });
        s.home.blocks.forEach(function (b) {
          if (!b.floor) b.floor = 'farm#' + (b.y || 0);
          if (String(b.floor).split('#')[0] === 'farm') { b.x += 34; b.z += 34; }
          else if (String(b.floor).indexOf('room:') === 0) b.floor = _remapHomeFloor(b.floor);
        });
        s.home.gridVersion = 2;
      }
      s.home.layer = 0; // 旧版建造层已废弃，避免老存档把镜头/预览留在半空
      if (typeof s.res.black !== 'number') s.res.black = 2000;
      s.keymap = cloneKeys(s.keymap);
      // 老存档迁移：环形菜单占用 Tab 时，把原本的「切换角色」挪到 X，避免一键两用
      if (s.keymap.radial && s.keymap.radial === s.keymap.switchChar) s.keymap.switchChar = 'KeyX';
      if (!s.radial) s.radial = {};
      if (s.radial.items && !s.radial.world) { s.radial.world = s.radial.items; delete s.radial.items; } // 旧版单一菜单迁移到探索
      if (!s.radial.world || typeof s.radial.world !== 'object') s.radial.world = {};
      if (!s.radial.build || typeof s.radial.build !== 'object') s.radial.build = {};
      if (!s.cage) s.cage = { best: 0 };
      if (s.cage.best === undefined) s.cage.best = 0;
      if (!s.train) s.train = { cleared: {} };
      if (!s.train.cleared) s.train.cleared = {};
      // 老存档升级：开局阵容改为 主角 / 白鹿 / 绥
      if (!s.owned.mc) {
        ['mc', 'bailu', 'sui'].forEach(function (id) { if (!s.owned[id]) s.owned[id] = { copies: 1, level: 1, exp: 0, asc: 0, skill: 1 }; });
        s.team = ['mc', 'bailu', 'sui'];
        s.active = 0;
      }
      if (!s.mc) s.mc = { name: C.mc.name, gender: C.mc.gender };
      if (!s.mc.name) s.mc.name = C.mc.name;
      if (s.mc.gender !== 'm' && s.mc.gender !== 'f') s.mc.gender = C.mc.gender;
      if (!s.charSel) s.charSel = s.team[0] || 'mc';
      // 主角名字是动态的，写进配置里让所有 c.name 取值处自动跟随
      var mcChar = C.characters.filter(function (c) { return c.id === 'mc'; })[0];
      if (mcChar) mcChar.name = s.mc.name;
      Object.keys(s.owned || {}).forEach(function (id) {
        var o = s.owned[id];
        if (o.level === undefined) o.level = 1;
        if (o.exp === undefined) o.exp = 0;
        if (o.asc === undefined) o.asc = 0;
        if (o.skill === undefined) o.skill = 1;
        if (o.rank === undefined) o.rank = 0;
        if (o.shards === undefined) o.shards = 0;
      });
      if (!s.quest) s.quest = base.quest;
      Object.keys(base.quest).forEach(function (k) { if (s.quest[k] === undefined) s.quest[k] = base.quest[k]; });
      if (!s.quest.cage) s.quest.cage = { open: false, depth: 0, done: false, seen: [] };
      if (!s.quest.cage.seen) s.quest.cage.seen = [];
      if (s.quest.cage.depth === undefined) s.quest.cage.depth = 0;
      // 回声续章：深拷贝兜底，避免老存档与 base 共用同一个对象引用
      var vnBase = base.quest.vn;
      if (!s.quest.vn || typeof s.quest.vn !== 'object') s.quest.vn = JSON.parse(JSON.stringify(vnBase));
      ['done', 'picks'].forEach(function (k) { if (!s.quest.vn[k] || typeof s.quest.vn[k] !== 'object') s.quest.vn[k] = {}; });
      // done 用数组存章节 id（老版本可能是对象），统一成数组
      if (!Array.isArray(s.quest.vn.done)) s.quest.vn.done = Object.keys(s.quest.vn.done);
      ['aff', 'stat'].forEach(function (k) {
        if (!s.quest.vn[k] || typeof s.quest.vn[k] !== 'object') s.quest.vn[k] = {};
        Object.keys(vnBase[k]).forEach(function (key) {
          if (typeof s.quest.vn[k][key] !== 'number') s.quest.vn[k][key] = 0;
        });
      });
      if (s.quest.vn.ending === undefined) s.quest.vn.ending = null;
      // 肉鸽是独立玩法，绝不把 rogue 作为大世界存档区块
      if (s.zone === 'rogue') s.zone = 'surface';
      return s;
    } catch (e) { return freshState(); }
  }

  var S = load();
  if (window.Char3D) Char3D.setSkin((S.skin && S.skin.equipped) || '');
  if (tampered) setTimeout(function () { toast('检测到存档篡改 · 已格式化并重新建档', 'red'); }, 400);
  var skipSave = false;
  // 锚定力：每 60 秒回 1，离线按时间戳补算
  (function recoverStamina() {
    var now = Date.now();
    if (!S.staminaTs) { S.staminaTs = now; return; }
    var el = now - S.staminaTs;
    var gain = Math.floor(el / 60000);
    if (gain > 0) {
      S.res.stamina = Math.min(200, S.res.stamina + gain);
      S.staminaTs = now - (el % 60000);
      if (S.staminaAcc === undefined) S.staminaAcc = 0;
    }
  })();
  var saveWrites = 0, lastRogueSave = 0;
  function save(quiet, force) {
    // 深潜里击杀 / 吸收 / 升级都是高频事件，逐次 JSON.stringify + 同步写盘会明显卡顿；
    // 这里统一节流，结算和离开页面时强制落盘。
    if (!force && typeof mode !== 'undefined' && mode === 'rogue' && typeof run !== 'undefined' && run && !run.ended) {
      var now = performance.now();
      if (now - lastRogueSave < 1500) return;
      lastRogueSave = now;
    }
    try {
      saveWrites++;
      var out = JSON.parse(JSON.stringify(S));
      out.__sig = signOf(out);
      localStorage.setItem(SAVE_KEY, JSON.stringify(out));
    } catch (e) { }
    if (!quiet) toast('存档已写入 · 本地浏览器', 'gold');
  }
  window.addEventListener('beforeunload', function () { if (!skipSave) save(true, true); });

  // ---------- 存档导出 / 导入：双层签名 + 字段钳制 ----------
  // 文件结构：{ magic, version, exportedAt, app, state, seal }
  // seal 覆盖 state + 元数据；state 内仍保留 __sig，任何一层被改都会拒绝导入。
  var SAVE_MAGIC = 'echo-anchor-save-v1';
  var EXPORT_SALT = 'echo-anchor::export::v1::c6a1e9f2';
  function sealOf(obj) {
    var body = JSON.stringify({
      magic: obj.magic, version: obj.version, exportedAt: obj.exportedAt,
      app: obj.app, state: obj.state
    });
    // FNV-1a 32 位摘要（与存档内 __sig 用不同盐），输出 8 位十六进制
    var h = 2166136261;
    for (var i = 0; i < body.length; i++) { h ^= body.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(16).padStart(8, '0');
  }
  function buildSaveFile() {
    var state = JSON.parse(JSON.stringify(S));
    state.__sig = signOf(state);
    var file = { magic: SAVE_MAGIC, version: 1, exportedAt: Date.now(), app: 'echo-anchor', state: state };
    file.seal = sealOf(file);
    return file;
  }
  // 校验导入文件；只做「拒绝明显作弊」，不信任任何数值字段
  function verifySaveFile(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, reason: '文件不是有效的存档对象' };
    if (obj.magic !== SAVE_MAGIC) return { ok: false, reason: '存档格式不匹配' };
    if (obj.version !== 1) return { ok: false, reason: '存档版本不支持' };
    if (typeof obj.exportedAt !== 'number' || !isFinite(obj.exportedAt) || obj.exportedAt < 0 || obj.exportedAt > Date.now() + 6 * 3600000)
      return { ok: false, reason: '导出时间异常' };
    if (!obj.state || typeof obj.state !== 'object' || Array.isArray(obj.state)) return { ok: false, reason: '存档状态缺失' };
    if (typeof obj.seal !== 'string' || obj.seal !== sealOf(obj)) return { ok: false, reason: '文件签名校验失败 · 疑似被修改' };
    if (!signOf(obj.state) || obj.state.__sig !== signOf(obj.state)) return { ok: false, reason: '存档状态签名校验失败' };
    var st = obj.state;
    if (!st.res || typeof st.res !== 'object') return { ok: false, reason: '资源字段缺失' };
    // 资源上限：原存档最大货币量级约十万，放宽到一亿仍足够正常游玩，超过视为篡改
    var RES_CAP = { crystal: 1e8, contract: 1e8, echo: 1e8, stamina: 1e8, coin: 1e8, flowCoin: 1e8, perm: 1e8, polish: 1e8, dust: 1e8, expBook: 1e8, ascMat: 1e8, talentMat: 1e8, ticket: 1e8 };
    for (var k in RES_CAP) {
      var v = st.res[k];
      if (typeof v !== 'number' || !isFinite(v) || v < 0 || v > RES_CAP[k]) return { ok: false, reason: '资源数值异常：' + k };
    }
    if (typeof st.hp !== 'number' || !isFinite(st.hp) || st.hp < 0 || st.hp > 1e8) return { ok: false, reason: '锚体数值异常' };
    if (typeof st.maxHp !== 'number' || !isFinite(st.maxHp) || st.maxHp < 1 || st.maxHp > 1e8) return { ok: false, reason: '锚体上限异常' };
    if (!st.owned || typeof st.owned !== 'object') return { ok: false, reason: '角色字段缺失' };
    for (var id in st.owned) {
      var o = st.owned[id];
      if (!o || typeof o !== 'object') return { ok: false, reason: '角色数据异常' };
      if (typeof o.level !== 'number' || o.level < 1 || o.level > 999) return { ok: false, reason: '角色等级异常' };
      if (typeof o.copies !== 'number' || o.copies < 0 || o.copies > 9999) return { ok: false, reason: '角色命座异常' };
    }
    if (!st.stats || typeof st.stats !== 'object') return { ok: false, reason: '统计字段缺失' };
    for (var sk in st.stats) {
      if (typeof st.stats[sk] !== 'number' || !isFinite(st.stats[sk]) || st.stats[sk] < 0 || st.stats[sk] > 1e8)
        return { ok: false, reason: '统计数据异常：' + sk };
    }
    if (!st.quest || typeof st.quest !== 'object') return { ok: false, reason: '主线字段缺失' };
    if (typeof st.quest.step !== 'number' || st.quest.step < 0 || st.quest.step > (typeof C !== 'undefined' && C.quests ? C.quests.length : 99))
      return { ok: false, reason: '主线进度异常' };
    var vn = st.quest.vn;
    if (vn && typeof vn === 'object') {
      for (var a in (vn.aff || {})) if (typeof vn.aff[a] !== 'number' || vn.aff[a] < 0 || vn.aff[a] > 99) return { ok: false, reason: '好感度异常' };
      for (var b in (vn.stat || {})) if (typeof vn.stat[b] !== 'number' || vn.stat[b] < 0 || vn.stat[b] > 999) return { ok: false, reason: '世界数值异常' };
    }
    return { ok: true, reason: '', state: st };
  }
  function importSaveText(text, noReload) {
    var obj;
    try { obj = JSON.parse(text); } catch (e) { return { ok: false, reason: '不是合法 JSON 文件' }; }
    var check = verifySaveFile(obj);
    if (!check.ok) return check;
    var clean = JSON.parse(JSON.stringify(check.state));
    clean.__sig = signOf(clean);
    localStorage.setItem(SAVE_KEY, JSON.stringify(clean));
    if (noReload) return { ok: true, reason: '', state: clean, reloaded: false };
    skipSave = true;
    toast('存档校验通过 · 正在载入', 'gold');
    setTimeout(function () { location.reload(); }, 420);
    return { ok: true, reason: '', state: clean, reloaded: true };
  }
  function downloadSaveFile() {
    var file = buildSaveFile();
    var blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var d = new Date(file.exportedAt);
    var stamp = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0'),
      String(d.getHours()).padStart(2, '0'), String(d.getMinutes()).padStart(2, '0')].join('');
    a.href = url; a.download = 'echo-anchor-save-' + stamp + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast('存档 JSON 已下载 · 带签名校验', 'gold');
    return file;
  }

  // ---------- 每日补给：按「网络时间」在本地 0 点刷新 ----------
  // 用同源响应的 Date 头校准时间，避免玩家改系统时间提前领取；校准失败则回退本机时间
  var netSkew = 0, netSynced = false;
  function netNow() { return Date.now() + netSkew; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dayKeyOf(t) {
    var d = new Date(t);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function nextMidnight(t) {
    var d = new Date(t);
    d.setHours(24, 0, 0, 0);
    return d.getTime();
  }
  function fmtDayWait(ms) {
    var m = Math.max(0, Math.ceil(ms / 60000));
    var h = Math.floor(m / 60);
    return h > 0 ? h + ' 小时 ' + (m % 60) + ' 分' : m + ' 分';
  }
  function syncNetTime() {
    if (netSynced) return;
    netSynced = true;
    try {
      fetch('index.html?_ts=' + Date.now(), { method: 'HEAD', cache: 'no-store' }).then(function (r) {
        var h = r.headers.get('date');
        var t = h ? Date.parse(h) : NaN;
        // Date 头只精确到秒，补半秒抵消取整误差
        if (t > 0) {
          var skew = t + 500 - Date.now();
          // 偏差超过 12 小时视为解析/时区异常，不采用
          if (Math.abs(skew) < 12 * 3600000) netSkew = skew;
          if ($('#panel')) renderPanel();
        } else {
          netSynced = false;
        }
      }).catch(function () { netSynced = false; });
    } catch (e) { netSynced = false; }
  }

  function claimDaily() {
    var now = netNow();
    var today = dayKeyOf(now);
    if (S.dailyDay === today) {
      toast('今日补给已领取 · ' + fmtDayWait(nextMidnight(now) - now) + '后刷新', 'red');
      return false;
    }
    // 回拨保护：领取时间戳落在未来，说明系统时间被改过
    if (S.dailyClaim && now + 60000 < S.dailyClaim) {
      toast('检测到时间回拨 · 补给不可领取', 'red');
      return false;
    }
    S.dailyDay = today;
    S.dailyClaim = now;
    S.res.crystal += C.daily.crystal;
    log(S, '锚定局每日补给：残响结晶 +' + fmt(C.daily.crystal), 'g');
    save(true); renderPanel();
    toast('已领取每日补给 ✧ ' + fmt(C.daily.crystal) + ' · 每日 00:00 刷新', 'gold');
    return true;
  }

  // ---------- 锚定局补给站：只卖时间效率与便利，不卖玩法核心 ----------
  function supplyDay() { return dayKeyOf(netNow()); }
  function supplyLeft(key) {
    var t = S.supply[key] || 0, n = netNow();
    return t > n ? Math.max(1, Math.ceil((t - n) / 86400000)) : 0;
  }
  function passActive() { return supplyLeft('passUntil') > 0; }
  function contractActive() { return supplyLeft('contractUntil') > 0; }
  function tonicToday() { return S.supply.tonicDay === supplyDay() ? (S.supply.tonicBought || 0) : 0; }

  function buySupplyTonic() {
    var cfg = C.supply.tonic;
    if (tonicToday() >= cfg.dayLimit) { toast('今日醒液已购满 ' + cfg.dayLimit + ' 瓶 · 明日 0 点重置', 'red'); return false; }
    if (S.res.crystal < cfg.cost) { toast('残响结晶不足 · 每瓶需 ' + fmt(cfg.cost), 'red'); return false; }
    if (S.res.stamina >= 200) { toast('锚定力已满 · 先消耗后再购买醒液', 'red'); return false; }
    S.res.crystal -= cfg.cost;
    S.res.stamina = Math.min(200, S.res.stamina + cfg.gain);
    S.supply.tonicDay = supplyDay();
    S.supply.tonicBought = tonicToday() + 1;
    log(S, '补给站：锚定醒液 ×1，锚定力 +' + cfg.gain, 'g');
    save(true); renderPanel();
    toast('锚定醒液 ×1 · 锚定力 +' + cfg.gain + ' · 今日 ' + S.supply.tonicBought + '/' + cfg.dayLimit, 'gold');
    return true;
  }
  function buySupplyPerm() {
    var cfg = C.supply.perm;
    if (S.res.perm >= cfg.cap) { toast('深潜许可已达持有上限 ' + cfg.cap + ' 张', 'red'); return false; }
    if (S.res.crystal < cfg.cost) { toast('残响结晶不足 · 需 ' + fmt(cfg.cost), 'red'); return false; }
    S.res.crystal -= cfg.cost;
    S.res.perm++;
    log(S, '补给站：深潜许可 ×1', 'g');
    save(true); renderPanel();
    toast('深潜许可 ×1 已入库', 'gold');
    return true;
  }
  function buySupplyPass() {
    var cfg = C.supply.pass;
    if (passActive()) { toast('深潜通行令仍有效 · 剩余 ' + supplyLeft('passUntil') + ' 天', 'red'); return false; }
    if (S.res.crystal < cfg.cost) { toast('残响结晶不足 · 需 ' + fmt(cfg.cost), 'red'); return false; }
    S.res.crystal -= cfg.cost;
    S.supply.passUntil = netNow() + cfg.days * 86400000;
    S.supply.passDay = '';
    log(S, '补给站：深潜通行令开通（' + cfg.days + ' 天）', 'g');
    save(true); renderPanel();
    toast('深潜通行令已开通 · 每日 0 点可领 1 张免费许可', 'gold');
    return true;
  }
  function claimPassPerm() {
    if (!passActive()) { toast('尚未开通深潜通行令', 'red'); return false; }
    var today = supplyDay();
    if (S.supply.passDay === today) { toast('今日免费许可已领 · ' + fmtDayWait(nextMidnight(netNow()) - netNow()) + '后刷新', 'red'); return false; }
    if (S.res.perm >= C.supply.perm.cap) { toast('深潜许可已满 ' + C.supply.perm.cap + ' 张，请先使用', 'red'); return false; }
    S.supply.passDay = today;
    S.res.perm++;
    log(S, '深潜通行令：每日免费许可 ×1', 'g');
    save(true); renderPanel();
    toast('免费深潜许可 ×1 已到账', 'gold');
    return true;
  }
  function buySupplyContract() {
    var cfg = C.supply.contract;
    if (contractActive()) { toast('锚定月契仍有效 · 剩余 ' + supplyLeft('contractUntil') + ' 天', 'red'); return false; }
    if (S.res.crystal < cfg.cost) { toast('残响结晶不足 · 需 ' + fmt(cfg.cost), 'red'); return false; }
    S.res.crystal -= cfg.cost;
    S.supply.contractUntil = netNow() + cfg.days * 86400000;
    S.supply.contractDay = '';
    log(S, '补给站：锚定月契签订（' + cfg.days + ' 天）', 'g');
    save(true); renderPanel();
    toast('锚定月契已生效 · 每日 0 点领 3 醒液 + 10 万缄默币 + 10 洗练剂', 'gold');
    return true;
  }
  function claimContractDaily() {
    if (!contractActive()) { toast('尚未签订锚定月契', 'red'); return false; }
    var today = supplyDay();
    if (S.supply.contractDay === today) { toast('今日月契奖励已领 · ' + fmtDayWait(nextMidnight(netNow()) - netNow()) + '后刷新', 'red'); return false; }
    var d = C.supply.contract.daily;
    S.supply.contractDay = today;
    // 醒液即时折算为锚定力，受 200 上限约束；月契本身不奖励残响结晶
    S.res.stamina = Math.min(200, S.res.stamina + d.tonic * C.supply.tonic.gain);
    S.res.coin += d.coin;
    S.res.polish += d.polish;
    log(S, '锚定月契每日：醒液 ×' + d.tonic + ' + 缄默币 ' + fmt(d.coin) + ' + 洗练剂 ×' + d.polish, 'g');
    save(true); renderPanel();
    toast('月契奖励到账 · 醒液 ×3 / 缄默币 ×10万 / 洗练剂 ×10', 'gold');
    return true;
  }

  function skinById(id) { return C.skins.filter(function (s) { return s.id === id; })[0]; }
  function buySkin(id) {
    var sk = skinById(id);
    if (!sk) return false;
    if (S.skin.owned[id]) { return equipSkin(id); }
    if (S.res.crystal < sk.price) { toast('残响结晶不足 · 需 ' + fmt(sk.price), 'red'); return false; }
    S.res.crystal -= sk.price;
    S.skin.owned[id] = 1;
    S.skin.equipped = id;
    if (window.Char3D) Char3D.setSkin(id);
    log(S, '补给站：购入并穿上「' + sk.name + '」', 'g');
    save(true); renderPanel(); refreshPlayerSprite(); refreshCompanions(); syncSkinTheme();
    toast('已购入 ' + sk.name + ' · 主题特效已挂载', 'gold');
    return true;
  }
  function equipSkin(id) {
    if (id && !S.skin.owned[id]) { toast('尚未拥有该衣装', 'red'); return false; }
    S.skin.equipped = id || '';
    if (window.Char3D) Char3D.setSkin(id || '');
    log(S, '衣装切换：' + (id ? skinById(id).name : '默认'), 'g');
    save(true); renderPanel(); refreshPlayerSprite(); refreshCompanions(); syncSkinTheme();
    toast(id ? '已换装 · ' + skinById(id).name : '已恢复默认外观', 'gold');
    return true;
  }

  // ---------- 锚定足印：脚下光环（每个角色可单独穿戴）----------
  var fpSel = '';
  function fpById(id) { return (C.footprints || []).filter(function (f) { return f.id === id; })[0]; }
  function fpCharId() {
    if (!fpSel || (S.team || []).indexOf(fpSel) < 0) fpSel = S.team[S.active] || 'mc';
    return fpSel;
  }
  function footprintMap() {
    var map = {};
    (S.team || []).forEach(function (id) {
      var ch = byId(id); if (!ch) return;
      var a = S.fp && S.fp.worn ? S.fp.worn[id] : '';
      if (a && window.Char3D) map[Char3D.slugOf(ch)] = a;
    });
    return map;
  }
  function syncFootprints() {
    if (!window.Char3D || !Char3D.setFootprints) return;
    Char3D.setFootprints(footprintMap());
    refreshPlayerSprite();
    refreshCompanions();
  }
  function buyFootprint(id) {
    var f = fpById(id);
    if (!f) return false;
    var cid = fpCharId();
    if (!S.fp.owned[id]) {
      if (S.res.crystal < f.price) { toast('残响结晶不足 · 需 ' + fmt(f.price), 'red'); return false; }
      S.res.crystal -= f.price;
      S.fp.owned[id] = 1;
      log(S, '补给站：购入锚定足印「' + f.name + '」', 'g');
    }
    S.fp.worn[cid] = id;
    syncFootprints(); save(true); renderPanel();
    var ch = byId(cid);
    toast(f.name + ' 已穿在 ' + (ch ? ch.name : '角色') + ' 脚下', 'gold');
    return true;
  }
  function toggleFootprint(id) {
    var cid = fpCharId();
    if (S.fp.worn[cid] === id) {
      delete S.fp.worn[cid];
      syncFootprints(); save(true); renderPanel();
      toast('已脱下锚定足印', 'gold');
      return;
    }
    buyFootprint(id);
  }

  // ---------- 回响背载：背上的光翼（每个角色可单独穿戴与换色）----------
  var bkSel = '';
  function bkById(id) { return (C.backs || []).filter(function (b) { return b.id === id; })[0]; }
  function bkCharId() {
    if (!bkSel || (S.team || []).indexOf(bkSel) < 0) bkSel = S.team[S.active] || 'mc';
    return bkSel;
  }
  function backMap() {
    var map = {};
    (S.team || []).forEach(function (id) {
      var ch = byId(id); if (!ch) return;
      var w = S.bk && S.bk.worn ? S.bk.worn[id] : null;
      if (w && w.id && window.Char3D) map[Char3D.slugOf(ch)] = { id: w.id, c: w.c || 0 };
    });
    return map;
  }
  function syncBacks() {
    if (!window.Char3D || !Char3D.setBacks) return;
    Char3D.setBacks(backMap());
    refreshPlayerSprite();
    refreshCompanions();
  }
  function buyBack(id) {
    var f = bkById(id);
    if (!f) return false;
    var cid = bkCharId();
    if (!S.bk.owned[id]) {
      if (S.res.crystal < f.price) { toast('残响结晶不足 · 需 ' + fmt(f.price), 'red'); return false; }
      S.res.crystal -= f.price;
      S.bk.owned[id] = 1;
      log(S, '补给站：购入回响背载「' + f.name + '」', 'g');
    }
    S.bk.worn[cid] = { id: id, c: 0 };
    syncBacks(); save(true); renderPanel();
    var ch = byId(cid);
    toast(f.name + ' 已展开在 ' + (ch ? ch.name : '角色') + ' 背后 · 换色 ✧3000 / 次', 'gold');
    return true;
  }
  function toggleBack(id) {
    var cid = bkCharId();
    var w = S.bk.worn[cid];
    if (w && w.id === id) {
      delete S.bk.worn[cid];
      syncBacks(); save(true); renderPanel();
      toast('已收起回响背载', 'gold');
      return;
    }
    buyBack(id);
  }
  function recolorBack(val) {
    var cid = bkCharId();
    var w = S.bk.worn[cid];
    if (!w || !w.id || !S.bk.owned[w.id]) return;
    if (typeof val === 'number') {
      if ((w.c || 0) === val) return;
    } else if (typeof val === 'string') {
      if (!/^#[0-9a-fA-F]{6}$/.test(val)) return;
      if (w.c === val) return;
    } else {
      return;
    }
    if (S.res.crystal < 3000) { toast('残响结晶不足 · 换色需 3000', 'red'); return; }
    S.res.crystal -= 3000;
    w.c = val;
    syncBacks(); save(true); renderPanel();
    var f = bkById(w.id);
    toast('已更换配色 · ' + (f ? f.name : '回响背载'), 'gold');
  }

  // ============================================================
  // 通用 UI
  // ============================================================
  function toast(msg, cls) {
    var d = document.createElement('div');
    d.className = 'toast ' + (cls || '');
    d.textContent = msg;
    $('#toast-layer').appendChild(d);
    setTimeout(function () { d.style.opacity = '0'; d.style.transition = 'opacity .3s'; }, 2600);
    setTimeout(function () { d.remove(); }, 3000);
  }

  function renderRes() {
    var r = S.res;
    var items = [
      ['✧', '残响结晶', r.crystal, ''],
      ['◈', '余音', r.echo, ''],
      ['⟡', '黑市票', r.ticket || 0, ''],
      ['⬢', '黑市币', r.black || 0, ''],
      ['◉', '锚定力', r.stamina + '/200', r.stamina < 40 ? 'warn' : ''],
      ['◆', '缄默币', r.coin, ''],
      ['✦', '洗练剂', r.polish, ''],
      ['▣', '深潜许可', r.perm + '/6', ''],
      ['†', '污染值', Math.floor(S.san) + '/100', S.san > 70 ? 'warn' : '']
    ];
    $('#resbar').innerHTML = items.map(function (x) {
      return '<div class="res ' + x[3] + '"><span class="ic">' + x[0] + '</span><small>' + x[1] + '</small><b>' + fmt(x[2]) + '</b></div>';
    }).join('');
    $('#player-name').textContent = (S.mc && S.mc.name ? S.mc.name : '零') + ' · Lv.' + (1 + Math.floor(S.stats.pulls / 30));
  }

  var G = C.growth;
  function charMaxHp(id) {
    var c = byId(id), o = S.owned[id];
    if (!c || !o) return 0;
    var r = C.relics.slots.filter(function (x) { return x.key === 'core'; })[0];
    var relicHp = ((S.relics && S.relics[id] && S.relics[id].core) || 0) * (r ? r.base : 0);
    return Math.round((G.hpBase + (c.rarity === 5 ? 24 : 0)) + (o.level - 1) * G.hpPerLevel +
      (o.asc || 0) * G.hpPerAsc + (o.rank || 0) * G.hpPerRank + relicHp);
  }
  function teamMaxHp() {
    var base = S.team.reduce(function (a, id) { return a + charMaxHp(id); }, 0);
    var bonus = resonanceBonus();
    // 深潜内的升级加成只在本局有效，出本即回退
    var rogueHp = (typeof run !== 'undefined' && run && run.hpBonus) ? run.hpBonus : 0;
    return Math.round(base * (1 + (bonus.hp || 0)) + rogueHp);
  }
  function syncHp(full) {
    S.maxHp = teamMaxHp();
    S.hp = clamp(S.hp, full ? S.maxHp : 1, S.maxHp);
    if (full) S.hp = S.maxHp;
  }
  syncHp();
  function renderTeamHud() {
    var max = teamMaxHp();
    var chips = S.team.map(function (id, i) {
      var c = byId(id);
      return '<span class="team-chip ' + (i === S.active ? 'active' : '') + '">' + (c ? c.name : '?') +
        ' <small>' + charMaxHp(id) + '</small></span>';
    }).join('');
    $('#team-hud').innerHTML = chips +
      '<span class="team-chip hp">锚体 ' + Math.ceil(S.hp) + '/' + max + '</span>' +
      '<span class="team-chip">共鸣 ' + Math.floor(S.energy || 0) + '%</span>' +
      '<span class="team-chip">小技 ' + (skillCd <= 0 ? '就绪' : skillCd.toFixed(1) + 's') + '</span>';
  }

  // ---------- 食物 buff ----------
  function buffValue(key) {
    var now = Date.now(), v = 0;
    (S.buffs || []).forEach(function (b) { if (b.key === key && b.until > now) v += b.value; });
    return v;
  }
  function renderBuffs() {
    var now = Date.now();
    S.buffs = (S.buffs || []).filter(function (b) { return b.until > now; });
    var icon = { atk: '⚔', speed: '≫', regen: '✚', anti: '◈', coin: '◆' };
    $('#buff-hud').innerHTML = S.buffs.map(function (b) {
      var left = Math.max(0, Math.ceil((b.until - now) / 1000));
      var mm = Math.floor(left / 60), ss = left % 60;
      var val = b.key === 'regen' ? b.value + '/s' : '+' + Math.round(b.value * 100) + '%';
      return '<span class="buff-chip ' + (left <= 10 ? 'expiring' : '') + '">' +
        '<span class="bi">' + (icon[b.key] || '·') + '</span>' + esc(b.name) +
        '<b>' + val + '</b><time>' + mm + ':' + String(ss).padStart(2, '0') + '</time></span>';
    }).join('');
  }

  // 左上角半透明主线追踪窗：仅在收起菜单（纯探索）时显示，主线通关后不再显示
  function renderTracker() {
    var el = $('#quest-tracker');
    if (!el) return;
    var q = questCur();
    if ((typeof mode !== 'undefined' && mode !== 'world') || !S.uiHidden || !q) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    if (q.objective.type === 'story') {
      el.innerHTML = '<div class="qt-cap">MAIN QUEST · ' + (S.quest.step + 1) + '/' + C.quests.length + '</div>' +
        '<div class="qt-ch">' + esc(q.chapter) + '</div>' +
        '<div class="qt-obj">进入文字剧情 · 选择决定结局</div>' +
        '<div class="qt-bar"><i style="width:' + (questGoalDone(q) ? 100 : 0) + '%"></i></div>' +
        '<div class="qt-meta"><span>主线页进入 · ' + esc(q.storyId) + '</span><span>' + (questGoalDone(q) ? '已完成' : '待阅读') + '</span></div>';
      return;
    }
    var cur = Math.min(questCount(q.objective.type), q.objective.count);
    var pct = clamp(cur / q.objective.count * 100, 0, 100);
    el.innerHTML = '<div class="qt-cap">MAIN QUEST · ' + (S.quest.step + 1) + '/' + C.quests.length + '</div>' +
      '<div class="qt-ch">' + esc(q.chapter) + '</div>' +
      '<div class="qt-obj">' + esc(q.objective.label) + '</div>' +
      '<div class="qt-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="qt-meta"><span>交差：<b>' + esc(q.npc) + '</b> · ' + esc(getZone(q.zone).name) + '</span><span>' + cur + ' / ' + q.objective.count + '</span></div>';
  }

  var tabs = ['home', 'gacha', 'supply', 'stone', 'char', 'contain', 'map', 'mini', 'quest', 'bag', 'archive', 'log', 'settings', 'help'];
  var currentTab = 'home';
  function setTab(t) {
    if (t !== 'char') stopBlockyPreview();
    currentTab = t;
    $$('.nav-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === t); });
    renderPanel();
  }
  function renderPanel() {
    try { renderRes(); } catch (e) { console.warn('renderRes', e); }
    try { renderTeamHud(); } catch (e) { console.warn('renderTeamHud', e); }
    try { renderTracker(); } catch (e) { console.warn('renderTracker', e); }
    if (mode === 'rogue' && currentTab === 'home') { renderRoguePanel(); return; }
    var f = { home: renderHome, gacha: renderGacha, supply: renderSupply, stone: renderStone, char: renderChar, contain: renderContain, map: renderMap, mini: renderMini, quest: renderQuest, bag: renderBag, archive: renderArchive, log: renderLog, settings: renderSettings, help: renderHelp }[currentTab];
    if (f) {
      try { f(); }
      catch (e) {
        console.error('renderPanel:' + currentTab, e);
        var el = $('#panel');
        if (el) el.innerHTML = '<div class="sec-title">页面渲染失败</div>' +
          '<div class="sec-sub">PANEL ERROR / ' + esc(currentTab) + '</div>' +
          '<div class="card warn"><p>该页面数据加载异常，已保护主界面不被卡住。</p>' +
          '<p class="muted">' + esc(e && e.message ? e.message : String(e)) + '</p>' +
          '<button class="btn primary" id="panel-retry">重新渲染</button> ' +
          '<button class="btn" id="panel-reset">清空缓存并重置</button></div>';
        var retry = $('#panel-retry');
        if (retry) retry.onclick = function () { renderPanel(); };
        var rst = $('#panel-reset');
        if (rst) rst.onclick = function () {
          if (window.confirm('清空本地存档并重新载入？')) {
            try { localStorage.removeItem(SAVE_KEY); } catch (err) { }
            location.reload();
          }
        };
      }
    }
  }

  // ---------- 立绘资源：assets/char 下已去背的 PNG ----------
  var ART = {};          // path -> HTMLImageElement | null（加载中/失败）
  var artBooted = false;
  function artPathOf(ch) {
    if (!ch) return '';
    if (ch.id === 'mc') {
      var male = !!(S.mc && S.mc.gender === 'm');
      var eq = S.skin && S.skin.equipped;
      if (eq && C.skins.some(function (x) { return x.id === eq; })) {
        return 'assets/skin/' + eq + '_' + (male ? 'm' : 'f') + '.png';
      }
      return male ? ch.artM : ch.artF;
    }
    return ch.art || '';
  }
  function loadArt(path) {
    if (!path || ART[path] !== undefined) return;
    ART[path] = null;
    var img = new Image();
    // 预览/静态托管环境里图片常来自不同源，声明 anonymous 才能保持 canvas 干净、允许 toDataURL
    // 本地 file:// 打开时声明 crossOrigin 反而会被 CORS 拦截导致立绘全部加载失败，故仅 http(s) 下声明
    if (location.protocol !== 'file:') img.crossOrigin = 'anonymous';
    img.onload = function () {
      ART[path] = img;
      portraitCache = {};
      if (playerSprite) refreshPlayerSprite();
      if (world) { refreshCompanions(); refreshNpcTextures(); }
      if (artBooted && $('#panel')) renderPanel();
    };
    img.onerror = function () { ART[path] = null; };
    img.src = path;
  }
  function artOf(ch) {
    var p = artPathOf(ch);
    if (!p) return null;
    if (ART[p] === undefined) loadArt(p);
    return ART[p] || null;
  }
  // 把立绘画进矩形：fit='contain' 完整放进底部对齐；'cover-top' 顶部对齐裁切（头像）
  function drawArt(g, img, w, h, fit, pad) {
    var iw = img.width, ih = img.height;
    var s = fit === 'cover-top' ? Math.max(w / iw, h / ih) : Math.min(w / iw, (h * (pad || 1)) / ih);
    var dw = iw * s, dh = ih * s;
    var dx = (w - dw) / 2, dy = fit === 'cover-top' ? 0 : (h - dh);
    g.drawImage(img, dx, dy, dw, dh);
  }

  // 程序化纸片人立绘（无立绘的角色用它兜底）
  function findLookDef(list, key, fallback) {
    if (!list) return fallback;
    var hit = list.filter(function (x) { return x.key === key; })[0];
    if (hit) return hit;
    var legacy = { short: 0, long: 1, twin: 2, bun: 3, none: 0, pin: 1, scarf: 2, hat: 3 };
    if (legacy[key] !== undefined) return list[legacy[key]];
    return fallback;
  }
  function getLook(char) {
    var o = S.appearance && S.appearance[char.id] || {};
    return {
      hair: o.hair || char.c1,
      outfit: o.outfit || char.c2,
      eye: o.eye || '#20242e',
      style: o.style || 'h00',
      acc: o.acc || 'a00'
    };
  }
  function lookDefs(char, look) {
    return {
      style: findLookDef(C.appearance.hairStyles, look.style, C.appearance.hairStyles[0]),
      acc: findLookDef(C.appearance.accessories, look.acc, C.appearance.accessories[0])
    };
  }
  var portraitCache = {};
  function portraitCanvas(char, w, h, transparent) {
    var look = getLook(char);
    var ap = artPathOf(char);
    var key = char.id + '_' + w + '_' + h + '_' + (transparent ? 't' : 'b') + '_' + ap + '_' +
      look.hair + look.outfit + look.eye + look.style + look.acc;
    if (portraitCache[key]) return portraitCache[key];
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var g = cv.getContext('2d');
    var art = ap ? artOf(char) : null;

    if (ap && !art) loadArt(ap);

    if (art) {
      if (!transparent) {
        var grd0 = g.createLinearGradient(0, 0, 0, h);
        grd0.addColorStop(0, '#161c26'); grd0.addColorStop(.55, '#0e131b'); grd0.addColorStop(1, '#080a10');
        g.fillStyle = grd0; g.fillRect(0, 0, w, h);
        var glow = g.createRadialGradient(w / 2, h * .42, 2, w / 2, h * .42, Math.max(w, h) * .62);
        glow.addColorStop(0, look.hair); glow.addColorStop(1, 'rgba(0,0,0,0)');
        g.save(); g.globalAlpha = .18; g.fillStyle = glow; g.fillRect(0, 0, w, h); g.restore();
      }
      // 地图上的纸片人：提亮一点，避免深色立绘在暗地面里糊成一团
      if (transparent) { try { g.filter = 'brightness(1.22) saturate(1.06)'; } catch (e) { } }
      drawArt(g, art, w, h, transparent ? 'contain' : 'cover-top');
      if (transparent) { try { g.filter = 'none'; } catch (e) { } }
      if (!transparent) {
        g.fillStyle = 'rgba(4,6,10,.62)'; g.fillRect(0, h - Math.max(26, h * .1), w, Math.max(26, h * .1));
        g.fillStyle = '#eef3fa'; g.textAlign = 'center';
        g.font = 'bold ' + Math.max(9, Math.floor(w * .11)) + 'px sans-serif';
        g.fillText(char.name, w / 2, h - Math.max(8, h * .028));
      }
      portraitCache[key] = cv;
      return cv;
    }

    if (!transparent) {
      var grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, look.outfit); grd.addColorStop(1, '#080a10');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,.05)';
      for (var i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, i * h / 6); g.lineTo(w, i * h / 6 - 20); g.stroke(); }
    }
    var cx = w / 2;
    // 背光
    var halo = g.createRadialGradient(cx, h * .34, 4, cx, h * .34, w * .62);
    halo.addColorStop(0, look.hair); halo.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.globalAlpha = .34; g.fillStyle = halo; g.fillRect(0, 0, w, h); g.restore();
    // 身体（纸片剪影）
    g.fillStyle = look.outfit + 'cc';
    g.beginPath();
    g.moveTo(cx - w * .12, h * .55);
    g.lineTo(cx + w * .12, h * .55);
    g.lineTo(cx + w * .30, h * .98);
    g.lineTo(cx - w * .30, h * .98);
    g.closePath(); g.fill();
    // 肩部装饰
    g.fillStyle = look.hair;
    g.beginPath(); g.moveTo(cx - w * .18, h * .56); g.lineTo(cx, h * .68); g.lineTo(cx + w * .18, h * .56); g.lineTo(cx + w * .10, h * .53); g.lineTo(cx - w * .10, h * .53); g.closePath(); g.fill();
    // 头
    g.fillStyle = '#d9d2cb';
    g.beginPath(); g.ellipse(cx, h * .34, w * .135, h * .105, 0, 0, Math.PI * 2); g.fill();
    // 发型：12 类形态 × 3 档长度/宽度
    var defs = lookDefs(char, look), shape = defs.style.shape || 'short';
    var L = defs.style.len || 1, W = defs.style.wide || 1;
    g.fillStyle = look.hair;
    g.beginPath(); g.ellipse(cx, h * .29, w * .155 * W, h * .105, 0, 0, Math.PI * 2); g.fill();
    if (shape === 'long' || shape === 'wave' || shape === 'braid' || shape === 'pony' || shape === 'bob') {
      var len = (shape === 'long' ? .30 : shape === 'bob' ? .16 : .24) * L;
      g.fillRect(cx - w * .155 * W, h * .29, w * .05 * W, h * len);
      g.fillRect(cx + w * .105 * W, h * .29, w * .05 * W, h * len);
      if (shape === 'pony') { g.beginPath(); g.ellipse(cx + w * .19, h * .42, w * .06, h * .14 * L, 0, 0, Math.PI * 2); g.fill(); }
      if (shape === 'wave' || shape === 'braid') {
        g.beginPath(); g.ellipse(cx - w * .155, h * .53, w * .055, h * .035, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(cx + w * .155, h * .53, w * .055, h * .035, 0, 0, Math.PI * 2); g.fill();
      }
    } else if (shape === 'twin' || shape === 'wispy') {
      g.beginPath(); g.ellipse(cx - w * .19 * W, h * .27, w * .07, h * .10 * L, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx + w * .19 * W, h * .27, w * .07, h * .10 * L, 0, 0, Math.PI * 2); g.fill();
    } else if (shape === 'bun' || shape === 'tie') {
      g.beginPath(); g.ellipse(cx, h * .17, w * .075 * W, h * .065 * L, 0, 0, Math.PI * 2); g.fill();
    } else if (shape === 'spiky') {
      for (var k = -2; k <= 2; k++) {
        g.beginPath(); g.moveTo(cx + k * w * .06 - w * .03, h * .26);
        g.lineTo(cx + k * w * .06, h * (.12 - .02 * L)); g.lineTo(cx + k * w * .06 + w * .03, h * .26); g.closePath(); g.fill();
      }
    } else if (shape === 'crop') {
      g.fillRect(cx - w * .14, h * .27, w * .28, h * .03);
    } else {
      g.fillRect(cx - w * .155 * W, h * .29, w * .05 * W, h * .20 * L);
      g.fillRect(cx + w * .105 * W, h * .29, w * .05 * W, h * .20 * L);
    }
    // 配饰：12 类 × 3 档配色
    var at = defs.acc.type || 'none';
    g.fillStyle = defs.acc.color || '#f6c177';
    if (at === 'pin') {
      g.fillRect(cx + w * .11, h * .25, w * .035, h * .055);
    } else if (at === 'scarf') {
      g.beginPath(); g.moveTo(cx - w * .14, h * .50); g.lineTo(cx + w * .14, h * .50); g.lineTo(cx + w * .06, h * .62); g.lineTo(cx, h * .56); g.lineTo(cx - w * .06, h * .62); g.closePath(); g.fill();
    } else if (at === 'hat') {
      g.beginPath(); g.ellipse(cx, h * .245, w * .18, h * .075, 0, Math.PI, 0); g.fill();
      g.fillRect(cx - w * .19, h * .24, w * .38, h * .025);
    } else if (at === 'glasses') {
      g.fillRect(cx - w * .09, h * .34, w * .075, h * .018);
      g.fillRect(cx + w * .015, h * .34, w * .075, h * .018);
      g.fillRect(cx - w * .015, h * .342, w * .03, h * .008);
    } else if (at === 'halo') {
      g.strokeStyle = g.fillStyle; g.lineWidth = Math.max(2, w * .02);
      g.beginPath(); g.ellipse(cx, h * .14, w * .18, h * .035, 0, 0, Math.PI * 2); g.stroke();
    } else if (at === 'earring') {
      g.beginPath(); g.ellipse(cx - w * .14, h * .37, w * .018, h * .026, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx + w * .14, h * .37, w * .018, h * .026, 0, 0, Math.PI * 2); g.fill();
    } else if (at === 'choker') {
      g.fillRect(cx - w * .075, h * .45, w * .15, h * .018);
    } else if (at === 'mask') {
      g.fillRect(cx - w * .08, h * .34, w * .16, h * .055);
    } else if (at === 'veil') {
      g.globalAlpha = .5; g.fillRect(cx - w * .16, h * .29, w * .07, h * .22); g.fillRect(cx + w * .09, h * .29, w * .07, h * .22); g.globalAlpha = 1;
    } else if (at === 'ribbon') {
      g.beginPath(); g.moveTo(cx - w * .12, h * .32); g.lineTo(cx - w * .22, h * .29); g.lineTo(cx - w * .12, h * .36); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(cx + w * .12, h * .32); g.lineTo(cx + w * .22, h * .29); g.lineTo(cx + w * .12, h * .36); g.closePath(); g.fill();
    } else if (at === 'crown') {
      g.beginPath(); g.moveTo(cx - w * .14, h * .22); g.lineTo(cx - w * .09, h * .14); g.lineTo(cx - w * .03, h * .20);
      g.lineTo(cx + w * .03, h * .13); g.lineTo(cx + w * .09, h * .20); g.lineTo(cx + w * .14, h * .22); g.closePath(); g.fill();
    }
    // 眼
    g.fillStyle = look.eye;
    g.fillRect(cx - w * .065, h * .345, w * .035, h * .012);
    g.fillRect(cx + w * .03, h * .345, w * .035, h * .012);
    if (!transparent) {
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, h - 34, w, 34);
      g.fillStyle = '#f0f4fa'; g.font = 'bold ' + Math.floor(w * .13) + 'px sans-serif';
      g.textAlign = 'center'; g.fillText(char.name, cx, h - 11);
      g.fillStyle = look.hair; g.font = Math.floor(w * .075) + 'px sans-serif';
      g.fillText(char.title.slice(0, 10), cx, h - 42);
    }
    portraitCache[key] = cv;
    return cv;
  }

  function portrait(char, w, h, transparent) {
    // 预览环境里图片可能跨域，canvas 被污染后 toDataURL() 会抛异常；
    // 此时直接回退到图片相对路径，<img>/background-image 仍可正常显示。
    try {
      return portraitCanvas(char, w, h, transparent).toDataURL();
    } catch (e) {
      var p = artPathOf(char);
      if (p) return p;
      // 无立绘时的纯色兜底（内联 SVG，不触发 canvas）
      var c1 = (char && char.c1) || '#4fd1c5';
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '">' +
        '<rect width="100%" height="100%" fill="#11151d"/>' +
        '<circle cx="' + (w / 2) + '" cy="' + (h * .35) + '" r="' + (w * .16) + '" fill="' + c1 + '"/>' +
        '</svg>');
    }
  }

  // ============================================================
  // 面板：总览
  // ============================================================
  function renderHome() {
    var p = S.pity, r = S.res;
    var next = p.count >= 63 ? (C.gacha.softRates[p.count] || 1) : C.gacha.baseRate;
    $('#panel').innerHTML =
      '<div class="sec-title">锚定局 · 第七执行科</div><div class="sec-sub">ECHO : ANCHOR / PROTOTYPE 0.1 — 地基与核心循环验证</div>' +
      '<div class="card hl"><h4>今日进度 <span>极简 3 分钟 / 标准 12 分钟</span></h4>' +
      '<div class="kv"><span>置换仪式 · 保底计数</span><b>' + p.count + ' / 80</b></div>' +
      '<div class="bar"><i style="width:' + (p.count / 80 * 100) + '%"></i></div>' +
      '<div class="kv"><span>当前单抽概率</span><b class="gold">' + (next * 100).toFixed(1) + '%</b></div>' +
      '<div class="kv"><span>大保底状态</span><b class="' + (p.guaranteeUP ? 'red' : 'accent') + '">' + (p.guaranteeUP ? '已触发 · 下次必 UP' : '未触发') + '</b></div>' +
      '<div class="kv"><span>锚石共鸣</span><b>' + Math.max.apply(null, S.stones.map(function (x) { return x.resonance; })) + ' / 40</b></div>' +
      '<div class="bar gold"><i style="width:' + clamp(Math.max.apply(null, S.stones.map(function (x) { return x.resonance; })) / 40 * 100, 0, 100) + '%"></i></div>' +
      '</div>' +
      '<div class="card"><h4>核心闭环</h4><p>① 置换仪式抽回死者 → ② 锚石洗词条提升战力 → ③ 回声带锄大地采集 → ④ 产出结晶与洗练剂 → 回到 ①。</p>' +
      '<div class="grid3">' +
      '<button class="btn sm" data-go="gacha">去置换</button>' +
      '<button class="btn gold sm" data-go="stone">洗锚石</button>' +
      '<button class="btn sm" data-go="map">去采集</button></div></div>' +
      '<div class="card warn"><h4>铁律一 · 置换律</h4><p>锚回一个死者，就必须交出一个活人对他的记忆。你抽到的每一个角色，都在世界的账本上留下一笔。</p>' +
      '<p class="muted">本次原型中，抽卡会真实扣减「残响结晶」，并把名字写入「遗忘墙」（日志）。</p></div>' +
      '<div class="card"><h4>原型状态</h4>' +
      '<div class="kv"><span>累计置换</span><b>' + S.stats.pulls + ' 抽 / ' + S.stats.five + ' 次五星</b></div>' +
      '<div class="kv"><span>锚石洗练</span><b>' + S.stats.rerolls + ' 次</b></div>' +
      '<div class="kv"><span>采集 / 击倒</span><b>' + S.stats.gathered + ' / ' + S.stats.kills + '</b></div>' +
      '<div class="kv"><span>本地存档</span><b class="accent">已启用 · localStorage</b></div></div>';
    $$('[data-go]').forEach(function (b) { b.onclick = function () { setTab(b.dataset.go); }; });
  }

  // ============================================================
  // 面板：置换仪式
  // ============================================================
  function rateAt(n) { return n >= C.gacha.hardPity ? 1 : (C.gacha.softRates[n] || C.gacha.baseRate); }

  function setGachaPool(p) {
    if (p !== 'featured' && p !== 'standard') return;
    S.gachaPool = p;
    save(true);
    log(S, '置换仪式切换至' + (p === 'standard' ? '普通池' : '限定池') + ' · 保底独立结算', 'g');
  }
  function addChar(ch) {
    var had = S.owned[ch.id];
    if (had) {
      had.copies++;
      had.shards = (had.shards || 0) + (ch.rarity === 5 ? 2 : 1);
      S.res.echo += ch.rarity === 5 ? 40 : 10;
      S.res.coin += ch.rarity === 5 ? 20000 : 5000;
    } else {
      S.owned[ch.id] = { copies: 1, level: 1, exp: 0, asc: 0, skill: 1, rank: 0, shards: 0 };
      if (S.team.length < 3) S.team.push(ch.id);
    }
    return !!had;
  }
  function showFiveChoice() {
    var layer = $('#reveal-layer');
    var pool = C.characters.filter(function (c) { return c.rarity === 5 && !c.story; });
    layer.innerHTML = '<div class="reveal-wrap"><div class="reveal-title">八 十 抽 · 任 选 五 星</div>' +
      '<div class="reveal-sub">普通置换的终点由你决定 · 选择一位五星锚回现世</div>' +
      '<div class="reveal-cards">' + pool.map(function (c, i) {
        return '<div class="reveal-card r5" data-choose="' + c.id + '" style="cursor:pointer">' +
          '<div class="art" style="background-image:url(' + portrait(c, 236, 300, false) + ')"></div>' +
          '<div class="nm">' + esc(c.name) + '</div><div class="rr">' + esc(c.element) + ' / ' + esc(c.role) + '</div></div>';
      }).join('') + '</div></div>';
    layer.classList.remove('hidden');
    $$('[data-choose]', layer).forEach(function (el) {
      el.onclick = function () {
        var c = byId(el.dataset.choose);
        var dup = addChar(c);
        log(S, '任选五星：' + c.name + (dup ? '（重锚 · 锚痕碎片 +2）' : '（首获）'), 'g');
        save(true); layer.classList.add('hidden'); layer.innerHTML = '';
        renderPanel(); toast('已锚回 ' + c.name, 'gold');
      };
    });
  }
  function doPull(times, pool) {
    pool = pool || S.gachaPool;
    var std = pool === 'standard';
    var cfg = std ? C.gacha.standard : C.gacha;
    var cost = times === 10 ? cfg.tenCost : cfg.cost;
    if (S.res.crystal < cost) { toast('残响结晶不足，去回声带采集或领取每日补给吧', 'red'); return; }
    S.res.crystal -= cost;
    var results = [], forcedFive = false;
    for (var i = 0; i < times; i++) {
      var ch, had, dup;
      if (std) {
        var ps = S.pityStd;
        ps.count++; ps.total++; S.stats.pulls++;
        var five = ps.count >= cfg.hardPity;
        if (five) { forcedFive = true; ps.count = 0; }
        var four = !five && (ps.fourCount >= cfg.guaranteeFour || Math.random() < cfg.fourRate);
        if (four) ps.fourCount = 0; else if (!five) ps.fourCount++;
        if (five) {
          S.stats.five++;
          results.push({ type: 'choice' });
          continue;
        } else if (four) {
          ch = pick(C.characters.filter(function (c) { return c.rarity === 4 && !c.story; }));
        } else {
          S.res.dust += 1; S.res.coin += 3000;
          results.push({ type: 'dust' });
          continue;
        }
      } else {
        S.pity.count++; S.pity.total++; S.stats.pulls++;
        var isFive = Math.random() < rateAt(S.pity.count);
        var isFour = false;
        if (!isFive) {
          S.pity.fourCount++;
          isFour = S.pity.fourCount >= C.gacha.fourStarGuarantee || Math.random() < 0.051;
          if (isFour) S.pity.fourCount = 0;
        }
        if (isFive) {
          S.pity.count = 0; S.pity.fourCount = 0; S.stats.five++;
          var up;
          if (S.pity.guaranteeUP || S.pity.loseStreak >= C.gacha.consecLossLimit) up = true;
          else if (Math.random() < C.gacha.upChance) up = true;
          else if (Math.random() < C.gacha.lossAutoCorrect) up = true;
          if (up) { S.pity.guaranteeUP = false; S.pity.loseStreak = 0; ch = byId(UP_ID); }
          else {
            S.pity.guaranteeUP = true; S.pity.loseStreak++;
            S.res.echo += C.gacha.lossCompensation;
            var fivePool = C.characters.filter(function (c) { return c.rarity === 5 && c.id !== UP_ID && !c.story; });
            ch = pick(fivePool);
            log(S, '置换歪了：' + ch.name + '。补偿余音 ×' + C.gacha.lossCompensation, 'r');
          }
        } else if (isFour) {
          ch = pick(C.characters.filter(function (c) { return c.rarity === 4 && !c.story; }));
        } else {
          S.res.dust += 1; S.res.coin += 3000;
          results.push({ type: 'dust' });
          continue;
        }
      }
      dup = addChar(ch);
      results.push({ type: 'char', ch: ch, dup: dup });
      log(S, '置换获得 ' + '★'.repeat(ch.rarity) + ' ' + ch.name + (dup ? '（重锚 +1）' : '（首获）'), ch.rarity === 5 ? 'g' : '');
    }
    save(true);
    // 动画按本次最高星级播放；十连只播一次，随后照常结算
    var top = null;
    results.forEach(function (r) {
      if (r.type === 'choice') { if (!top || 5 > top.rarity) top = byId(UP_ID); }
      else if (r.type === 'char' && (!top || r.ch.rarity > top.rarity)) top = r.ch;
    });
    if (top) { var ap = artPathOf(top); if (ap) loadArt(ap); }
    var settle = function () {
      if (forcedFive) showFiveChoice();
      else showReveal(results);
      renderPanel();
    };
    setTimeout(function () {
      startCine('pull', { rarity: top ? top.rarity : 3, ch: top, results: results, onEnd: settle });
    }, top ? 360 : 0);
  }

  function showReveal(results) {
    var layer = $('#reveal-layer');
    var cards = results.map(function (r, i) {
      if (r.type === 'dust') return '<div class="reveal-card"><div class="art" style="display:grid;place-items:center;color:#5d687e;font-size:30px">·</div><div class="nm">记忆残片</div><div class="rr">缄默币 +3,000</div></div>';
      if (r.type === 'choice') return '<div class="reveal-card r5"><div class="art" style="display:grid;place-items:center;font-size:34px">✦</div><div class="nm">任选五星</div><div class="rr">80 抽保底 · 即将选择</div></div>';
      var c = r.ch;
      return '<div class="reveal-card r' + c.rarity + '">' +
        '<div class="art" style="background-image:url(' + portrait(c, 236, 300, false) + ')"></div>' +
        '<div class="nm">' + esc(c.name) + (r.dup ? ' <span class="muted">重锚</span>' : '') + '</div>' +
        '<div class="rr">' + '★'.repeat(c.rarity) + ' · ' + esc(c.element) + ' / ' + esc(c.role) + '</div></div>';
    }).join('');
    layer.innerHTML = '<div class="reveal-wrap"><div class="reveal-title">置 换 仪 式</div>' +
      '<div class="reveal-sub">每锚回一个名字，世界就忘记一件事</div>' +
      '<div class="reveal-cards">' + cards + '</div>' +
      '<button class="btn primary" id="reveal-close" style="margin-top:26px">确认 · 承记账目</button></div>';
    layer.classList.remove('hidden');
    $('#reveal-close').onclick = function () { layer.classList.add('hidden'); layer.innerHTML = ''; };
  }

  function renderGacha() {
    syncNetTime();
    var up = byId(UP_ID), p = S.pity, ps = S.pityStd;
    var std = S.gachaPool === 'standard';
    var cfg = std ? C.gacha.standard : C.gacha;
    var count = std ? ps.count : p.count;
    var nowT = netNow();
    var todayKey = dayKeyOf(nowT);
    var claimedToday = S.dailyDay === todayKey;
    var waitMs = Math.max(0, nextMidnight(nowT) - nowT);
    $('#panel').innerHTML =
      '<div class="sec-title">置换仪式</div><div class="sec-sub">GACHA / LAW OF SUBSTITUTION</div>' +
      '<div class="card hl"><h4>置换池 <span>两类仪式 · 保底独立计算</span></h4>' +
      '<div class="pool-tabs">' +
      '<button class="pool-btn ' + (!std ? 'active' : '') + '" data-pool="featured"><b>限定</b><small>沉钟 UP · 80 硬保底</small></button>' +
      '<button class="pool-btn ' + (std ? 'active' : '') + '" data-pool="standard"><b>普池</b><small>四星为主 · 80 任选五星</small></button></div>' +
      '<div class="kv"><span>当前卡池</span><b class="accent">' + (std ? '普通置换池' : '限定 · 沉钟 UP') + '</b></div>' +
      '<div class="kv"><span>保底计数</span><b>' + count + ' / ' + cfg.hardPity + ' <span class="muted">（' + (std ? '普池' : '限定池') + '独立）</span></b></div>' +
      '<p class="muted">' + (std
        ? '普通池以四星为主（约 22%），五星基础 0.4%，80 抽必得「任选五星」——由你亲自指定角色。'
        : '限定池 63 抽起软保底陡升，80 抽硬保底；50/50 含 10% 自动纠正，歪两次必 UP。') + '</p></div>' +
      '<div class="card gold"><h4>' + (std ? '普通池 · 累计进度' : '本期 UP · 沉钟') + ' <span>' + (std ? '任选五星保底' : '限定 · 时 / 破坏主C') + '</span></h4>' +
      (std ? '' :
        '<div class="row"><div style="width:92px;height:120px;background-image:url(' + portrait(up, 184, 240, false) + ');background-size:cover;background-position:top center;border:1px solid var(--acc2)"></div>' +
        '<div style="flex:1"><p style="margin-top:0">“她是历代锚定者里唯一自愿走进装置的那个，但她走错了层，卡在第七层守了 400 年。她还在等换班。”</p>' +
        '<span class="tag s5">★★★★★</span><span class="tag el">时</span><span class="tag">主C·爆发</span></div></div>') +
      '</div>' +
      '<div class="card hl"><h4>保底状态</h4>' +
      '<div class="kv"><span>距离硬保底</span><b>' + (cfg.hardPity - count) + ' 抽</b></div>' +
      '<div class="bar"><i style="width:' + (count / cfg.hardPity * 100) + '%"></i></div>' +
      (std
        ? '<div class="kv"><span>四星保底</span><b>' + ps.fourCount + ' / ' + cfg.guaranteeFour + '</b></div>' +
          '<div class="kv"><span>80 抽奖励</span><b class="gold">任选一位五星角色</b></div>'
        : '<div class="kv"><span>小保底</span><b class="' + (p.guaranteeUP ? 'red' : 'accent') + '">' + (p.guaranteeUP ? '大保底 · 必出 UP' : '50/50（含 10% 自动纠正）') + '</b></div>' +
          '<div class="kv"><span>连续歪</span><b>' + p.loseStreak + ' / 2</b></div>' +
          '<div class="kv"><span>余音</span><b>' + fmt(S.res.echo) + ' / 200 可换当期 UP</b></div>') +
      '</div>' +
      '<div class="card"><div class="row"><button class="btn" id="pull1">置换 ×1 <span class="muted">✧' + cfg.cost + '</span></button>' +
      '<button class="btn primary" id="pull10">置换 ×10 <span>✧' + fmt(cfg.tenCost) + '</span></button></div>' +
      '<p class="muted" style="margin-top:10px">当前持有残响结晶：✧ ' + fmt(S.res.crystal) + '</p></div>' +
      '<div class="card warn"><h4>每日补给 · 不可作弊</h4>' +
      '<div class="kv"><span>每日 00:00 刷新（网络时间）</span><b class="gold">✧ ' + fmt(C.daily.crystal) + '</b></div>' +
      '<div class="kv"><span>下次可领</span><b>' + (claimedToday ? '明日 00:00 · 还剩 ' + fmtDayWait(waitMs) : '现在') + '</b></div>' +
      '<button class="btn gold sm" id="daily-claim" ' + (claimedToday ? 'disabled' : '') + '>领取每日补给</button>' +
      '<p class="muted">按网络时间判定，跨过本地 0 点即刷新领取机会；存档带校验签名，篡改数值或回拨系统时间会让存档直接格式化。</p></div>' +
      (std ? '' :
        '<div class="card"><h4>余音兑换</h4><div class="row"><span>200 余音 → 当期限定「沉钟」</span>' +
        '<button class="btn gold sm" id="ex-up" ' + (S.res.echo < 200 ? 'disabled' : '') + '>兑换</button></div></div>');
    $$('[data-pool]').forEach(function (el) {
      el.onclick = function () {
        if (S.gachaPool === el.dataset.pool) return;
        setGachaPool(el.dataset.pool);
        renderPanel(); toast('已切换至' + (el.dataset.pool === 'standard' ? '普通池 · 保底 ' + S.pityStd.count : '限定池 · 保底 ' + S.pity.count), 'gold');
      };
    });
    $('#pull1').onclick = function () { doPull(1, S.gachaPool); };
    $('#pull10').onclick = function () { doPull(10, S.gachaPool); };
    $('#daily-claim').onclick = function () { claimDaily(); };
    var ex = $('#ex-up');
    if (ex) ex.onclick = function () {
      if (S.res.echo < 200) return;
      S.res.echo -= 200;
      var c = byId(UP_ID);
      var had = addChar(c);
      log(S, '余音兑换：沉钟' + (had ? '（重锚）' : ''), 'g'); save(true); renderPanel(); toast('沉钟已锚回现世', 'gold');
    };
  }

  // ============================================================
  // 面板：锚定局补给站
  // ============================================================
  function renderSupply() {
    syncNetTime();
    var now = netNow(), today = supplyDay(), left = fmtDayWait(nextMidnight(now) - now);
    var bought = tonicToday(), passLeft = supplyLeft('passUntil'), contractLeft = supplyLeft('contractUntil');
    var passClaimed = S.supply.passDay === today, contractClaimed = S.supply.contractDay === today;
    var canTonic = bought < C.supply.tonic.dayLimit && S.res.crystal >= C.supply.tonic.cost && S.res.stamina < 200;
    var canPerm = S.res.perm < C.supply.perm.cap && S.res.crystal >= C.supply.perm.cost;
    var el = $('#panel');
    el.innerHTML =
      '<div class="sec-title">锚定局补给站</div><div class="sec-sub">SUPPLY STATION / 结晶只买时间与便利</div>' +
      '<div class="card hl"><h4>物资调配处 <span>白鹿：这东西不该给你</span></h4>' +
      '<div class="kv"><span>持有残响结晶</span><b class="gold">✧ ' + fmt(S.res.crystal) + '</b></div>' +
      '<div class="kv"><span>锚定力 / 深潜许可</span><b>' + S.res.stamina + ' / 200　·　▣ ' + S.res.perm + ' / ' + C.supply.perm.cap + '</b></div>' +
      '<div class="kv"><span>每日次数重置</span><b>网络时间 00:00 · 还剩 ' + left + '</b></div>' +
      '<p class="muted">锚定局内部给记录员的物资调配处。只兑换时间效率、通行资格与便利功能：角色、深潜卡牌、护装成品与种菜加速一律不售。</p></div>' +

      '<div class="card"><h4>锚定醒液 <span>提神药剂 · 即时折算锚定力</span></h4>' +
      '<div class="kv"><span>效果</span><b class="accent">每瓶回复 ' + C.supply.tonic.gain + ' 点锚定力（上限 200）</b></div>' +
      '<div class="kv"><span>定价</span><b class="gold">✧ ' + fmt(C.supply.tonic.cost) + ' / 瓶</b></div>' +
      '<div class="kv"><span>今日已购</span><b>' + bought + ' / ' + C.supply.tonic.dayLimit + ' 瓶 <span class="muted">（每周无上限）</span></b></div>' +
      '<div class="bar"><i style="width:' + (bought / C.supply.tonic.dayLimit * 100) + '%"></i></div>' +
      '<button class="btn gold sm" id="buy-tonic" ' + (canTonic ? '' : 'disabled') + '>购买 1 瓶</button>' +
      '<p class="muted">每日 10 瓶上限按网络时间 0 点重置；锚定力已满时暂停售卖，避免结晶浪费。</p></div>' +

      '<div class="card"><h4>深潜许可 <span>回声深潜门票</span></h4>' +
      '<div class="kv"><span>定价</span><b class="gold">✧ ' + fmt(C.supply.perm.cost) + ' / 张</b></div>' +
      '<div class="kv"><span>持有 / 上限</span><b>▣ ' + S.res.perm + ' / ' + C.supply.perm.cap + '</b></div>' +
      '<button class="btn gold sm" id="buy-perm" ' + (canPerm ? '' : 'disabled') + '>购买 1 张</button>' +
      '<p class="muted">许可不设每日限购，仅受持有上限约束。进入深潜时消耗 1 张。</p></div>' +

      '<div class="card hl"><h4>锚定月契 <span>' + (contractLeft ? '有效期剩余 ' + contractLeft + ' 天' : '30 天契约 · 不奖励结晶') + '</span></h4>' +
      '<div class="kv"><span>签约价格</span><b class="gold">✧ ' + fmt(C.supply.contract.cost) + '</b></div>' +
      '<div class="kv"><span>每日可领</span><b>锚定醒液 ×' + C.supply.contract.daily.tonic + ' + 缄默币 ' + fmt(C.supply.contract.daily.coin) + ' + 洗练剂 ×' + C.supply.contract.daily.polish + '</b></div>' +
      '<div class="kv"><span>今日状态</span><b>' + (contractLeft ? (contractClaimed ? '已领取 · 明日 00:00 刷新' : '可领取（剩 ' + left + '）') : '未签约') + '</b></div>' +
      '<div class="row"><button class="btn gold sm" id="buy-contract" ' + (contractLeft ? 'disabled' : '') + '>签订月契</button>' +
      '<button class="btn sm" id="claim-contract" ' + (!contractLeft || contractClaimed ? 'disabled' : '') + '>领取今日奖励</button></div>' +
      '<p class="muted">每日奖励按网络时间 0 点重置；月契不含残响结晶。醒液即时折算为锚定力，受 200 上限约束。</p></div>' +

      '<div class="card hl"><h4>深潜通行令 <span>' + (passLeft ? '有效期剩余 ' + passLeft + ' 天' : '14 天一期 · 溺域通行资格') + '</span></h4>' +
      '<div class="kv"><span>开通价格</span><b class="gold">✧ ' + fmt(C.supply.pass.cost) + '</b></div>' +
      '<div class="kv"><span>付费权益</span><b class="accent">每日 0 点可领 ' + C.supply.pass.freePermDaily + ' 张免费深潜许可</b></div>' +
      '<div class="kv"><span>今日状态</span><b>' + (passLeft ? (passClaimed ? '已领取 · 明日 00:00 刷新' : '可领取（剩 ' + left + '）') : '未开通') + '</b></div>' +
      '<div class="row"><button class="btn gold sm" id="buy-pass" ' + (passLeft ? 'disabled' : '') + '>开通通行令</button>' +
      '<button class="btn sm" id="claim-pass" ' + (!passLeft || passClaimed ? 'disabled' : '') + '>领取免费许可</button></div>' +
      '<p class="muted">许可持有上限 ' + C.supply.perm.cap + ' 张；免费许可与购买许可共用上限，满额时请先消耗。</p></div>' +

      '<div class="card"><h4>溺域衣装 <span>皮肤只改变视觉 · 不带战斗数值</span></h4>' +
      '<div class="kv"><span>当前穿着</span><b class="accent">' + (S.skin.equipped && skinById(S.skin.equipped) ? skinById(S.skin.equipped).name : '默认外观') + '</b></div>' +
      '<div class="kv"><span>售价</span><b class="gold">✧ ' + fmt(C.skins[0].price) + ' / 套（男女各一张）</b></div>' +
      '<div class="skin-grid">' + C.skins.map(function (sk) {
        var own = !!S.skin.owned[sk.id], on = S.skin.equipped === sk.id;
        return '<div class="skin-item ' + (on ? 'on' : '') + '" style="--sk:' + sk.color + '">' +
          '<div class="skin-name">' + esc(sk.name) + '</div>' +
          '<div class="skin-desc">' + esc(sk.desc) + '</div>' +
          '<div class="skin-fx">' + esc(sk.fx) + '</div>' +
          '<button class="btn sm ' + (on ? 'primary' : 'gold') + '" data-skin="' + sk.id + '">' +
          (on ? '穿着中' : own ? '换上' : '✧ ' + fmt(sk.price)) + '</button></div>';
      }).join('') + '</div>' +
      '<p class="muted">穿上后角色周身粒子、地面符文、技能染色、天空球与地图氛围会切换到对应主题；再次点击「穿着中」可恢复默认外观。切换性别会自动使用同套衣装的另一张立绘。</p></div>' +

      '<div class="card hl"><h4>锚定足印 <span>脚下光环 · 每个角色可单独穿戴</span></h4>' +
      '<div class="kv"><span>当前选择</span><b class="accent">' + esc((byId(fpCharId()) || {}).name || '主角') + '</b></div>' +
      '<div class="row" style="flex-wrap:wrap;gap:6px">' +
        (S.team || []).map(function (id) {
          var ch = byId(id); if (!ch) return '';
          return '<button class="btn sm ' + (fpCharId() === id ? 'primary' : '') + '" data-fpchar="' + id + '">' + esc(ch.name) + '</button>';
        }).join('') +
      '</div>' +
      '<div class="skin-grid">' + (C.footprints || []).map(function (f) {
        var own = !!S.fp.owned[f.id], on = S.fp.worn[fpCharId()] === f.id;
        return '<div class="skin-item ' + (on ? 'on' : '') + '" style="--sk:' + f.color + '">' +
          '<div class="skin-name">' + esc(f.name) + '</div>' +
          '<div class="skin-desc">' + esc(f.desc) + '</div>' +
          '<div class="skin-fx">' + (own ? '已解锁' : '未解锁') + '</div>' +
          '<button class="btn sm ' + (on ? 'primary' : 'gold') + '" data-fp="' + f.id + '">' +
          (on ? '脱下' : own ? '穿上' : '✧ ' + fmt(f.price)) + '</button></div>';
      }).join('') + '</div>' +
      '<p class="muted">足印只改变脚下光环的视觉，不带战斗数值；同一款足印购买后可由任意角色分别穿戴，换角色后需要重新选择。</p></div>' +

      '<div class="card hl"><h4>回响背载 <span>背上光翼 · 6000 / 款 · 换色 3000 / 次</span></h4>' +
      '<div class="kv"><span>当前选择</span><b class="accent">' + esc((byId(bkCharId()) || {}).name || '主角') + '</b></div>' +
      '<div class="row" style="flex-wrap:wrap;gap:6px">' +
        (S.team || []).map(function (id) {
          var ch = byId(id); if (!ch) return '';
          return '<button class="btn sm ' + (bkCharId() === id ? 'primary' : '') + '" data-bkchar="' + id + '">' + esc(ch.name) + '</button>';
        }).join('') +
      '</div>' +
      '<div class="skin-grid">' + (C.backs || []).map(function (b) {
        var own = !!S.bk.owned[b.id];
        var w = S.bk.worn[bkCharId()] || null;
        var on = !!(w && w.id === b.id);
        var dots = '';
        if (on) {
          var curColor = typeof w.c === 'string' ? w.c : ((b.colors && b.colors[w.c || 0]) || '#ffffff');
          dots = '<div class="row" style="gap:6px;align-items:center;margin:6px 0 8px">' +
            '<input type="color" data-bkcustom value="' + curColor + '" style="width:34px;height:26px;padding:0;border:1px solid rgba(255,255,255,.2);background:none;cursor:pointer">' +
            '<button class="btn sm" data-bkapply>自定义换色 ✧3000</button></div>';
        }
        return '<div class="skin-item ' + (on ? 'on' : '') + '" style="--sk:' + ((b.colors && b.colors[0]) || '#888') + '">' +
          '<div class="skin-name">' + esc(b.name) + '</div>' +
          '<div class="skin-desc">' + esc(b.desc) + '</div>' +
          '<div class="skin-fx">' + (own ? '已解锁' : '未解锁') + '</div>' + dots +
          '<button class="btn sm ' + (on ? 'primary' : 'gold') + '" data-bk="' + b.id + '">' +
          (on ? '脱下' : own ? '穿上' : '✧ ' + fmt(b.price)) + '</button></div>';
      }).join('') + '</div>' +
      '<p class="muted">背载只改变背部光翼外观，不带战力；同一款买一次，各角色可分别穿戴。换色按次收费 3000 残响结晶。</p></div>' +

      '<div class="card hl"><h4>锚定载具 <span>溺域浮筏皮肤 · 含上坐骑动作与特效</span></h4>' +
      '<div class="skin-grid">' + (C.mounts || []).map(function (m) {
        var own = !!S.mt.owned[m.id], on = S.mt.equipped === m.id;
        var picker = on
          ? '<div class="row" style="gap:6px;align-items:center;margin:6px 0 8px">' +
            '<input type="color" data-mtcolor value="' + mountColor(m.id) + '" style="width:34px;height:26px;padding:0;border:1px solid rgba(255,255,255,.2);background:none;cursor:pointer">' +
            '<button class="btn sm" data-mtapply>染色 ✧5000</button></div>'
          : '';
        return '<div class="skin-item ' + (on ? 'on' : '') + '">' +
          '<div class="skin-name">' + esc(m.name) + '</div>' +
          '<div class="skin-desc">' + esc(m.desc) + '</div>' +
          '<div class="skin-fx">' + (own ? '已解锁' : '未解锁') + '</div>' + picker +
          '<button class="btn sm ' + (on ? 'primary' : 'gold') + '" data-mt="' + m.id + '">' +
          (on ? '脱下' : own ? '装备' : '✧ ' + fmt(m.price)) + '</button></div>';
      }).join('') + '</div>' +
      '<p class="muted">装备后按 P 召唤即为此外观，E 升空自动切换对应坐姿，下坐骑恢复默认动作。RGB 染色每次 5000 残响结晶。</p></div>' +

      '<div class="card warn"><h4>补给站红线</h4>' +
      '<p class="muted">不出售深潜卡牌、护装成品、锚器、角色或角色碎片，也不出售攻击 / 暴击等直接数值与种菜钓鱼加速。商店只影响时间效率与便利，玩法产出仍来自玩法本身。</p></div>';

    function bind(id, fn) { var b = $('#' + id); if (b) b.onclick = fn; }
    bind('buy-tonic', buySupplyTonic);
    bind('buy-perm', buySupplyPerm);
    bind('buy-contract', buySupplyContract);
    bind('claim-contract', claimContractDaily);
    bind('buy-pass', buySupplyPass);
    bind('claim-pass', claimPassPerm);
    $$('[data-skin]').forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.skin;
        if (S.skin.equipped === id) equipSkin('');
        else buySkin(id);
      };
    });
    $$('[data-fpchar]').forEach(function (b) {
      b.onclick = function () { fpSel = b.dataset.fpchar; renderSupply(); };
    });
    $$('[data-fp]').forEach(function (b) {
      b.onclick = function () { toggleFootprint(b.dataset.fp); };
    });
    $$('[data-bkchar]').forEach(function (b) {
      b.onclick = function () { bkSel = b.dataset.bkchar; renderSupply(); };
    });
    $$('[data-bk]').forEach(function (b) {
      b.onclick = function () { toggleBack(b.dataset.bk); };
    });
    $$('[data-bkcolor]').forEach(function (b) {
      b.onclick = function () { recolorBack(+b.dataset.bkcolor); };
    });
    $$('[data-bkapply]').forEach(function (b) {
      b.onclick = function () {
        var card = b.closest('.skin-item');
        var input = card ? card.querySelector('[data-bkcustom]') : null;
        if (input) recolorBack(input.value);
      };
    });
    $$('[data-mt]').forEach(function (b) {
      b.onclick = function () { toggleMount(b.dataset.mt); };
    });
    $$('[data-mtapply]').forEach(function (b) {
      b.onclick = function () {
        var card = b.closest('.skin-item');
        var input = card ? card.querySelector('[data-mtcolor]') : null;
        if (input) recolorMount(input.value);
      };
    });
  }

  // ============================================================
  // 面板：锚石洗练
  // ============================================================
  function statDef(k) { return C.stone.subStats.filter(function (x) { return x.key === k; })[0]; }
  function rerollSubs(s, mode, targetKey) {
    var q = C.stone.qualities.filter(function (x) { return x.key === s.q; })[0];
    var forced = false;
    if (mode === 'reroll') {
      s.resonance++;
      // 累计到 40 次后，下一次重铸触发保底（第 41 次），随后清零
      forced = s.resonance > C.stone.pityLimit;
      if (forced) s.resonance = 0;
    }
    var subs = s.subs.map(function (sub) { return { k: sub.k, t: sub.t, v: sub.v }; });
    var pool = C.stone.subStats.slice();
    for (var i = 0; i < subs.length; i++) {
      if ((mode === 'lock' && i === s.lock) || mode === 'shape') continue;
      if (mode === 'target' && i === s.lock && targetKey) {
        var d = statDef(targetKey);
        subs[i] = { k: d.key, t: d.name, v: Math.round(rand(d.a[0], d.a[1]) * q.mult * 10) / 10 };
        continue;
      }
      if (forced && i < 3) {
        var expKeys = S.expect;
        var ed = statDef(expKeys[i % expKeys.length]);
        subs[i] = { k: ed.key, t: ed.name, v: Math.round(rand(ed.a[0], ed.a[1]) * q.mult * 10) / 10 };
        continue;
      }
      var total = pool.reduce(function (a, b) { return a + b.weight; }, 0);
      var r = Math.random() * total, idx = 0;
      for (var j = 0; j < pool.length; j++) { r -= pool[j].weight; if (r <= 0) { idx = j; break; } }
      var st = pool.splice(idx, 1)[0];
      if (!st) { st = pick(C.stone.subStats); }
      subs[i] = { k: st.key, t: st.name, v: Math.round(rand(st.a[0], st.a[1]) * q.mult * 10) / 10 };
    }
    s.subs = subs;
    return forced;
  }

  function doReroll(mode) {
    var s = S.stones[S.selStone];
    if (!s) { toast('没有选中的锚石', 'red'); return; }
    var cost = C.stone.cost[mode];
    if (mode === 'target' && S.weeklyTarget >= C.stone.targetWeekly) { toast('定向置换本周已达上限（5 次）', 'red'); return; }
    if (S.res.polish < cost.polish || S.res.coin < cost.coin) { toast('洗练剂或缄默币不足', 'red'); return; }
    S.res.polish -= cost.polish; S.res.coin -= cost.coin;
    if (mode === 'target') S.weeklyTarget++;
    var forced = rerollSubs(s, mode, S.targetKey || S.expect[0]);
    S.stats.rerolls++;
    questProgress('reroll', 1);
    log(S, '锚石 [' + s.q + '] ' + (mode === 'reroll' ? '重铸' : mode === 'lock' ? '锁条重铸' : mode === 'target' ? '定向置换' : '数值重塑') + (forced ? ' · 触发 40 次共鸣保底！' : ''), forced ? 'g' : '');
    save(true); renderPanel();
    if (forced) toast('共鸣保底触发：至少 3 条命中期望词条', 'gold');
  }

  function renderStone() {
    var s = S.stones[S.selStone] || S.stones[0];
    if (!s) { $('#panel').innerHTML = '<div class="card">暂无锚石</div>'; return; }
    var q = C.stone.qualities.filter(function (x) { return x.key === s.q; })[0];
    var list = S.stones.map(function (x, i) {
      var qq = C.stone.qualities.filter(function (z) { return z.key === x.q; })[0];
      return '<div class="stone-item ' + (i === S.selStone ? 'sel' : '') + '" data-stone="' + i + '">' +
        '<div class="stone-gem" style="color:' + qq.color + '"><span>' + x.q + '</span></div>' +
        '<div style="flex:1"><b>' + x.main.t + ' ' + x.main.v + '%</b><div class="muted">' + x.subs.map(function (b) { return b.t + ' ' + b.v + '%'; }).join(' · ') + '</div></div>' +
        '<span class="muted">' + x.resonance + '/40</span></div>';
    }).join('');
    var subRows = s.subs.map(function (b, i) {
      var d = statDef(b.k);
      return '<div class="subrow ' + (i === s.lock ? 'locked' : '') + '" data-sub="' + i + '">' +
        '<span style="color:' + (d ? d.color : '#8b95ab') + '">' + esc(b.t) + ' <b>' + b.v + '%</b></span>' +
        '<span class="lock">' + (i === s.lock ? '🔒 已选' : '点击选为锁定/定向') + '</span></div>';
    }).join('');
    var expectBtns = C.stone.subStats.map(function (d) {
      var on = S.expect.indexOf(d.key) >= 0;
      return '<button class="tag expect-btn ' + (on ? 's5' : '') + '" data-expect="' + d.key + '" style="cursor:pointer;background:' + (on ? 'rgba(246,193,119,.12)' : 'transparent') + '">' + d.name + '</button>';
    }).join('');
    $('#panel').innerHTML =
      '<div class="sec-title">锚石洗练</div><div class="sec-sub">ANCHOR STONE / 40 次共鸣保底 · 跨石继承 50%</div>' +
      '<div class="card"><h4>锚石仓库 <span>' + S.stones.length + ' 件</span></h4>' + list +
      '<button class="btn sm" id="new-stone" style="margin-top:6px">凝成新锚石 <span class="muted">✦1 + ◆40,000</span></button></div>' +
      '<div class="card hl" style="border-left-color:' + q.color + '"><h4>' + q.name + '级锚石 · 主词条 ' + esc(s.main.t) + ' ' + s.main.v + '%</h4>' +
      subRows +
      '<div class="kv" style="margin-top:12px"><span>共鸣累计</span><b>' + s.resonance + ' / 40</b></div>' +
      '<div class="bar gold"><i style="width:' + (s.resonance / 40 * 100) + '%"></i></div>' +
      '<p class="muted">选定期望词条（保底触发时保证 ≥3 条命中）：' + expectBtns + '</p>' +
      '</div>' +
      '<div class="card"><h4>洗练方式</h4>' +
      '<div class="grid2">' +
      '<button class="btn sm" data-reroll="reroll">重铸 <span class="muted">✦' + C.stone.cost.reroll.polish + ' ◆' + (C.stone.cost.reroll.coin / 10000) + '万</span></button>' +
      '<button class="btn sm" data-reroll="lock">锁条重铸 <span class="muted">✦' + C.stone.cost.lock.polish + ' ◆' + (C.stone.cost.lock.coin / 10000) + '万</span></button>' +
      '<button class="btn gold sm" data-reroll="target">定向置换 <span class="muted">✦' + C.stone.cost.target.polish + ' ◆' + (C.stone.cost.target.coin / 10000) + '万 · 周' + S.weeklyTarget + '/5</span></button>' +
      '<button class="btn sm" data-reroll="shape">数值重塑 <span class="muted">✦' + C.stone.cost.shape.polish + ' ◆' + (C.stone.cost.shape.coin / 10000) + '万</span></button></div>' +
      '<p class="muted">持有洗练剂 ✦' + S.res.polish + ' · 缄默币 ◆' + fmt(S.res.coin) + '。点击副词条可设为锁定项 / 定向替换项。</p></div>' +
      '<div class="card warn"><h4>为什么保底很重要</h4><p>把「可能永远洗不出」变成「最多再洗 N 次」。共鸣进度跨锚石继承 50%，新凝成的锚石会继承当前最高进度的一半。</p></div>';
    $$('[data-stone]').forEach(function (el) { el.onclick = function () { S.selStone = +el.dataset.stone; renderPanel(); }; });
    $$('[data-sub]').forEach(function (el) { el.onclick = function () { s.lock = s.lock === +el.dataset.sub ? -1 : +el.dataset.sub; renderPanel(); }; });
    $$('[data-expect]').forEach(function (el) {
      el.onclick = function () {
        var k = el.dataset.expect, idx = S.expect.indexOf(k);
        if (idx >= 0) { if (S.expect.length > 1) S.expect.splice(idx, 1); }
        else if (S.expect.length < 2) S.expect.push(k);
        else S.expect[1] = k;
        S.targetKey = S.expect[0];
        save(true); renderPanel();
      };
    });
    $$('[data-reroll]').forEach(function (el) { el.onclick = function () { doReroll(el.dataset.reroll); }; });
    $('#new-stone').onclick = function () {
      if (S.res.polish < 1 || S.res.coin < 40000) { toast('洗练剂或缄默币不足', 'red'); return; }
      S.res.polish--; S.res.coin -= 40000;
      var maxRes = Math.max.apply(null, S.stones.map(function (x) { return x.resonance; }));
      var n = genStone('C');
      n.resonance = Math.floor(maxRes * .5);
      S.stones.push(n); S.selStone = S.stones.length - 1;
      log(S, '凝成新锚石，继承共鸣 ' + n.resonance + '/40', 'g'); save(true); renderPanel();
    };
  }

  // ============================================================
  // 面板：角色 / 地图 / 背包 / 日志
  // ============================================================
  // ============================================================
  // 角色培养：锚定深度（等级）/ 深度锚固（突破）/ 锚定技艺（技能）
  // ============================================================
  var TR = C.training;
  function levelCap(o) { return TR.levelCapBase + (o.asc || 0) * TR.levelCapStep; }
  function expNeed(lv) { return Math.round(120 + lv * 85); }
  function charPower(id) {
    var o = S.owned[id]; if (!o) return 1;
    var relicLv = 0;
    if (S.relics && S.relics[id]) Object.keys(S.relics[id]).forEach(function (k) { relicLv += S.relics[id][k] || 0; });
    var wep = (S.weapons && S.weapons[id] && S.weapons[id].level) || 0;
    var bond = (S.bonds && S.bonds[id] && S.bonds[id].value) || 0;
    return 1 + (o.level - 1) * .03 + (o.asc || 0) * .07 + ((o.skill || 1) - 1) * .02 +
      (o.rank || 0) * G.rankPower + relicLv * .012 + wep * .018 + bond * C.bonds.powerPerBond;
  }
  function rankUp(id) {
    var o = S.owned[id]; if (!o) return;
    if ((o.rank || 0) >= G.rankMax) { toast('锚痕已开满六道', 'gold'); return; }
    var need = G.rankShardsBase + (o.rank || 0) * G.rankShardsStep;
    if ((o.shards || 0) < need) { toast('锚痕碎片不足（需 ' + need + '）· 重复置换可获得', 'red'); return; }
    if (S.res.expBook < G.rankNeedExpBook) { toast('记忆沉淀不足（需 ' + G.rankNeedExpBook + '）', 'red'); return; }
    o.shards -= need; o.rank = (o.rank || 0) + 1; S.res.expBook -= G.rankNeedExpBook;
    syncHp(); log(S, byId(id).name + ' 开启第 ' + o.rank + ' 道锚痕 · ' + C.imprint.names[o.rank - 1], 'g');
    save(true); renderPanel(); toast(byId(id).name + ' 锚痕 ' + o.rank + '/' + G.rankMax + ' · 战力与锚体上限提升', 'gold');
  }
  function gainExp(id, amount) {
    var o = S.owned[id]; if (!o) return 0;
    var cap = levelCap(o), ups = 0;
    if (o.level >= cap) { o.exp = Math.min(o.exp + amount, expNeed(o.level)); return 0; }
    o.exp += amount;
    while (o.level < cap && o.exp >= expNeed(o.level)) { o.exp -= expNeed(o.level); o.level++; ups++; }
    if (o.level >= cap) o.exp = Math.min(o.exp, expNeed(o.level));
    return ups;
  }
  function useExpBook(id) {
    var o = S.owned[id]; if (!o) return;
    if (o.level >= levelCap(o)) { toast('已达当前锚定深度上限 · 先做深度锚固', 'red'); return; }
    if (S.res.expBook <= 0) { toast('记忆沉淀不足 · 去「沉淀之庭」获取', 'red'); return; }
    S.res.expBook--;
    var ups = gainExp(id, TR.expPerBook);
    syncHp();
    log(S, byId(id).name + ' 锚定深度 +' + TR.expPerBook + ' 记忆沉淀' + (ups ? '（提升 ' + ups + ' 级）' : ''), 'g');
    save(true); renderPanel();
    toast(byId(id).name + ' 锚定深度 ' + (ups ? '提升 ' + ups + ' 级' : '经验 +' + TR.expPerBook), 'gold');
  }
  function ascendChar(id) {
    var o = S.owned[id]; if (!o) return;
    var cap = levelCap(o);
    if (o.level < cap) { toast('需先达到 Lv.' + cap + ' 才能深度锚固', 'red'); return; }
    if (o.asc >= TR.maxAsc) { toast('已达最高锚固层', 'gold'); return; }
    var needMat = TR.cost.ascendMatBase + o.asc * 2;
    var needCoin = TR.cost.ascendCoin * (o.asc + 1);
    if (S.res.ascMat < needMat) { toast('锚固结晶不足（需 ' + needMat + '）· 去「锚固回廊」', 'red'); return; }
    if (S.res.coin < needCoin) { toast('缄默币不足（需 ' + fmt(needCoin) + '）', 'red'); return; }
    S.res.ascMat -= needMat; S.res.coin -= needCoin; o.asc++;
    o.exp = 0; syncHp();
    log(S, byId(id).name + ' 完成深度锚固 ' + o.asc + ' 层 · 上限 Lv.' + levelCap(o), 'g');
    save(true); renderPanel();
    toast(byId(id).name + ' 深度锚固 → ' + o.asc + ' 层 · 上限 Lv.' + levelCap(o), 'gold');
  }
  function upSkill(id) {
    var o = S.owned[id]; if (!o) return;
    if (o.skill >= TR.skillMax) { toast('锚定技艺已满级', 'gold'); return; }
    var need = TR.cost.skillMatBase + (o.skill - 1);
    if (S.res.talentMat < need) { toast('记忆残响不足（需 ' + need + '）· 去「残响讲堂」', 'red'); return; }
    S.res.talentMat -= need; o.skill++;
    save(true); renderPanel();
    toast(byId(id).name + ' 锚定技艺 → ' + o.skill + ' 级', 'gold');
  }

  // ---------- 角色详细档案：属性 / 技能 / 锚痕 / 遗物 / 锚器 / 羁绊 ----------
  function charStats(id) {
    var o = S.owned[id], c = byId(id);
    if (!o || !c) return null;
    var relic = S.relics[id] || {}, wep = (S.weapons[id] && S.weapons[id].level) || 0;
    var bond = (S.bonds[id] && S.bonds[id].value) || 0;
    var atkRelic = (relic.crown || 0) * 12, hpRelic = (relic.core || 0) * 40, critRelic = (relic.trace || 0) * 3;
    var base = 38 + (c.rarity === 5 ? 14 : 0) + (o.level - 1) * 2.4 + (o.asc || 0) * 9;
    return {
      hp: charMaxHp(id),
      atk: Math.round(base + atkRelic + wep * C.anchors.atkPerLevel + (o.rank || 0) * 6),
      def: Math.round(18 + (o.level - 1) * 1.2 + (o.asc || 0) * 5 + bond * 2),
      crit: +(4 + critRelic + (o.rank || 0) * 1.5).toFixed(1),
      power: Math.round(charPower(id) * 100),
      rank: o.rank || 0, shards: o.shards || 0, bond: bond
    };
  }
  function upgradeRelic(id, slot) {
    var cfg = C.relics.slots.filter(function (x) { return x.key === slot; })[0];
    if (!cfg) return;
    if (!S.relics[id]) S.relics[id] = {};
    var lv = S.relics[id][slot] || 0;
    if (lv >= C.relics.maxLevel) { toast(cfg.name + ' 已满级', 'gold'); return; }
    if (S.res.talentMat < C.relics.cost.talentMat || S.res.coin < C.relics.cost.coin) {
      toast('记忆残响 ❈' + C.relics.cost.talentMat + ' / 缄默币 ◆' + fmt(C.relics.cost.coin) + ' 不足', 'red'); return;
    }
    S.res.talentMat -= C.relics.cost.talentMat; S.res.coin -= C.relics.cost.coin;
    S.relics[id][slot] = lv + 1;
    syncHp(); save(true); renderPanel(); openCharDetail(id, 'relic');
    toast(cfg.name + ' → Lv.' + (lv + 1) + ' · ' + cfg.stat + ' +' + cfg.base, 'gold');
  }
  function upgradeWeapon(id) {
    if (!S.weapons[id]) S.weapons[id] = { level: 0 };
    var lv = S.weapons[id].level;
    if (lv >= C.anchors.maxLevel) { toast('锚器已满级', 'gold'); return; }
    if (S.res.expBook < C.anchors.cost.expBook || S.res.coin < C.anchors.cost.coin) {
      toast('记忆沉淀 ❖' + C.anchors.cost.expBook + ' / 缄默币 ◆' + fmt(C.anchors.cost.coin) + ' 不足', 'red'); return;
    }
    S.res.expBook -= C.anchors.cost.expBook; S.res.coin -= C.anchors.cost.coin;
    S.weapons[id].level = lv + 1;
    save(true); renderPanel(); openCharDetail(id, 'weapon');
    toast(C.anchors.weapons[id] + ' → Lv.' + (lv + 1), 'gold');
  }
  function giftBond(id) {
    if (!S.bonds[id]) S.bonds[id] = { value: 0 };
    if (S.bonds[id].value >= C.bonds.max) { toast('记忆羁绊已满', 'gold'); return; }
    if (S.res.coin < C.bonds.giftCoin) { toast('缄默币不足（需 ' + fmt(C.bonds.giftCoin) + '）', 'red'); return; }
    S.res.coin -= C.bonds.giftCoin; S.bonds[id].value++;
    log(S, byId(id).name + ' 的记忆羁绊提升到 ' + S.bonds[id].value + ' 级', 'g');
    save(true); renderPanel(); openCharDetail(id, 'bond');
    toast(byId(id).name + ' 羁绊 → ' + S.bonds[id].value + ' / ' + C.bonds.max, 'gold');
  }
  function detailTabHtml(id, tab) {
    var c = byId(id), o = S.owned[id], st = charStats(id);
    if (tab === 'stat') {
      return '<div class="detail-grid">' +
        [['锚体上限', st.hp], ['攻击', st.atk], ['防御', st.def], ['暴击率', st.crit + '%'],
         ['战力', st.power + '%'], ['锚定深度', 'Lv.' + o.level], ['锚固', o.asc + ' 层'],
         ['锚定技艺', 'Lv.' + o.skill]].map(function (x) {
          return '<div class="detail-stat"><span>' + x[0] + '</span><b>' + x[1] + '</b></div>';
        }).join('') + '</div>' +
        '<p class="muted">锚体上限由等级、锚固、锚痕、残响遗物共同决定；队伍 HUD 显示三人总和。</p>';
    }
    if (tab === 'skill') {
      var sk = C.skills[id] || { basic: { name: '普攻', desc: '', fx: '' }, skill: { name: '小技能', desc: '', fx: '' }, burst: { name: '大招', desc: '', fx: '' } };
      return [['basic', '普攻 · 左键'], ['skill', '小技能 · 右键'], ['burst', '大招 · Q（共鸣满）']].map(function (x) {
        var d = sk[x[0]];
        return '<div class="skill-row"><div class="skill-head"><b>' + esc(d.name) + '</b><span class="tag">' + esc(x[1]) + '</span></div>' +
          '<p>' + esc(d.desc) + '</p><p class="muted">Three.js：' + esc(d.fx) + '</p></div>';
      }).join('') + '<p class="muted">共鸣通过命中积累，满 100% 可按 Q 释放大招；小技能冷却 6 秒。</p>';
    }
    if (tab === 'imprint') {
      var need = C.growth.rankShardsBase + st.rank * C.growth.rankShardsStep;
      var pips = '';
      for (var i = 0; i < C.growth.rankMax; i++) pips += '<span class="rank-pip ' + (i < st.rank ? 'on' : '') + '">✦</span>';
      return '<p class="muted">' + esc(C.imprint.desc) + '</p>' +
        '<div class="rank-pips">' + pips + '</div>' +
        '<div class="kv"><span>当前锚痕</span><b>' + st.rank + ' / ' + C.growth.rankMax + ' · ' + (st.rank ? C.imprint.names[st.rank - 1] : '未开启') + '</b></div>' +
        '<div class="kv"><span>锚痕碎片</span><b>' + st.shards + '（下一道需 ' + need + '）</b></div>' +
        '<div class="kv"><span>效果</span><b class="gold">战力 +' + Math.round(st.rank * C.growth.rankPower * 100) + '% · 锚体 +' + st.rank * C.growth.hpPerRank + '</b></div>' +
        '<button class="btn primary" id="dt-rank" ' + (st.rank >= C.growth.rankMax || st.shards < need || S.res.expBook < C.growth.rankNeedExpBook ? 'disabled' : '') + '>开启锚痕 · ❖' + C.growth.rankNeedExpBook + '</button>' +
        '<p class="muted">重复的置换会转化为锚痕碎片；碎片不足时重复置换即可继续累积。</p>';
    }
    if (tab === 'relic') {
      return C.relics.slots.map(function (sl) {
        var lv = (S.relics[id] && S.relics[id][sl.key]) || 0;
        return '<div class="gear-row"><div><b>' + esc(sl.name) + '</b><div class="muted">' + sl.stat + ' +' + (lv * sl.base) + '</div></div>' +
          '<span class="tag ' + (lv ? 's5' : '') + '">Lv.' + lv + ' / ' + C.relics.maxLevel + '</span>' +
          '<button class="btn sm gold" data-relic="' + sl.key + '">强化 ❈' + C.relics.cost.talentMat + '</button></div>';
      }).join('') + '<p class="muted">残响遗物用「记忆残响」强化，三个副本之一（残响讲堂）产出该材料。</p>';
    }
    if (tab === 'weapon') {
      var lv = (S.weapons[id] && S.weapons[id].level) || 0;
      return '<div class="gear-row"><div><b>' + esc(C.anchors.weapons[id] || '锚器') + '</b>' +
        '<div class="muted">攻击 +' + (lv * C.anchors.atkPerLevel) + '</div></div>' +
        '<span class="tag ' + (lv ? 's5' : '') + '">Lv.' + lv + ' / ' + C.anchors.maxLevel + '</span>' +
        '<button class="btn sm gold" id="dt-weapon">强化 ❖' + C.anchors.cost.expBook + ' ◆' + fmt(C.anchors.cost.coin) + '</button></div>' +
        '<p class="muted">锚器用「记忆沉淀」与缄默币强化，每级提升攻击力。</p>';
    }
    if (tab === 'cel') {
      // 有立绘的角色直接看立绘；3D 低模只作为没有立绘的角色的占位形象
      if (charHasArt(c)) {
        return '<div class="cel-box">' +
          '<img src="' + heroArtUrl(c) + '" alt="' + esc(c.name) + ' 立绘" style="width:190px;height:auto;border-radius:8px">' +
          '<div class="cel-info"><b>' + esc(c.name) + ' · 手绘立绘</b>' +
          '这个角色已经有完整立绘，形象以立绘为准。' +
          '<br><span class="muted">低模 3D 版本还在打磨，暂不实装到页面；等定稿后会作为可选外观开放。</span></div></div>';
      }
      var url = celShot(c, true);
      var vfx = (C.skills[id] || {}).vfx || 'law';
      var hairKey = CEL_HAIR[Math.max(0, C.characters.indexOf(c)) % CEL_HAIR.length];
      var hairName = { short: '短发', long: '长发', twin: '双马尾', bun: '丸子头', pony: '马尾', bob: '波波头' }[hairKey] || '默认';
      return '<div class="cel-box">' +
        (url ? '<img src="' + url + '" alt="' + esc(c.name) + ' 占位低模">' : '<div class="muted" style="width:150px">渲染不可用（当前浏览器不支持 WebGL）</div>') +
        '<div class="cel-info"><b>' + esc(c.name) + ' · 占位低模</b>' +
        '这个角色还没有立绘，先用统一配色的白色小人占位：发型「' + hairName + '」，武器按技能形态「' + esc(vfx) + '」生成。' +
        '<br><span class="muted">占位模型只用于辨认角色，等立绘补上后会直接替换。</span></div></div>';
    }
    var bv = st.bond;
    return '<div class="kv"><span>记忆羁绊</span><b>' + bv + ' / ' + C.bonds.max + ' · 战力 +' + Math.round(bv * C.bonds.powerPerBond * 100) + '%</b></div>' +
      '<div class="bar gold"><i style="width:' + (bv / C.bonds.max * 100) + '%"></i></div>' +
      '<button class="btn primary" id="dt-bond">赠礼 · ◆' + fmt(C.bonds.giftCoin) + '</button>' +
      '<p class="muted">带角色上阵战斗也能积累羁绊；羁绊同时提升防御与战力。</p>';
  }
  function openCharDetail(id, tab) {
    var c = byId(id); if (!c || !S.owned[id]) return;
    var layer = $('#reveal-layer');
    tab = tab || 'stat';
    var tabsDef = [['stat', '属性'], ['skill', '大小招'], ['cel', '形象'], ['imprint', '锚痕'], ['relic', '残响遗物'], ['weapon', '锚器'], ['bond', '羁绊']];
    function draw() {
      var o = S.owned[id];
      layer.innerHTML = '<div class="reveal-wrap detail-wrap">' +
        '<div class="reveal-title">' + esc(c.name) + ' · 角色档案</div>' +
        '<div class="reveal-sub"><span class="detail-stars">' + '★'.repeat(c.rarity || 4) + '</span> ' + esc(c.title) + ' · Lv.' + o.level + ' · 战力 ' + Math.round(charPower(id) * 100) + '%</div>' +
        '<div class="detail-art" style="background-image:url(' + heroArtUrl(c) + ')"></div>' +
        '<div class="detail-tabs">' + tabsDef.map(function (t) {
          return '<span class="detail-tab ' + (t[0] === tab ? 'sel' : '') + '" data-dtab="' + t[0] + '">' + t[1] + '</span>';
        }).join('') + '</div>' +
        '<div class="detail-body">' + detailTabHtml(id, tab) + '</div>' +
        '<div class="row" style="justify-content:center;margin-top:14px">' +
        '<button class="btn sm" data-dtrain="level">升级 ❖' + fmt(S.res.expBook) + '</button>' +
        '<button class="btn sm gold" data-dtrain="asc">锚固 ⬢' + (TR.cost.ascendMatBase + o.asc * 2) + '</button>' +
        '<button class="btn sm" data-dtrain="skill">技艺 ❈' + (TR.cost.skillMatBase + (o.skill || 1) - 1) + '</button>' +
        '<button class="btn" id="dt-close">关闭</button></div></div>';
      layer.classList.remove('hidden');
      $$('[data-dtab]', layer).forEach(function (el) { el.onclick = function () { tab = el.dataset.dtab; draw(); }; });
      $$('[data-dtrain]', layer).forEach(function (el) {
        el.onclick = function () {
          var k = el.dataset.dtrain;
          if (k === 'level') useExpBook(id); else if (k === 'asc') ascendChar(id); else upSkill(id);
          draw();
        };
      });
      $$('[data-relic]', layer).forEach(function (el) { el.onclick = function () { upgradeRelic(id, el.dataset.relic); }; });
      var r = $('#dt-rank'); if (r) r.onclick = function () { rankUp(id); draw(); };
      var w = $('#dt-weapon'); if (w) w.onclick = function () { upgradeWeapon(id); };
      var b = $('#dt-bond'); if (b) b.onclick = function () { giftBond(id); };
      $('#dt-close').onclick = function () { layer.classList.add('hidden'); layer.innerHTML = ''; };
    }
    draw();
  }

  function heroArtUrl(c) {
    var ap = artPathOf(c);
    if (ap && ART[ap]) return ap;
    return portrait(c, 380, 540, true);
  }

  // ============================================================
  // 角色三渲二 / 赛璐璐低模：每个角色按自己的配色、发型、武器生成独立 3D 模型
  // 用独立离屏渲染器出图并缓存，避免主渲染器被打断
  // ============================================================
  var celRenderer = null, celCache = {}, celFail = false;
  var CEL_HAIR = ['short', 'long', 'twin', 'bun', 'pony', 'bob'];
  // 赛璐璐分层：4 级明暗，NearestFilter 保证硬边色块（不出现渐变）
  var celGrad = null, celShadowTex = null;
  function celGradient() {
    if (celGrad) return celGrad;
    var d = new Uint8Array([62, 62, 62, 255, 138, 138, 138, 255, 208, 208, 208, 255, 255, 255, 255, 255]);
    var t = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat);
    t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false; t.needsUpdate = true;
    celGrad = t;
    return t;
  }
  // 颜色明暗微调：k<0 压暗，k>0 提亮
  function celShade(hex, k) {
    var c = new THREE.Color(hex);
    if (k >= 0) c.lerp(new THREE.Color(0xffffff), k); else c.lerp(new THREE.Color(0x000000), -k);
    return '#' + c.getHexString();
  }
  function celMat(hex, extra) {
    var m = new THREE.MeshToonMaterial({ color: new THREE.Color(hex), gradientMap: celGradient() });
    if (extra) Object.keys(extra).forEach(function (k) { m[k] = extra[k]; });
    return m;
  }
  function celOutline(mesh, scale) {
    var o = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: 0x090b11, side: THREE.BackSide }));
    o.scale.setScalar(scale || 1.055);
    o.position.copy(mesh.position);
    o.rotation.copy(mesh.rotation);
    mesh.parent && mesh.parent.add(o);
    return o;
  }
  function celModel(ch) {
    var g = new THREE.Group();
    var idx = Math.max(0, C.characters.indexOf(ch));
    var hair = CEL_HAIR[idx % CEL_HAIR.length];
    var c1 = ch.c1 || '#7fd6c8', c2 = ch.c2 || '#222a36';
    var cloth = celMat(c1);
    var cloth2 = celMat(celShade(c1, -.16));
    var trim = celMat(c2);
    var accent = celMat('#f6c177');
    var skin = celMat('#f0ddca');
    var skin2 = celMat('#dcc2ab');
    var hairMat = celMat(celShade(c1, -.36));
    var hair2 = celMat(celShade(c1, -.52));
    var add = function (mesh, outline) { g.add(mesh); if (outline) celOutline(mesh, outline); return mesh; };

    // ── 腿 + 靴 ──
    [-.11, .11].forEach(function (x) {
      var thigh = new THREE.Mesh(new THREE.CylinderGeometry(.082, .068, .3, 7), trim);
      thigh.position.set(x, .46, 0); add(thigh);
      var boot = new THREE.Mesh(new THREE.CylinderGeometry(.075, .085, .26, 7), celMat('#121620'));
      boot.position.set(x, .2, 0); add(boot);
      var toe = new THREE.Mesh(new THREE.BoxGeometry(.13, .09, .21), celMat('#0e1218'));
      toe.position.set(x, .05, .05); add(toe);
      var cuff = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .04, 7), accent);
      cuff.position.set(x, .33, 0); add(cuff);
    });

    // ── 下摆（六面分片，明暗交错出“布片”感）──
    for (var si = 0; si < 6; si++) {
      var a0 = (si / 6) * Math.PI * 2, span = Math.PI * 2 / 6;
      var seg = new THREE.Mesh(new THREE.CylinderGeometry(.2, .42, .42, 1, 1, true, a0, span * .96),
        si % 2 ? cloth2 : cloth);
      seg.position.y = .74; seg.material.side = THREE.DoubleSide; add(seg);
    }
    var hemRing = new THREE.Mesh(new THREE.CylinderGeometry(.42, .43, .05, 6, 1, true), accent);
    hemRing.position.y = .54; hemRing.material.side = THREE.DoubleSide; add(hemRing);

    // ── 躯干 ──
    var torso = new THREE.Mesh(new THREE.CylinderGeometry(.185, .205, .5, 8), cloth);
    torso.position.y = 1.2; add(torso, 1.05);
    var chest = new THREE.Mesh(new THREE.BoxGeometry(.24, .22, .1), cloth2);
    chest.position.set(0, 1.28, .13); add(chest);
    var emblem = new THREE.Mesh(new THREE.OctahedronGeometry(.05), accent);
    emblem.position.set(0, 1.3, .19); add(emblem);
    var belt = new THREE.Mesh(new THREE.CylinderGeometry(.21, .21, .075, 8), accent);
    belt.position.y = .97; add(belt);
    var buckle = new THREE.Mesh(new THREE.BoxGeometry(.1, .08, .05), trim);
    buckle.position.set(0, .97, .2); add(buckle);

    // ── 肩甲 + 披风 ──
    [-1, 1].forEach(function (sd) {
      var pad = new THREE.Mesh(new THREE.SphereGeometry(.105, 8, 6), trim);
      pad.position.set(sd * .2, 1.4, 0); pad.scale.set(1, .78, 1); add(pad, 1.06);
    });
    if (ch.rarity === 5) {
      var capeGeo = new THREE.PlaneGeometry(.5, .78, 1, 3);
      var cp = capeGeo.attributes.position;
      for (var vi = 0; vi < cp.count; vi++) {
        var vy = cp.getY(vi);
        cp.setZ(vi, Math.abs(vy) * .16);
        cp.setX(vi, cp.getX(vi) * (1 + (vy + .39) * .28));
      }
      capeGeo.computeVertexNormals();
      var cape = new THREE.Mesh(capeGeo, celMat(celShade(c2, .08), { side: THREE.DoubleSide }));
      cape.position.set(0, 1.16, -.19); add(cape);
    }

    // ── 手臂：上臂（袖）+ 前臂（袖口）+ 手套 ──
    [-1, 1].forEach(function (sd) {
      var upper = new THREE.Mesh(new THREE.CylinderGeometry(.072, .062, .3, 7), cloth);
      upper.position.set(sd * .245, 1.23, 0); upper.rotation.z = sd * .13; add(upper);
      var fore = new THREE.Mesh(new THREE.CylinderGeometry(.058, .05, .26, 7), cloth2);
      fore.position.set(sd * .285, .97, .01); fore.rotation.z = sd * .13; add(fore);
      var cuff = new THREE.Mesh(new THREE.CylinderGeometry(.062, .062, .035, 7), accent);
      cuff.position.set(sd * .3, .86, .01); add(cuff);
      var hand = new THREE.Mesh(new THREE.SphereGeometry(.052, 8, 6), celMat('#1b2029'));
      hand.position.set(sd * .305, .8, .02); add(hand);
    });

    // ── 颈 + 头 ──
    var neck = new THREE.Mesh(new THREE.CylinderGeometry(.055, .06, .1, 7), skin2);
    neck.position.y = 1.47; add(neck);
    var head = new THREE.Mesh(new THREE.SphereGeometry(.205, 14, 12), skin);
    head.position.y = 1.67; head.scale.set(1, 1.05, .96); add(head, 1.04);
    // 眼：椭圆 + 高光
    var eyeMat = new THREE.MeshBasicMaterial({ color: 0x141822 });
    var hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [-.072, .072].forEach(function (x) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(.042, 10, 8), eyeMat);
      eye.position.set(x, 1.665, .172); eye.scale.set(.78, 1.15, .5); add(eye);
      var hl = new THREE.Mesh(new THREE.SphereGeometry(.014, 6, 6), hlMat);
      hl.position.set(x + .012, 1.685, .196); add(hl);
      var brow = new THREE.Mesh(new THREE.BoxGeometry(.062, .012, .012), hair2);
      brow.position.set(x, 1.74, .185); brow.rotation.z = x > 0 ? -.12 : .12; add(brow);
    });
    // 嘴
    var mouth = new THREE.Mesh(new THREE.BoxGeometry(.036, .008, .01), celMat('#b9827f'));
    mouth.position.set(0, 1.585, .188); add(mouth);

    // ── 头发：顶盖 + 刘海 + 鬓发 ──
    var cap = new THREE.Mesh(new THREE.SphereGeometry(.218, 14, 10, 0, Math.PI * 2, 0, Math.PI * .58), hairMat);
    cap.position.y = 1.7; add(cap, 1.03);
    for (var bi = -1; bi <= 1; bi++) {
      var bang = new THREE.Mesh(new THREE.BoxGeometry(.085, .13, .05), hairMat);
      bang.position.set(bi * .085, 1.79, .175); bang.rotation.z = bi * .16; add(bang);
    }
    [-1, 1].forEach(function (sd) {
      var lock = new THREE.Mesh(new THREE.BoxGeometry(.05, .24, .09), hair2);
      lock.position.set(sd * .195, 1.62, .02); add(lock);
    });
    if (hair === 'long' || hair === 'pony' || hair === 'twin') {
      var back = new THREE.Mesh(new THREE.BoxGeometry(.3, .52, .12), hairMat);
      back.position.set(0, 1.52, -.15); add(back, 1.04);
    }
    if (hair === 'twin') {
      [-.22, .22].forEach(function (x) {
        var t = new THREE.Mesh(new THREE.CylinderGeometry(.05, .032, .4, 6), hair2);
        t.position.set(x, 1.44, -.08); t.rotation.z = x > 0 ? -.14 : .14; add(t);
      });
    }
    if (hair === 'bun') {
      var bun = new THREE.Mesh(new THREE.SphereGeometry(.105, 10, 8), hairMat);
      bun.position.set(0, 1.87, -.13); add(bun, 1.05);
    }
    if (hair === 'short') {
      var spike = new THREE.Mesh(new THREE.ConeGeometry(.085, .2, 6), hairMat);
      spike.position.set(.02, 1.88, -.02); spike.rotation.set(-.28, 0, -.16); add(spike);
    }
    if (hair === 'bob') {
      [-1, 1].forEach(function (sd) {
        var b = new THREE.Mesh(new THREE.BoxGeometry(.06, .2, .16), hairMat);
        b.position.set(sd * .18, 1.68, -.02); add(b);
      });
    }

    // ── 武器：按技能特效形态给不同道具，握在右手 ──
    var vfx = (C.skills[ch.id] || {}).vfx || 'law';
    var wpn = new THREE.Group();
    var wm = celMat(celShade(c1, -.24));
    var wdark = celMat('#2b3240');
    if (vfx === 'bell' || vfx === 'scale') {
      var hammer = new THREE.Mesh(new THREE.BoxGeometry(.24, .24, .24), wm);
      hammer.position.y = .5; wpn.add(hammer);
      var shaft = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .95, 6), celMat('#6b5238'));
      shaft.position.y = -.05; wpn.add(shaft);
    } else if (vfx === 'fire' || vfx === 'seed') {
      var staff = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.25, 6), celMat('#7a5a3c'));
      wpn.add(staff);
      var orb = new THREE.Mesh(new THREE.SphereGeometry(.105, 10, 8),
        celMat('#f6a177', { emissive: new THREE.Color('#f6a177'), emissiveIntensity: .55 }));
      orb.position.y = .68; wpn.add(orb);
    } else if (vfx === 'thread' || vfx === 'ice') {
      var needle = new THREE.Mesh(new THREE.ConeGeometry(.045, .95, 5), wm);
      needle.position.y = .42; wpn.add(needle);
    } else if (vfx === 'shadow' || vfx === 'silent') {
      var blade = new THREE.Mesh(new THREE.BoxGeometry(.05, .95, .018), wm);
      blade.position.y = .44; wpn.add(blade);
      var guard = new THREE.Mesh(new THREE.BoxGeometry(.2, .035, .035), wdark);
      guard.position.y = -.04; wpn.add(guard);
    } else if (vfx === 'water' || vfx === 'sound') {
      var jar = new THREE.Mesh(new THREE.CylinderGeometry(.12, .09, .3, 8), celMat('#79bcd6', { transparent: true, opacity: .82 }));
      jar.position.y = .42; wpn.add(jar);
    } else {
      var sword = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.0, .018), wm);
      sword.position.y = .5; wpn.add(sword);
      var tip = new THREE.Mesh(new THREE.ConeGeometry(.042, .16, 4), wm);
      tip.position.y = 1.08; wpn.add(tip);
      var hilt = new THREE.Mesh(new THREE.BoxGeometry(.18, .045, .045), accent);
      hilt.position.y = -.02; wpn.add(hilt);
      var grip = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .18, 6), wdark);
      grip.position.y = -.13; wpn.add(grip);
    }
    wpn.position.set(.34, .88, .1); wpn.rotation.set(.06, 0, -.22); add(wpn);
    g.userData = { ch: ch, hair: hair, vfx: vfx };
    return g;
  }
  // 极简不散架 OBJ 风格：全部由封闭长方体贴合拼装（参考方块派蒙做法），按立绘主题色配色
  function blockyModel(ch) {
    var g = new THREE.Group(), parts = {};
    var mainHex = (ch && ch.c1) ? ch.c1 : '#e6eaf0';
    var accHex = (ch && ch.c2) ? ch.c2 : '#c9d1dc';
    var main = celMat(mainHex), acc = celMat(accHex);
    var skin = celMat('#f0d6bd'), dark = celMat('#232935');
    function box(w, h, d, x, y, z, m) {
      var me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      me.position.set(x, y, z); g.add(me); return me;
    }
    // 头大身小：每个盒子自身封闭、彼此贴合，不会散架
    parts.head = box(1.10, .85, .95, 0, 1.45, 0, skin);
    box(1.18, .22, 1.02, 0, 1.90, 0, main);
    box(.26, .78, .34, -.66, 1.22, 0, main);
    box(.26, .78, .34, .66, 1.22, 0, main);
    box(.16, .19, .02, -.22, 1.34, .49, dark);
    box(.16, .19, .02, .22, 1.34, .49, dark);
    parts.body = box(.64, .50, .44, 0, .80, 0, main);
    parts.cape = box(.84, .88, .05, 0, .64, -.28, acc);
    parts.armL = box(.26, .38, .20, -.49, .79, 0, main);
    parts.armR = box(.26, .38, .20, .49, .79, 0, main);
    parts.legL = box(.17, .58, .24, -.16, .29, 0, main);
    parts.legR = box(.17, .58, .24, .16, .29, 0, main);
    parts.bootL = box(.22, .14, .30, -.16, .07, .02, acc);
    parts.bootR = box(.22, .14, .30, .16, .07, .02, acc);
    box(.68, .08, .10, 0, 2.16, .25, acc);
    box(.08, .08, .50, -.30, 2.16, 0, acc);
    box(.08, .08, .50, .30, 2.16, 0, acc);
    parts.base = {
      bodyY: parts.body.position.y, headY: parts.head.position.y,
      capeZ: parts.cape.position.z
    };
    Object.keys(parts).forEach(function (k) {
      if (k === 'base') return;
      parts[k].userData.baseRot = parts[k].rotation.clone();
      parts[k].userData.basePos = parts[k].position.clone();
    });
    g.userData = { ch: ch, hair: 'blocky', vfx: 'obj', parts: parts };
    return g;
  }
  // 低模两种动画：walk 摆腿摆臂 + 起伏；hit 挥臂前倾 + 回弹
  function animateBlocky(model, mode, t) {
    var p = model && model.userData && model.userData.parts;
    if (!p) return;
    function reset() {
      Object.keys(p).forEach(function (k) {
        if (k === 'base') return;
        p[k].rotation.copy(p[k].userData.baseRot);
        p[k].position.copy(p[k].userData.basePos);
      });
    }
    reset();
    if (mode === 'walk') {
      var s = Math.sin(t * 8), c = Math.cos(t * 8);
      p.legL.rotation.x = s * .55; p.legR.rotation.x = -s * .55;
      p.bootL.rotation.x = s * .55; p.bootR.rotation.x = -s * .55;
      p.armL.rotation.x = -s * .45; p.armR.rotation.x = s * .45;
      p.body.position.y = p.base.bodyY + Math.abs(c) * .07;
      p.head.position.y = p.base.headY + Math.abs(c) * .07;
      p.head.rotation.z = s * .035;
      p.cape.rotation.x = Math.sin(t * 8 - .6) * .12;
    } else if (mode === 'hit') {
      var ph = (t % 1.1) / 1.1, swing = ph < .34 ? Math.sin(ph / .34 * Math.PI) : 0;
      p.armR.rotation.x = -swing * 2.1;
      p.armR.rotation.z = -swing * .5;
      p.armL.rotation.x = swing * .45;
      p.body.rotation.x = -swing * .22;
      p.body.position.y = p.base.bodyY + swing * .12;
      p.head.position.y = p.base.headY + swing * .12;
      p.head.rotation.x = swing * .12;
      p.cape.rotation.x = swing * .35;
      p.cape.position.z = p.base.capeZ - swing * .1;
    } else {
      var br = Math.sin(t * 2) * .02;
      p.body.position.y = p.base.bodyY + br;
      p.head.position.y = p.base.headY + br;
    }
  }
  // 角色页预览：直接使用大世界同一套 3D 模型做动画（每个角色都不一样）
  function animateCharPreview(model, mode, t) {
    var P = model.userData && model.userData.parts;
    if (!P || !P.armL) return;
    P.armL.rotation.set(0, 0, 0); P.armR.rotation.set(0, 0, 0);
    P.legL.rotation.set(0, 0, 0); P.legR.rotation.set(0, 0, 0);
    if (P.head) P.head.rotation.set(0, 0, 0);
    model.position.y = 0; model.rotation.z = 0;
    if (mode === 'walk') {
      var s = Math.sin(t * 8), c = Math.cos(t * 8);
      P.legL.rotation.x = s * .55; P.legR.rotation.x = -s * .55;
      P.armL.rotation.x = -s * .45; P.armR.rotation.x = s * .45;
      model.position.y = Math.abs(c) * .04;
    } else if (mode === 'hit') {
      var ph = (t % 1.1) / 1.1;
      var swing = ph < .34 ? Math.sin(ph / .34 * Math.PI) : 0;
      P.armR.rotation.x = -swing * 2.1;
      P.armL.rotation.x = swing * .45;
      model.rotation.z = swing * .06;
    }
  }
  // 角色页低模动画预览：独立离屏渲染，走路 / 打击 / 站立
  var animPreview = { raf: 0, renderer: null };
  function stopBlockyPreview() {
    if (animPreview.raf) cancelAnimationFrame(animPreview.raf);
    if (animPreview.renderer) { try { animPreview.renderer.dispose(); } catch (e) { } }
    animPreview = { raf: 0, renderer: null };
  }
  function startBlockyPreview(ch, mode) {
    var cv = $('#blocky-canvas'); if (!cv || !ch) return;
    stopBlockyPreview();
    var r;
    try {
      r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setSize(300, 320, false); r.setPixelRatio(1); r.outputEncoding = THREE.sRGBEncoding;
    } catch (e) { return; }
    var sc = new THREE.Scene();
    sc.add(new THREE.AmbientLight(0xffffff, .6));
    var d = new THREE.DirectionalLight(0xffffff, .95); d.position.set(2.4, 4.6, 4.2); sc.add(d);
    var d2 = new THREE.DirectionalLight(new THREE.Color(ch.c2 || '#8899aa'), .5); d2.position.set(-3, 2, -3); sc.add(d2);
    var model = (window.Char3D && Char3D.build) ? Char3D.build(ch) : blockyModel(ch);
    model.rotation.y = -.35; sc.add(model);
    var cam = new THREE.OrthographicCamera(-1.55, 1.55, 1.85, -1.85, .1, 100);
    cam.position.set(0, 1.45, 6); cam.lookAt(0, 1.45, 0);
    var state = { raf: 0, renderer: r, scene: sc, model: model };
    animPreview = state;
    var t0 = performance.now();
    var loop = function () {
      if (animPreview !== state) return;
      var t = (performance.now() - t0) / 1000;
      if (model.userData && model.userData.parts) animateCharPreview(model, mode || 'walk', t);
      else animateBlocky(model, mode || 'walk', t);
      r.render(sc, cam);
      state.raf = requestAnimationFrame(loop);
    };
    loop();
  }
  // 白色小人：没有立绘的角色用的占位低模（旧版，已由 blockyModel 取代）
  function celModelSimple(ch) {
    var g = new THREE.Group();
    var idx = Math.max(0, C.characters.indexOf(ch));
    var hair = CEL_HAIR[idx % CEL_HAIR.length];
    var main = celMat('#e6eaf0');
    var dark = celMat('#39414d');
    var skin = celMat('#e8d8c8');
    var accent = celMat('#c9d1dc');
    [-.16, .16].forEach(function (x) {
      var leg = new THREE.Mesh(new THREE.CylinderGeometry(.09, .07, .72, 6), dark);
      leg.position.set(x, .36, 0); g.add(leg);
      var boot = new THREE.Mesh(new THREE.BoxGeometry(.16, .12, .26), celMat('#22262e'));
      boot.position.set(x, .06, .03); g.add(boot);
    });
    var body = new THREE.Mesh(new THREE.CylinderGeometry(.24, .34, .78, 8), main);
    body.position.y = 1.08; g.add(body); celOutline(body, 1.05);
    var belt = new THREE.Mesh(new THREE.CylinderGeometry(.255, .255, .07, 8), accent);
    belt.position.y = .86; g.add(belt);
    var sh = new THREE.Mesh(new THREE.BoxGeometry(.62, .14, .28), dark);
    sh.position.y = 1.42; g.add(sh);
    [-1, 1].forEach(function (sd) {
      var arm = new THREE.Mesh(new THREE.CylinderGeometry(.065, .055, .6, 6), main);
      arm.position.set(sd * .3, 1.12, 0); arm.rotation.z = sd * .16; g.add(arm);
      var hand = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), skin);
      hand.position.set(sd * .36, .82, 0); g.add(hand);
    });
    var head = new THREE.Mesh(new THREE.IcosahedronGeometry(.23, 1), skin);
    head.position.y = 1.68; head.scale.set(1, 1.08, .95); g.add(head); celOutline(head, 1.06);
    var eyeMat = new THREE.MeshBasicMaterial({ color: 0x161a22 });
    [-.08, .08].forEach(function (x) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(.026, 6, 5), eyeMat);
      eye.position.set(x, 1.68, .2); g.add(eye);
    });
    var hairMat = celMat('#cfd6e0');
    var cap = new THREE.Mesh(new THREE.SphereGeometry(.245, 8, 6, 0, Math.PI * 2, 0, Math.PI * .62), hairMat);
    cap.position.y = 1.72; g.add(cap);
    if (hair === 'long' || hair === 'twin' || hair === 'pony') {
      var back = new THREE.Mesh(new THREE.BoxGeometry(.34, .58, .16), hairMat);
      back.position.set(0, 1.5, -.16); g.add(back);
    }
    if (hair === 'twin') {
      [-.26, .26].forEach(function (x) {
        var t = new THREE.Mesh(new THREE.CylinderGeometry(.06, .04, .46, 6), hairMat);
        t.position.set(x, 1.44, -.06); t.rotation.z = x > 0 ? -.12 : .12; g.add(t);
      });
    }
    if (hair === 'bun') {
      var bun = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), hairMat);
      bun.position.set(0, 1.94, -.12); g.add(bun);
    }
    if (hair === 'short') {
      var spike = new THREE.Mesh(new THREE.ConeGeometry(.1, .26, 5), hairMat);
      spike.position.set(0, 1.94, 0); spike.rotation.x = -.3; g.add(spike);
    }
    var wpn = new THREE.Group();
    var wm = celMat('#dfe5ee');
    var sword = new THREE.Mesh(new THREE.BoxGeometry(.07, 1.0, .02), wm);
    sword.position.y = .14; wpn.add(sword);
    var hilt = new THREE.Mesh(new THREE.BoxGeometry(.2, .05, .05), accent);
    hilt.position.y = -.38; wpn.add(hilt);
    wpn.position.set(.4, 1.0, .06); wpn.rotation.z = -.16; g.add(wpn);
    g.userData = { ch: ch, hair: hair, vfx: 'simple' };
    return g;
  }
  // 有立绘的角色直接用手绘立绘，没有立绘的才出白色小人占位图
  function charHasArt(c) {
    if (!c) return false;
    if (c.art) return true;
    if (c.mc) return !!(c.artM || c.artF);
    return !!(c.artM || c.artF);
  }
  function celShot(ch, simple) {
    if (celFail || !ch) return '';
    var key = (simple ? 'simple|' : '') + ch.id + '|' + (ch.id === 'mc' ? S.mc.gender : '');
    if (celCache[key]) return celCache[key];
    try {
      if (!celRenderer) {
        celRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        celRenderer.setSize(340, 460);
        celRenderer.setPixelRatio(1);
        celRenderer.outputEncoding = THREE.sRGBEncoding;
      }
      var sc = new THREE.Scene();
      // 三渲二布光：低环境 + 主光硬阴影分界 + 背后轮廓光
      sc.add(new THREE.AmbientLight(0xffffff, .22));
      var d1 = new THREE.DirectionalLight(0xffffff, .95); d1.position.set(2.4, 4.6, 4.2); sc.add(d1);
      var d2 = new THREE.DirectionalLight(new THREE.Color(ch.c2 || '#2a3240'), .30); d2.position.set(-3.2, 1.8, 2.4); sc.add(d2);
      var rim = new THREE.DirectionalLight(new THREE.Color(ch.c1 || '#7fd6c8'), .85); rim.position.set(-1.6, 2.6, -4.2); sc.add(rim);
      var model = simple ? blockyModel(ch) : celModel(ch);
      model.rotation.y = -.38;
      sc.add(model);
      // 脚下投影（径向渐变，避免硬边方块）
      if (!celShadowTex) {
        var cv = document.createElement('canvas'); cv.width = cv.height = 128;
        var cx2 = cv.getContext('2d');
        var rg = cx2.createRadialGradient(64, 64, 4, 64, 64, 62);
        rg.addColorStop(0, 'rgba(0,0,0,.55)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        cx2.fillStyle = rg; cx2.fillRect(0, 0, 128, 128);
        celShadowTex = new THREE.CanvasTexture(cv);
      }
      var shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0),
        new THREE.MeshBasicMaterial({ map: celShadowTex, transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2; shadow.position.y = .012; sc.add(shadow);
      var cam = new THREE.PerspectiveCamera(26, 340 / 460, .1, 40);
      cam.position.set(0, 1.42, 5.0); cam.lookAt(0, 1.1, 0);
      celRenderer.setClearColor(0x000000, 0);
      celRenderer.render(sc, cam);
      var url = celRenderer.domElement.toDataURL('image/png');
      celCache[key] = url;
      sc.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (o.material.map && o.material.map !== celShadowTex) o.material.map.dispose();
          o.material.dispose();
        }
      });
      return url;
    } catch (e) {
      celFail = true;
      console.warn('cel render failed', e);
      return '';
    }
  }

  function renderChar() {
    var ids = Object.keys(S.owned).filter(function (id) { return !!byId(id); });
    if (!S.charSel || !S.owned[S.charSel]) S.charSel = ids[0] || 'mc';
    var sel = byId(S.charSel) || byId('mc');
    var selId = sel.id, so = S.owned[selId] || { level: 1, exp: 0, asc: 0, skill: 1, copies: 1 };
    var cap = levelCap(so), need = expNeed(so.level);
    var pct = so.level >= cap ? 100 : clamp(so.exp / need * 100, 0, 100);
    var power = Math.round(charPower(selId) * 100);
    var inTeam = S.team.indexOf(selId) >= 0;
    var isMC = selId === 'mc';
    var ascCostMat = TR.cost.ascendMatBase + so.asc * 2;
    var skillCost = TR.cost.skillMatBase + (so.skill - 1);
    var ownedPull = ids.filter(function (id) { return !byId(id).story; }).length;

    var hero =
      '<div class="char-hero">' +
      '<div class="hero-art clickable" id="hero-open" title="点击查看角色档案" style="--glow:' + sel.c1 + '">' +
      '<img class="hero-img" src="' + heroArtUrl(sel) + '" alt="">' +
      '<div class="hero-glow"></div>' +
      '<div class="hero-meta"><b>' + esc(sel.name) + '</b>' +
      '<span class="stars">' + '★'.repeat(sel.rarity) + '</span>' +
      '<em>' + esc(sel.title) + '</em></div></div>' +
      '<div class="hero-side">' +
      '<div class="hero-tags"><span class="tag ' + (sel.rarity === 5 ? 's5' : 's4') + '">' + '★'.repeat(sel.rarity || 4) + '</span>' +
      '<span class="tag el">' + esc(sel.element) + '</span><span class="tag">' + esc(sel.role) + '</span>' +
      (isMC ? '<span class="tag s5">主角 · 默认五星</span>' : '') + (inTeam ? '<span class="tag s5">出战中</span>' : '<span class="tag">待命</span>') + '</div>' +
      '<p class="hero-hook">' + esc(sel.hook) + '</p>' +
      (isMC ?
        '<div class="mc-box"><div class="mc-row"><label>命名</label>' +
        '<input id="mc-name" maxlength="' + C.mc.nameMax + '" value="' + esc(S.mc.name) + '" placeholder="输入主角名字">' +
        '<button class="btn sm primary" id="mc-name-ok">确定</button></div>' +
        '<div class="mc-row"><label>性别</label>' +
        '<span class="tag ' + (S.mc.gender === 'f' ? 's5' : '') + '" data-mc-gender="f" style="cursor:pointer">女</span>' +
        '<span class="tag ' + (S.mc.gender === 'm' ? 's5' : '') + '" data-mc-gender="m" style="cursor:pointer">男</span>' +
        '<span class="muted" style="font-size:11px">随时切换，地图立绘同步</span></div></div>' : '') +
      '<div class="kv"><span>锚定深度</span><b>Lv.' + so.level + ' / ' + cap + '</b></div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="kv"><span>深度锚固 · 锚定技艺</span><b>' + so.asc + ' 层 · Lv.' + so.skill + '</b></div>' +
      '<div class="kv"><span>锚痕 · 碎片</span><b>' + (so.rank || 0) + ' / ' + G.rankMax + ' · ' + (so.shards || 0) + '</b></div>' +
      '<div class="kv"><span>锚体上限</span><b>' + charMaxHp(selId) + '</b></div>' +
      '<div class="kv"><span>战力</span><b class="gold">' + power + '%</b></div>' +
      '<div class="tr-btns" style="margin-top:10px">' +
      '<button class="btn sm" data-train="level" data-id="' + selId + '">升级 ❖' + fmt(S.res.expBook) + '</button>' +
      '<button class="btn sm gold" data-train="asc" data-id="' + selId + '">锚固 ⬢' + ascCostMat + '</button>' +
      '<button class="btn sm" data-train="skill" data-id="' + selId + '">技艺 ❈' + skillCost + '</button>' +
      '</div>' +
      '<div class="tr-btns">' +
      '<button class="btn sm ' + (inTeam ? '' : 'gold') + '" data-team="' + selId + '">' + (inTeam ? '下阵' : '上阵') + '</button>' +
      '<button class="btn sm gold" id="hero-detail">角色档案 · 属性/大小招</button>' +
      '</div></div></div>';

    var roster = ids.map(function (id) {
      var c = byId(id), o = S.owned[id];
      var onStage = S.team[S.active] === id;
      return '<div class="roster-item ' + (id === selId ? 'sel' : '') + (onStage ? ' stage' : '') + '" data-pick="' + id + '">' +
        '<div class="roster-art" style="background-image:url(' + portrait(c, 120, 168, false) + ')"></div>' +
        '<div class="roster-nm">' + esc(c.name) + '</div>' +
        '<div class="roster-stars">' + '★'.repeat(c.rarity || 4) + '</div>' +
        '<div class="roster-lv">Lv.' + o.level + (o.rank ? ' · 锚痕' + o.rank : '') + (onStage ? ' · 主控' : '') + '</div></div>';
    }).join('');

    $('#panel').innerHTML =
      '<div class="sec-title">角色 · 立绘</div><div class="sec-sub">CAST / 立绘 · 培养 · 衣装</div>' +
      '<div class="card hl">' + hero + '</div>' +
      '<div class="card hl"><h4>角色 3D 预览 <span>与大世界同一套建模 · 每个角色独立造型</span></h4>' +
      '<div class="blocky-stage"><canvas id="blocky-canvas" width="300" height="320"></canvas></div>' +
      '<div class="btn-row" style="justify-content:center;margin-top:8px">' +
      '<button class="btn sm primary" data-blocky-anim="walk">走路</button>' +
      '<button class="btn sm" data-blocky-anim="hit">打击</button>' +
      '<button class="btn sm" data-blocky-anim="idle">站立</button></div>' +
      '<p class="muted">这里直接渲染大世界里的同一套 3D 模型：走路摆腿摆臂，打击挥臂前倾，站立保持静止。</p></div>' +
      '<div class="card"><h4>当前出战 <span>' + keyLabel((S.keymap || DEFAULT_KEYMAP).switchChar) + ' 切换 / 共鸣窗口 +25% 伤害</span></h4>' +
      '<div class="grid3">' + S.team.map(function (id, i) { var c = byId(id); return c ? '<div class="tag ' + (i === S.active ? 's5' : '') + '">' + (i === S.active ? '▸ ' : '') + esc(c.name) + '</div>' : ''; }).join('') + '</div>' +
      '<p class="muted">升级耗「记忆沉淀」· 满级后用「锚固结晶」突破上限 · 「记忆残响」提升技艺。三种材料分别来自三个材料副本。</p></div>' +
      '<div class="card"><h4>持有角色 <span>' + ownedPull + ' / 16 · 剧情 3</span></h4><div class="roster">' + roster + '</div></div>' +
      '<div class="card warn"><h4>材料一览</h4>' +
      '<div class="kv"><span>❖ 记忆沉淀</span><b>' + fmt(S.res.expBook) + '</b></div>' +
      '<div class="kv"><span>⬢ 锚固结晶</span><b>' + fmt(S.res.ascMat) + '</b></div>' +
      '<div class="kv"><span>❈ 记忆残响</span><b>' + fmt(S.res.talentMat) + '</b></div>' +
      '<p class="muted">走近区块里的试炼门按 E，消耗 30 点锚定力挑战；通关一次后可直接扫荡。</p></div>';

    var ho = $('#hero-open'); if (ho) ho.onclick = function () { openCharDetail(selId); };
    var hd = $('#hero-detail'); if (hd) hd.onclick = function () { openCharDetail(selId); };
    $$('[data-pick]').forEach(function (el) {
      el.onclick = function () { S.charSel = el.dataset.pick; renderPanel(); openCharDetail(el.dataset.pick); };
    });
    $$('[data-team]').forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.team, idx = S.team.indexOf(id);
        if (idx >= 0) { if (S.team.length > 1) { S.team.splice(idx, 1); S.active = 0; } }
        else { if (S.team.length >= 3) { toast('队伍已满 3 人', 'red'); return; } S.team.push(id); }
        syncHp(); save(true); renderPanel(); refreshPlayerSprite(); refreshCompanions();
      };
    });
    $$('[data-train]').forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.id, kind = b.dataset.train;
        if (kind === 'level') useExpBook(id);
        else if (kind === 'asc') ascendChar(id);
        else upSkill(id);
      };
    });
    $$('[data-mc-gender]').forEach(function (el) {
      el.onclick = function () { setMCGender(el.dataset.mcGender); };
    });
    $$('[data-blocky-anim]').forEach(function (el) {
      el.onclick = function () {
        $$('[data-blocky-anim]').forEach(function (b) { b.classList.toggle('primary', b === el); });
        startBlockyPreview(sel, el.dataset.blockyAnim);
      };
    });
    if ($('#blocky-canvas')) startBlockyPreview(sel, 'walk');
    if (isMC) {
      var input = $('#mc-name');
      var commit = function () { setMCName(input.value); };
      $('#mc-name-ok').onclick = commit;
      input.onkeydown = function (e) { if (e.key === 'Enter') { e.stopPropagation(); commit(); } };
    }
  }

  // ---------- 主角命名 / 性别 ----------
  function applyMCName() {
    var mc = byId('mc');
    if (mc) mc.name = S.mc.name;
    if (playerLabel) setLabelText(playerLabel, S.mc.name, mc ? mc.c1 : '#dbe7f0');
    var pn = $('#player-name');
    if (pn) pn.textContent = S.mc.name + ' · Lv.' + (1 + Math.floor(S.stats.pulls / 30));
    renderTeamHud();
  }
  function setMCName(raw) {
    var v = String(raw || '').trim().replace(/[<>]/g, '').slice(0, C.mc.nameMax);
    if (!v) { toast('名字不能为空', 'red'); return; }
    S.mc.name = v;
    applyMCName();
    save(true);
    renderPanel();
    toast('主角已命名：' + v, 'gold');
  }
  function setMCGender(g) {
    if (g !== 'm' && g !== 'f') return;
    if (S.mc.gender === g) return;
    S.mc.gender = g;
    portraitCache = {};
    applyMCName();
    save(true);
    refreshPlayerSprite(); refreshCompanions();
    renderPanel();
    toast('主角立绘切换为' + (g === 'm' ? '男性' : '女性'), 'gold');
  }

  function findNode(id) {
    return activeNodes.filter(function (x) { return x.id === id; })[0] || C.gatherNodes.filter(function (x) { return x.id === id; })[0];
  }

  function lastGatherText(id) {
    var n = findNode(id);
    var t = S.gather[id];
    if (!n) return '';
    if (!t) return '可采集';
    if (n.respawn === 0) return '已取走（一次性）';
    var left = t + n.respawn - Date.now();
    if (left <= 0) return '可采集';
    return '刷新 ' + (left > 3600000 ? Math.ceil(left / 3600000) + 'h' : Math.ceil(left / 60000) + 'min');
  }

  function renderMap() {
    var z = getZone(S.zone);
    var nodes = C.gatherNodes.filter(function (n) { return n.zone === S.zone; });
    var isFarm = S.zone === 'farm';
    if (cageLocked()) {
      $('#panel').innerHTML =
        '<div class="sec-title">区块地图 · 已封锁</div><div class="sec-sub">ZONE MAP / SEALED BY MEMORY CAGE</div>' +
        '<div class="card warn"><h4>莫娜关掉了地图</h4>' +
        '<p>“三选一之后，锚定局会把地图收回去。你只能往里走——记忆囚笼是一条直线，走到底，镜子里会有答案。”</p>' +
        '<p class="muted">当前只能进入「记忆囚笼」，其余区块（缄默地 / 回声带 / 溺域 / 残响回廊 / 静默田垄）暂时封锁。走完囚笼后自动解锁。</p></div>' +
        '<div class="card hl"><h4>记忆囚笼 <span>主线地图 · 深度 ' + Math.floor((S.quest.cage && S.quest.cage.depth) || 0) + ' / 190 m</span></h4>' +
        '<p class="muted">一条没有岔路的走廊，越走越暗。走到两侧浮出记忆时，停一下也没关系。</p>' +
        '<button class="btn primary" id="enter-cage">' + (S.zone === 'cage' ? '已身处囚笼' : '进入记忆囚笼') + '</button></div>';
      var ec = $('#enter-cage');
      if (ec) ec.onclick = function () { if (S.zone !== 'cage') teleport('cage'); };
      return;
    }
    $('#panel').innerHTML =
      '<div class="sec-title">区块地图</div><div class="sec-sub">' + C.zones.length + ' 区块 + 门传送过渡 · 农场为无小怪独立区块</div>' +
      '<div class="zone-grid">' + C.zones.map(function (x) {
        return '<div class="zone-card ' + (x.id === S.zone ? 'active' : '') + '" data-zone="' + x.id + '">' +
          '<div class="glow" style="background:#' + x.accent.toString(16).padStart(6, '0') + '"></div>' +
          '<div class="s">' + x.sub + '</div><b>' + x.name + '</b><p>' + x.desc + '</p>' +
          '<div class="muted">污染 ' + x.pollution + ' · NPC ' + x.npc + '</div></div>';
      }).join('') + '</div>' +
      (isFarm
        ? '<div class="card hl" style="margin-top:14px"><h4>静默田垄 · 农场 <span>无小怪 · 可种植 / 钓鱼</span></h4>' +
          '<p>“这里没有游荡的东西。只有你埋下去的，和你等到的。”——慈姑</p>' +
          '<p class="muted">流程：花缄默币买种子 → 选一块农田播种 → 施肥 → 浇水 → 按种子等待 1~10 分钟 → 收获。收成可找收购员「衡」换培养材料，也可在白鹿「拾遗账房」加工后销赃赚缄默币。</p>' +
          '<p class="muted">左侧 4 个寄养笼属于「晶化牧场」：把修复到 60% 的残响体寄养进去，会按时间产出记忆毛 / 骨盐 / 温热蛋。</p></div>' + farmPanelHtml()
        : '<div class="card hl" style="margin-top:14px"><h4>' + z.name + ' · 采集点</h4>' +
          nodes.map(function (n) {
            return '<div class="kv"><span>' + (n.type === 'ore' ? '◆' : n.type === 'chest' ? '▣' : '❀') + ' ' + esc(n.label) + '</span><b class="' + (lastGatherText(n.id) === '可采集' ? 'accent' : 'muted') + '">' + lastGatherText(n.id) + '</b></div>';
          }).join('') +
          '<p class="muted">发光点位为固定点位，野外另有程序化自然点位可锄。走近后按 E 或点击采集。灰麦 3 分钟 / 矿石 24 小时 / 宝箱一次性。</p></div>' +
          '<div class="card gold"><h4>肉鸽入口 / 农场入口</h4><p>紫色纸片人「枢」进入回声深潜；「静默田垄」可在上方地图卡传送，那里没有小怪，可以种菜钓鱼。</p></div>' +
          '<div class="card"><h4>材料副本 <span>每区块固定 1 个</span></h4>' +
          C.training.dungeons.map(function (d) {
            var mat = C.training.materials[d.material];
            return '<div class="kv"><span>' + esc(d.name) + '</span><b>' + esc(getZone(d.zone).name) + ' · ' + mat.icon + mat.name + '</b></div>';
          }).join('') +
          '<p class="muted">试炼门是一圈发光竖椭圆。每次挑战 30 锚定力，通关一次后可扫荡。</p></div>') +
      (S.zone === 'echo'
        ? '<div class="card gold"><h4>回声带探索 <span>' + S.echo.explored + ' / ' + C.echoEvents.length + '</span></h4>' +
          '<div class="bar"><i style="width:' + (S.echo.explored / C.echoEvents.length * 100) + '%"></i></div>' +
          '<p class="muted">蓝色光点是回声事件，走近按 E 触发。多段选择，不同选项产出不同；事件冷却 6~8 小时。</p></div>'
        : '') +
      '<div class="card hl"><h4>残响裂隙 <span>收容入口 · 每区块 2 处</span></h4>' +
      '<p class="muted">紫色裂隙里卡着游荡的残响体。走近按 E 抛锚定网，把「记忆完整度」降到 0 即可收容；收容后可在收容室修复、寄养、派去深潜协战。</p></div>' +
      '<div class="card"><h4>区块规则 <span>污染 1 / 3 会持续掉血</span></h4>' +
      '<div class="kv"><span>污染 1 · 回声带</span><b class="red">进入后每秒 -0.9 锚体</b></div>' +
      '<div class="kv"><span>污染 3 · 溺域</span><b class="red">进入后每秒 -2.7 锚体</b></div>' +
      '<div class="kv"><span>锚体归零</span><b>锚点重构，送回据点并回满</b></div>' +
      '<p class="muted">烹饪「净浊」只能减缓污染值累积，不能抵消每秒掉血；带治疗队友或吃回锚食物再进。</p></div>' +
      '<div class="card"><h4>性能预算</h4><div class="kv"><span>大世界同屏敌人</span><b>≤ 16</b></div>' +
      '<div class="kv"><span>可走范围</span><b>68 × 68（原 44 × 44）</b></div>' +
      '<div class="kv"><span>视距 / 雾</span><b>180m + 指数雾</b></div>' +
      '<div class="kv"><span>渲染</span><b>InstancedMesh + 简化盒体碰撞</b></div></div>';
    $$('[data-zone]').forEach(function (el) { el.onclick = function () { teleport(el.dataset.zone); }; });
    if (isFarm) bindFarmPanel();
  }

  // ============================================================
  // 面板：主线跑腿
  // ============================================================
  function questCur() { return S.quest.done ? null : C.quests[S.quest.step]; }
  function questCount(type) { return S.quest.progress[type] || 0; }
  function questGoalDone(q) {
    if (!q) return false;
    if (q.objective.type === 'story') return vnDone().indexOf(q.storyId) >= 0;
    if (q.objective.type === 'choice') return questCount('choice_' + q.id) > 0;
    return questCount(q.objective.type) >= q.objective.count;
  }
  function questProgress(type, n) {
    if (S.quest.done) return;
    S.quest.progress[type] = questCount(type) + (n || 1);
    save(true);
    renderTracker();
    if (currentTab === 'quest') renderPanel();
  }
  function grantQuestReward(rw) {
    Object.keys(rw || {}).forEach(function (k) { if (S.res[k] !== undefined) S.res[k] += rw[k]; });
    renderRes(); save(true);
  }
  function finishQuest(q, extra, onNext) {
    if (!q || S.quest.done) return;
    grantQuestReward(q.reward);
    S.quest.step++;
    if (S.quest.step >= C.quests.length) { S.quest.done = true; S.quest.step = C.quests.length; }
    log(S, '主线完成 · ' + q.chapter + '：' + q.title, 'g');
    save(true); renderPanel();
    showQuestStory(q, extra, onNext);
  }
  function showQuestStory(q, extra, onNext) {
    var layer = $('#reveal-layer');
    var rw = q.reward, rwText = Object.keys(rw).map(function (k) {
      var n = { coin: '缄默币', polish: '洗练剂', crystal: '残响结晶', perm: '深潜许可', echo: '余音' }[k] || k;
      return n + ' +' + rw[k];
    }).join(' · ');
    layer.innerHTML = '<div class="reveal-wrap" style="max-width:600px">' +
      '<div class="reveal-title">' + esc(q.chapter) + '</div>' +
      '<div class="reveal-sub">' + esc(q.title) + '</div>' +
      '<div class="card hl" style="text-align:left;margin:0 0 18px"><p style="font-size:15px;line-height:1.9">' + esc(q.story) + '</p>' +
      (extra ? '<p class="muted">' + esc(extra) + '</p>' : '') +
      '<div class="kv"><span>章节奖励</span><b class="gold">' + rwText + '</b></div></div>' +
      '<button class="btn primary" id="story-next">继续 · 记下这一笔</button></div>';
    layer.classList.remove('hidden');
    $('#story-next').onclick = function () { layer.classList.add('hidden'); layer.innerHTML = ''; if (onNext) onNext(); };
  }
  function renderQuest() {
    var q = questCur();
    var doneList = C.quests.slice(0, S.quest.step).map(function (x) {
      return '<div class="kv quest-done"><span>' + esc(x.chapter) + '</span><b>' + esc(x.title) + '</b></div>';
    }).join('');
    var body = q
      ? '<div class="quest-step"><h4>' + esc(q.chapter) + ' <span class="muted">第 ' + (S.quest.step + 1) + ' / ' + C.quests.length + ' 章</span></h4>' +
        '<div class="obj">' + esc(q.title) + '</div>' +
        '<div class="meta">文字剧情 · 你的选择决定好感与结局</div>' +
        '<div class="bar"><i style="width:' + (questGoalDone(q) ? 100 : 0) + '%"></i></div>' +
        '<div class="meta">状态：' + (questGoalDone(q) ? '已完成 · 可在下方回看' : '待阅读') + ' · <button class="btn primary" data-vn="' + esc(q.storyId) + '">' + (questGoalDone(q) ? '回看本章' : '进入本章剧情') + '</button></div></div>' +
        '<div class="card"><p>' + esc(q.line || '一段被埋葬的真相，正等待被重新记起。') + '</p><p class="muted">原收集跑腿主线已移除。全部剧情按《残响锚点完整剧情脚本》实装，从序章一路走向三结局。</p></div>'
      : '<div class="card hl"><h4>主线已通关</h4><p>序章至终章已全部走完。当前结局可以在下方剧情面板查看，也可回看任意章节。</p>' +
        '<p class="muted">可继续在大世界建造、深潜、钓鱼，或回看重选以抵达另一种结局。</p></div>';
    $('#panel').innerHTML = '<div class="sec-title">残响锚点 · 主线</div><div class="sec-sub">FULL SCRIPT / 序章 + 十四章 + 终章 · 三结局</div>' + body +
      '<div class="card"><h4>已完成章节 <span>' + S.quest.step + ' / ' + C.quests.length + '</span></h4>' + (doneList || '<p class="muted">尚未开始</p>') + '</div>' + vnPanelHtml();
    Array.prototype.slice.call($('#panel').querySelectorAll('[data-vn]')).forEach(function (el) {
      el.onclick = function () { vnStart(el.dataset.vn); };
    });
  }

  // ============================================================
  // 回声续章：橙光式好感度分支剧情
  // ============================================================
  var vnSession = null;
  var vnLayer;
  function vnCfg() { return (typeof window !== 'undefined' && window.C_STORY) || C.vn || { chars: {}, chapters: [], endings: {}, stats: [], endingRules: [] }; }
  function vnDone() { return (S.quest.vn && S.quest.vn.done) || []; }
  function vnChapter(id) {
    return vnCfg().chapters.filter(function (x) { return x.id === id; })[0] || null;
  }
  function vnUnlocked(ch) {
    if (!ch) return false;
    if (ch.need == null || ch.need === '') return true;
    if (ch.need === 'rogue') return !!(S.quest.done || S.rogueWins > 0 || questCount('rogue') > 0);
    return vnDone().indexOf(ch.need) >= 0;
  }
  function vnPanelHtml() {
    var vn = S.quest.vn, cfg = vnCfg();
    var statHtml = (cfg.stats || []).map(function (st) {
      var v = vn.stat[st.k] || 0;
      return '<span class="vn-chip" style="--c:' + st.color + '">' + st.name + ' <b>' + v + '</b></span>';
    }).join('');
    var affHtml = ['zhe', 'bailu', 'sui', 'shu'].map(function (k) {
      var ch = cfg.chars[k] || { name: k };
      return '<span class="vn-aff" style="--c:' + (ch.color || '#888') + '">' + esc(ch.name) + ' <b>' + ((vn.aff && vn.aff[k]) || 0) + '</b></span>';
    }).join('');
    var chapterHtml = (cfg.chapters || []).map(function (ch) {
      var done = vnDone().indexOf(ch.id) >= 0, open = vnUnlocked(ch);
      return '<button class="vn-chapter ' + (done ? 'done' : '') + (open ? '' : ' locked') + '" data-vn="' + ch.id + '"' + (open ? '' : ' disabled') + '>' +
        '<b>' + esc(ch.name) + '</b><small>' + (done ? '已完成 · 可回看' : (open ? esc(ch.hint) : '未解锁 · ' + esc(ch.hint))) + '</small></button>';
    }).join('');
    var endHtml = vn.ending && cfg.endings[vn.ending]
      ? '<div class="vn-ending-now">当前结局 <b>' + esc(cfg.endings[vn.ending].name) + '</b></div>' : '';
    return '<div class="card vn-panel"><h4>主线剧情 · 残响锚点 <span>序章 + 十四章 + 终章 · 好感度决定结局</span></h4>' +
      '<p class="muted">视觉小说版主线：全屏场景背景 + 说话者立绘，底部对话框阅读。柘、白鹿、绥、枢、沈砚——你替谁记着，就会走到谁的结尾。选项改变好感与记忆 / 锚定 / 缄默 / 回声；已完成章节可回看，不重复计入。每章末尾锚点存档，可回看重选。</p>' +
      '<div class="vn-chips">' + statHtml + '</div><div class="vn-chips">' + affHtml + '</div>' + endHtml +
      '<div class="vn-chapters">' + chapterHtml + '</div></div>';
  }
  function vnArtUrl(key) {
    if (key === 'mc') {
      var mc = C.characters.filter(function (c) { return c.id === 'mc'; })[0];
      return mc ? heroArtUrl(mc) : 'assets/char/mc_f.png';
    }
    var ch = vnCfg().chars[key];
    return ch ? ch.art : '';
  }
  // 视觉小说场景背景：章节 → 逐场景背景图（assets/vnbg）
  var VN_BG = {
    prologue: ['prologue'],
    ch1: ['ch01_s1', 'ch01_s2'],
    ch2: ['ch02_s1', 'ch02_s2'],
    ch3: ['ch03_s1', 'ch03_s2', 'ch03_s3'],
    ch4: ['ch04_s1', 'ch04_s2', 'ch04_s3'],
    ch5: ['ch05_s1', 'ch05_s2'],
    ch6: ['ch06_s1', 'ch06_s2'],
    ch7: ['ch07_s1', 'ch07_s2'],
    ch8: ['ch08_s1', 'ch08_s2'],
    ch9: ['ch09_s1', 'ch09_s2', 'ch09_s3'],
    ch10: ['ch10_s1', 'ch10_s2'],
    ch11: ['ch11_s1', 'ch11_s2'],
    ch12: ['ch12_s1', 'ch12_s2'],
    ch13: ['ch13_s1'],
    ch14: ['ch14_s1']
  };
  var VN_END_BG = { he: 'end_he', be: 'end_be', neutral: 'end_neutral' };
  function vnBgKey(chapterId, scene) {
    var list = VN_BG[chapterId];
    if (!list || !list.length) return '';
    return list[clamp((scene || 1) - 1, 0, list.length - 1)];
  }
  function vnBgUrl(chapterId, scene) {
    var k = vnBgKey(chapterId, scene);
    return k ? 'assets/vnbg/' + k + '.png' : '';
  }
  // 从节点文本里取当前场景序号（【场景2：xxx】→ 2）
  function vnSceneOf(text) {
    var m = String(text || '').match(/【场景\s*(\d+)/g);
    if (!m || !m.length) return null;
    var n = m[m.length - 1].match(/(\d+)/);
    return n ? +n[1] : null;
  }
  function vnGain(g) {
    var vn = S.quest.vn;
    Object.keys(g || {}).forEach(function (k) {
      var v = g[k];
      if (vn.aff[k] !== undefined) vn.aff[k] = clamp(vn.aff[k] + v, 0, 20);
      else if (vn.stat[k] !== undefined) vn.stat[k] = clamp(vn.stat[k] + v, 0, 20);
      else if (S.res[k] !== undefined) S.res[k] += v;
    });
  }
  function gainLabel(g) {
    var cfg = vnCfg(), out = [];
    Object.keys(g || {}).forEach(function (k) {
      var nm = cfg.chars[k] ? cfg.chars[k].name : (cfg.stats.filter(function (x) { return x.k === k; })[0] || {}).name;
      if (nm) out.push(nm + ' ' + (g[k] > 0 ? '+' : '') + g[k]);
    });
    return out.join(' · ');
  }
  function vnVal(name) {
    var vn = S.quest.vn;
    if (vn.aff[name] !== undefined) return vn.aff[name];
    if (vn.stat[name] !== undefined) return vn.stat[name];
    return undefined;
  }
  function vnTest(test) {
    var ok = true;
    String(test || '').split('&&').forEach(function (raw) {
      // 右侧既可以是数字（zhe>=6），也可以是另一个数值名（zhe>bailu）
      var m = raw.trim().match(/^([a-z]+)(>=|<=|>|<)(\d+|[a-z]+)$/);
      if (!m) { ok = false; return; }
      var v = vnVal(m[1]), rv = /^\d+$/.test(m[3]) ? +m[3] : vnVal(m[3]);
      if (typeof v !== 'number' || typeof rv !== 'number') { ok = false; return; }
      var pass = m[2] === '>=' ? v >= rv : m[2] === '<=' ? v <= rv : m[2] === '>' ? v > rv : v < rv;
      if (!pass) ok = false;
    });
    return ok;
  }
  function vnPickEnding() {
    var cfg = vnCfg(), rules = cfg.endingRules || [], i;
    for (i = 0; i < rules.length; i++) if (vnTest(rules[i].test) && cfg.endings[rules[i].key]) return rules[i].key;
    var st = S.quest.vn.stat, a = st.anchor || 0, m = st.memory || 0, h = st.hush || 0;
    var hi = Math.max(a, m, h), lo = Math.min(a, m, h);
    if (hi <= 2) return 'alone';
    if (hi - lo <= 1 && hi >= 3) return 'together';
    if (a >= m && a >= h) return 'anchor';
    if (m >= h) return 'keep';
    return 'hush';
  }
  function vnStart(id) {
    var ch = vnChapter(id);
    if (!ch || !vnUnlocked(ch)) return false;
    vnLayer = vnLayer || $('#vn-layer');
    if (titleOpen) hideTitle();   // 标题画面层级高于正文，进入剧情前先收起
    vnSession = { id: id, ch: ch, idx: 0, reply: null, replay: vnDone().indexOf(id) >= 0, ending: null, scene: 1 };
    // 预载本章背景，切换场景时不出白
    (VN_BG[id] || []).forEach(function (k) { var im = new Image(); im.src = 'assets/vnbg/' + k + '.png'; });
    vnRender();
    return true;
  }
  // Word 式排版：逐行分段；【】场景行加粗；（ ）提示行弱化；数字+年突出
  function vnTextHtml(text) {
    if (!text) return '';
    return text.split(/\n+/).filter(function (l) { return l.trim(); }).map(function (line) {
      var s = esc(line.trim());
      if (/^【.*】$/.test(s)) return '<p class="vp-scene">' + s + '</p>';
      if (/^（.*）$/.test(s)) return '<p class="vp-note">' + s + '</p>';
      return '<p class="vp-line">' + s.replace(/(\d+)\s*年/g, '<b>$1</b> 年') + '</p>';
    }).join('');
  }
  function vnRender() {
    var cfg = vnCfg(), ses = vnSession, layer = vnLayer;
    if (!ses || !layer) return;
    if (ses.ending) { vnRenderEnding(); return; }
    var node = ses.reply || ses.ch.nodes[ses.idx];
    if (!node) { vnFinishChapter(); return; }
    var who = node.who || 'none', ch = cfg.chars[who] || { name: '旁白', role: '', art: '' };
    var art = who === 'none' ? '' : vnArtUrl(who);
    // 场景推进：节点里出现【场景N：】就切到该背景，否则沿用当前场景
    var sceneNow = vnSceneOf(node.text);
    if (sceneNow) ses.scene = sceneNow;
    var bg = vnBgUrl(ses.id, ses.scene);
    var single = !ses.reply && (node.choices || []).length === 1;
    // 条件不满足的选项置灰不可点，但不显示任何条件提示
    var choices = ses.reply
      ? [{ t: '继续' }]
      : (node.choices || []).map(function (c) { return { t: c.t, ok: !c.need || vnTest(c.need) }; });
    layer.innerHTML =
      '<div class="vn-screen" style="--accent:' + (ch.color || '#8b95ab') + '">' +
        '<div class="vn-bg"' + (bg ? ' style="background-image:url(' + bg + ')"' : '') + '></div>' +
        '<div class="vn-veil"></div>' +
        '<div class="vn-chap"><i>CHAPTER</i>' + esc(ses.ch.name) + '</div>' +
        '<button class="vn-x" id="vn-close" title="关闭">×</button>' +
        (art ? '<div class="vn-portrait"><img src="' + esc(art) + '" alt="' + esc(ch.name) + '"></div>' : '') +
        '<div class="vn-dialog" id="vn-dialog">' +
          '<div class="vn-name' + (who === 'none' ? ' narrator' : '') + '"><b>' + esc(ch.name) + '</b>' +
            (ch.role ? '<small>' + esc(ch.role) + '</small>' : '') + '</div>' +
          '<div class="vn-text vn-page" id="vn-text">' + vnTextHtml(node.text) + '</div>' +
          '<div class="vn-choices">' + choices.map(function (c, i) {
            return '<button class="vn-choice' + (single ? ' vn-continue' : '') + (c.ok === false ? ' locked' : '') + '" data-vni="' + i + '"' + (c.ok === false ? ' disabled' : '') + '><span>' + esc(c.t) + '</span></button>';
          }).join('') + '</div>' +
          '<div class="vn-foot">' + vnFootHtml() + '</div>' +
        '</div>' +
      '</div>';
    layer.classList.remove('hidden');
    $('#vn-close').onclick = vnClose;
    Array.prototype.slice.call(layer.querySelectorAll('[data-vni]')).forEach(function (el) {
      el.onclick = function () { vnChoose(+el.dataset.vni); };
    });
    // 单选项且文字无需滚动时，点对话框任意处继续（视觉小说式点击推进）
    requestAnimationFrame(function () {
      var tx2 = layer.querySelector('#vn-text');
      if (!tx2) return;
      var overflow = tx2.scrollHeight > tx2.clientHeight + 6;
      if (overflow) tx2.classList.add('is-scroll');   // 底部渐隐，提示还有文字
      if (!single || overflow) return;
      var box = layer.querySelector('#vn-dialog');
      if (!box) return;
      box.style.cursor = 'pointer';
      box.onclick = function (e) {
        if (e.target && e.target.closest && e.target.closest('.vn-choice')) return;
        vnChoose(0);
      };
    });
  }
  function vnFootHtml() {
    var cfg = vnCfg(), vn = S.quest.vn;
    var st = (cfg.stats || []).map(function (x) { return x.name + ' ' + (vn.stat[x.k] || 0); }).join(' / ');
    var af = ['zhe', 'bailu', 'sui', 'shu'].map(function (k) {
      return (cfg.chars[k] || {}).name + ' ' + (vn.aff[k] || 0);
    }).join(' / ');
    return '<span>' + esc(st) + '</span><span>' + esc(af) + '</span>';
  }
  function vnChoose(i) {
    var ses = vnSession;
    if (!ses) return;
    if (ses.reply) {
      ses.reply = null;
      if (ses.id === 'finale') {
        if (!ses.replay) vnResolveEnding();
        else { ses.ending = S.quest.vn.ending; vnRender(); }
      } else vnGoNext(ses.pickNext);
      return;
    }
    var node = ses.ch.nodes[ses.idx], c = (node.choices || [])[i];
    if (!c) return;
    ses.pickNext = c.next;
    if (!ses.replay) {
      vnGain(c.gain);
      S.quest.vn.picks[ses.id + ':' + ses.idx] = i;
      save(true);
    }
    // 有回复文本才插入一段回复；否则直接推进，避免出现空白对话框
    if (c.reply || c.rw) {
      ses.reply = { who: c.rw || node.who, text: c.reply || '', next: c.next };
      vnRender();
      return;
    }
    if (ses.id === 'finale') {
      if (!ses.replay) vnResolveEnding();
      else { ses.ending = S.quest.vn.ending; vnRender(); }
      return;
    }
    vnGoNext(c.next);
  }
  function vnGoNext(next) {
    var ses = vnSession;
    if (typeof next === 'number') ses.idx = next;
    else ses.idx++;
    if (ses.idx >= ses.ch.nodes.length) { vnFinishChapter(); return; }
    vnRender();
  }
  function advanceStoryQuest(id) {
    var q = C.quests.filter(function (x) { return x.storyId === id; })[0];
    if (!q) return;
    var idx = C.quests.indexOf(q);
    if (S.quest.step <= idx) {
      S.quest.step = idx + 1;
      if (S.quest.step >= C.quests.length) { S.quest.done = true; S.quest.step = C.quests.length; }
    }
  }
  function vnFinishChapter() {
    var ses = vnSession;
    if (!ses) return;
    if (!ses.replay && vnDone().indexOf(ses.id) < 0) {
      vnDone().push(ses.id);
      var rw = { dust: 2 + vnDone().length, echo: 20 };
      grantQuestReward(rw);
      advanceStoryQuest(ses.id);
      log(S, '主线剧情完成 · ' + ses.ch.name, 'g');
      save(true);
    }
    vnClose(); renderPanel(); renderTracker();
    if (!ses.replay) toast('章节完成 · 记忆残片 +' + (2 + vnDone().length) + ' · 余音 +20', 'gold');
    vnSession = null;
  }
  function vnResolveEnding() {
    var ses = vnSession, key = vnPickEnding(), cfg = vnCfg(), e = cfg.endings[key];
    if (!e) return;
    if (vnDone().indexOf('finale') < 0) vnDone().push('finale');
    advanceStoryQuest('finale');
    S.quest.vn.ending = key;
    grantQuestReward(e.reward || {});
    log(S, '回声归处 · ' + e.name, 'g');
    save(true);
    ses.ending = key;
    vnRender();
    renderPanel();
  }
  function vnRenderEnding() {
    var cfg = vnCfg(), key = vnSession.ending, e = cfg.endings[key];
    if (!e) return;
    var ch = cfg.chars[e.who] || { name: '旁白', role: '', art: '', color: '#8b95ab' };
    var art = e.who && e.who !== 'none' ? vnArtUrl(e.who) : '';
    var bgKey = VN_END_BG[key] || '';
    var rw = Object.keys(e.reward || {}).map(function (k) {
      var n = { coin: '缄默币', dust: '记忆残片', crystal: '残响结晶', echo: '余音', polish: '洗练剂' }[k] || k;
      return n + ' +' + e.reward[k];
    }).join(' · ');
    vnLayer.innerHTML = '<div class="vn-screen" style="--accent:' + (ch.color || '#f6c177') + '">' +
      '<div class="vn-bg"' + (bgKey ? ' style="background-image:url(assets/vnbg/' + bgKey + '.png)"' : '') + '></div>' +
      '<div class="vn-veil"></div>' +
      '<div class="vn-chap"><i>ENDING</i>终章 · 回声归处</div>' +
      '<button class="vn-x" id="vn-close">×</button>' +
      (art ? '<div class="vn-portrait"><img src="' + esc(art) + '" alt="' + esc(ch.name) + '"></div>' : '') +
      '<div class="vn-dialog" id="vn-dialog">' +
        '<div class="vn-name"><b>' + esc(e.name) + '</b></div>' +
        '<div class="vn-text">' + esc(e.text) + '</div>' +
        '<div class="vn-endrw">' + esc(rw) + '</div>' +
        '<div class="vn-endunlock">解锁：' + esc(e.unlock || '—') + '</div>' +
        '<div class="vn-choices"><button class="vn-choice vn-continue" data-vni="0"><span>合上档案</span><small>结局已写入存档，可在主线页回看</small></button></div>' +
        '<div class="vn-foot">' + vnFootHtml() + '</div>' +
      '</div></div>';
    vnLayer.classList.remove('hidden');
    $('#vn-close').onclick = vnClose;
    Array.prototype.slice.call(vnLayer.querySelectorAll('[data-vni]')).forEach(function (el) {
      el.onclick = function () { vnClose(); renderPanel(); };
    });
  }
  function vnClose() {
    if (!vnLayer) vnLayer = $('#vn-layer');
    if (!vnLayer) return;
    vnLayer.classList.add('hidden'); vnLayer.innerHTML = '';
    vnSession = null; save(true);
  }

  // 食用食物：统一入口，背包与大世界都能触发
  function eatFood(idx) {
    var f = S.foods[idx]; if (!f) return;
    S.buffs.push({ key: f.key, name: f.name, value: f.value, until: Date.now() + f.dur * 1000 });
    S.foods.splice(idx, 1);
    S.hp = Math.min(teamMaxHp(), S.hp + 6);
    log(S, '食用 ' + f.name + '：' + f.desc + '（' + f.dur + 's）', 'g');
    questProgress('cook', 1);
    save(true); renderPanel(); renderBuffs();
    toast('已食用 ' + f.name + ' · ' + f.desc + ' · ' + f.dur + 's', 'gold');
  }

  function foodEffectText(f) {
    if (!f) return '';
    var v = f.key === 'regen' ? f.value + ' 锚体/秒' : '+' + Math.round(f.value * 100) + '%';
    var nm = ({ atk: '攻击', speed: '移速', regen: '回复', anti: '抗污染', coin: '采集收益' })[f.key] || f.key;
    return nm + ' ' + v + ' · ' + f.dur + ' 秒';
  }
  function renderBag() {
    var r = S.res;
    var rows = [
      ['✧ 残响结晶', r.crystal, '抽卡硬通货，零氪约 75 抽 / 版本'],
      ['◈ 余音', r.echo, '抽卡副产物，200 换当期限定'],
      ['◉ 锚定力', r.stamina + '/200', '每分钟回 1，材料副本每次消耗 30'],
      ['◆ 缄默币', r.coin, '绑定金币：强化 / 洗练 / 突破'],
      ['⟡ 黑市票', r.ticket || 0, '黑市硬通货 · 白鹿处 1 张兑 500 黑市币'],
      ['⬢ 黑市币', r.black || 0, '家园方块建造材料货币 · 挖方块返还库存'],
      ['✦ 洗练剂', r.polish, '锚石洗练主消耗'],
      ['▣ 深潜许可', r.perm + '/6', '每周 3 张，肉鸽门票（原型未开放）'],
      ['❖ 记忆沉淀', r.expBook, '角色升级材料 · 沉淀之庭'],
      ['⬢ 锚固结晶', r.ascMat, '深度锚固突破材料 · 锚固回廊'],
      ['❈ 记忆残响', r.talentMat, '锚定技艺材料 · 残响讲堂'],
      ['† 记忆残片', r.dust, '三星角色溢出转成的碎片，也是修复残响体记忆的材料']
    ];
    var spiceKeys = Object.keys(S.seasonings || {}).filter(function (k) { return S.seasonings[k] > 0; });
    var foods = (S.foods || []).map(function (f, i) {
      return '<div class="food-item"><span class="fi-name">' + esc(f.name) + '</span>' +
        '<span class="fi-eff">' + esc(foodEffectText(f)) + '</span>' +
        '<span class="grow muted">' + esc(f.desc) + '</span>' +
        '<button class="btn gold sm" data-eat="' + i + '">食用</button></div>';
    }).join('') || '<p class="muted">暂无食物，去回城点找「灶火 · 拾味」烹饪。</p>';
    var nowB = Date.now();
    var activeB = (S.buffs || []).filter(function (b) { return b.until > nowB; });
    var buffLine = activeB.length
      ? activeB.map(function (b) { return '<span class="buff-inline">' + esc(b.name) + ' · ' + esc(foodEffectText({ key: b.key, value: b.value, dur: Math.ceil((b.until - nowB) / 1000) })) + '</span>'; }).join('')
      : '<span class="muted">当前没有生效中的食物效果</span>';
    $('#panel').innerHTML = '<div class="sec-title">背包 · 资源</div><div class="sec-sub">INVENTORY / 本地存档</div>' +
      '<div class="card">' + rows.map(function (x) { return '<div class="kv"><span>' + x[0] + '</span><b>' + fmt(x[1]) + '</b></div><p class="muted">' + x[2] + '</p>'; }).join('') + '</div>' +
      '<div class="card"><h4>烹饪调料 <span>' + spiceKeys.length + ' 种</span></h4>' +
      (spiceKeys.length ? spiceKeys.map(function (k) { return '<div class="kv"><span>❀ ' + esc(k) + '</span><b>×' + S.seasonings[k] + '</b></div>'; }).join('') : '<p class="muted">锄大地采集时，会额外获得与采集物同名的调料。</p>') + '</div>' +
      '<div class="card gold"><h4>材料副本 <span>各区块 1 个</span></h4>' +
      C.training.dungeons.map(function (d) {
        var mat = C.training.materials[d.material];
        return '<div class="kv"><span>' + esc(d.name) + ' · ' + esc(getZone(d.zone).name) + '</span><b class="' + (S.train.cleared[d.id] ? 'accent' : 'muted') + '">' +
          (S.train.cleared[d.id] ? '可扫荡 · ' : '未通关 · ') + mat.icon + mat.name + '</b></div>';
      }).join('') +
      '<p class="muted">走到试炼门前按 E 挑战，消耗 30 锚定力；通关一次后可直接扫荡。</p></div>' +
      '<div class="card gold"><h4>牧场材料 <span>寄养笼产出 · 可兑换培养材料</span></h4>' +
      Object.keys(C.ranch.products).map(function (k) {
        var p = C.ranch.products[k], ex = C.ranch.exchange.filter(function (e) { return e.mat === k; })[0];
        return '<div class="kv"><span>' + p.icon + ' ' + esc(p.name) + '</span><b>×' + (S.ranch.mats[k] || 0) + '</b></div>' +
          (ex ? '<p class="muted">' + ex.qty + ' 份 → ' + C.training.materials[ex.to].name + ' ×' + ex.amount + '</p>' : '');
      }).join('') +
      '<div class="kv"><span>已收容残响体</span><b>' + Object.keys(S.contain.owned).length + ' / ' + C.resonance.species.length + ' 种</b></div></div>' +
      '<div class="card hl"><h4>食物 <span>' + S.foods.length + ' 份 · 效果直接标在名字旁</span></h4>' + foods +
      '<div class="food-buffs"><b>生效中</b>' + buffLine + '</div></div>' +
      '<div class="card warn"><h4>存档说明</h4><p>当前为浏览器 localStorage 本地存档。正式网游需改为服务端权威：离线挂机时间戳校验、抽卡与洗练结果服务端结算，客户端只做表现。</p></div>';
    $$('[data-eat]').forEach(function (b) {
      b.onclick = function () { eatFood(+b.dataset.eat); };
    });
  }

  // ============================================================
  // 农场：买种子 / 播种 / 施肥 / 浇水 / 等待 / 收获 / 钓鱼 / 收购
  // ============================================================
  function seedDef(key) { return C.farm.seeds.filter(function (s) { return s.key === key; })[0]; }
  function plotDef(id) { return C.farm.plots.filter(function (p) { return p.id === id; })[0]; }
  function fishSpotDef(id) { return C.farm.fishing.spots.filter(function (s) { return s.id === id; })[0]; }
  function exchangeOf(name) {
    var s = C.farm.seeds.filter(function (x) { return x.crop === name; })[0];
    if (s) return s.exchange;
    var f = C.farm.fishing.species.filter(function (x) { return x.name === name; })[0];
    return f ? f.exchange : null;
  }
  function fmtWait(ms) {
    ms = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(ms / 60), s = ms % 60;
    return m > 0 ? (m + '分' + String(s).padStart(2, '0') + '秒') : (s + '秒');
  }
  function plotStage(id) {
    var st = S.farm.plots[id];
    if (!st || !st.seed) return { key: 'empty', label: '空地' };
    if (!st.fert) return { key: 'seeded', label: '已播种 · 待施肥', seed: st.seed };
    if (!st.water) return { key: 'fertilized', label: '已施肥 · 待浇水', seed: st.seed };
    var left = (st.ready || 0) - Date.now();
    if (left > 0) return { key: 'growing', label: '生长中 · ' + fmtWait(left), seed: st.seed, left: left };
    return { key: 'ready', label: '已成熟 · 可收获', seed: st.seed };
  }
  function buySeed(key, n) {
    var sd = seedDef(key); if (!sd) return false;
    n = n || 1;
    var cost = sd.cost * n;
    if (S.res.coin < cost) { toast('缄默币不足：需要 ◆ ' + fmt(cost), 'red'); return false; }
    S.res.coin -= cost;
    S.farm.seeds[key] = (S.farm.seeds[key] || 0) + n;
    log(S, '农场买入 ' + sd.name + ' ×' + n + '，花费缄默币 ' + fmt(cost), 'g');
    save(true); renderRes();
    return true;
  }
  function plantSeed(plotId, key) {
    var sd = seedDef(key); if (!sd || !plotDef(plotId)) return false;
    if (S.farm.plots[plotId]) { toast('这块田已经种下了东西'); return false; }
    if (!(S.farm.seeds[key] > 0) && !buySeed(key)) return false;
    S.farm.seeds[key]--;
    S.farm.plots[plotId] = { seed: key, fert: false, water: false, ready: 0, at: Date.now() };
    log(S, '农田 ' + plotId.slice(1) + ' 播下 ' + sd.name, 'g');
    save(true); refreshFarmVisuals();
    if (currentTab === 'map') renderPanel();
    toast(plotId.slice(1) + ' 号田已播种 · 接着施肥、浇水', 'gold');
    return true;
  }
  function fertilizePlot(id) {
    var st = S.farm.plots[id]; if (!st) return;
    if (st.fert) { toast('这块田已经施过肥了'); return; }
    st.fert = true;
    if (S.farm.fert > 0) { S.farm.fert--; st.bonus = true; }
    log(S, '农田 ' + id.slice(1) + ' 已施肥' + (st.bonus ? '（腐殖肥 · 收获 +1）' : ''), 'g');
    save(true); refreshFarmVisuals(); renderPanel();
    toast(st.bonus ? '腐殖肥已施下 · 收获额外 +1 · 现在浇水' : '施肥完成 · 现在浇水（可在账房买腐殖肥）', 'gold');
  }
  function waterPlot(id) {
    var st = S.farm.plots[id], sd = seedDef(st && st.seed); if (!st || !sd) return;
    if (!st.fert) { toast('先施肥，再浇水'); return; }
    if (st.water) { toast('已经浇过水了，等它长大'); return; }
    st.water = true; st.ready = Date.now() + sd.grow;
    log(S, '农田 ' + id.slice(1) + ' 已浇水，' + fmtWait(sd.grow) + '后成熟（' + sd.crop + '）', 'g');
    save(true); refreshFarmVisuals(); renderPanel();
    toast('浇水完成 · ' + fmtWait(sd.grow) + ' 后收获 ' + sd.crop, 'gold');
  }
  function harvestPlot(id) {
    var st = S.farm.plots[id], sd = seedDef(st && st.seed); if (!st || !sd) return;
    if (!st.water || (st.ready || 0) > Date.now()) { toast('还没成熟：' + plotStage(id).label); return; }
    var gain = st.bonus ? 2 : 1;
    S.farm.crops[sd.crop] = (S.farm.crops[sd.crop] || 0) + gain;
    delete S.farm.plots[id];
    S.stats.harvest = (S.stats.harvest || 0) + 1;
    log(S, '收获 ' + sd.crop + ' ×' + gain + ' · 可找收购员换材料，或去拾遗账房销赃', 'g');
    save(true); checkArchive(true); refreshFarmVisuals(); renderPanel();
    toast('收获 ' + sd.crop + ' ×' + gain, 'gold');
    floatText('+' + sd.crop, new THREE.Vector3(plotDef(id).x, 2.2, plotDef(id).z), 'heal');
  }
  function openSeedPicker(plotId) {
    var layer = $('#reveal-layer');
    layer.innerHTML = '<div class="reveal-wrap" style="max-width:640px"><div class="reveal-title">选 择 种 子</div>' +
      '<div class="reveal-sub">' + plotId.slice(1) + ' 号田 · 没有种子会自动花缄默币买入 · 持有 ◆ ' + fmt(S.res.coin) + '</div>' +
      '<div class="card hl" style="text-align:left;margin:0 0 14px">' + C.farm.seeds.map(function (s) {
        return '<div class="gear-row"><div><b style="color:' + s.color + '">' + esc(s.name) + '</b>' +
          '<div class="muted">收获：' + esc(s.crop) + ' · ' + fmtWait(s.grow) + ' · 库存 ' + (S.farm.seeds[s.key] || 0) + '</div></div>' +
          '<button class="btn sm" data-seed="' + s.key + '">◆ ' + fmt(s.cost) + (S.farm.seeds[s.key] > 0 ? ' · 播种' : ' · 买入并播种') + '</button></div>';
      }).join('') + '</div><button class="btn" id="seed-cancel">取消</button></div>';
    layer.classList.remove('hidden');
    $$('[data-seed]', layer).forEach(function (b) {
      b.onclick = function () { if (plantSeed(plotId, b.dataset.seed)) { layer.classList.add('hidden'); layer.innerHTML = ''; } };
    });
    $('#seed-cancel').onclick = function () { layer.classList.add('hidden'); layer.innerHTML = ''; };
  }
  function farmPlotAction(id) {
    var stage = plotStage(id);
    if (stage.key === 'empty') { openSeedPicker(id); return; }
    if (stage.key === 'seeded') { fertilizePlot(id); return; }
    if (stage.key === 'fertilized') { waterPlot(id); return; }
    if (stage.key === 'growing') { toast('生长中 · 还需 ' + fmtWait(stage.left)); return; }
    harvestPlot(id);
  }
  function fishAction(spotId) {
    var sp = fishSpotDef(spotId); if (!sp) return;
    var ready = S.farm.casts[spotId] || 0, now = Date.now();
    if (ready > now) { toast('浮标还没动 · 还需 ' + fmtWait(ready - now)); return; }
    if (ready > 0) {
      delete S.farm.casts[spotId];
      var usedBait = !!S.farm.baitUsed[spotId];
      delete S.farm.baitUsed[spotId];
      var rare = C.farm.fishing.species.filter(function (x) { return x.rare; });
      var normal = C.farm.fishing.species.filter(function (x) { return !x.rare; });
      var pool = usedBait && Math.random() < .7 ? rare : (Math.random() < .15 ? rare : normal);
      var f = pick(pool.length ? pool : C.farm.fishing.species);
      S.farm.catches[f.name] = (S.farm.catches[f.name] || 0) + 1;
      S.stats.fish = (S.stats.fish || 0) + 1;
      log(S, '钓鱼收获 ' + f.name + ' ×1' + (usedBait ? '（鱼饵）' : ''), 'g');
      save(true); checkArchive(true); refreshFarmVisuals(); updateFishAlerts(); renderPanel();
      toast('钓到了 ' + f.name + ' ×1', 'gold');
      floatText('+' + f.name, new THREE.Vector3(sp.x, 2.2, sp.z), 'heal');
      // 稀有鱼获有概率带上一只溺域鱼灵（残响体）
      if (f.rare && Math.random() < .22) {
        var fishSp = randomSpecies(Math.random() < .25 ? 'rare' : 'common', 'farm');
        if (fishSp) setTimeout(function () { captureEntity(fishSp); }, 900);
      }
      return;
    }
    var w = C.farm.fishing.wait;
    S.farm.casts[spotId] = now + Math.round(rand(w[0], w[1]));
    if (S.farm.bait > 0) { S.farm.bait--; S.farm.baitUsed[spotId] = true; }
    save(true); refreshFarmVisuals();
    toast('已抛竿' + (S.farm.baitUsed[spotId] ? '（鱼饵 · 稀有鱼概率提升）' : '') + ' · 浮标下沉后再按 E 收竿', 'gold');
  }
  function openBuyerPanel() {
    var layer = $('#reveal-layer');
    var all = {};
    Object.keys(S.farm.crops || {}).forEach(function (k) { if (S.farm.crops[k] > 0) all[k] = S.farm.crops[k]; });
    Object.keys(S.farm.catches || {}).forEach(function (k) { if (S.farm.catches[k] > 0) all[k] = (all[k] || 0) + S.farm.catches[k]; });
    var names = C.training.materials;
    var rows = Object.keys(all).map(function (name) {
      var ex = exchangeOf(name);
      if (!ex) return '';
      var can = Math.floor(all[name] / ex.qty);
      return '<div class="gear-row"><div><b>' + esc(name) + ' ×' + all[name] + '</b>' +
        '<div class="muted">' + ex.qty + ' 份 → ' + (names[ex.mat] ? names[ex.mat].icon + names[ex.mat].name : ex.mat) + ' ×' + ex.amount + '</div></div>' +
        '<button class="btn sm gold" data-sell="' + esc(name) + '" ' + (can > 0 ? '' : 'disabled') + '>兑换 ×' + can + '</button></div>';
    }).join('');
    layer.innerHTML = '<div class="reveal-wrap" style="max-width:600px"><div class="reveal-title">收 购 员 · 衡</div>' +
      '<div class="reveal-sub">成熟作物与鱼获都能换回培养材料</div>' +
      '<div class="card hl" style="text-align:left;margin:0 0 14px"><p>“我只收真的东西。这里长出来的，都是真的。”</p>' +
      (rows || '<p class="muted">还没有可收购的收成。先去田里种点什么，或者到水湾钓一条。</p>') + '</div>' +
      '<button class="btn" id="buyer-close">离开</button></div>';
    layer.classList.remove('hidden');
    $('#buyer-close').onclick = function () { layer.classList.add('hidden'); layer.innerHTML = ''; };
    $$('[data-sell]', layer).forEach(function (b) {
      b.onclick = function () {
        var name = b.dataset.sell, ex = exchangeOf(name), n = Math.floor(((S.farm.crops[name] || 0) + (S.farm.catches[name] || 0)) / ex.qty);
        if (n < 1) return;
        var fromCrops = Math.min(S.farm.crops[name] || 0, n * ex.qty);
        var leftCrops = (S.farm.crops[name] || 0) - fromCrops;
        var leftFish = (S.farm.catches[name] || 0) - (n * ex.qty - fromCrops);
        if (leftCrops > 0) S.farm.crops[name] = leftCrops; else delete S.farm.crops[name];
        if (leftFish > 0) S.farm.catches[name] = leftFish; else delete S.farm.catches[name];
        S.res[ex.mat] = (S.res[ex.mat] || 0) + ex.amount * n;
        log(S, '收购 ' + name + ' ×' + (n * ex.qty) + ' → ' + (names[ex.mat] ? names[ex.mat].name : ex.mat) + ' ×' + (ex.amount * n), 'g');
        save(true); renderRes(); renderPanel(); openBuyerPanel();
        toast('兑换成功 · ' + (names[ex.mat] ? names[ex.mat].name : ex.mat) + ' +' + (ex.amount * n), 'gold');
      };
    });
  }
  function farmPanelHtml() {
    var plots = C.farm.plots.map(function (p) {
      var st = plotStage(p.id);
      return '<div class="kv"><span>田 ' + p.id.slice(1) + ' · ' + esc(st.label) + '</span>' +
        '<b class="' + (st.key === 'ready' ? 'gold' : st.key === 'empty' ? 'accent' : 'muted') + '">' +
        (st.key === 'empty' ? '<button class="btn sm" data-plot="' + p.id + '">播种</button>' :
          st.key === 'seeded' ? '<button class="btn sm" data-plot="' + p.id + '">施肥</button>' :
            st.key === 'fertilized' ? '<button class="btn sm" data-plot="' + p.id + '">浇水</button>' :
              st.key === 'ready' ? '<button class="btn sm gold" data-plot="' + p.id + '">收获</button>' : esc(st.label)) + '</b></div>';
    }).join('');
    var fishRows = C.farm.fishing.spots.map(function (s) {
      var ready = S.farm.casts[s.id] || 0;
      return '<div class="kv"><span>水湾 ' + s.id.slice(1) + '</span><b class="' + (ready > Date.now() ? 'muted' : 'accent') + '">' +
        (ready > Date.now() ? '等待 ' + fmtWait(ready - Date.now()) : '可抛竿') + '</b></div>';
    }).join('');
    return '<div class="card gold"><h4>拾遗账房 <span>白鹿经营 · 销赃 / 工房 / 留言板 / 取货 / 月末清账</span></h4>' +
      '<p class="muted">生活产出 → 工房加工 → 销赃赚缄默币 → 取货回投生产链。缄默币与黑市票都不能换锚石，不影响抽卡。</p>' +
      '<div class="row"><span class="tag">鱼饵 ×' + (S.farm.bait || 0) + '</span><span class="tag">腐殖肥 ×' + (S.farm.fert || 0) + '</span>' +
      '<span class="tag s5">⟡ 黑市票 ' + fmt(S.res.ticket || 0) + '</span></div>' +
      '<button class="btn gold sm" id="farm-trade" style="margin-top:8px">打开拾遗账房</button></div>' +
      '<div class="card hl"><h4>农田 <span>买种子 → 播种 → 施肥 → 浇水 → 等待 → 收获</span></h4>' + plots +
      '<p class="muted">也可以走到田边按 E 操作。种子用缄默币购买，浇水后按种子不同等待 1~10 分钟。</p></div>' +
      '<div class="card"><h4>钓鱼 <span>水湾按 E 抛竿 / 收竿</span></h4>' + fishRows +
      '<p class="muted">抛竿后浮标下沉，约 3~8 秒后收竿，随机钓到静默鱼 / 回声鲤 / 锚底鲟。</p></div>' +
      '<div class="card gold"><h4>种子商店 <span>缄默币 ◆ ' + fmt(S.res.coin) + '</span></h4>' +
      C.farm.seeds.map(function (s) {
        return '<div class="gear-row"><div><b>' + esc(s.name) + '</b><div class="muted">' + fmtWait(s.grow) + ' · 库存 ' + (S.farm.seeds[s.key] || 0) + '</div></div>' +
          '<button class="btn sm" data-buy="' + s.key + '">◆ ' + fmt(s.cost) + '</button></div>';
      }).join('') + '</div>' +
      '<div class="card"><h4>收成库存</h4>' + (function () {
        var a = Object.keys(S.farm.crops || {}).filter(function (k) { return S.farm.crops[k] > 0; })
          .map(function (k) { return k + ' ×' + S.farm.crops[k]; });
        var b = Object.keys(S.farm.catches || {}).filter(function (k) { return S.farm.catches[k] > 0; })
          .map(function (k) { return k + ' ×' + S.farm.catches[k]; });
        return '<p class="muted">' + (a.concat(b).join(' · ') || '暂无收成') + '</p>';
      })() + '<button class="btn gold sm" id="farm-buyer">找收购员兑换培养材料</button></div>';
  }
  function bindFarmPanel() {
    $$('[data-plot]').forEach(function (b) { b.onclick = function () { farmPlotAction(b.dataset.plot); }; });
    $$('[data-buy]').forEach(function (b) { b.onclick = function () { if (buySeed(b.dataset.buy)) renderPanel(); }; });
    var buyer = $('#farm-buyer');
    if (buyer) buyer.onclick = openBuyerPanel;
    var trade = $('#farm-trade');
    if (trade) trade.onclick = function () { openTradePanel('sell'); };
  }

  // ============================================================
  // ============================================================
  // 残响小游戏：卡牌对对碰 / 缄默赌局飞行棋（现有资源奖励）
  // ============================================================
  var MG = C.minigames;
  var cardGame = null, diceGame = null, miniSub = 'card';
  var seqGame = null, seqTimers = [], tapGame = null, tapTimer = null;
  var ddzGame = null, spiderGame = null, ddzAiDelay = 620, ddzAiTimer = null, ddzAiAt = 0;

  function rankName(v) { return ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A', 15: '2', 16: '小王', 17: '大王' })[v] || String(v); }
  // ---------- 锚定牌局：完整三人牌局 ----------
  // 牌 = {r:点数3..15 / 16小王 / 17大王, s:花色0..3}
  var DDZ_SUITS = ['♠', '♥', '♣', '♦'];
  function ddzCardText(c) { return (c.r >= 16 ? '' : DDZ_SUITS[c.s]) + rankName(c.r); }
  function ddzSort(a, b) { return b.r - a.r || b.s - a.s; }
  function ddzDeck() {
    var d = [], r, s;
    for (r = 3; r <= 15; r++) for (s = 0; s < 4; s++) d.push({ r: r, s: s });
    d.push({ r: 16, s: 4 }, { r: 17, s: 4 });
    for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; }
    return d;
  }
  // 牌型识别：返回 {type, main, n} 或 null。type: single/pair/triple/triple1/triple2/seq/pairSeq/plane/plane1/plane2/four2/bomb/rocket
  function ddzPattern(cards) {
    if (!cards || !cards.length) return null;
    var n = cards.length, cnt = {}, ranks = [], i;
    cards.forEach(function (c) { cnt[c.r] = (cnt[c.r] || 0) + 1; });
    Object.keys(cnt).forEach(function (k) { ranks.push(+k); });
    ranks.sort(function (a, b) { return a - b; });
    var groups = {};
    [1, 2, 3, 4].forEach(function (k) { groups[k] = ranks.filter(function (r) { return cnt[r] === k; }); });
    if (n === 2 && cnt[16] === 1 && cnt[17] === 1) return { type: 'rocket', main: 17, n: n };
    if (n === 4 && groups[4].length === 1) return { type: 'bomb', main: groups[4][0], n: n };
    if (n === 1) return { type: 'single', main: ranks[0], n: n };
    if (n === 2 && groups[2].length === 1) return { type: 'pair', main: groups[2][0], n: n };
    if (n === 3 && groups[3].length === 1) return { type: 'triple', main: groups[3][0], n: n };
    if (n === 4 && groups[3].length === 1 && groups[1].length === 1) return { type: 'triple1', main: groups[3][0], n: n };
    if (n === 5 && groups[3].length === 1 && groups[2].length === 1) return { type: 'triple2', main: groups[3][0], n: n };
    // 顺子：5+ 连续单牌，不含 2/王
    if (n >= 5 && groups[1].length === n && ranks[ranks.length - 1] <= 14) {
      var ok = true; for (i = 1; i < ranks.length; i++) if (ranks[i] !== ranks[i - 1] + 1) { ok = false; break; }
      if (ok) return { type: 'seq', main: ranks[ranks.length - 1], n: n };
    }
    // 连对：3+ 连续对子
    if (n >= 6 && n % 2 === 0 && groups[2].length === n / 2 && ranks[ranks.length - 1] <= 14) {
      var okp = true; for (i = 1; i < groups[2].length; i++) if (groups[2][i] !== groups[2][i - 1] + 1) { okp = false; break; }
      if (okp) return { type: 'pairSeq', main: groups[2][groups[2].length - 1], n: n };
    }
    // 飞机：连续三张（2+），可带 0/同数量单/同数量对
    if (groups[3].length >= 2) {
      var tri = groups[3], consec = [], run = [tri[0]], k;
      for (i = 1; i < tri.length; i++) { if (tri[i] === tri[i - 1] + 1 && tri[i] <= 14) run.push(tri[i]); else { consec.push(run); run = [tri[i]]; } }
      consec.push(run);
      for (k = 0; k < consec.length; k++) {
        var t = consec[k], m = t.length;
        if (m < 2) continue;
        if (n === 3 * m) return { type: 'plane', main: t[m - 1], n: n };
        if (n === 4 * m && groups[1].length === m) return { type: 'plane1', main: t[m - 1], n: n };
        if (n === 5 * m && groups[2].length === m) return { type: 'plane2', main: t[m - 1], n: n };
      }
    }
    // 四带二（4+2单 或 4+2对）
    if (n === 6 && groups[4].length === 1 && groups[1].length === 2) return { type: 'four2', main: groups[4][0], n: n };
    if (n === 8 && groups[4].length === 1 && groups[2].length === 2) return { type: 'four2', main: groups[4][0], n: n };
    return null;
  }
  function ddzBeat(a, b) { // a 能否压过 b（b 为 null 表示自由出牌）
    if (!a) return false;
    if (!b) return true;
    if (a.type === 'rocket') return b.type !== 'rocket';
    if (b.type === 'rocket') return false;
    if (a.type === 'bomb' && b.type !== 'bomb') return true;
    if (a.type !== b.type || a.n !== b.n) return false;
    return a.main > b.main;
  }
  function ddzTypeLabel(t) { return ({ single: '单张', pair: '对子', triple: '三张', triple1: '三带一', triple2: '三带二', seq: '顺子', pairSeq: '连对', plane: '飞机', plane1: '飞机带单', plane2: '飞机带对', four2: '四带二', bomb: '炸弹', rocket: '王炸' })[t] || t; }
  // AI 从手牌里找一组能压过 goal 的最小牌；free 时出最小单张策略
  function ddzAiMove(hand, goal) {
    var best = null, bestMain = 1e9, i, j, k;
    var trySet = function (idxs) {
      var cards = idxs.map(function (x) { return hand[x]; });
      var p = ddzPattern(cards);
      if (p && ddzBeat(p, goal) && p.main < bestMain) { best = idxs.slice(); bestMain = p.main; }
    };
    if (!goal) {
      // 自由出牌：按最小点数整组走牌，尽量不拆炸弹 / 王炸
      var byR = {};
      hand.forEach(function (c, idx) { (byR[c.r] = byR[c.r] || []).push(idx); });
      if (hand.length === 2 && byR[16] && byR[17]) return [byR[16][0], byR[17][0]];
      var lead = null;
      for (i = 3; i <= 15; i++) { if (byR[i] && byR[i].length !== 4) { lead = i; break; } }
      if (lead == null) {
        for (i = 3; i <= 15; i++) { if (byR[i] && byR[i].length === 4) return byR[i].slice(0, 4); }
        var minI = 0;
        for (i = 1; i < hand.length; i++) if (hand[i].r < hand[minI].r) minI = i;
        return [minI];
      }
      var grp = byR[lead], take = grp.length >= 3 ? 3 : grp.length >= 2 ? 2 : 1;
      return grp.slice(0, take);
    }
    // 同点数凑牌（单/对/三/炸弹）
    var byRank = {};
    hand.forEach(function (c, idx) { (byRank[c.r] = byRank[c.r] || []).push(idx); });
    var need = ({ single: 1, pair: 2, triple: 3, bomb: 4 })[goal.type];
    if (need) {
      Object.keys(byRank).forEach(function (r) {
        var idxs = byRank[r];
        if (idxs.length < need) return;
        if (need < 4 && idxs.length === 4) return; // 不拆炸弹去凑单 / 对 / 三
        trySet(idxs.slice(0, need));
      });
    }
    // 王炸
    if (goal.type !== 'rocket' && byRank[16] && byRank[17]) trySet([byRank[16][0], byRank[17][0]]);
    // 三带一 / 三带二
    if (goal.type === 'triple1' || goal.type === 'triple2') {
      Object.keys(byRank).forEach(function (r) {
        var tri = byRank[r]; if (tri.length < 3 || tri.length === 4) return; // 不拆炸弹当三张
        var needN = goal.type === 'triple1' ? 1 : 2;
        var extras = [];
        Object.keys(byRank).forEach(function (r2) {
          if (+r2 !== +r && byRank[r2].length >= needN && byRank[r2].length !== 4) extras.push(byRank[r2].slice(0, needN));
        });
        if (extras.length) trySet(tri.slice(0, 3).concat(extras[0]));
      });
    }
    // 顺子 / 连对：按 goal 长度滑窗
    if (goal.type === 'seq' || goal.type === 'pairSeq') {
      var step = goal.type === 'seq' ? 1 : 2, cntNeed = goal.type === 'seq' ? 1 : 2;
      var start = goal.main - goal.n / step + 1;
      for (var s = Math.max(3, start + 1); s <= 14; s++) {
        var idxs2 = [], ok = true;
        for (k = 0; k < goal.n / step; k++) {
          var rr = s + k, got = byRank[rr] || [];
          if (rr > 14 || got.length < cntNeed) { ok = false; break; } // 顺子 / 连对不含 2 与王
          idxs2 = idxs2.concat(got.slice(0, cntNeed));
        }
        if (ok) trySet(idxs2);
      }
    }
    return best;
  }
  function ddzStart() {
    if (S.res.stamina < MG.doudizhu.stamina) { toast('锚定力不足', 'red'); return; }
    S.res.stamina -= MG.doudizhu.stamina; save(true); renderRes();
    if (ddzAiTimer) { clearTimeout(ddzAiTimer); ddzAiTimer = null; }
    var deck = ddzDeck();
    ddzGame = {
      hands: [deck.slice(0, 17), deck.slice(17, 34), deck.slice(34, 51)], bottom: deck.slice(51),
      landlord: -1, turn: 0, phase: 'bid', sel: [], lastPlay: null, lastBy: -1,
      log: ['洗牌完成 · 每人 17 张，底牌 3 张。'], mult: 1, bombs: 0, passes: 0,
      bids: [], doubles: [], playCounts: [0, 0, 0], over: false, result: null, handNo: 0
    };
    ddzGame.hands.forEach(function (h) { h.sort(ddzSort); });
    renderMini();
  }
  function ddzBid(who, forcedScore) { // who: 0 玩家 / 1 左 AI / 2 右 AI；叫分 0~3
    var g = ddzGame; if (!g || g.phase !== 'bid') return;
    if (g.bids.length !== who) return; // 只允许轮到顺序的人叫，防止连点打乱顺序
    var score;
    if (who === 0) score = (forcedScore == null ? 2 : forcedScore); // 玩家：叫 2 分 / 不叫 0 分
    else {
      var h = g.hands[who], power = h.filter(function (c) { return c.r >= 15; }).length;
      score = power >= 2 ? 3 : power >= 1 ? 2 : (Math.random() < .5 ? 1 : 0);
    }
    g.bids.push({ who: who, score: score });
    g.log.push(['你', '左家', '右家'][who] + '：' + (score ? '叫 ' + score + ' 分！' : '不叫。'));
    if (g.bids.length >= 3 || score === 3) { // 叫满 3 分直接定地主
      var top = g.bids.slice().sort(function (a, b) { return b.score - a.score; })[0];
      g.landlord = top.score ? top.who : 1;
      var ld = ['你', '左家', '右家'][g.landlord];
      g.hands[g.landlord] = g.hands[g.landlord].concat(g.bottom).sort(ddzSort);
      g.turn = g.landlord; g.phase = 'double';
      g.log.push(ld + '成为地主，收走底牌 ' + g.bottom.map(ddzCardText).join(' ') + '。' + (top.score === 3 ? '（叫满 3 分，倍数 ×2）' : ''));
      if (top.score === 3) g.mult *= 2;
    } else {
      // 按 你 → 左家 → 右家 顺序依次叫
      var next = g.bids.length;
      setTimeout(function () { if (ddzGame === g && g.phase === 'bid') { ddzBid(next); renderMini(); } }, 550);
    }
    renderMini();
  }
  function ddzDouble(mult) { // 玩家加倍 1/2/4
    var g = ddzGame; if (!g || g.phase !== 'double') return;
    g.doubles.push({ who: 0, mult: mult });
    g.log.push('你：' + (mult === 1 ? '不加倍。' : mult === 2 ? '加倍！' : '超级加倍！！'));
    [1, 2].forEach(function (w) {
      var dm = Math.random() < .25 ? 4 : Math.random() < .5 ? 2 : 1;
      g.doubles.push({ who: w, mult: dm });
      g.log.push(['左家', '右家'][w - 1] + '：' + (dm === 1 ? '不加倍。' : dm === 2 ? '加倍！' : '超级加倍！！'));
    });
    // 只有自己与同伴的加倍影响自己结算：地主按自己加倍，农民取自己加倍
    g.mult *= mult;
    g.phase = 'play'; g.turn = g.landlord;
    g.log.push('倍数 ×' + g.mult + ' · 地主先出牌。');
    renderMini();
    if (g.turn !== 0) ddzAiTurn();
  }
  function ddzToggle(i) {
    var g = ddzGame; if (!g || g.phase !== 'play' || g.turn !== 0 || g.over) return;
    var p = g.sel.indexOf(i); if (p >= 0) g.sel.splice(p, 1); else g.sel.push(i);
    renderMini();
  }
  function ddzPlay(selOverride) { // 玩家出牌；selOverride 为 AI / 测试用
    var g = ddzGame; if (!g || g.phase !== 'play' || g.over) return;
    if (!selOverride && g.turn !== 0) return;   // 不是你的回合，忽略点击，避免顶掉 AI 的回合
    var idxs = selOverride || g.sel;
    if (!idxs || !idxs.length) { toast('先选牌', 'red'); return; }
    var cards = idxs.map(function (i) { return g.hands[0][i]; });
    var pat = ddzPattern(cards);
    if (!pat) { toast('不是合法牌型', 'red'); return; }
    if (!ddzBeat(pat, g.lastPlay)) { toast('压不过上家的 ' + ddzTypeLabel(g.lastPlay.type), 'red'); return; }
    ddzCommit(0, idxs, pat);
  }
  function ddzPass() {
    var g = ddzGame; if (!g || g.phase !== 'play' || g.turn !== 0 || g.over) return;
    if (!g.lastPlay) { toast('你先出，不能不出', 'red'); return; }
    ddzCommit(0, [], null);
  }
  function ddzCommit(who, idxs, pat) {
    var g = ddzGame;
    if (!pat) {
      g.log.push(['你', '左家', '右家'][who] + '：不出。'); g.passes++;
    } else {
      // 先把牌取出来再删：idxs 是点击顺序，不能拿 i-k 去偏移，否则会取到 undefined 直接卡死
      var cards = idxs.map(function (i) { return g.hands[who][i]; });
      if (cards.some(function (c) { return !c; })) { g.log.push(['你', '左家', '右家'][who] + '：出牌无效。'); g.turn = (who + 1) % 3; renderMini(); if (g.turn !== 0 && !g.over) ddzAiTurn(); return; }
      idxs.slice().sort(function (a, b) { return b - a; }).forEach(function (i) { g.hands[who].splice(i, 1); });
      var extra = '';
      if (pat.type === 'bomb') { g.bombs++; g.mult *= 2; extra = '（炸弹！倍数 ×2）'; }
      if (pat.type === 'rocket') { g.bombs++; g.mult *= 2; extra = '（王炸！倍数 ×2）'; }
      g.log.push(['你', '左家', '右家'][who] + '：' + ddzTypeLabel(pat.type) + ' ' + cards.map(ddzCardText).join(' ') + extra);
      g.lastPlay = pat; g.lastBy = who; g.passes = 0; g.playCounts[who]++;
      if (!g.hands[who].length) { ddzFinish(who); return; }
    }
    if (g.passes >= 2) { g.lastPlay = null; g.passes = 0; g.log.push('两家都不出 · 新一轮，由' + ['你', '左家', '右家'][(who + 1) % 3] + '自由出牌。'); }
    g.sel = [];
    g.turn = (who + 1) % 3;
    renderMini();
    if (g.turn !== 0 && !g.over) ddzAiTurn();
  }
  function ddzAiTurn() {
    var g = ddzGame; if (!g || g.phase !== 'play' || g.over) return;
    var who = g.turn;
    var run = function () {
      ddzAiTimer = null;
      if (ddzGame !== g || g.phase !== 'play' || g.over) return;
      var idxs = ddzAiMove(g.hands[who], g.lastPlay);
      var pat = (idxs && idxs.length) ? ddzPattern(idxs.map(function (i) { return g.hands[who][i]; })) : null;
      if (pat) ddzCommit(who, idxs, pat); else ddzCommit(who, [], null);
    };
    if (ddzAiTimer) return;                 // 已经排好一手，别重复排队把回合顶乱
    ddzAiAt = Date.now();
    if (ddzAiDelay <= 0) run(); else ddzAiTimer = setTimeout(run, ddzAiDelay);
  }
  function ddzFinish(winner) {
    var g = ddzGame;
    g.over = true; g.phase = 'over';
    // 胜负按阵营判断：你和赢家同阵营才算赢（地主出完 → 农民输；农民出完 → 地主输）
    var iWon = (g.landlord === 0) === (winner === g.landlord);
    // 春天：地主赢且两农民一手未出；反春：农民赢且地主只出过一手
    if (g.landlord === winner) {
      var farmerPlays = 0;
      for (var w = 0; w < 3; w++) if (w !== g.landlord) farmerPlays += (g.playCounts[w] || 0);
      if (farmerPlays === 0) { g.mult *= 2; g.log.push('春天！倍数 ×2'); }
    } else if ((g.playCounts[g.landlord] || 0) <= 1) {
      g.mult *= 2; g.log.push('反春！倍数 ×2');
    }
    var rw = JSON.parse(JSON.stringify(iWon ? MG.doudizhu.win : MG.doudizhu.lose));
    // 赢：道具按倍数加倍；输：缄默币按倍数扣钱
    if (iWon) Object.keys(rw).forEach(function (k) { rw[k] = rw[k] * g.mult; });
    else { var loss = MG.doudizhu.base * g.mult; S.res.coin = Math.max(0, (S.res.coin || 0) - loss); rw = { coin: -loss }; }
    if (iWon) grantQuestReward(rw);
    g.result = { win: iWon, winner: winner, mult: g.mult, reward: rw };
    g.log.push(['你', '左家', '右家'][winner] + '出完牌 · ' + (iWon ? '你赢了' : '你输了') + ' · 最终 ×' + g.mult);
    log(S, '锚定牌局 ' + (iWon ? '胜利' : '失败') + ' ×' + g.mult, 'g');
    save(true); renderRes(); renderMini();
  }
  // ---------- 溯光拼序：Windows 单花色复刻（10 列 / K→A 收牌 / 空列 / 5 次发牌） ----------
  // 牌 = {r:1..13, up:bool}；r=13 K → r=1 A 为一整组，收走 13 张
  function spiderNewCard(r, up) { return { r: r, up: up !== false }; }
  function spiderRankText(r) { return r === 1 ? 'A' : rankName(r); } // 蜘蛛牌 r=1 是 A
  function spiderCardText(c) { return '♠' + spiderRankText(c.r); }
  function spiderStart() {
    if (S.res.stamina < MG.spider.stamina) { toast('锚定力不足', 'red'); return; }
    S.res.stamina -= MG.spider.stamina; save(true); renderRes();
    var deck = [], k, i;
    for (k = 0; k < MG.spider.decks; k++) for (i = 1; i <= 13; i++) deck.push(spiderNewCard(i, false));
    for (i = deck.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
    spiderGame = { cols: [], stock: [], sel: null, done: 0, dealsLeft: MG.spider.redeals, over: false, result: null };
    // 前 4 列 6 张、后 6 列 5 张（共 54），列末翻明
    for (k = 0; k < MG.spider.tableau; k++) {
      var n = k < 4 ? 6 : 5, col = [];
      for (i = 0; i < n; i++) col.push(deck.pop());
      col[col.length - 1].up = true;
      spiderGame.cols.push(col);
    }
    spiderGame.stock = deck; // 50 张，分 5 次发
    spiderAutoFlip(); renderMini();
  }
  function spiderAutoFlip() {
    spiderGame.cols.forEach(function (c) { if (c.length && !c[c.length - 1].up) { c[c.length - 1].up = true; } });
  }
  function spiderRunFrom(col, idx) { // 从 idx 到列尾是否是一段可整段移动的连续递减明牌
    var c = spiderGame.cols[col], out = [];
    if (!c || idx == null || idx < 0 || idx >= c.length) return out;
    for (var k = idx; k < c.length; k++) {
      var card = c[k];
      if (!card.up) return [];
      if (out.length && card.r !== out[out.length - 1].r - 1) return [];
      out.push(card);
    }
    return out;
  }
  function spiderMaxRunStart(col) { // 列尾最长可移动序列的起点
    var c = spiderGame.cols[col];
    if (!c.length) return -1;
    var start = c.length - 1;
    while (start > 0) {
      var prev = c[start - 1], cur = c[start];
      if (!prev.up || !cur.up || prev.r !== cur.r + 1) break;
      start--;
    }
    return start;
  }
  function spiderCanStack(tail, dest) { // 序列首牌比目标末牌小 1，或目标空列
    if (!tail || !tail.length) return false;
    var d = spiderGame.cols[dest];
    if (!d.length) return true;
    var top = d[d.length - 1];
    return top.up && top.r === tail[0].r + 1;
  }
  function spiderCollect() { // 收走所有 K→A 完整组
    var got = 0;
    spiderGame.cols.forEach(function (c) {
      if (c.length < 13) return;
      var t = c.slice(-13);
      var okAll = t.every(function (x) { return x.up; });
      var okSeq = true; for (var i = 0; i < 13; i++) if (t[i].r !== 13 - i) { okSeq = false; break; }
      if (okAll && okSeq) {
        c.splice(c.length - 13, 13); got++;
        grantQuestReward(parseReward(MG.spider.perColumn));
      }
    });
    if (got) { spiderGame.done += got; spiderAutoFlip(); }
    return got;
  }
  function spiderCheckWin() {
    var g = spiderGame;
    if (g.done >= 8 && !g.over) { // 8 组 K→A 全部收完
      g.over = true;
      var rw = JSON.parse(JSON.stringify(MG.spider.win));
      grantQuestReward(rw);
      g.result = { win: true, reward: rw };
      log(S, '溯光拼序通关', 'g');
      save(true);
    }
  }
  // 点击：未选中时从点到的明牌开始选一段；已选中时把这段放到点击的列
  function spiderPick(col, idx) {
    var g = spiderGame; if (!g || g.over) return;
    if (g.sel) {
      if (g.sel.col === col) { g.sel = null; renderMini(); return; } // 再点同一列 = 取消
      var run = spiderRunFrom(g.sel.col, g.sel.idx);
      if (!run.length) { g.sel = null; renderMini(); return; }
      if (!spiderCanStack(run, col)) {
        var d = g.cols[col], need = d.length ? d[d.length - 1].r - 1 : 0;
        toast('这里放不下：' + (d.length && need < 1 ? 'A 上不能再放牌' : '需要 ' + (need >= 1 ? spiderRankText(need) : '任意牌') + ' 开头'), 'red');
        return;
      }
      g.cols[g.sel.col].splice(g.sel.idx, run.length);
      run.forEach(function (c) { c.up = true; });
      g.cols[col] = g.cols[col].concat(run);
      g.sel = null;
      spiderAutoFlip();
      spiderCollect();
      spiderCheckWin();
      save(true); renderMini();
      return;
    }
    var startIdx = (idx == null || !g.cols[col][idx] || !g.cols[col][idx].up) ? spiderMaxRunStart(col) : idx;
    if (!spiderRunFrom(col, startIdx).length) { toast('这一段不能整段移动：需要连续递减的明牌', 'red'); return; }
    g.sel = { col: col, idx: startIdx };
    renderMini();
  }
  function spiderDeal() {
    var g = spiderGame; if (!g || g.over) return;
    if (g.dealsLeft <= 0 || !g.stock.length) { toast('没有可发的牌了', 'red'); return; }
    if (g.cols.some(function (c) { return !c.length; })) { toast('还有空列时不能发牌（Windows 规则：先把空列补上）', 'red'); return; }
    g.cols.forEach(function (c) { if (g.stock.length) { var card = g.stock.pop(); card.up = true; c.push(card); } });
    g.dealsLeft--;
    spiderAutoFlip(); spiderCollect(); spiderCheckWin(); save(true); renderMini();
  }
  // 死局救援：把桌面上现有牌重新洗匀、按标准 6/6/6/6/5×6 重新铺开（牌库与已收组数不变）
  function spiderShuffle() {
    var g = spiderGame; if (!g || g.over) return;
    var cards = [];
    g.cols.forEach(function (c) { cards = cards.concat(c); });
    if (!cards.length) { toast('没有可重排的牌', 'red'); return; }
    for (var i = cards.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = cards[i]; cards[i] = cards[j]; cards[j] = t;
    }
    var base = Math.floor(cards.length / 10), extra = cards.length % 10, k = 0;
    g.cols = [];
    for (var ci = 0; ci < 10; ci++) {
      var cnt = base + (ci < extra ? 1 : 0), col = [];
      for (var n = 0; n < cnt; n++) { var card = cards[k++]; card.up = false; col.push(card); }
      if (col.length) col[col.length - 1].up = true;
      g.cols.push(col);
    }
    g.sel = null;
    save(true); renderMini();
    toast('已重排桌面牌 · 死局救援', 'gold');
  }
  function parseReward(str) {
    var o = {}; String(str || '').split(',').forEach(function (p) {
      var a = p.split(':'); if (a.length === 2) o[a[0].trim()] = Number(a[1]) || 0;
    });
    return o;
  }
  function rewardText(obj) {
    var names = { coin: '缄默币', dust: '记忆残片', polish: '洗练剂', wool: '记忆毛',
      perm: '深潜许可', crystal: '残响结晶', expBook: '经验书', ascMat: '锚固结晶', stamina: '锚定力' };
    return Object.keys(obj).map(function (k) { return (names[k] || k) + ' ×' + fmt(obj[k]); }).join(' · ');
  }
  function mgEnsureDay() {
    var day = dayKeyOf(netNow());
    ['card', 'dice', 'seq', 'tap'].forEach(function (k) {
      if (!S.minigame[k]) S.minigame[k] = { day: '', claims: 0 };
      if (S.minigame[k].day !== day) { S.minigame[k].day = day; S.minigame[k].claims = 0; }
    });
  }
  function mgPay() {
    if (S.res.stamina < MG.staminaCost) { toast('锚定力不足（需 ' + MG.staminaCost + '）· 可用锚定醒液补充', 'red'); return false; }
    S.res.stamina -= MG.staminaCost; return true;
  }
  function mgSettle(reward, key) {
    mgEnsureDay();
    var top = S.minigame[key].claims < MG.dayMaxTop;
    if (!top) {
      // 超出每日 3 次高奖：只保留保底缄默币
      var coin = reward.coin || 200;
      reward = { coin: coin };
    } else S.minigame[key].claims++;
    grantRes(reward); save(true); renderRes();
    log(S, '小游戏结算 · ' + (key === 'card' ? '卡牌对对碰' : '缄默赌局') + '：' + rewardText(reward), 'g');
    return { reward: reward, top: top };
  }

  // ---- 卡牌对对碰：四系卡面，限时翻牌配对 ----
  function cardLevelCfg(lv) {
    var base = MG.card.levels;
    if (lv < base.length) return base[lv];
    var over = Math.floor((lv - base.length) / MG.card.endlessStep) + 1;
    var last = base[base.length - 1];
    return { pairs: Math.min(36, last.pairs + over * 2), time: Math.max(20, last.time - over * 2), min: 'dust:' + (5 + over) };
  }
  function cardStart(lv) {
    if (!mgPay()) return;
    var cfg = cardLevelCfg(lv);
    var pool = C.rogue.cards.slice();
    var face = [];
    for (var i = 0; i < cfg.pairs; i++) face.push(pool[i % pool.length]);
    var deck = face.concat(face).map(function (c, i) {
      return { id: i, key: c.id, name: c.name, el: c.element || c.type || '残响', color: c.color || '#7fd6c8' };
    });
    for (var j = deck.length - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1)), t = deck[j]; deck[j] = deck[k]; deck[k] = t;
    }
    cardGame = { lv: lv, cfg: cfg, deck: deck, open: [], matched: {}, flips: 0, errors: 0,
      left: cfg.time, t0: Date.now(), over: false, timer: null };
    renderMini();
    cardGame.timer = setInterval(function () {
      if (!cardGame || cardGame.over) return;
      cardGame.left = Math.max(0, cardGame.cfg.time - (Date.now() - cardGame.t0) / 1000);
      var bar = $('#card-time'); if (bar) bar.textContent = Math.ceil(cardGame.left) + 's';
      if (cardGame.left <= 0) cardEnd(false);
    }, 200);
  }
  function cardFlip(i) {
    if (!cardGame || cardGame.over) return;
    var d = cardGame.deck[i];
    if (cardGame.matched[d.key] || cardGame.open.indexOf(i) >= 0 || cardGame.open.length >= 2) return;
    cardGame.open.push(i); cardGame.flips++;
    if (cardGame.open.length === 2) {
      var a = cardGame.deck[cardGame.open[0]], b = d;
      if (a.key === b.key) {
        cardGame.matched[a.key] = true; cardGame.open = [];
        if (Object.keys(cardGame.matched).length >= cardGame.cfg.pairs) cardEnd(true);
      } else {
        cardGame.errors++;
        var open = cardGame.open.slice();
        setTimeout(function () {
          if (!cardGame) return;
          cardGame.open = cardGame.open.filter(function (x) { return open.indexOf(x) < 0; });
          renderMini();
        }, 620);
      }
    }
    renderMini();
  }
  function cardEnd(win) {
    if (!cardGame || cardGame.over) return;
    cardGame.over = true; clearInterval(cardGame.timer);
    var reward = {};
    if (win) {
      reward = parseReward(cardGame.cfg.min);
      var speed = Math.min(MG.card.speedCap, Math.floor(cardGame.left / MG.card.speedStep));
      if (speed > 0) reward.dust = (reward.dust || 0) + speed;
      if (!cardGame.errors) { var pf = parseReward(MG.card.perfect); Object.keys(pf).forEach(function (k) { reward[k] = (reward[k] || 0) + pf[k]; }); }
      if (cardGame.lv >= MG.card.levels.length) S.minigame.card.endless++;
      S.minigame.card.cleared = Math.max(S.minigame.card.cleared, cardGame.lv + 1);
    } else reward = { coin: 100 };
    var res = mgSettle(reward, 'card');
    save(true);
    toast((win ? '配对完成！' : '时间耗尽 · 保底结算 ') + rewardText(res.reward) +
      (!res.top ? '（今日高奖已领完）' : ''), win ? 'gold' : 'red');
    cardGame.result = { win: win, reward: res.reward, errors: cardGame.errors, left: Math.ceil(cardGame.left) };
    renderMini();
  }

  // ---- 缄默赌局：50 格飞行棋，赌局猜大小 + 拾遗格 ----
  function diceStart() {
    if (!mgPay()) return;
    diceGame = { pos: 0, laps: 0, sixStreak: 0, winStreak: 0, log: [], over: false,
      pending: null, roll: 0, result: null };
    diceLog('掷骰出发 · 走完一圈回起点领取保底');
    renderMini();
  }
  function diceLog(t) { if (diceGame) { diceGame.log.unshift(t); diceGame.log = diceGame.log.slice(0, 8); } }
  function diceRoll() {
    if (!diceGame || diceGame.over || diceGame.pending) return;
    var v = 1 + Math.floor(Math.random() * 6);
    diceGame.roll = v;
    if (v === 6) { diceGame.sixStreak++; if (diceGame.sixStreak >= MG.dice.sixStreak) {
      diceGame.sixStreak = 0; var rw = parseReward(MG.dice.sixReward); grantRes(rw);
      diceLog('连续三次 6 点！' + rewardText(rw)); toast('三连六 · ' + rewardText(rw), 'gold');
    } } else diceGame.sixStreak = 0;
    var prev = diceGame.pos;
    diceGame.pos += v;
    if (diceGame.pos >= MG.dice.cells) {
      diceGame.pos -= MG.dice.cells; diceGame.laps++;
      if (diceGame.laps <= MG.dice.maxLaps) {
        var lo = MG.dice.lapCoin[0], hi = MG.dice.lapCoin[1];
        var coin = lo + Math.floor(Math.random() * (hi - lo + 1));
        grantRes({ coin: coin }); diceLog('回到起点 · ' + rewardText({ coin: coin }));
        toast('走完一圈 · ' + rewardText({ coin: coin }), 'gold');
      }
    }
    var cellType = diceCellType(diceGame.pos);
    if (cellType === 'bet') diceGame.pending = 'bet';
    else if (cellType === 'pickup') {
      var p = parseReward(MG.dice.pickup); grantRes(p); diceLog('拾遗格 · ' + rewardText(p));
      toast('拾遗格 · ' + rewardText(p), 'gold');
    } else if (cellType === 'back') {
      diceGame.pos = Math.max(0, diceGame.pos - 5); diceLog('残响逆流 · 后退 5 格');
    } else if (cellType === 'forward') {
      diceGame.pos = Math.min(MG.dice.cells - 1, diceGame.pos + 4); diceLog('记忆顺风 · 前进 4 格');
    }
    if (diceGame.laps >= MG.dice.maxLaps) {
      var fin = parseReward(MG.dice.finish); grantRes(fin);
      diceLog('抵达终点 · ' + rewardText(fin)); diceEnd(true, fin);
    }
    renderMini();
  }
  function diceCellType(pos) {
    if (pos % 11 === 0 && pos > 0) return 'bet';
    if (pos % 7 === 0 && pos > 0) return 'pickup';
    if (pos % 13 === 0 && pos > 0) return 'back';
    if (pos % 9 === 0 && pos > 0) return 'forward';
    return 'normal';
  }
  function diceBet(choice) {
    if (!diceGame || diceGame.pending !== 'bet') return;
    if (S.res.coin < MG.dice.betCost) { toast('缄默币不足（押注 ' + MG.dice.betCost + '）', 'red'); diceGame.pending = null; renderMini(); return; }
    S.res.coin -= MG.dice.betCost;
    var v = 1 + Math.floor(Math.random() * 6), win = (choice === 'big') === (v >= 4);
    if (win) {
      S.res.coin += MG.dice.betPay; diceGame.winStreak++;
      diceLog('赌局押' + (choice === 'big' ? '大' : '小') + ' 掷出 ' + v + ' · 赢 +' + (MG.dice.betPay - MG.dice.betCost));
      if (diceGame.winStreak >= MG.dice.winStreak) {
        diceGame.winStreak = 0; var rw = parseReward(MG.dice.winReward); grantRes(rw);
        diceLog('三连胜 · ' + rewardText(rw)); toast('赌局三连胜 · ' + rewardText(rw), 'gold');
      }
    } else {
      diceGame.winStreak = 0; diceLog('赌局押' + (choice === 'big' ? '大' : '小') + ' 掷出 ' + v + ' · 输 -' + MG.dice.betCost);
    }
    diceGame.pending = null; renderRes(); save(true); renderMini();
  }
  function diceEnd(win, bonus) {
    if (!diceGame || diceGame.over) return;
    diceGame.over = true;
    var reward = { coin: 100 };
    if (win) { reward = parseReward(MG.dice.finish); Object.keys(bonus || {}).forEach(function (k) { reward[k] = (reward[k] || 0) + bonus[k]; }); }
    var res = mgSettle(reward, 'dice');
    diceGame.result = { win: win, reward: res.reward };
    toast('赌局结束 · ' + rewardText(res.reward), win ? 'gold' : 'red');
    renderMini();
  }
  function diceQuit() {
    if (!diceGame || diceGame.over) return;
    diceEnd(false);
  }

  // ---- 记忆序列：四色回响，每轮多一步 ----
  var SEQ_PADS = [
    { name: '锚', color: '#7fd6c8' }, { name: '响', color: '#f6c177' },
    { name: '忆', color: '#b794f4' }, { name: '默', color: '#e5677a' }
  ];
  function seqClearTimers() {
    seqTimers.forEach(function (t) { clearTimeout(t); });
    seqTimers = [];
  }
  function seqStart() {
    if (!mgPay()) return;
    seqClearTimers();
    var cfg = MG.seq;
    seqGame = { seq: [], input: [], round: 1, showing: false, over: false, errors: 0, result: null };
    for (var i = 0; i < cfg.startLen; i++) seqGame.seq.push(Math.floor(Math.random() * 4));
    renderMini();
    seqPlay();
  }
  function seqPlay() {
    if (!seqGame || seqGame.over) return;
    seqGame.showing = true; seqGame.input = [];
    renderMini();
    var step = MG.seq.stepTime;
    seqGame.seq.forEach(function (v, i) {
      seqTimers.push(setTimeout(function () {
        if (!seqGame) return;
        var el = $('[data-seqpad="' + v + '"]');
        if (el) el.classList.add('lit');
        seqTimers.push(setTimeout(function () {
          var e2 = $('[data-seqpad="' + v + '"]');
          if (e2) e2.classList.remove('lit');
        }, step * .55));
      }, i * step));
    });
    seqTimers.push(setTimeout(function () {
      if (!seqGame) return;
      seqGame.showing = false;
      renderMini();
    }, seqGame.seq.length * step + 240));
  }
  function seqPress(i) {
    if (!seqGame || seqGame.over || seqGame.showing) return;
    var el = $('[data-seqpad="' + i + '"]');
    if (el) { el.classList.add('lit'); setTimeout(function () { el.classList.remove('lit'); }, 140); }
    seqGame.input.push(i);
    var idx = seqGame.input.length - 1;
    if (seqGame.seq[idx] !== i) { seqGame.errors++; seqEnd(false); return; }
    if (seqGame.input.length === seqGame.seq.length) {
      seqGame.round++;
      if (seqGame.round > MG.seq.rounds) { seqEnd(true); return; }
      seqGame.seq.push(Math.floor(Math.random() * 4));
      renderMini();
      seqTimers.push(setTimeout(seqPlay, 520));
    }
  }
  function seqEnd(win) {
    if (!seqGame || seqGame.over) return;
    seqGame.over = true; seqClearTimers();
    var cleared = Math.max(0, seqGame.round - 1);
    var reward = {};
    if (win || cleared > 0) {
      reward = parseReward(MG.seq.base);
      var bonus = cleared * MG.seq.perRound.split(':')[1];
      reward.dust = (reward.dust || 0) + Math.min(MG.seq.cap, bonus);
      reward.coin = (reward.coin || 0) + cleared * 60;
      if (win && !seqGame.errors) { var pf = parseReward(MG.seq.perfect); Object.keys(pf).forEach(function (k) { reward[k] = (reward[k] || 0) + pf[k]; }); }
    } else reward = { coin: 100 };
    S.minigame.seq.best = Math.max(S.minigame.seq.best || 0, cleared);
    var res = mgSettle(reward, 'seq');
    seqGame.result = { win: win, reward: res.reward, round: cleared };
    save(true);
    toast((win ? '记忆序列全部通过！' : '序列断了 · 已结算 ') + rewardText(res.reward), win ? 'gold' : 'red');
    renderMini();
  }

  // ---- 锚点速击：30 秒内点掉浮出的锚点 ----
  function tapClear() { if (tapTimer) { clearInterval(tapTimer); tapTimer = null; } }
  function tapStart() {
    if (!mgPay()) return;
    tapClear();
    tapGame = { hits: 0, miss: 0, combo: 0, bestCombo: 0, left: MG.tap.time, t0: Date.now(), over: false, result: null };
    renderMini();
    tapSpawn();
    tapTimer = setInterval(function () {
      if (!tapGame || tapGame.over) return;
      tapGame.left = Math.max(0, MG.tap.time - (Date.now() - tapGame.t0) / 1000);
      var h = $('#tap-time'); if (h) h.textContent = Math.ceil(tapGame.left) + 's';
      tapSpawn();
      if (tapGame.left <= 0) tapEnd();
    }, 260);
  }
  function tapSpawn() {
    if (!tapGame || tapGame.over) return;
    var board = $('#tap-board');
    if (!board) return;
    if (board.children.length >= MG.tap.maxOn) return;
    var el = document.createElement('div');
    el.className = 'tap-target';
    el.textContent = '✦';
    el.style.left = (8 + Math.random() * 84) + '%';
    el.style.top = (10 + Math.random() * 80) + '%';
    el.dataset.born = Date.now();
    el.onpointerdown = function (ev) {
      ev.stopPropagation();
      if (!tapGame || tapGame.over) return;
      tapGame.hits++; tapGame.combo++;
      tapGame.bestCombo = Math.max(tapGame.bestCombo, tapGame.combo);
      el.remove();
      var h = $('#tap-hits'); if (h) h.textContent = tapGame.hits;
      var cb = $('#tap-combo'); if (cb) cb.textContent = '×' + (1 + Math.min(4, tapGame.combo) * .25).toFixed(2);
    };
    board.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.remove();
      if (tapGame && !tapGame.over) tapGame.combo = 0;
    }, MG.tap.life);
  }
  function tapEnd() {
    if (!tapGame || tapGame.over) return;
    tapGame.over = true; tapClear();
    var cfg = MG.tap;
    var reward = parseReward(cfg.base);
    reward.coin = (reward.coin || 0) + tapGame.hits * cfg.hitCoin;
    if (tapGame.hits >= cfg.perfectHits) {
      var pf = parseReward(cfg.perfect); Object.keys(pf).forEach(function (k) { reward[k] = (reward[k] || 0) + pf[k]; });
    }
    S.minigame.tap.best = Math.max(S.minigame.tap.best || 0, tapGame.hits);
    var res = mgSettle(reward, 'tap');
    tapGame.result = { win: tapGame.hits >= cfg.perfectHits, reward: res.reward, hits: tapGame.hits };
    save(true);
    toast('速击结束 · 命中 ' + tapGame.hits + ' · ' + rewardText(res.reward), 'gold');
    renderMini();
  }

  function renderMini() {
    if (currentTab !== 'mini') return; // 切到别的面板时，后台 AI 定时器不要覆盖当前面板
    mgEnsureDay();
    var panelEl = $('#panel');
    var keepTop = panelEl ? panelEl.scrollTop : 0; // 重绘后保持滚动位置，不跳回页首
    var m = S.minigame;
    var tabsHtml = [['card', '卡牌对对碰'], ['dice', '缄默赌局'], ['seq', '记忆序列'], ['tap', '锚点速击'], ['ddz', '锚定牌局'], ['spider', '溯光拼序']].map(function (t) {
      return '<button class="btn sm ' + (miniSub === t[0] ? 'primary' : '') + '" data-mini="' + t[0] + '">' + t[1] + '</button>';
    }).join(' ');
    var body = '';
    if (miniSub === 'card') {
      var lv = cardGame ? cardGame.lv : Math.min(4, m.card.cleared);
      if (cardGame) {
        var cards = cardGame.deck.map(function (d, i) {
          var shown = cardGame.matched[d.key] || cardGame.open.indexOf(i) >= 0;
          return '<div class="mg-card ' + (shown ? 'show' : '') + (cardGame.matched[d.key] ? ' matched' : '') +
            '" data-card="' + i + '" style="--cc:' + d.color + '">' +
            (shown ? '<span>' + esc(d.name) + '</span><small>' + esc(d.el) + '</small>' : '<span>?</span>') + '</div>';
        }).join('');
        body = '<div class="card hl"><h4>关卡 ' + (lv + 1) + ' · ' + cardGame.cfg.pairs + ' 对牌 <span>剩余 <b id="card-time">' + Math.ceil(cardGame.left) + 's</b></span></h4>' +
          '<p class="muted">翻牌配对 · 失误 ' + cardGame.errors + ' 次 · 剩余时间每 5 秒 +1 记忆残片（上限 +3）· 零失误额外 ' + rewardText(parseReward(MG.card.perfect)) + '</p>' +
          '<div class="mg-grid">' + cards + '</div>' +
          (cardGame.result ? '<div class="mg-result">' + (cardGame.result.win ? '配对完成' : '时间耗尽') + ' · ' + rewardText(cardGame.result.reward) +
            ' <button class="btn sm" id="card-again">再来一局</button></div>' : '') + '</div>';
      } else {
        body = '<div class="card hl"><h4>卡牌对对碰 <span>记忆与手速</span></h4>' +
          '<p>牌面取自置换系统的四系卡。限时内全部翻完即过关，越快奖励越高；通关后解锁无限模式，每 10 关难度 +1。</p>' +
          '<div class="mg-levels">' + MG.card.levels.map(function (c, i) {
            var unlock = i <= m.card.cleared;
            return '<div class="mg-lv ' + (unlock ? '' : 'locked') + '"><b>关卡 ' + (i + 1) + '</b><span>' + c.pairs + ' 对 / ' + c.time + ' 秒</span>' +
              '<span class="muted">' + rewardText(parseReward(c.min)) + '</span>' +
              (unlock ? '<button class="btn sm gold" data-card-start="' + i + '">开始</button>' : '<span class="muted">未解锁</span>') + '</div>';
          }).join('') + '</div>' +
          '<div class="mg-foot"><span>每日高奖剩余 ' + Math.max(0, MG.dayMaxTop - m.card.claims) + ' / ' + MG.dayMaxTop + '</span>' +
          '<span>无限模式已通 ' + m.card.endless + ' 关</span><span>每局消耗锚定力 ' + MG.staminaCost + '</span></div></div>';
      }
    } else if (miniSub === 'dice') {
      if (!diceGame) {
        body = '<div class="card hl"><h4>缄默赌局 <span>掷骰走格 · 50 格飞行棋</span></h4>' +
          '<p>掷骰前进，踩到赌局格可猜大小押注，拾遗格直接给奖励。走完一圈回起点拿缄默币，跑满 ' + MG.dice.maxLaps + ' 圈抵达终点拿碎片包。</p>' +
          '<div class="mg-rules"><div>🎲 连续 3 次 6 点 → ' + rewardText(parseReward(MG.dice.sixReward)) + '</div>' +
          '<div>🔥 赌局连赢 3 局 → ' + rewardText(parseReward(MG.dice.winReward)) + '</div>' +
          '<div>🔁 走完一圈 → ' + MG.dice.lapCoin[0] + '~' + MG.dice.lapCoin[1] + ' 缄默币</div>' +
          '<div>🏁 抵达终点 → ' + rewardText(parseReward(MG.dice.finish)) + '</div></div>' +
          '<div class="mg-foot"><span>每日高奖剩余 ' + Math.max(0, MG.dayMaxTop - m.dice.claims) + ' / ' + MG.dayMaxTop + '</span>' +
          '<span>每局消耗锚定力 ' + MG.staminaCost + '</span></div>' +
          '<div style="text-align:center;margin-top:14px"><button class="btn gold" id="dice-start">开始赌局</button></div></div>';
      } else {
        var cells = [];
        for (var i = 0; i < MG.dice.cells; i++) {
          var tp = diceCellType(i);
          cells.push('<span class="mg-cell ' + tp + (diceGame.pos === i ? ' here' : '') + '" title="' +
            ({ bet: '赌局', pickup: '拾遗', back: '逆流', forward: '顺风', normal: '普通' }[tp]) + '">' + (i + 1) + '</span>');
        }
        body = '<div class="card hl"><h4>缄默赌局 · 第 ' + (diceGame.laps + 1) + ' 圈 <span>位置 ' + (diceGame.pos + 1) + ' / ' + MG.dice.cells + '</span></h4>' +
          '<div class="mg-cells">' + cells.join('') + '</div>' +
          '<div class="row" style="justify-content:center;gap:10px;margin:12px 0">' +
          '<button class="btn gold" id="dice-roll" ' + (diceGame.over || diceGame.pending ? 'disabled' : '') + '>掷骰子</button>' +
          '<span class="mg-roll">掷出 ' + (diceGame.roll || '—') + '</span>' +
          '<button class="btn sm" id="dice-quit" ' + (diceGame.over ? 'disabled' : '') + '>结算离场</button></div>' +
          (diceGame.pending === 'bet' ? '<div class="card warn"><h4>赌局 · 猜大小</h4><p>押注 ' + MG.dice.betCost + ' 缄默币，猜中返 ' + MG.dice.betPay + '。4~6 为大，1~3 为小。</p>' +
            '<div class="row" style="justify-content:center;gap:8px"><button class="btn gold" data-bet="big">押大</button><button class="btn" data-bet="small">押小</button></div></div>' : '') +
          '<div class="mg-log">' + diceGame.log.map(function (l) { return '<div>' + esc(l) + '</div>'; }).join('') + '</div>' +
          (diceGame.result ? '<div class="mg-result">' + rewardText(diceGame.result.reward) + ' <button class="btn sm" id="dice-again">再来一局</button></div>' : '') + '</div>';
      }
    } else if (miniSub === 'seq') {
      if (!seqGame) {
        body = '<div class="card hl"><h4>记忆序列 <span>四色回响 · 记性测试</span></h4>' +
          '<p>四个回响按钮会依次亮起，按同样的顺序复现。每通过一轮，序列多一步；中途按错即结束，按已通过的轮次结算。</p>' +
          '<div class="mg-rules"><div>🎯 通过 ' + MG.seq.rounds + ' 轮 → 全清</div>' +
          '<div>🧠 每轮 → ' + MG.seq.perRound + '（上限 ' + MG.seq.cap + '）</div>' +
          '<div>✨ 零失误全清 → ' + rewardText(parseReward(MG.seq.perfect)) + '</div>' +
          '<div>📈 历史最好 → ' + (m.seq.best || 0) + ' 轮</div></div>' +
          '<div class="mg-foot"><span>每日高奖剩余 ' + Math.max(0, MG.dayMaxTop - m.seq.claims) + ' / ' + MG.dayMaxTop + '</span>' +
          '<span>每局消耗锚定力 ' + MG.staminaCost + '</span></div>' +
          '<div style="text-align:center;margin-top:14px"><button class="btn gold" id="seq-start">开始序列</button></div></div>';
      } else {
        var pads = SEQ_PADS.map(function (p, i) {
          return '<button class="seq-pad" data-seqpad="' + i + '" style="--pc:' + p.color + '">' + p.name + '</button>';
        }).join('');
        body = '<div class="card hl"><h4>记忆序列 · 第 ' + seqGame.round + ' 轮 <span>' +
          (seqGame.showing ? '正在回放…' : '轮到你复现') + '</span></h4>' +
          '<div class="seq-pads">' + pads + '</div>' +
          '<div class="tap-hud"><span>序列长度 <b>' + seqGame.seq.length + '</b></span><span>失误 <b>' + seqGame.errors + '</b></span>' +
          '<span>进度 <b>' + Math.min(seqGame.input.length, seqGame.seq.length) + '/' + seqGame.seq.length + '</b></span></div>' +
          (seqGame.result ? '<div class="mg-result">通过 ' + seqGame.result.round + ' 轮 · ' + rewardText(seqGame.result.reward) +
            ' <button class="btn sm" id="seq-again">再来一局</button></div>' : '') + '</div>';
      }
    } else if (miniSub === 'ddz') {
      if (!ddzGame) {
        body = '<div class="card hl"><h4>锚定牌局 <span>完整三人对局 · 54 张牌</span></h4>' +
          '<p>标准三人牌局：17 张手牌 + 3 张底牌，叫地主 / 抢地主、加倍 / 超级加倍，单张到王炸全牌型。赢按倍数翻倍拿突破道具，输按倍数扣缄默币。消耗 ' + MG.doudizhu.stamina + ' 点锚定力。</p>' +
          '<div class="mg-rules"><div>🏆 胜利 → ' + rewardText(MG.doudizhu.win) + ' ×倍数</div>' +
          '<div>🃏 失败 → 缄默币 -' + MG.doudizhu.base + ' ×倍数</div>' +
          '<div>⚡ 每局消耗锚定力 ' + MG.doudizhu.stamina + ' · 当前 ' + S.res.stamina + '/200</div></div>' +
          '<div style="text-align:center;margin-top:14px"><button class="btn gold" id="ddz-start">开始锚定牌局</button></div></div>';
      } else {
        var g = ddzGame;
        if (g.phase === 'bid') {
          var bidDone = g.bids.length > 0;
          var waiting = ['你', '左家', '右家'][g.bids.length] || '';
          body = '<div class="card hl"><h4>锚定牌局 · 叫地主 <span>' + (bidDone ? '等待其他玩家叫分…' : '你家先叫') + '</span></h4>' +
            '<p class="muted">' + (bidDone ? waiting + ' 正在考虑…' : '根据手牌强度决定叫几分；叫分最高者当地主并拿走三张底牌。') + '</p>' +
            (bidDone ? '' : '<div class="btn-row" style="margin:12px 0"><button class="btn gold" id="ddz-bid2">叫 2 分（地主）</button><button class="btn" id="ddz-bid0">不叫</button></div>') +
            ddzHandHtml(g, false) + ddzLogHtml(g) + '</div>';
        } else if (g.phase === 'double') {
          body = '<div class="card hl"><h4>锚定牌局 · 加倍 <span>' + (g.bids.some(function (b) { return b.score === 3; }) ? '叫满 3 分已 ×2' : '加倍阶段') + '</span></h4>' +
            '<p class="muted">本局地主：<b class="gold">' + ['你', '左家', '右家'][g.landlord] + '</b> · 你是' + (g.landlord === 0 ? '地主' : '农民') + '。加倍影响你这一局的输赢道具 / 扣钱；炸弹与王炸还会继续翻倍。</p>' +
            '<div class="btn-row" style="margin:12px 0"><button class="btn" id="ddz-x1">不加倍</button><button class="btn gold" id="ddz-x2">加倍 ×2</button><button class="btn gold" id="ddz-x4">超级加倍 ×4</button></div>' +
            ddzHandHtml(g, false) + ddzLogHtml(g) + '</div>';
        } else {
          var selCards = g.sel.map(function (i) { return g.hands[0][i]; }).filter(function (c) { return c; });
          var selPat = ddzPattern(selCards);
          var can = selPat && ddzBeat(selPat, g.lastPlay) && g.turn === 0;
          var yourTurn = g.turn === 0;
          var statusTxt = g.over ? '对局结束' : (yourTurn ? '轮到你' : ['你', '左家', '右家'][g.turn] + ' 出牌中');
          var roleOf = function (w) { return g.landlord === w ? '<b class="gold">地主</b>' : '农民'; };
          body = '<div class="card hl"><h4>锚定牌局 · 你是' + (g.landlord === 0 ? '地主' : '农民') + ' <span>倍数 ×' + g.mult + ' · ' + statusTxt + '</span></h4>' +
            '<div class="mg-rules"><div>底牌 <b>' + g.bottom.map(ddzCardText).join(' ') + '</b></div>' +
            '<div>座位 · 你（' + roleOf(0) + '） · 左家（' + roleOf(1) + '） · 右家（' + roleOf(2) + '）</div>' +
            '<div>当前牌 ' + (g.lastPlay ? ddzTypeLabel(g.lastPlay.type) + ' · ' + ['你', '左家', '右家'][g.lastBy] + '（' + roleOf(g.lastBy) + '）出的' : '无 · 自由出牌') + '</div>' +
            '<div>剩余 左家 ' + g.hands[1].length + ' / 右家 ' + g.hands[2].length + ' 张</div></div>' +
            ddzCounterHtml(g) +
            (g.phase === 'play' ? '<div class="btn-row" style="margin:10px 0"><button class="btn gold" id="ddz-out"' + (can ? '' : ' disabled') + '>出牌' + (selPat ? ' · ' + ddzTypeLabel(selPat.type) : '') + '</button>' +
              (g.lastPlay ? '<button class="btn" id="ddz-pass"' + (yourTurn ? '' : ' disabled') + '>不出</button>' : '') + '</div>' : '') +
            ddzHandHtml(g, g.phase === 'play' && yourTurn) +
            ddzLogHtml(g) +
            (g.result ? '<div class="mg-result">' + (g.result.win ? '胜利' : '失败') + ' · 倍数 ×' + g.result.mult + ' · ' + rewardText(g.result.reward) +
              ' <button class="btn sm" id="ddz-again">再来一局</button></div>' : '') + '</div>';
        }
      }
    } else if (miniSub === 'spider') {
      if (!spiderGame) {
        body = '<div class="card hl"><h4>溯光拼序 <span>Windows 复刻 · 单花色 10 列</span></h4>' +
          '<p>单花色 104 张（8 组 K→A），10 列接龙。把 K→A 连续 13 张收成一整组即通关。点一张明牌，会选中「它到列尾」的连续递减序列（可只移动其中一段），再点目标列放下；目标末牌必须比序列首牌大 1，空列可放任意牌。另：有空列时不能发牌（Windows 规则）。列末暗牌在移开后自动翻开；牌库共 ' + MG.spider.redeals + ' 次发牌。收一组给 ' + MG.spider.perColumn + '，通关另给突破道具。消耗 ' + MG.spider.stamina + ' 点锚定力。</p>' +
          '<div class="mg-rules"><div>🏆 通关 → ' + rewardText(MG.spider.win) + '</div>' +
          '<div>🧩 每收一组 → ' + MG.spider.perColumn + '</div>' +
          '<div>⚡ 每局消耗锚定力 ' + MG.spider.stamina + ' · 当前 ' + S.res.stamina + '/200</div></div>' +
          '<div style="text-align:center;margin-top:14px"><button class="btn gold" id="spider-start">开始溯光拼序</button></div></div>';
      } else {
        var sg = spiderGame;
        var hasEmpty = sg.cols.some(function (c) { return !c.length; });
        var cols = sg.cols.map(function (c, i) {
          var cardHtml = c.map(function (card, k) {
            var seqStart = false;
            if (card.up && k > 0) { var pc = c[k - 1]; seqStart = pc.up && pc.r !== card.r + 1; }
            var picked = sg.sel && sg.sel.col === i && k >= sg.sel.idx;
            return '<div class="sp-card' + (card.up ? '' : ' down') + (k === c.length - 1 ? ' top' : '') + (seqStart ? ' seq' : '') + (picked ? ' picked' : '') + '"' +
              (card.up ? ' data-spc="' + i + ':' + k + '"' : '') + '>' + (card.up ? spiderCardText(card) : '') + '</div>';
          }).join('');
          return '<div class="sp-col' + (sg.sel && sg.sel.col === i ? ' sel' : '') + '" data-spcol="' + i + '">' + cardHtml + '</div>';
        }).join('');
        body = '<div class="card hl"><h4>溯光拼序 · 收牌 ' + sg.done + ' / 8 组 <span>' + (sg.sel == null ? '点一张明牌选中它到列尾的序列' : '再点目标列放下') + '</span></h4>' +
          '<div class="mg-rules"><div>牌库剩余 ' + sg.stock.length + ' 张 · 可发 ' + sg.dealsLeft + ' 次' + (hasEmpty ? ' · <b>有空列，暂不能发牌</b>' : '') + '</div>' +
          '<div>点明牌选中连续递减序列 · 空列任意放 · K→A 自动收牌 · 卡死可点「重排桌面」</div></div>' +
          '<div class="sp-table">' + cols + '</div>' +
          '<div class="btn-row" style="margin:10px 0"><button class="btn" id="spider-deal"' + (sg.dealsLeft > 0 && sg.stock.length && !sg.over && !hasEmpty ? '' : ' disabled') + '>发一轮牌（每列 +1）</button>' +
          '<button class="btn" id="spider-shuffle"' + (sg.over ? ' disabled' : '') + ' title="死局救援：把桌面上的牌重新洗匀再铺开，牌库与已收组数不变">重排桌面（解死局）</button></div>' +
          (sg.result ? '<div class="mg-result">' + (sg.result.win ? '全部收完' : '未完成') + ' · ' + rewardText(sg.result.reward) +
            ' <button class="btn sm" id="spider-again">再来一局</button></div>' : '') + '</div>';
      }
    } else if (miniSub === 'tap') {
      if (!tapGame) {
        body = '<div class="card hl"><h4>锚点速击 <span>' + MG.tap.time + ' 秒 · 点掉浮出的锚点</span></h4>' +
          '<p>锚点会在框内随机浮现，' + MG.tap.time + ' 秒内点得越多越好。连击会提高倍率，但断连就归零。</p>' +
          '<div class="mg-rules"><div>✦ 每次命中 → ' + MG.tap.hitCoin + ' 缄默币</div>' +
          '<div>🔥 命中 ' + MG.tap.perfectHits + ' 次以上 → ' + rewardText(parseReward(MG.tap.perfect)) + '</div>' +
          '<div>📈 历史最好 → ' + (m.tap.best || 0) + ' 次</div>' +
          '<div>⏱ 每局消耗锚定力 ' + MG.staminaCost + '</div></div>' +
          '<div class="mg-foot"><span>每日高奖剩余 ' + Math.max(0, MG.dayMaxTop - m.tap.claims) + ' / ' + MG.dayMaxTop + '</span></div>' +
          '<div style="text-align:center;margin-top:14px"><button class="btn gold" id="tap-start">开始速击</button></div></div>';
      } else {
        body = '<div class="card hl"><h4>锚点速击 <span>剩余 <b id="tap-time">' + Math.ceil(tapGame.left) + 's</b></span></h4>' +
          '<div class="tap-hud"><span>命中 <b id="tap-hits">' + tapGame.hits + '</b></span>' +
          '<span>连击倍率 <b id="tap-combo">×' + (1 + Math.min(4, tapGame.combo) * .25).toFixed(2) + '</b></span>' +
          '<span>最高连击 <b>' + tapGame.bestCombo + '</b></span></div>' +
          '<div class="tap-board" id="tap-board"></div>' +
          (tapGame.result ? '<div class="mg-result">命中 ' + tapGame.result.hits + ' 次 · ' + rewardText(tapGame.result.reward) +
            ' <button class="btn sm" id="tap-again">再来一局</button></div>' : '') + '</div>';
      }
    }
    $('#panel').innerHTML = '<div class="sec-title">残响小游戏</div><div class="sec-sub">全部奖励来自现有资源池 · 不新造货币 / 不卖数值</div>' +
      '<div class="btn-row" style="margin:12px 0">' + tabsHtml + '</div>' + body +
      '<div class="card warn" style="margin-top:14px"><h4>防刷红线</h4>' +
      '<p class="muted">每局消耗 ' + MG.staminaCost + ' 点锚定力（锚定醒液可补）；每个小游戏每日前 ' + MG.dayMaxTop +
      ' 次拿高额奖励，之后只结算保底缄默币。奖励只出材料 / 碎片 / 便利道具，不出成品与数值。</p></div>';
    if (panelEl) panelEl.scrollTop = keepTop;
    bindMini();
  }
  function ddzHandHtml(g, clickable) {
    var hand = g.hands[0].map(function (c, i) {
      return '<button class="mg-card show' + (g.sel.indexOf(i) >= 0 ? ' matched' : '') + (c.r >= 16 ? ' joker' : '') + '"' +
        (clickable ? ' data-ddz="' + i + '"' : ' disabled') + '><span>' + ddzCardText(c) + '</span></button>';
    }).join('');
    return '<div class="mg-hand">' + hand + '</div>';
  }
  function ddzLogHtml(g) {
    // 倒序：最新一条永远在最上面，重绘时不会跳回最开始
    return '<div class="mg-log">' + g.log.slice(-14).reverse().map(function (l) { return '<div>' + esc(l) + '</div>'; }).join('') + '</div>';
  }
  // 记牌器：其余两家手里还剩哪些点数（54 张 − 你的手牌 − 已出牌）
  function ddzCounterHtml(g) {
    var cnt = {};
    [1, 2].forEach(function (w) { g.hands[w].forEach(function (c) { cnt[c.r] = (cnt[c.r] || 0) + 1; }); });
    var order = [17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3];
    var cells = order.map(function (r) {
      var n = cnt[r] || 0;
      return '<span class="ddz-ct' + (n ? '' : ' zero') + '">' + rankName(r) + '<b>' + n + '</b></span>';
    }).join('');
    return '<div class="ddz-counter"><span class="ddz-ct-title">记牌器 · 其余两家剩余</span><div class="ddz-ct-list">' + cells + '</div></div>';
  }
  function bindMini() {
    $$('[data-mini]').forEach(function (el) {
      el.onclick = function () {
        if (miniSub !== el.dataset.mini) { seqClearTimers(); tapClear(); seqGame = null; tapGame = null; ddzGame = null; spiderGame = null; }
        miniSub = el.dataset.mini; renderMini();
      };
    });
    $$('[data-card-start]').forEach(function (el) { el.onclick = function () { cardStart(Number(el.dataset.cardStart)); }; });
    $$('[data-card]').forEach(function (el) { el.onclick = function () { cardFlip(Number(el.dataset.card)); }; });
    $$('[data-bet]').forEach(function (el) { el.onclick = function () { diceBet(el.dataset.bet); }; });
    var a = $('#card-again'); if (a) a.onclick = function () { cardGame = null; renderMini(); };
    var ds = $('#dice-start'); if (ds) ds.onclick = diceStart;
    var dr = $('#dice-roll'); if (dr) dr.onclick = diceRoll;
    var dq = $('#dice-quit'); if (dq) dq.onclick = diceQuit;
    var da = $('#dice-again'); if (da) da.onclick = function () { diceGame = null; renderMini(); };
    $$('[data-seqpad]').forEach(function (el) { el.onclick = function () { seqPress(Number(el.dataset.seqpad)); }; });
    var ss = $('#seq-start'); if (ss) ss.onclick = seqStart;
    var sa = $('#seq-again'); if (sa) sa.onclick = function () { seqClearTimers(); seqGame = null; renderMini(); };
    var ts = $('#tap-start'); if (ts) ts.onclick = tapStart;
    var ta = $('#tap-again'); if (ta) ta.onclick = function () { tapClear(); tapGame = null; renderMini(); };
    var tb = $('#tap-board');
    if (tb && tapGame && !tapGame.over) tb.onpointerdown = function () { tapGame.miss++; tapGame.combo = 0; var cb = $('#tap-combo'); if (cb) cb.textContent = '×1.00'; };
    var dzs = $('#ddz-start'); if (dzs) dzs.onclick = ddzStart;
    var dza = $('#ddz-again'); if (dza) dza.onclick = function () { ddzGame = null; renderMini(); };
    var dzb2 = $('#ddz-bid2'); if (dzb2) dzb2.onclick = function () { ddzBid(0, 2); };
    var dzb0 = $('#ddz-bid0'); if (dzb0) dzb0.onclick = function () { ddzBid(0, 0); };
    $$('[data-ddz]').forEach(function (el) { el.onclick = function () { ddzToggle(Number(el.dataset.ddz)); }; });
    var dzo = $('#ddz-out'); if (dzo) dzo.onclick = function () { ddzPlay(); };
    var dzp = $('#ddz-pass'); if (dzp) dzp.onclick = ddzPass;
    [['#ddz-x1', 1], ['#ddz-x2', 2], ['#ddz-x4', 4]].forEach(function (x) {
      var el = $(x[0]); if (el) el.onclick = function () { ddzDouble(x[1]); };
    });
    var sps = $('#spider-start'); if (sps) sps.onclick = spiderStart;
    var spa = $('#spider-again'); if (spa) spa.onclick = function () { spiderGame = null; renderMini(); };
    var spd = $('#spider-deal'); if (spd) spd.onclick = spiderDeal;
    var spsh = $('#spider-shuffle'); if (spsh) spsh.onclick = spiderShuffle;
    $$('[data-spcol]').forEach(function (el) {
      el.onclick = function (ev) {
        var cardEl = ev.target && ev.target.closest ? ev.target.closest('[data-spc]') : null;
        var idx = null;
        if (cardEl) { var parts = String(cardEl.getAttribute('data-spc')).split(':'); idx = Number(parts[1]); }
        spiderPick(Number(el.getAttribute('data-spcol')), idx);
      };
    });
  }

  // ============================================================
  // 面板：设置 · 键位绑定（任意 KeyboardEvent.code，含 Delete/Home/小键盘）
  // ============================================================
  var keyListenAct = null;
  function assignKey(act, code) {
    if (!S.keymap) S.keymap = cloneKeys(null);
    var old = S.keymap[act];
    // 冲突处理：别的动作占着这个键，就把它的键让给当前动作的旧键
    KEY_ACTIONS.forEach(function (a) {
      if (a[0] !== act && S.keymap[a[0]] === code) S.keymap[a[0]] = old || '';
    });
    S.keymap[act] = code;
    keyState[code] = false;
    save(true);
    toast(KEY_ACTIONS.filter(function (a) { return a[0] === act; })[0][1] + ' → ' + keyLabel(code), 'gold');
  }
  var settingsRoot = null;
  // 设置页：按模式列出一组环形菜单项（角度滑杆 + 取色器）
  function radialCfgRows(setKey) {
    return radialSlots(setKey).map(function (sl, i) {
      var deg = Math.round(((sl.angle % 360) + 360) % 360);
      return '<div class="rc-row">' +
        '<span class="rc-name">' + radialLibIcon(sl.act) + ' ' + (sl.name || radialLibName(sl.act)) + '</span>' +
        '<input type="range" min="0" max="359" step="1" value="' + deg + '" data-rangle="' + setKey + ':' + i + '">' +
        '<span class="rc-deg">' + deg + '°</span>' +
        '<input type="color" value="' + sl.color + '" data-rcolor="' + setKey + ':' + i + '">' +
        '</div>';
    }).join('');
  }
  function renderSettings(root) {
    var host = root || $('#panel');
    settingsRoot = host;
    var rows = KEY_ACTIONS.map(function (a) {
      var code = (S.keymap || DEFAULT_KEYMAP)[a[0]];
      var on = keyListenAct === a[0];
      return '<div class="key-row"><span>' + a[1] + '</span>' +
        '<button class="key-btn ' + (on ? 'listening' : '') + '" data-key="' + a[0] + '">' +
        (on ? '按下任意键…' : keyLabel(code)) + '</button></div>';
    }).join('');
    host.innerHTML =
      '<div class="sec-title">设置 · 键盘</div><div class="sec-sub">SETTINGS / 全部按键均可自定义</div>' +
      '<div class="card hl"><h4>键位绑定 <span>点击后按下任意键</span></h4>' +
      '<div class="key-list">' + rows + '</div>' +
      '<div class="row" style="margin-top:12px">' +
      '<button class="btn" id="key-reset">恢复默认键位</button>' +
      '<span class="muted">Esc 取消当前绑定</span></div>' +
      '<div class="key-note">支持键盘上所有键：Delete / Home / End / PageUp / Insert / 小键盘 0-9 与 + - * /、方向键、F1-F12、左右 Shift/Ctrl/Alt 等。' +
      '鼠标左键普攻、右键小技、长按左键转视角、Alt 显示鼠标为固定操作，不可改绑。' +
      '改键会写入本地存档，刷新后仍然生效。</div></div>' +
      '<div class="card"><h4>触屏按钮 <span>手机适配</span></h4>' +
      '<div class="kv"><span>显示模式</span><b>' +
      '<button class="btn sm ' + (S.touchUi === true ? 'gold' : '') + '" data-touchui="1">显示</button> ' +
      '<button class="btn sm ' + (S.touchUi === false ? 'gold' : '') + '" data-touchui="0">隐藏</button> ' +
      '<button class="btn sm ' + (S.touchUi == null ? 'gold' : '') + '" data-touchui="auto">自动（仅触摸设备）</button></b></div>' +
      '<div class="key-note">开启后左下角为虚拟摇杆（移动），右下角为普攻 / 小技 / 大招 / 交互 / 闪避 / 跳跃；' +
      '左侧「⋯」按住展开环形菜单（探索 / 建造两套内容自动切换），<b>长按菜单上的某一项即可编辑它的名称与入口</b>。' +
      '泽诺尼亚风格圆形按键，仅在隐藏界面（H / 顶栏「界面」）的探索状态下显示，菜单与剧情时自动收起，与键鼠操作完全并行、互不影响。</div></div>' +
      '<div class="card"><h4>环形菜单 <span>探索 / 建造 · 位置与颜色</span></h4>' +
      '<div class="key-note">电脑端按 <b>' + keyLabel((S.keymap || DEFAULT_KEYMAP).radial) + '</b> 展开（ESC 关闭）；手机端按住左侧「⋯」拖动选择、松手执行。' +
      '长按菜单上的按钮，下方会出现编辑框，可改名称、换入口（位置不变）。下面是每项的角度（0°=右，顺时针）与颜色，改动即时保存。</div>' +
      '<h5 class="rc-title">探索模式</h5>' +
      '<div class="radial-cfg">' + radialCfgRows('world') + '</div>' +
      '<h5 class="rc-title">建造模式</h5>' +
      '<div class="radial-cfg">' + radialCfgRows('build') + '</div>' +
      '<div class="row" style="margin-top:10px"><button class="btn" id="radial-reset">恢复默认布局</button>' +
      '<span class="muted">环形菜单快捷键在上方「键位绑定」里改</span></div></div>' +
      '<div class="card"><h4>操作提示</h4>' +
      '<div class="kv"><span>闪避</span><b>Shift 或空格，两个槽位都可单独改键</b></div>' +
      '<div class="kv"><span>建造旋转</span><b>建造模式下按 R，每次 45°（多格家具按 90°）</b></div>' +
      '<div class="kv"><span>家具仓库</span><b>右键地图上的家具收进仓库，仓库物品可拖到地图上</b></div>' +
      '<div class="kv"><span>界面隐藏</span><b>H 键或顶栏「界面」按钮</b></div></div>' +
      '<div class="card"><h4>存档管理 <span>EXPORT / IMPORT</span></h4>' +
      '<div class="row" style="margin-bottom:10px">' +
      '<button class="btn gold" id="save-export">下载 JSON 存档</button>' +
      '<button class="btn" id="save-import">导入 JSON 存档</button>' +
      '<input type="file" id="save-import-file" accept=".json,application/json" style="display:none">' +
      '</div>' +
      '<div class="key-note">下载的 JSON 带双层签名：外层 seal 覆盖导出时间与全部状态，内层 __sig 覆盖存档内容。' +
      '导入时会逐层校验，并钳制资源 / 等级 / 好感等数值范围；文件被手动改动、数值异常或格式不符都会被拒绝，' +
      '不会覆盖当前进度。导入成功后自动重载游戏。</div></div>';
    host.querySelectorAll('[data-key]').forEach(function (el) {
      el.onclick = function () {
        keyListenAct = keyListenAct === el.dataset.key ? null : el.dataset.key;
        renderSettings(host);
      };
    });
    host.querySelectorAll('[data-touchui]').forEach(function (el) {
      el.onclick = function () {
        var v = el.dataset.touchui;
        S.touchUi = v === 'auto' ? undefined : (v === '1');
        save(true); renderSettings(host);
        applyTouchUiNow();
      };
    });
    host.querySelectorAll('[data-rangle]').forEach(function (el) {
      el.oninput = function () {
        var p = el.dataset.rangle.split(':'); // [模式, 槽位序号]
        var sl = radialSlots(p[0])[+p[1]];
        if (!sl) return;
        sl.angle = +el.value;
        var d = el.parentNode.querySelector('.rc-deg'); if (d) d.textContent = el.value + '°';
        save(true);
      };
    });
    host.querySelectorAll('[data-rcolor]').forEach(function (el) {
      el.oninput = function () {
        var p = el.dataset.rcolor.split(':');
        var sl = radialSlots(p[0])[+p[1]];
        if (!sl) return;
        sl.color = el.value;
        save(true);
      };
    });
    var rr = host.querySelector('#radial-reset');
    if (rr) rr.onclick = function () {
      S.radial = { world: {}, build: {} }; save(true); renderSettings(host);
      toast('环形菜单已恢复默认', 'gold');
    };
    var kr = host.querySelector('#key-reset');
    if (kr) kr.onclick = function () {
      S.keymap = cloneKeys(DEFAULT_KEYMAP); keyListenAct = null; save(true); renderSettings(host);
      toast('键位已恢复默认', 'gold');
    };
    var se = host.querySelector('#save-export'); if (se) se.onclick = function () { downloadSaveFile(); };
    var si = host.querySelector('#save-import');
    var sif = host.querySelector('#save-import-file');
    if (si) si.onclick = function () { if (sif) sif.click(); };
    if (sif) sif.onchange = function () {
      var f = this.files && this.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        var res = importSaveText(String(reader.result || ''));
        if (!res.ok) toast('导入失败：' + res.reason, 'red');
      };
      reader.onerror = function () { toast('导入失败：文件读取错误', 'red'); };
      reader.readAsText(f);
      this.value = '';
    };
  }
  // 改键捕获：捕获阶段拦下所有按键，避免触发游戏动作
  window.addEventListener('keydown', function (e) {
    if (!keyListenAct) return;
    e.preventDefault(); e.stopPropagation();
    if (e.code === 'Escape') { keyListenAct = null; renderSettings(settingsRoot); return; }
    var act = keyListenAct; keyListenAct = null;
    assignKey(act, e.code);
    if (currentTab === 'settings' || titleSettingsOpen) renderSettings(settingsRoot);
  }, true);

  // 面板：帮助 / 名词解释 / 操作方式
  // ============================================================
  function helpCard(title, rows) {
    return '<div class="card"><h4>' + title + '</h4>' + rows.map(function (r) {
      return '<div class="kv"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>';
    }).join('') + '</div>';
  }
  function renderHelp() {
    $('#panel').innerHTML =
      '<div class="sec-title">帮助 · 名词与操作</div><div class="sec-sub">HELP / GLOSSARY &amp; CONTROLS</div>' +
      '<div class="card hl"><h4>操作方式 <span>键盘 + 鼠标</span></h4>' +
      '<div class="help-keys">' +
      [['W A S D', '相对视角移动 · W 永远朝屏幕上方'], ['鼠标左键', '普攻 / 走近后点选交互对象'],
        ['鼠标右键', '小技（6 秒冷却）'], ['Q', '大招（共鸣满 100% 可用）'],
        ['E', '采集 / 交谈 / 农田操作 / 钓鱼 / 推门进屋'],
        ['Shift / 空格', '闪避：按住方向键朝该方向，没按则朝镜头正前方（屏幕上方）'],
        ['Tab', '按住展开环形菜单（浮筏 / 切人 / 建造 / 缩放 / 地图…）'],
        ['X', '切换主控队友'], ['C', '跳跃（可在设置页改成任意键）'],
        ['R', '建造模式：家具旋转（多格家具 90°）'],
        ['PageUp / PageDown', '建造模式：Y 层 +1 / -1，正负无限，三层小屋可逐层建造'],
        ['建造左键 / 右键', '放置选中方块 / 挖掉方块并返还材料；原家具仓库仍然可用'],
        ['长按左键拖动', '自由旋转视角'], ['鼠标滚轮', '放大 / 缩小画面'], ['Alt', '拖动时显示鼠标指针'],
        ['H', '隐藏 / 显示界面'], ['设置页', '键盘上所有键都可自由绑定（含 Delete / Home / 小键盘）']]
        .map(function (r) { return '<div class="kv"><span><span class="key">' + r[0] + '</span></span><b>' + r[1] + '</b></div>'; }).join('') +
      '</div></div>' +
      helpCard('资源名词', [
        ['✧ 残响结晶', '置换仪式抽卡货币；每日补给每日 0 点发放 6000'],
        ['◆ 缄默币', '通用货币；农场买种子、锚石洗练、角色培养都要用'],
        ['◈ 余音', '歪池补偿与 200 换当期 UP 的兑换券'],
        ['⟡ 黑市票', '黑市硬通货；家园地图白鹿处 1 张兑 500 黑市币'],
        ['⬢ 黑市币', '家园方块建造材料货币；挖方块返还材料'],

        ['❖ 记忆沉淀', '提升角色锚定深度（等级）'],
        ['❈ 记忆残响', '提升锚定技艺与残响遗物'],
        ['⬢ 锚固结晶', '深度锚固（突破）材料'],
        ['✦ 洗练剂', '锚石洗练消耗'],
        ['▣ 深潜许可', '进入回声深潜的门票，锄大地/每日产出，不售卖'],
        ['◈ 溺域碎屑', '深潜局内货币，击杀精英/开箱获得，买道具或重抽卡牌，不跨系统'],
        ['✧ 溺域结晶', '深潜通关结算奖励，带回大世界用于护装锚铸/锚器精炼'],
        ['† 污染值', '区块污染累积，满 100 会损失锚体']
      ]) +
      helpCard('战斗与角色', [
        ['锚体', '全队生命值总和，由等级 / 锚固 / 锚痕 / 遗物决定'],
        ['共鸣', '释放大招所需的能量，普攻与小技积攒'],
        ['锚痕', '重复角色转化的命座，提升战力与锚体上限'],
        ['残响遗物', '3 个部位，用记忆残响强化，提供攻击 / 锚体 / 暴击'],
        ['锚器', '角色专属武器，用记忆沉淀与缄默币提升'],
        ['记忆羁绊', '好感度，赠礼或上阵战斗提升，提供战力加成'],
        ['领地型敌人', '大世界小怪只在靠近时警戒，不会追出领地'],
        ['A* 跟随', '队友会自动绕开废墟，走最短路径跟随主控']
      ]) +
      helpCard('主线剧情（完整文字版）', [
        ['入口', '主线页「进入本章剧情」，从序章开始；原收集跑腿主线已移除'],
        ['读法', '橙光式：大立绘 + 台词 + 选项，每个选项都会改变好感或世界数值；第十一章起会按站队跳到不同分支'],
        ['四项好感', '柘 / 白鹿 / 绥 / 枢；终章按最高好感与阈值进入角色结局'],
        ['三项数值', '锚定值、记忆值、缄默值；没有角色达标时按数值结算世界结局'],
        ['隐藏结局', '柘 ≥4、白鹿 ≥4、绥 ≥3、记忆 ≥5、缄默 ≤2 触发「作废单」'],
        ['回看', '已完成章节可重复阅读，但不会重复计入数值与奖励']
      ]) +
      helpCard('家园方块建造（我的世界式）', [
        ['入口', '顶部「家园建造」或 B 键进入静默田垄；家园全图均可建造，住宅每层为 30×30 格'],
        ['方块材料', '建造栏第二行选材料（点击选中，再点同一材料购买 1 个），消耗黑市币'],
        ['黑市币', '缄默币 5000 可兑换 500 黑市币；挖掉方块会把材料返还库存'],
        ['放置 / 挖掘', '建造模式下左键放当前方块，右键挖掉当前 Y 层的方块并返还材料'],
        ['无限 Y 轴', 'PageUp / PageDown 或「Y+ / Y−」按钮切换建造层，正负方向都可叠加方块'],
        ['三层小屋', '进入固定为一层；靠近楼梯按 E 前往二层或地下室，三层总高 15 格，家具与方块分层保存']
      ]) +
      helpCard('小游戏与生活', [
        ['锚定牌局', '简化三人对局：5 轮出牌，同时大于地主与农民算胜；消耗 10 锚定力，胜利给突破道具'],
        ['溯光拼序', '七列接龙配对同点数，消完通关；消耗 10 锚定力，奖励角色升级突破材料'],
        ['钓鱼上钩', '抛竿浮标下沉后屏幕右上出现 ❗ 感叹号，每 3 秒脉冲一次，直到你按 E 收竿处理']
      ]) +
      helpCard('存档导出与导入', [
        ['入口', '设置页底部「存档管理」：下载 JSON 存档 / 导入 JSON 存档'],
        ['文件格式', '带双层签名的 JSON：外层 seal 覆盖导出时间与全部状态，内层 __sig 覆盖存档内容'],
        ['防作弊', '导入时逐层校验签名，并钳制资源 / 等级 / 好感等数值范围；改动过的文件或异常数值会被拒绝'],
        ['安全说明', '导入前不会清空当前存档；校验通过后才覆盖，并自动重载游戏']
      ]) +
      helpCard('回声深潜（肉鸽）', [
        ['入口', '大世界紫色 NPC「枢」，消耗 1 张深潜许可进入，独立于大世界地图'],
        ['每层规模', '每层 100 只小怪，主动索敌、移速快；每层数值按「玩家成长的 1.5 倍」提升'],
        ['同屏压制', '100 只全部在场，但同一时刻最多 8 只能命中你，其余围在身边等待空位，不会被围殴瞬秒'],
        ['局内成长', '升级同时提高攻击与锚体上限；退出 / 死亡后回退到进深潜前的数值'],
        ['核心循环', '小怪追击 → 击杀掉经验珠 → 接触吸收升级 → 三选一卡牌 → 深层推进'],
        ['四类卡牌', 'Ⅰ锚定（生存护盾）/ Ⅱ残响（攻击暴击）/ Ⅲ记忆（机制控制）/ Ⅳ缄默（献祭高风险）'],
        ['稀有度', '普通 60% / 稀有 28% / 史诗 12%；连续 3 次升级无稀有以上，第 4 次保底'],
        ['三选一保底', '至少 1 张匹配当前主 C 定位；局内卡牌升级后永久强化本局角色'],
        ['溺域碎屑', '击杀精英怪获得，可在深潜商店买药水/炸弹/钥匙，或付费重抽三选一（每局最多 3 次）'],
        ['深潜商店', '地图内「溺域商贩」NPC 或 HUD 按钮打开，商品每局限购，仅本局有效'],
        ['失败与结算', '深潜内死亡即本局结束，无惩罚但无奖励；通关按抵达层数发放溺域结晶等材料'],
        ['完全隔离', '卡牌/碎屑/增益仅本局有效；深潜不产缄默币，奖励不进拾遗账房']
      ]) +
      helpCard('置换仪式', [
        ['限定池', '沉钟 UP · 63 抽起软保底 / 80 硬保底 / 50/50 含 10% 自动纠正'],
        ['普池', '四星为主（约 22%）· 80 抽必得「任选五星」'],
        ['保底独立', '两个卡池的保底计数分开结算'],
        ['保底保存', '当前卡池与两套保底都写入本地存档，刷新后继续'],
        ['每日补给', '每日 0 点（网络时间）刷新，可领 6000 结晶；存档签名 + 时间回拨检测，篡改直接格式化']
      ]) +
      helpCard('锚定局补给站', [
        ['定位', '结晶只买时间效率与便利；不卖角色、卡牌、护装成品与种菜加速'],
        ['锚定醒液', '30 结晶 / 瓶，每瓶回 30 锚定力（上限 200）；每日 10 瓶，每周无上限'],
        ['深潜许可', '1000 结晶 / 张，回声深潜门票，持有上限 6 张'],
        ['深潜通行令', '3000 结晶 / 14 天；开通后每日 0 点可领 1 张免费深潜许可'],
        ['锚定月契', '3000 结晶 / 30 天；每日可领 3 瓶醒液 + 10 万缄默币 + 10 洗练剂，不奖励结晶'],
        ['刷新规则', '所有每日领取 / 限购均按网络时间 0 点重置']
      ]) +
      helpCard('农场与钓鱼', [
        ['静默田垄', '额外区块，无小怪；在区块地图卡中传送'],
        ['种植流程', '缄默币买种子 → 选农田播种 → 施肥 → 浇水 → 等 1~10 分钟 → 收获'],
        ['浇水计时', '从浇水那一刻开始计时；不同种子时长不同'],
        ['钓鱼', '走到水湾按 E 抛竿，3~8 秒后浮标下沉，再按 E 收竿'],
        ['收购员 · 衡', '不同成熟作物 / 鱼获换记忆沉淀、记忆残响、锚固结晶'],
        ['家园建造', '第五地图全域可摆放；顶栏按钮或 B 键进入，鼠标预览、左键放置、右键拆除']
      ]) +
      helpCard('家园构造模式', [
        ['摆放范围', '只在第五地图「静默田垄」；覆盖整个可行走区域，其他区块不显示家具'],
        ['放置流程', '选中家具 → 鼠标移到地图上出现半透明预览 → 左键放置（可连续放）'],
        ['收进仓库', '右键点地图上的家具，直接收进下方「家具仓库」，不消耗也不返还材料'],
        ['仓库', '仓库物品可以拖到地图上放置，也可以先点选再点地图放置；点右上角 × 出售返还一半材料'],
        ['旋转', '按 R 每次旋转 45°；多格家具（拱门 / 房子）按 90° 步进，避免格子对不齐'],
        ['多格占用', '拱门占 3 格宽：左右两根立柱有碰撞、中间一格可以走过去；房子占 3×3 格'],
        ['房子', '除门以外四面都是实墙；走到门前按 E 进入一层，靠近楼梯按 E 切换地下室 / 二层，每层 30×30 格且可独立建造'],
        ['窗户', '只能装在已有家具上（房子墙上、桌子后面都行），自己不带碰撞'],
        ['灯', '吊灯与台灯自发光并投出点光源，最多同时点亮 8 盏'],
        ['瀑布', '没有碰撞体积，水幕与水滴会持续流动'],
        ['格子颜色', '绿色 = 可放置，红色 = 已占用 / 材料不足 / 位置被挡'],
        ['存档', '摆放结果、旋转角度与所属楼层写入本地存档，刷新页面后保留']
      ]) +
      helpCard('记忆囚笼（第三章主线地图）', [
        ['开启条件', '第三章「三选一」做出选择后自动开启，莫娜会收走区块地图'],
        ['地图形态', '一条没有岔路的直线走廊，越走越暗；走廊会随你前进无限延伸，实际目标深度 190 m'],
        ['边缘文字', '走到指定深度，屏幕左右边缘会浮出 2D 记忆文字，描述你之前的事和这个世界的规则'],
        ['封锁规则', '囚笼未走完前，缄默地 / 回声带 / 溺域 / 残响回廊 / 静默田垄全部无法进入'],
        ['离开', '入口处的「囚笼出口」可以退出（进度保留），走到底才会结算第三章并解锁地图']
      ]) +
      helpCard('残响收容', [
        ['残响体', '死者残留的意识碎片。不是宠物，是从轮回侵蚀里暂时保住的一段记忆。'],
        ['残响裂隙', '大世界各区块各 2 处的紫色裂隙，走近按 E 抛锚定网，把记忆完整度降到 0 即可收容'],
        ['锚定网', '收容消耗品，收容室可买（◆400）；初始 3 张，用完要补'],
        ['收容概率', '游魂 62% / 执念 30% / 残王 8%；区块会优先出没该地残响体'],
        ['三星碎片', '抽到三星角色时的溢出记忆（背包「记忆残片」），是修复残响体的唯一材料'],
        ['记忆修复', '30% 解锁被动 / 60% 解锁自动采集 / 90% 解锁深潜协战 / 100% 恢复生前样貌'],
        ['自动采集', '修复 60% 后，每 2 小时按在线只数产出三星碎片与缄默币，离线累积'],
        ['深潜协战', '修复 90% 后可指派一只进深潜，作为召唤物自动跟随攻击，伤害约副 C 的四成'],
        ['融合升星', '收容到重复个体不会消失，可在收容室消耗碎片升星，最高 5 星，被动与产出提升']
      ]) +
      helpCard('晶化牧场 · 档案 · 回声带', [
        ['寄养笼', '静默田垄左侧 4 个笼子；修复 60% 的残响体可寄养，按时间产出材料'],
        ['牧场产物', '记忆毛 / 骨盐 / 温热蛋，最多堆 3 份；可兑换培养材料，也能进拾遗工房做高价成品'],
        ['记忆缝线 / 骨盐补剂', '牧场专属工房配方，售价高于普通成品'],
        ['锚定局档案', '按探索 / 战斗 / 生活 / 深潜 / 收容五类记录行为，达成自动发奖励；集齐一类发套装奖励'],
        ['回声事件', '回声带的 6 个蓝色光点，走近按 E 触发；多段选择，不同选项产出不同，事件有冷却'],
        ['回声探索度', '处理过的事件数 / 6；事件里的选择可能直接收容一只残响体']
      ]) +
      helpCard('拾遗账房（交易系统）', [
        ['入口', '农场地图的白鹿 NPC，或地图面板「打开拾遗账房」'],
        ['系统闭环', '生活产出 → 拾遗工房加工 → 销赃换缄默币 → 取货买生产资料 → 月末清账'],
        ['销赃', '成熟作物 / 鱼获 / 采集调料 / 矿石与工房成品换缄默币；每类每周限售 8 件，周总额 8000'],
        ['拾遗工房', '静默鱼干（鱼×2）、慈姑汤（作物×2+调料×1）、锚定绷带（药草×2+矿石×1，需图纸）'],
        ['⟡ 黑市票', '白鹿留言板委托与月末清账产出；换稀有种子 / 锚固砂，不可换抽卡资源'],
        ['白鹿留言板', '每日 3 单：交鱼 / 交菜 / 交矿，奖励缄默币与黑市票，每天刷新'],
        ['取货', '缄默币买鱼饵、腐殖肥、图纸；黑市票换锚固砂与黑市种子包，每周限购 4 件'],
        ['月末清账', '每周销赃额满 1000 可领额外缄默币与黑市票，每周一刷新'],
        ['边界', '前期只做 NPC 收购，不做玩家自由摆摊；缄默币与黑市票都不能换锚石 / 抽卡资源']
      ]) +
      helpCard('程序化动画', [
        ['开屏', '每次进入先播放开场视频；点击画面呼出「跳过」直接进标题，也可在下方重播'],
        ['置换动画', '三星灰色残渣、四星暗蓝碎片凝聚、五星暗红裂隙撕裂 + 记忆洪流重组；十连按最高星级播放一次'],
        ['跳过', '动画右下角「跳过」按钮可随时跳到结算']
      ]) +
      '<div class="card"><h4>重播开屏动画</h4><button class="btn sm" id="replay-intro">播放开场视频</button></div>' +
      '<div class="card warn"><h4>存档说明</h4><p>当前为浏览器 localStorage 本地存档，带校验签名。正式网游需要服务端权威结算，客户端签名只能挡住直接改值，挡不住内存修改。</p></div>' +
      helpCard('残响小游戏', [
        ['入口', '侧栏「残响小游戏」，含 4 个小游戏，奖励全部来自现有资源池'],
        ['卡牌对对碰', '四系卡面限时翻牌配对，5 关（8~24 对 / 60~35 秒），通关解锁无限模式，每 10 关难度 +1'],
        ['卡牌奖励', '每关保底缄默币 / 记忆残片 / 洗练剂；剩余每 5 秒 +1 记忆残片（上限 +3）；零失误额外记忆毛'],
        ['缄默赌局', '50 格飞行棋，掷骰前进；赌局格猜大小押注，拾遗格给许可，逆流 / 顺风格改变位置'],
        ['赌局奖励', '走完一圈 200~500 缄默币；连续 3 次 6 点给记忆残片；赌局三连胜给记忆毛；跑满 5 圈给碎片包'],
        ['记忆序列', '四色回响按顺序亮起，复现序列；每轮多一步，共 12 轮，按通过轮次给记忆残片，零失误全清额外洗练剂'],
        ['锚点速击', '30 秒内点掉随机浮出的锚点，每次命中 40 缄默币，命中 26 次以上给记忆残片'],
        ['防刷', '每局消耗 10 锚定力；每项每日前 3 次拿高奖，之后只结算保底缄默币']
      ]);
    var replay = $('#replay-intro');
    if (replay) replay.onclick = function () { startVideoIntro(); };
  }

  // ============================================================
  // 拾遗账房：生活产出 → 工房加工 → 销赃换缄默币 → 取货回投
  // ============================================================
  function dayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function weekKey() {
    var d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function blankWeek() { return { key: weekKey(), sold: {}, bought: {}, earned: 0, claimed: false }; }
  function ensureTradePeriod() {
    if (!S.trade.daily || S.trade.daily.day !== dayKey()) {
      S.trade.daily = { day: dayKey(), done: {} };
      save(true);
    }
    if (!S.trade.week || S.trade.week.key !== weekKey()) {
      S.trade.week = blankWeek();
      save(true);
    }
  }
  function rawCounts() {
    var c = S.farm.crops || {}, f = S.farm.catches || {}, sp = S.seasonings || {};
    var crop = 0, fish = 0, seasoning = 0;
    Object.keys(c).forEach(function (k) { crop += c[k] || 0; });
    Object.keys(f).forEach(function (k) { fish += f[k] || 0; });
    Object.keys(sp).forEach(function (k) { seasoning += sp[k] || 0; });
    var rm = S.ranch.mats || {};
    return {
      crop: crop, fish: fish, seasoning: seasoning, herb: seasoning, ore: S.trade.mats.ore || 0,
      wool: rm.wool || 0, salt: rm.salt || 0, egg: rm.egg || 0
    };
  }
  function takeFrom(dict, n) {
    var got = 0;
    Object.keys(dict || {}).forEach(function (k) {
      if (got >= n) return;
      var take = Math.min(dict[k] || 0, n - got);
      if (take <= 0) return;
      dict[k] -= take; got += take;
      if (dict[k] <= 0) delete dict[k];
    });
    return got;
  }
  function takeRaw(kind, n) {
    if (kind === 'crop') return takeFrom(S.farm.crops, n);
    if (kind === 'fish') return takeFrom(S.farm.catches, n);
    if (kind === 'seasoning' || kind === 'herb') return takeFrom(S.seasonings, n);
    if (kind === 'ore') {
      var t = Math.min(S.trade.mats.ore || 0, n);
      S.trade.mats.ore -= t; return t;
    }
    if (kind === 'wool' || kind === 'salt' || kind === 'egg') {
      var m = Math.min((S.ranch.mats && S.ranch.mats[kind]) || 0, n);
      S.ranch.mats[kind] = (S.ranch.mats[kind] || 0) - m;
      return m;
    }
    return 0;
  }
  function tradeItemName(kind) {
    return ({ crop: '成熟作物', fish: '鱼获', seasoning: '采集调料', herb: '药草（调料）', ore: '矿石', wool: '记忆毛', salt: '骨盐', egg: '温热蛋' })[kind] || kind;
  }
  function sellRaw(kind, n) {
    ensureTradePeriod();
    var priceKey = kind === 'crop' ? 'rawCrop' : kind === 'fish' ? 'rawFish' : kind;
    var unit = C.trade.sell[priceKey]; if (!unit || !n) return 0;
    var have = rawCounts()[kind] || 0;
    var capLeft = Math.max(0, C.trade.sell.capPerItem - (S.trade.week.sold[kind] || 0));
    var coinLeft = Math.max(0, C.trade.sell.capWeekCoin - S.trade.week.earned);
    n = Math.min(n || 1, have, capLeft, Math.floor(coinLeft / unit));
    if (n <= 0) { toast('没有可销赃的量，或本周配额已满', 'red'); return 0; }
    var got = takeRaw(kind, n);
    if (!got) return 0;
    var earn = got * unit;
    S.res.coin += earn;
    S.trade.week.sold[kind] = (S.trade.week.sold[kind] || 0) + got;
    S.trade.week.earned += earn;
    log(S, '拾遗账房 · 销赃 ' + tradeItemName(kind) + ' ×' + got + ' → 缄默币 ' + fmt(earn), 'g');
    save(true); renderRes();
    toast('销赃 ' + tradeItemName(kind) + ' ×' + got + ' · 缄默币 +' + fmt(earn), 'gold');
    return got;
  }
  function sellGood(key, n) {
    ensureTradePeriod();
    var rc = C.trade.recipes.filter(function (r) { return r.key === key; })[0];
    if (!rc) return 0;
    var capLeft = Math.max(0, 4 - (S.trade.week.sold['g_' + key] || 0));
    var coinLeft = Math.max(0, C.trade.sell.capWeekCoin - S.trade.week.earned);
    n = Math.min(n || 1, S.trade.goods[key] || 0, capLeft, Math.floor(coinLeft / rc.value));
    if (n <= 0) { toast('没有成品，或本周配额已满', 'red'); return 0; }
    S.trade.goods[key] -= n;
    if (S.trade.goods[key] <= 0) delete S.trade.goods[key];
    var earn = n * rc.value;
    S.res.coin += earn;
    S.trade.week.sold['g_' + key] = (S.trade.week.sold['g_' + key] || 0) + n;
    S.trade.week.earned += earn;
    log(S, '拾遗账房 · 出售 ' + rc.name + ' ×' + n + ' → 缄默币 ' + fmt(earn), 'g');
    save(true); renderRes();
    toast('出售 ' + rc.name + ' ×' + n + ' · 缄默币 +' + fmt(earn), 'gold');
    return n;
  }
  function recipeOf(key) { return allRecipes().filter(function (r) { return r.key === key; })[0]; }
  function allRecipes() { return C.trade.recipes.concat(C.ranch.recipes || []); }
  function craftGood(key) {
    ensureTradePeriod();
    var rc = recipeOf(key); if (!rc) return;
    if (rc.blueprint && !S.trade.blueprints[key]) { toast('需要先在「取货」买入锚定绷带图纸', 'red'); return; }
    var have = rawCounts();
    var lack = Object.keys(rc.cost).filter(function (k) { return (have[k] || 0) < rc.cost[k]; });
    if (lack.length) { toast('材料不足：' + lack.map(function (k) { return tradeItemName(k) + ' ×' + rc.cost[k]; }).join(' / '), 'red'); return; }
    Object.keys(rc.cost).forEach(function (k) { takeRaw(k, rc.cost[k]); });
    S.trade.goods[key] = (S.trade.goods[key] || 0) + 1;
    S.stats.crafts = (S.stats.crafts || 0) + 1;
    log(S, '拾遗工房 · 制作 ' + rc.name + ' ×1', 'g');
    save(true); checkArchive(true);
    toast('工房产出 ' + rc.name + ' ×1 · 可在销赃页出售', 'gold');
  }
  function claimCommission(key) {
    ensureTradePeriod();
    var cm = C.trade.commissions.filter(function (c) { return c.key === key; })[0];
    if (!cm) return;
    if (S.trade.daily.done[key]) { toast('今天的这单已经交过了'); return; }
    var have = rawCounts();
    var lack = Object.keys(cm.need).filter(function (k) { return (have[k] || 0) < cm.need[k]; });
    if (lack.length) { toast('交付不足：' + lack.map(function (k) { return tradeItemName(k) + ' ×' + cm.need[k]; }).join(' / '), 'red'); return; }
    Object.keys(cm.need).forEach(function (k) { takeRaw(k, cm.need[k]); });
    S.res.coin += cm.reward.coin || 0;
    S.res.ticket = (S.res.ticket || 0) + (cm.reward.ticket || 0);
    S.trade.daily.done[key] = true;
    log(S, '白鹿留言板 · ' + cm.name + ' 完成 → 缄默币 ' + cm.reward.coin + ' / 黑市票 ' + cm.reward.ticket, 'g');
    save(true); renderRes();
    toast('委托完成 · 缄默币 +' + cm.reward.coin + ' · 黑市票 +' + cm.reward.ticket, 'gold');
  }
  function buyTradeItem(key) {
    ensureTradePeriod();
    var it = C.trade.shop.filter(function (x) { return x.key === key; })[0]; if (!it) return;
    if ((S.trade.week.bought[key] || 0) >= 4) { toast('本周该商品已购满 4 件', 'red'); return; }
    if (it.costCoin && S.res.coin < it.costCoin) { toast('缄默币不足', 'red'); return; }
    if (it.costTicket && (S.res.ticket || 0) < it.costTicket) { toast('黑市票不足', 'red'); return; }
    if (it.costCoin) S.res.coin -= it.costCoin;
    if (it.costTicket) S.res.ticket -= it.costTicket;
    S.trade.week.bought[key] = (S.trade.week.bought[key] || 0) + 1;
    if (it.kind === 'bait') S.farm.bait = (S.farm.bait || 0) + 3;
    else if (it.kind === 'fert') S.farm.fert = (S.farm.fert || 0) + 3;
    else if (it.kind === 'blueprint') { S.trade.blueprints[key] = true; S.trade.blueprints.bandage = true; }
    else if (it.kind === 'sand') S.res.ascMat = (S.res.ascMat || 0) + 1;
    else if (it.kind === 'seedpack') {
      var hi = C.farm.seeds.filter(function (s) { return s.cost >= 2400; });
      for (var i = 0; i < 3; i++) { var sd = pick(hi); S.farm.seeds[sd.key] = (S.farm.seeds[sd.key] || 0) + 1; }
    }
    log(S, '拾遗账房 · 取货 ' + it.name + (it.costCoin ? '（缄默币 ' + it.costCoin + '）' : '（黑市票 ' + it.costTicket + '）'), 'g');
    save(true); renderRes();
    toast('取货成功 · ' + it.name, 'gold');
  }
  function claimWeekly() {
    ensureTradePeriod();
    if (S.trade.week.claimed) { toast('本周已经清过账了'); return; }
    if (S.trade.week.earned < C.trade.weekly.minEarn) {
      toast('本周销赃额不足 ' + fmt(C.trade.weekly.minEarn) + '，还不能清账', 'red'); return;
    }
    S.trade.week.claimed = true;
    S.res.coin += C.trade.weekly.coin;
    S.res.ticket = (S.res.ticket || 0) + C.trade.weekly.ticket;
    log(S, '月末清账 · 缄默币 +' + C.trade.weekly.coin + ' / 黑市票 +' + C.trade.weekly.ticket, 'g');
    save(true); renderRes();
    toast('月末清账完成 · 缄默币 +' + fmt(C.trade.weekly.coin) + ' · 黑市票 +' + C.trade.weekly.ticket, 'gold');
  }
  var tradeTab = 'sell';
  function tradePanelHtml(tab) {
    var have = rawCounts(), wk = S.trade.week;
    var tabs = [['sell', '销赃'], ['craft', '拾遗工房'], ['board', '白鹿留言板'], ['shop', '取货'], ['exchange', '黑市兑换'], ['week', '月末清账']];
    var head = '<div class="detail-tabs">' + tabs.map(function (t) {
      return '<span class="detail-tab ' + (tab === t[0] ? 'sel' : '') + '" data-trade-tab="' + t[0] + '">' + t[1] + '</span>';
    }).join('') + '</div>';
    var body = '';
    if (tab === 'sell') {
      var kinds = ['crop', 'fish', 'seasoning', 'herb', 'ore'];
      body = '<div class="card hl" style="text-align:left;margin:0 0 12px"><p>“' + C.trade.quote + '”</p>' +
        '<p class="muted">本周已销赃 ' + fmt(wk.earned) + ' / ' + fmt(C.trade.sell.capWeekCoin) + ' · 缄默币不能换锚石，也不能换抽卡资源。</p></div>' +
        '<div class="card" style="text-align:left">' + kinds.map(function (k) {
          var sold = wk.sold[k] || 0;
          return '<div class="gear-row"><div><b>' + tradeItemName(k) + ' ×' + have[k] + '</b>' +
            '<div class="muted">单价 ' + C.trade.sell[k] + ' 缄默币 · 本周 ' + sold + '/' + C.trade.sell.capPerItem + '</div></div>' +
            '<button class="btn sm" data-sell-raw="' + k + '" ' + (have[k] > 0 && sold < C.trade.sell.capPerItem ? '' : 'disabled') + '>出售 ×1</button></div>';
        }).join('') +
        allRecipes().map(function (rc) {
          return '<div class="gear-row"><div><b>' + esc(rc.name) + ' ×' + (S.trade.goods[rc.key] || 0) + '</b>' +
            '<div class="muted">工房成品 · 单价 ' + rc.value + ' · 本周 ' + (wk.sold['g_' + rc.key] || 0) + '/4</div></div>' +
            '<button class="btn sm gold" data-sell-good="' + rc.key + '" ' + (S.trade.goods[rc.key] > 0 ? '' : 'disabled') + '>出售 ×1</button></div>';
        }).join('') + '</div>';
    } else if (tab === 'craft') {
      body = '<div class="card hl" style="text-align:left;margin:0 0 12px"><h4>拾遗工房</h4><p class="muted">把钓的、种的、捡的东西加工成能卖上价的货。材料来自农场收成与锄大地采集。</p></div>' +
        '<div class="card" style="text-align:left">' + allRecipes().map(function (rc) {
          var cost = Object.keys(rc.cost).map(function (k) { return tradeItemName(k) + ' ×' + rc.cost[k]; }).join(' + ');
          var locked = rc.blueprint && !S.trade.blueprints[rc.key];
          return '<div class="gear-row"><div><b>' + esc(rc.name) + '</b><div class="muted">' + esc(rc.desc) + '</div>' +
            '<div class="muted">' + cost + ' → 售价 ' + rc.value + ' · 库存 ' + (S.trade.goods[rc.key] || 0) + '</div></div>' +
            '<button class="btn sm ' + (locked ? '' : 'gold') + '" data-craft="' + rc.key + '">' + (locked ? '需图纸' : '制作') + '</button></div>';
        }).join('') + '</div>';
    } else if (tab === 'board') {
      body = '<div class="card hl" style="text-align:left;margin:0 0 12px"><h4>白鹿留言板 · 每日 3 单</h4><p class="muted">当日委托，每天刷新。完成后给缄默币与黑市票。</p></div>' +
        '<div class="card" style="text-align:left">' + C.trade.commissions.map(function (cm) {
          var done = !!S.trade.daily.done[cm.key];
          var need = Object.keys(cm.need).map(function (k) { return tradeItemName(k) + ' ×' + cm.need[k] + '（持有 ' + have[k] + '）'; }).join(' + ');
          return '<div class="gear-row"><div><b>' + esc(cm.name) + '</b><div class="muted">' + need + '</div>' +
            '<div class="muted">报酬：缄默币 ' + cm.reward.coin + ' · 黑市票 ' + cm.reward.ticket + '</div></div>' +
            '<button class="btn sm ' + (done ? '' : 'gold') + '" data-commission="' + cm.key + '" ' + (done ? 'disabled' : '') + '>' + (done ? '已交' : '交付') + '</button></div>';
        }).join('') + '</div>';
    } else if (tab === 'shop') {
      body = '<div class="card hl" style="text-align:left;margin:0 0 12px"><h4>取货 · 回投生产链</h4><p class="muted">缄默币买生产资料，黑市票换稀有凭证。每件每周限购 4 件。</p></div>' +
        '<div class="card" style="text-align:left">' + C.trade.shop.map(function (it) {
          var price = it.costCoin ? '◆ ' + fmt(it.costCoin) : '⟡ ' + it.costTicket;
          var bought = wk.bought[it.key] || 0;
          return '<div class="gear-row"><div><b>' + esc(it.name) + '</b><div class="muted">' + esc(it.desc) + '</div>' +
            '<div class="muted">本周 ' + bought + '/4 · 持有 ' + (it.kind === 'bait' ? S.farm.bait : it.kind === 'fert' ? S.farm.fert : it.kind === 'blueprint' ? (S.trade.blueprints[it.key] ? '已解锁' : '未解锁') : '—') + '</div></div>' +
            '<button class="btn sm gold" data-buy-trade="' + it.key + '" ' + (bought >= 4 ? 'disabled' : '') + '>' + price + '</button></div>';
        }).join('') + '</div>';
    } else if (tab === 'exchange') {
      body = '<div class="card hl" style="text-align:left;margin:0 0 12px"><h4>黑市兑换 · 白鹿专卖</h4>' +
        '<p class="muted">家园地图建材用黑市币。1 张黑市票可换 500 黑市币，不限次数。</p></div>' +
        '<div class="card" style="text-align:left">' +
        '<div class="kv"><span>持有黑市票</span><b>⟡ ' + (S.res.ticket || 0) + '</b></div>' +
        '<div class="kv"><span>持有黑市币</span><b class="gold">⬢ ' + (S.res.black || 0) + '</b></div>' +
        '<div class="kv"><span>兑换比例</span><b>1 黑市票 → 500 黑市币</b></div>' +
        '<div class="btn-row" style="margin-top:12px"><button class="btn" id="ex-ticket-1">兑 1 张</button>' +
        '<button class="btn gold" id="ex-ticket-all">全部兑换（' + (S.res.ticket || 0) + ' 张）</button></div></div>';
    } else {
      body = '<div class="card hl" style="text-align:left;margin:0 0 12px"><h4>月末清账 · 每周一次</h4><p class="muted">本周销赃额满 ' + fmt(C.trade.weekly.minEarn) + ' 方可清账，结算额外缄默币与黑市票。每周一刷新。</p></div>' +
        '<div class="card" style="text-align:left">' +
        '<div class="kv"><span>本周销赃额</span><b>' + fmt(wk.earned) + ' / ' + fmt(C.trade.weekly.minEarn) + '</b></div>' +
        '<div class="bar"><i style="width:' + clamp(wk.earned / C.trade.weekly.minEarn * 100, 0, 100) + '%"></i></div>' +
        '<div class="kv"><span>结算奖励</span><b class="gold">缄默币 ' + fmt(C.trade.weekly.coin) + ' · 黑市票 ' + C.trade.weekly.ticket + '</b></div>' +
        '<div class="kv"><span>状态</span><b>' + (wk.claimed ? '已清账' : '未清账') + '</b></div>' +
        '<button class="btn gold" id="week-claim" ' + (wk.claimed || wk.earned < C.trade.weekly.minEarn ? 'disabled' : '') + '>月末清账</button></div>';
    }
    return '<div class="reveal-wrap modal-scroll"><div class="reveal-title">拾 遗 账 房</div>' +
      '<div class="reveal-sub">白鹿经营 · 生活产出变现 · 不做自由摆摊</div>' + head +
      '<div class="modal-body detail-body" style="text-align:left">' + body + '</div>' +
      '<button class="btn" id="trade-close" style="margin-top:12px">离开账房</button></div>';
  }
  function openTradePanel(tab) {
    ensureTradePeriod();
    tradeTab = tab || tradeTab || 'sell';
    var layer = $('#reveal-layer');
    function draw() {
      layer.innerHTML = tradePanelHtml(tradeTab);
      layer.classList.remove('hidden');
      $$('[data-trade-tab]', layer).forEach(function (el) {
        el.onclick = function () { tradeTab = el.dataset.tradeTab; draw(); };
      });
      $('#trade-close').onclick = function () { layer.classList.add('hidden'); layer.innerHTML = ''; };
      $$('[data-sell-raw]', layer).forEach(function (el) { el.onclick = function () { sellRaw(el.dataset.sellRaw, 1); draw(); }; });
      $$('[data-sell-good]', layer).forEach(function (el) { el.onclick = function () { sellGood(el.dataset.sellGood, 1); draw(); }; });
      $$('[data-craft]', layer).forEach(function (el) { el.onclick = function () { craftGood(el.dataset.craft); draw(); }; });
      $$('[data-commission]', layer).forEach(function (el) { el.onclick = function () { claimCommission(el.dataset.commission); draw(); }; });
      $$('[data-buy-trade]', layer).forEach(function (el) { el.onclick = function () { buyTradeItem(el.dataset.buyTrade); draw(); }; });
      var wc = $('#week-claim');
      if (wc) wc.onclick = function () { claimWeekly(); draw(); };
      var e1 = $('#ex-ticket-1'); if (e1) e1.onclick = function () { exchangeTicket(1); draw(); };
      var ea = $('#ex-ticket-all'); if (ea) ea.onclick = function () { exchangeTicket(S.res.ticket || 0); draw(); };
    }
    draw();
  }
  function exchangeTicket(n) {
    n = Math.min(n || 0, S.res.ticket || 0);
    if (n <= 0) { toast('没有黑市票', 'red'); return; }
    S.res.ticket -= n; S.res.black = (S.res.black || 0) + n * 500;
    log(S, '白鹿黑市兑换 · 黑市票 -' + n + ' → 黑市币 +' + (n * 500), 'g');
    save(true); renderRes();
    toast('兑换成功 · 黑市币 +' + fmt(n * 500), 'gold');
  }

  // ============================================================
  // 残响收容 / 晶化牧场 / 锚定局档案 / 回声带探索
  // ============================================================
  var containTab = 'room';
  var riftState = null, echoState = null;
  var rogueAlly = null;

  function resSpecies(key) {
    return C.resonance.species.filter(function (s) { return s.key === key; })[0] || null;
  }
  function resRarity(r) { return C.resonance.rarity[r] || C.resonance.rarity.common; }
  function resUnlock(o, key) {
    if (!o) return false;
    var need = { passive: 30, collect: 60, assist: 90, true: 100 }[key] || 0;
    return (o.pct || 0) >= need;
  }
  function resNextStage(o) {
    var pct = (o && o.pct) || 0;
    return C.resonance.stages.filter(function (s) { return s.pct > pct; })[0] || null;
  }
  function resDustCost(key, st) {
    if (!st) return 0;
    var sp = resSpecies(key);
    var rar = C.resonance.rarity[sp ? sp.rarity : 'common'] || C.resonance.rarity.common;
    return Math.round(st.dust * (rar.dustMul || 1));
  }
  // 被动加成：完整度 × 星级
  function resonanceBonus() {
    var atk = 0, hp = 0;
    var owned = (S.contain && S.contain.owned) || {};
    Object.keys(owned).forEach(function (k) {
      var o = owned[k], sp = resSpecies(k);
      if (!o || !sp || !sp.passive) return;
      var f = (o.pct || 0) / 100 * (1 + .15 * ((o.star || 1) - 1));
      atk += (sp.passive.atk || 0) * f;
      hp += (sp.passive.hp || 0) * f;
    });
    return { atk: atk, hp: hp };
  }
  function grantRes(obj) {
    Object.keys(obj || {}).forEach(function (k) { if (S.res[k] !== undefined) S.res[k] += obj[k]; });
  }
  function randomSpecies(rarity, zone) {
    var pool = C.resonance.species.filter(function (s) { return s.rarity === rarity; });
    if (!pool.length) pool = C.resonance.species.slice();
    if (zone) {
      var zp = pool.filter(function (s) { return s.zone === zone; });
      if (zp.length) pool = zp;
    }
    return pick(pool);
  }
  function rollResRarity(bonus) {
    var rs = C.resonance.rarity, keys = Object.keys(rs), total = 0, x, i;
    for (i = 0; i < keys.length; i++) total += rs[keys[i]].weight;
    x = Math.random() * total * (1 - Math.min(.4, bonus || 0) * .5);
    for (i = keys.length - 1; i >= 0; i--) { x -= rs[keys[i]].weight; if (x <= 0) return keys[i]; }
    return 'common';
  }
  function captureEntity(sp, silent) {
    if (!sp) return null;
    var o = S.contain.owned[sp.key], dup = !!o;
    if (o) o.dupes = (o.dupes || 0) + 1;
    else S.contain.owned[sp.key] = { pct: 0, star: 1, dupes: 0, at: Date.now() };
    if (!S.contain.active) S.contain.active = sp.key;
    S.stats.captures++;
    log(S, '收容残响体「' + sp.name + '」' + (dup ? '（重复 · 可融合）' : '（新收录）'), 'g');
    save(true);
    checkArchive(true);
    claimResMilestones();
    if (!silent) toast('收容成功 · ' + sp.name + (dup ? ' · 重复个体可融合升星' : ''), 'gold');
    return sp;
  }
  // 收容名录里程碑：3 / 6 / 9 / 12 种
  function claimResMilestones() {
    var list = [
      { n: 3, r: { dust: 10 } }, { n: 6, r: { crystal: 600 } },
      { n: 9, r: { ticket: 3 } }, { n: 12, r: { crystal: 1500, dust: 10 } }
    ];
    var count = Object.keys(S.contain.owned).length;
    if (!S.contain.claimed) S.contain.claimed = {};
    list.forEach(function (m) {
      if (count < m.n || S.contain.claimed['m' + m.n]) return;
      S.contain.claimed['m' + m.n] = true;
      grantRes(m.r);
      log(S, '收容名录里程碑：收录 ' + m.n + ' 种，奖励已发放', 'g');
      setTimeout(function () { toast('收容名录达成 ' + m.n + ' 种 · 奖励已发放', 'gold'); }, 700);
    });
  }
  function repairEntity(key) {
    var o = S.contain.owned[key], sp = resSpecies(key);
    if (!o || !sp) return;
    var st = resNextStage(o);
    if (!st) { toast('记忆完整度已满'); return; }
    var cost = resDustCost(key, st);
    if (S.res.dust < cost) { toast('三星碎片不足 · 需要 ' + cost + ' 片（抽到三星或深潜获得）', 'red'); return; }
    S.res.dust -= cost;
    o.pct = st.pct;
    S.stats.repairs++;
    log(S, '记忆修复「' + sp.name + '」→ ' + st.pct + '% · ' + st.name, 'g');
    save(true); checkArchive(true); renderPanel();
    toast(sp.name + ' 记忆修复至 ' + st.pct + '% · ' + st.name, 'gold');
  }
  function fuseEntity(key) {
    var o = S.contain.owned[key], sp = resSpecies(key);
    if (!o || !sp) return;
    if (!o.dupes) { toast('没有重复个体 · 需要再收容一只同名残响体', 'red'); return; }
    var star = o.star || 1;
    if (star >= C.resonance.fusion.maxStar) { toast('已达 5 星上限'); return; }
    var cost = C.resonance.fusion.dust[star - 1] || 10;
    if (S.res.dust < cost) { toast('三星碎片不足 · 融合需要 ' + cost + ' 片', 'red'); return; }
    S.res.dust -= cost; o.dupes--; o.star = star + 1;
    if ((o.star) > (S.stats.starMax || 0)) S.stats.starMax = o.star;
    log(S, '残响融合「' + sp.name + '」→ ' + o.star + ' 星', 'g');
    save(true); checkArchive(true); renderPanel();
    toast(sp.name + ' 融合成功 · ' + o.star + ' 星', 'gold');
  }
  function setAssist(key) {
    var o = S.contain.owned[key], sp = resSpecies(key);
    if (!o || !sp) return;
    if (!resUnlock(o, 'assist')) { toast('需先把记忆完整度修复到 90% 才能协战', 'red'); return; }
    S.contain.active = key;
    save(true); renderPanel();
    toast('深潜协战已指派 · ' + sp.name, 'gold');
  }
  // 自动采集：修复 60% 后按时间产出碎片与资源，离线累积
  function resProducePending() {
    var owned = S.contain.owned, gain = { dust: 0, coin: 0 }, rate = 0;
    Object.keys(owned).forEach(function (k) {
      var o = owned[k];
      if (!resUnlock(o, 'collect')) return;
      rate++;
    });
    if (!rate) return { dust: 0, coin: 0, rate: 0, left: 0 };
    var last = S.contain.lastCollect || Date.now();
    var hours = (Date.now() - last) / 3600000;
    var cycles = Math.floor(hours / 2); // 每 2 小时一轮
    gain.dust = cycles * rate;
    gain.coin = cycles * rate * 800;
    return { dust: gain.dust, coin: gain.coin, rate: rate, cycles: cycles };
  }
  function collectResProduce() {
    var p = resProducePending();
    if (!p.rate) { toast('还没有残响体修复到 60%（解锁自动采集）', 'red'); return; }
    if (!p.cycles) { toast('自动采集尚未累积完成 · 每 2 小时一轮', 'red'); return; }
    S.res.dust += p.dust; S.res.coin += p.coin;
    S.contain.lastCollect = Date.now();
    log(S, '残响体自动采集：三星碎片 +' + p.dust + ' · 缄默币 +' + p.coin, 'g');
    save(true); checkArchive(true); renderPanel();
    toast('自动采集结算 · 碎片 +' + p.dust + ' · 缄默币 +' + p.coin, 'gold');
  }
  function buyNet() {
    var cost = C.resonance.shopNet;
    if (S.res.coin < cost.coin) { toast('缄默币不足 · 需要 ◆ ' + fmt(cost.coin), 'red'); return; }
    S.res.coin -= cost.coin;
    S.contain.nets = (S.contain.nets || 0) + 1;
    save(true); renderPanel();
    toast('购得锚定网 ×1 · 持有 ' + S.contain.nets, 'gold');
  }

  // ---------- 世界裂隙：抛网收容 ----------
  function openRift(node) {
    riftState = { id: node.id, zone: node.zone || S.zone, integrity: C.resonance.rift.integrity };
    renderRiftModal();
  }
  function renderRiftModal() {
    if (!riftState) return;
    var layer = $('#reveal-layer');
    var pct = Math.max(0, riftState.integrity);
    layer.innerHTML = '<div class="reveal-wrap" style="max-width:460px">' +
      '<div class="reveal-title">残 响 裂 隙</div>' +
      '<div class="reveal-sub">记忆完整度越低，越容易被锚定网拖出来</div>' +
      '<div class="card hl" style="text-align:left">' +
      '<div class="kv"><span>目标完整度</span><b>' + pct + ' / 100</b></div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="kv"><span>锚定网</span><b>' + (S.contain.nets || 0) + ' 张</b></div>' +
      '<p class="muted">每次抛网降低 34~46 点完整度，3 张网必定能收容一次。完整度归零即可收容；网用完了可以回城在收容室补货。</p>' +
      '</div><div class="row" style="justify-content:center;gap:10px">' +
      '<button class="btn primary" id="rift-throw">抛锚定网</button>' +
      '<button class="btn" id="rift-close">离开</button></div></div>';
    layer.classList.remove('hidden');
    $('#rift-throw').onclick = riftThrow;
    $('#rift-close').onclick = function () { riftState = null; layer.classList.add('hidden'); layer.innerHTML = ''; };
  }
  function riftThrow() {
    if (!riftState) return;
    if (!S.contain.nets) { toast('锚定网不足 · 在收容室购买（◆ ' + C.resonance.shopNet.coin + '）', 'red'); return; }
    S.contain.nets--;
    riftState.integrity = Math.max(0, riftState.integrity - (34 + Math.floor(Math.random() * 13)));
    save(true);
    if (riftState.integrity > 0) { renderRiftModal(); return; }
    var sp = randomSpecies(rollResRarity(0), riftState.zone);
    captureEntity(sp);
    var nodeId = riftState.id;
    S.gather[nodeId] = Date.now();
    nodeMeshes.forEach(function (g) { if (g.userData && g.userData.node && g.userData.node.id === nodeId) g.visible = false; });
    riftState = null;
    $('#reveal-layer').classList.add('hidden'); $('#reveal-layer').innerHTML = '';
    renderPanel();
  }

  // ---------- 回声带事件链 ----------
  function echoEventById(id) { return C.echoEvents.filter(function (e) { return e.id === id; })[0] || null; }
  function echoCdLeft(ev) { return Math.max(0, (S.echo.cd[ev.id] || 0) - Date.now()); }
  function openEchoEvent(node) {
    var ev = echoEventById(node.eventId);
    if (!ev) return;
    var left = echoCdLeft(ev);
    if (left > 0) {
      var h = Math.floor(left / 3600000), m = Math.floor(left % 3600000 / 60000);
      toast('这段回声已经平息 · ' + h + ' 小时 ' + m + ' 分后再来', 'red');
      return;
    }
    echoState = { id: ev.id, step: 0 };
    renderEchoModal();
  }
  function renderEchoModal() {
    if (!echoState) return;
    var ev = echoEventById(echoState.id);
    var step = ev.steps[echoState.step];
    var layer = $('#reveal-layer');
    var intro = echoState.step === 0 ? '<p class="muted" style="border-left:2px solid #7f9cf5;padding-left:10px">' + esc(ev.intro) + '</p>' : '';
    layer.innerHTML = '<div class="reveal-wrap" style="max-width:520px">' +
      '<div class="reveal-title">' + esc(ev.name) + '</div>' +
      '<div class="reveal-sub">回声带事件 · 第 ' + (echoState.step + 1) + ' / ' + ev.steps.length + ' 段</div>' +
      '<div class="card hl" style="text-align:left">' + intro + '<p>' + esc(step.text) + '</p>' +
      step.choices.map(function (c, i) {
        return '<button class="btn" data-echo="' + i + '" style="display:block;width:100%;margin:8px 0;text-align:left">' + esc(c.label) + '</button>';
      }).join('') +
      '</div></div>';
    layer.classList.remove('hidden');
    $$('[data-echo]', layer).forEach(function (el) {
      el.onclick = function () { echoChoose(+el.dataset.echo); };
    });
  }
  function echoChoose(i) {
    if (!echoState) return;
    var ev = echoEventById(echoState.id);
    var step = ev.steps[echoState.step];
    var ch = step.choices[i];
    if (!ch) return;
    if (ch.gain) {
      Object.keys(ch.gain).forEach(function (k) {
        if (S.res[k] === undefined) return;
        S.res[k] = Math.max(0, S.res[k] + ch.gain[k]);
      });
    }
    if (ch.log) log(S, ch.log, 'g');
    if (ch.capture) captureEntity(randomSpecies(ch.capture, 'echo'), true);
    if (ch.next !== undefined && ev.steps[ch.next]) {
      echoState.step = ch.next;
      save(true); renderEchoModal();
      return;
    }
    S.echo.done[ev.id] = true;
    S.echo.cd[ev.id] = Date.now() + ev.cd;
    S.echo.explored = Math.min(C.echoEvents.length, (S.echo.explored || 0) + 1);
    S.stats.echo++;
    var nodeId = 'echo_' + ev.id;
    nodeMeshes.forEach(function (g) { if (g.userData && g.userData.node && g.userData.node.id === nodeId) g.visible = false; });
    echoState = null;
    $('#reveal-layer').classList.add('hidden'); $('#reveal-layer').innerHTML = '';
    save(true); checkArchive(true); renderPanel();
    toast('回声事件已记录 · 探索度 ' + S.echo.explored + ' / ' + C.echoEvents.length, 'gold');
  }

  // ---------- 晶化牧场 ----------
  function cageDef(id) { return C.ranch.cages.filter(function (c) { return c.id === id; })[0] || null; }
  function cageInfo(id) {
    var c = S.ranch.cages[id];
    if (!c) return null;
    var sp = resSpecies(c.key), o = S.contain.owned[c.key];
    if (!sp || !o) return null;
    var every = sp.produce.every;
    var n = Math.floor((Date.now() - (c.last || Date.now())) / every);
    n = clamp(n, 0, C.ranch.maxStore);
    return { sp: sp, o: o, stored: n, every: every, left: every - ((Date.now() - (c.last || Date.now())) % every) };
  }
  function assignCage(cageId, key) {
    var o = S.contain.owned[key], sp = resSpecies(key);
    if (!o || !sp) return;
    if (!resUnlock(o, 'collect')) { toast('需先把记忆完整度修复到 60% 才能寄养', 'red'); return; }
    var busy = Object.keys(S.ranch.cages).some(function (c) { return S.ranch.cages[c].key === key; });
    if (busy) { toast('这只残响体已经在别的寄养笼里了', 'red'); return; }
    S.ranch.cages[cageId] = { key: key, last: Date.now() };
    save(true); renderPanel();
    toast('已寄养 · ' + sp.name + ' 将产出' + C.ranch.products[sp.produce.mat].name, 'gold');
  }
  function removeCage(cageId) {
    if (!S.ranch.cages[cageId]) return;
    delete S.ranch.cages[cageId];
    save(true); renderPanel();
    toast('已收回寄养笼');
  }
  function collectCage(cageId) {
    var info = cageInfo(cageId);
    if (!info) { toast('寄养笼是空的', 'red'); return; }
    if (!info.stored) { toast('还没有产出 · 还需 ' + fmtWait(info.left), 'red'); return; }
    var c = S.ranch.cages[cageId];
    var mat = info.sp.produce.mat, n = info.stored * info.sp.produce.amount;
    S.ranch.mats[mat] = (S.ranch.mats[mat] || 0) + n;
    c.last = (c.last || Date.now()) + info.stored * info.every;
    S.stats.ranch++;
    var pd = C.ranch.products[mat];
    log(S, '寄养笼收取 ' + pd.name + ' ×' + n, 'g');
    save(true); checkArchive(true); renderPanel();
    toast('收取 ' + pd.name + ' ×' + n, 'gold');
  }
  function exchangeRanch(matKey) {
    var ex = C.ranch.exchange.filter(function (e) { return e.mat === matKey; })[0];
    if (!ex) return;
    if ((S.ranch.mats[matKey] || 0) < ex.qty) { toast('材料不足 · 需要 ' + ex.qty + ' 份', 'red'); return; }
    S.ranch.mats[matKey] -= ex.qty;
    var m = C.training.materials[ex.to];
    S.res[ex.to] = (S.res[ex.to] || 0) + ex.amount;
    log(S, '牧场兑换：' + C.ranch.products[matKey].name + '×' + ex.qty + ' → ' + m.name + '×' + ex.amount, 'g');
    save(true); renderPanel();
    toast('兑换完成 · ' + m.name + ' +' + ex.amount, 'gold');
  }

  // ---------- 锚定局档案 ----------
  function archiveValue(type) {
    var owned = S.contain.owned || {};
    var keys = Object.keys(owned);
    var maxLevel = 0, maxStar = 1, trueOne = 0;
    Object.keys(S.owned || {}).forEach(function (k) { maxLevel = Math.max(maxLevel, S.owned[k].level || 1); });
    keys.forEach(function (k) {
      maxStar = Math.max(maxStar, owned[k].star || 1);
      if ((owned[k].pct || 0) >= 100) trueOne++;
    });
    switch (type) {
      case 'zones': return Object.keys(S.echo.visited || {}).length;
      case 'gathers': return S.stats.gathered || 0;
      case 'echo': return S.stats.echo || 0;
      case 'perm': return S.res.perm || 0;
      case 'kills': return S.stats.kills || 0;
      case 'pulls': return S.stats.pulls || 0;
      case 'five': return S.stats.five || 0;
      case 'level': return maxLevel;
      case 'harvest': return S.stats.harvest || 0;
      case 'fish': return S.stats.fish || 0;
      case 'crafts': return S.stats.crafts || 0;
      case 'ranch': return S.stats.ranch || 0;
      case 'rogueWins': return S.rogueWins || 0;
      case 'cards': return S.stats.cardsMax || 0;
      case 'captures': return S.stats.captures || 0;
      case 'species': return keys.length;
      case 'repairs': return S.stats.repairs || 0;
      case 'trueOne': return trueOne;
      case 'star': return Math.max(maxStar, S.stats.starMax || 1);
      default: return 0;
    }
  }
  function checkArchive(quiet) {
    if (!S.archive) return [];
    var newly = [];
    C.archive.entries.forEach(function (e) {
      if (S.archive.done[e.id]) return;
      if (archiveValue(e.type) < e.target) return;
      S.archive.done[e.id] = true;
      grantRes(e.reward);
      newly.push(e.name);
    });
    C.archive.categories.forEach(function (cat) {
      if (S.archive.sets[cat.key]) return;
      var list = C.archive.entries.filter(function (e) { return e.cat === cat.key; });
      if (!list.length) return;
      var all = list.every(function (e) { return S.archive.done[e.id]; });
      if (!all) return;
      S.archive.sets[cat.key] = true;
      grantRes(C.archive.sets[cat.key].reward);
      newly.push(C.archive.sets[cat.key].name);
    });
    if (newly.length) {
      log(S, '锚定局档案解锁：' + newly.join(' / ') + '（奖励已入账）', 'g');
      save(true);
      if (!quiet) toast('档案解锁 · ' + newly[0] + (newly.length > 1 ? ' 等 ' + newly.length + ' 项' : ''), 'gold');
      else setTimeout(function () { toast('档案解锁 · ' + newly[0] + (newly.length > 1 ? ' 等 ' + newly.length + ' 项' : ''), 'gold'); }, 500);
    }
    return newly;
  }
  function claimArchiveSet(catKey) {
    toast('档案套装奖励在集齐时自动发放');
  }
  function rewardText(r) {
    var names = { crystal: '结晶', coin: '缄默币', polish: '洗练剂', echo: '余音', ticket: '黑市票', dust: '三星碎片', expBook: '记忆沉淀', ascMat: '锚固结晶', talentMat: '记忆残响', perm: '深潜许可' };
    return Object.keys(r || {}).map(function (k) { return (names[k] || k) + ' +' + r[k]; }).join(' / ');
  }

  // ---------- 收容页面 ----------
  function resRowHtml(key, o, sp) {
    var rar = resRarity(sp.rarity);
    var st = resNextStage(o);
    var cost = resDustCost(key, st);
    var star = o.star || 1;
    return '<div class="res-row">' +
      '<div class="res-dot" style="background:' + sp.color + '"></div>' +
      '<div class="res-main">' +
      '<div class="row"><b style="color:' + rar.color + '">' + esc(sp.name) + '</b>' +
      '<span class="muted">' + rar.name + ' · ' + '★'.repeat(star) + '</span></div>' +
      '<div class="bar"><i style="width:' + (o.pct || 0) + '%"></i></div>' +
      '<div class="muted" style="font-size:10.5px">完整度 ' + (o.pct || 0) + '% · ' +
      (resUnlock(o, 'true') ? '生前样貌已恢复' : st ? '下一阶段：' + st.name + '（' + cost + ' 片）' : '') +
      ' · 重复 ' + (o.dupes || 0) + '</div>' +
      '</div>' +
      '<div class="res-act">' +
      (st ? '<button class="btn sm" data-repair="' + key + '">修复</button>' : '<span class="muted">已完整</span>') +
      '<button class="btn sm gold" data-fuse="' + key + '"' + ((o.dupes || 0) > 0 && star < 5 ? '' : ' disabled') + '>融合</button>' +
      '<button class="btn sm" data-assist="' + key + '"' + (resUnlock(o, 'assist') ? '' : ' disabled') + '>协战</button>' +
      '</div></div>';
  }
  function containRoomHtml() {
    var keys = Object.keys(S.contain.owned);
    var bonus = resonanceBonus();
    var prod = resProducePending();
    var activeKey = S.contain.active || keys[0] || '';
    var o = S.contain.owned[activeKey], sp = resSpecies(activeKey);
    var factor = o ? (o.pct || 0) / 100 * (1 + .15 * ((o.star || 1) - 1)) : 0;
    var activeCard = '';
    if (o && sp) {
      activeCard = '<div class="card hl"><h4>' + esc(sp.name) + ' <span>' + resRarity(sp.rarity).name + ' · 主控协战位</span></h4>' +
        '<p>' + esc(sp.lore) + '</p>' +
        '<div class="kv"><span>被动 · ' + esc(sp.passive.name) + '</span><b>' + (sp.passive.atk ? '攻击 +' + (sp.passive.atk * factor * 100).toFixed(1) + '% ' : '') + (sp.passive.hp ? '锚体 +' + (sp.passive.hp * factor * 100).toFixed(1) + '%' : '') + '</b></div>' +
        '<div class="kv"><span>深潜协战 · ' + esc(sp.assist.name) + '</span><b>' + (resUnlock(o, 'assist') ? '已解锁 · 伤害系数 ' + sp.assist.dmg : '需修复至 90%') + '</b></div>' +
        '<div class="kv"><span>寄养产物</span><b>' + esc(C.ranch.products[sp.produce.mat].name) + ' ×' + sp.produce.amount + ' / ' + Math.round(sp.produce.every / 60000) + ' 分</b></div>' +
        '<div class="kv"><span>记忆修复</span><b>' + (o.pct || 0) + ' / 100' + (o.star > 1 ? ' · ' + o.star + ' 星' : '') + '</b></div>' +
        '<div class="bar gold"><i style="width:' + (o.pct || 0) + '%"></i></div></div>';
    }
    var list = keys.length ? keys.map(function (k) { return resRowHtml(k, S.contain.owned[k], resSpecies(k)); }).join('')
      : '<p class="muted">还没有收容任何残响体。去大世界的紫色裂隙抛锚定网，或在回声带处理回声事件。</p>';
    return '<div class="card"><h4>收容室 <span>锚定网 ' + (S.contain.nets || 0) + ' 张</span></h4>' +
      '<div class="kv"><span>全队残响加成</span><b>攻击 +' + (bonus.atk * 100).toFixed(1) + '% · 锚体 +' + (bonus.hp * 100).toFixed(1) + '%</b></div>' +
      '<div class="kv"><span>三星碎片（记忆残片）</span><b>† ' + fmt(S.res.dust) + '</b></div>' +
      '<div class="row" style="margin-top:8px"><button class="btn sm" id="buy-net">购买锚定网 ◆' + C.resonance.shopNet.coin + '</button>' +
      '<button class="btn sm gold" id="collect-prod">自动采集结算（' + prod.rate + ' 只在线）</button></div>' +
      '<p class="muted">三星角色溢出会在置换时转成「三星碎片」，用来修补残响体的记忆。修复 60% 解锁自动采集，90% 解锁深潜协战。</p></div>' +
      activeCard +
      '<div class="card"><h4>收容名录 <span>' + keys.length + ' / ' + C.resonance.species.length + ' 种</span></h4>' + list + '</div>';
  }
  function containCodexHtml() {
    var keys = Object.keys(S.contain.owned);
    var count = keys.length;
    var milestones = [3, 6, 9, 12];
    var grid = C.resonance.species.map(function (sp) {
      var o = S.contain.owned[sp.key], rar = resRarity(sp.rarity);
      return '<div class="codex-item' + (o ? ' owned' : '') + '" style="border-color:' + (o ? rar.color : 'var(--line)') + '">' +
        '<div class="row"><b style="color:' + (o ? rar.color : '#7b879c') + '">' + (o ? esc(sp.name) : '？？？') + '</b>' +
        '<span class="muted" style="font-size:10px">' + rar.name + '</span></div>' +
        '<div class="muted" style="font-size:10.5px;line-height:1.5;margin-top:4px">' + (o ? esc(sp.lore) : '尚未收容 · 在' + esc(getZone(sp.zone).name) + '一带出没') + '</div>' +
        '</div>';
    }).join('');
    return '<div class="card hl"><h4>收容名录 <span>' + count + ' / ' + C.resonance.species.length + '</span></h4>' +
      '<div class="bar"><i style="width:' + (count / C.resonance.species.length * 100) + '%"></i></div>' +
      '<div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">' + milestones.map(function (n) {
        return '<span class="tag' + (count >= n ? ' s5' : '') + '">' + n + ' 种 · ' + (n === 3 ? '碎片×10' : n === 6 ? '结晶 600' : n === 9 ? '黑市票×3' : '结晶 1500 / 碎片×10') + '</span>';
      }).join('') + '</div>' +
      '<p class="muted">集齐同一种残响体的重复个体不会消失，会变成「重复」，可在收容室融合升星。</p></div>' +
      '<div class="codex-grid">' + grid + '</div>';
  }
  function containRanchHtml() {
    var keys = Object.keys(S.contain.owned);
    var cages = C.ranch.cages.map(function (c) {
      var info = cageInfo(c.id);
      var body;
      if (info) {
        var pd = C.ranch.products[info.sp.produce.mat];
        body = '<div class="row"><b style="color:' + info.sp.color + '">' + esc(info.sp.name) + '</b><span class="muted">' + c.id.toUpperCase() + ' · ' + pd.icon + ' ' + pd.name + '</span></div>' +
          '<div class="kv"><span>已产出</span><b>' + info.stored + ' / ' + C.ranch.maxStore + '</b></div>' +
          '<div class="muted" style="font-size:10.5px">下次产出 ' + (info.stored >= C.ranch.maxStore ? '已满，先收取' : fmtWait(info.left)) + '</div>' +
          '<div class="row" style="margin-top:6px;gap:6px"><button class="btn sm gold" data-cage-collect="' + c.id + '"' + (info.stored ? '' : ' disabled') + '>收取</button>' +
          '<button class="btn sm" data-cage-remove="' + c.id + '">收回</button></div>';
      } else {
        var pool = keys.filter(function (k) {
          var o = S.contain.owned[k];
          var used = Object.keys(S.ranch.cages).some(function (cid) { return S.ranch.cages[cid].key === k; });
          return !used && resUnlock(o, 'collect');
        });
        body = '<div class="row"><b>空寄养笼</b><span class="muted">' + c.id.toUpperCase() + '</span></div>' +
          (pool.length
            ? '<select class="mini-select" id="assign-' + c.id + '">' + pool.map(function (k) {
                return '<option value="' + k + '">' + esc(resSpecies(k).name) + '</option>';
              }).join('') + '</select>' +
              '<button class="btn sm" data-cage-assign="' + c.id + '">寄养</button>'
            : '<p class="muted" style="font-size:10.5px">需要先把一只残响体修复到 60%（解锁自动采集）。</p>');
      }
      return '<div class="cage-box">' + body + '</div>';
    }).join('');
    var matRows = Object.keys(C.ranch.products).map(function (k) {
      var p = C.ranch.products[k];
      return '<div class="kv"><span>' + p.icon + ' ' + esc(p.name) + '</span><b>' + (S.ranch.mats[k] || 0) + '</b></div>';
    }).join('');
    var exRows = C.ranch.exchange.map(function (e) {
      var p = C.ranch.products[e.mat], m = C.training.materials[e.to];
      return '<div class="row" style="margin:6px 0"><span class="muted">' + p.icon + ' ' + p.name + '×' + e.qty + ' → ' + m.icon + ' ' + m.name + '×' + e.amount + '</span>' +
        '<button class="btn sm" data-ranch-ex="' + e.mat + '"' + ((S.ranch.mats[e.mat] || 0) >= e.qty ? '' : ' disabled') + '>兑换</button></div>';
    }).join('');
    var recipes = C.ranch.recipes.map(function (r) {
      return '<div class="kv"><span>' + esc(r.name) + '</span><b>◆ ' + fmt(r.value) + '</b></div>' +
        '<div class="muted" style="font-size:10.5px;margin:-2px 0 6px">' + esc(r.desc) + '</div>';
    }).join('');
    return '<div class="card hl"><h4>晶化牧场 <span>寄养已修复的残响体</span></h4>' +
      '<p class="muted">寄养笼按时间产出记忆毛 / 骨盐 / 温热蛋，可兑换培养材料，也能在拾遗工房加工成高价成品。产物最多堆 3 份，离线也会累积。</p>' +
      '<div class="cage-grid">' + cages + '</div></div>' +
      '<div class="card"><h4>牧场材料 <span>工房高级配方</span></h4>' + matRows + '<div style="height:6px"></div>' + exRows + '</div>' +
      '<div class="card gold"><h4>工房·牧场配方 <span>在拾遗工房加工</span></h4>' + recipes +
      '<p class="muted">记忆缝线与骨盐补剂已加入拾遗工房的加工列表，出售价高于普通成品。</p></div>';
  }
  function renderContain() {
    var tabs = [['room', '收容室'], ['codex', '收容名录'], ['ranch', '晶化牧场']];
    var body = containTab === 'codex' ? containCodexHtml() : containTab === 'ranch' ? containRanchHtml() : containRoomHtml();
    $('#panel').innerHTML = '<div class="sec-title">残响收容</div><div class="sec-sub">CONTAINMENT / 把碎片从轮回里暂时保住</div>' +
      '<div class="detail-tabs" style="margin-bottom:12px">' + tabs.map(function (t) {
        return '<span class="detail-tab' + (containTab === t[0] ? ' sel' : '') + '" data-ctab="' + t[0] + '">' + t[1] + '</span>';
      }).join('') + '</div>' + body;
    $$('[data-ctab]').forEach(function (el) { el.onclick = function () { containTab = el.dataset.ctab; renderPanel(); }; });
    var bn = $('#buy-net'); if (bn) bn.onclick = buyNet;
    var cp = $('#collect-prod'); if (cp) cp.onclick = collectResProduce;
    $$('[data-repair]').forEach(function (b) { b.onclick = function () { repairEntity(b.dataset.repair); }; });
    $$('[data-fuse]').forEach(function (b) { b.onclick = function () { fuseEntity(b.dataset.fuse); }; });
    $$('[data-assist]').forEach(function (b) { b.onclick = function () { setAssist(b.dataset.assist); }; });
    $$('[data-cage-collect]').forEach(function (b) { b.onclick = function () { collectCage(b.dataset.cageCollect); }; });
    $$('[data-cage-remove]').forEach(function (b) { b.onclick = function () { removeCage(b.dataset.cageRemove); }; });
    $$('[data-cage-assign]').forEach(function (b) {
      b.onclick = function () {
        var sel = $('#assign-' + b.dataset.cageAssign);
        if (sel) assignCage(b.dataset.cageAssign, sel.value);
      };
    });
    $$('[data-ranch-ex]').forEach(function (b) { b.onclick = function () { exchangeRanch(b.dataset.ranchEx); }; });
  }

  // ---------- 档案页面 ----------
  function renderArchive() {
    checkArchive(true);
    var total = C.archive.entries.length;
    var done = 0;
    C.archive.entries.forEach(function (e) { if (S.archive.done[e.id]) done++; });
    var body = C.archive.categories.map(function (cat) {
      var list = C.archive.entries.filter(function (e) { return e.cat === cat.key; });
      var dn = list.filter(function (e) { return S.archive.done[e.id]; }).length;
      var set = C.archive.sets[cat.key];
      return '<div class="card' + (S.archive.sets[cat.key] ? ' gold' : '') + '"><h4>' + esc(cat.name) + '档案 <span>' + dn + ' / ' + list.length + '</span></h4>' +
        '<div class="bar"><i style="width:' + (list.length ? dn / list.length * 100 : 0) + '%;background:' + cat.color + '"></i></div>' +
        list.map(function (e) {
          var got = !!S.archive.done[e.id];
          var cur = Math.min(archiveValue(e.type), e.target);
          return '<div class="arch-item' + (got ? ' done' : '') + '">' +
            '<div class="row"><b>' + (got ? '✓ ' : '') + esc(e.name) + '</b><span class="muted">' + cur + ' / ' + e.target + '</span></div>' +
            '<div class="muted" style="font-size:10.5px">' + esc(e.desc) + ' · 奖励 ' + rewardText(e.reward) + '</div></div>';
        }).join('') +
        '<div class="kv"><span>' + esc(set.name) + '</span><b class="' + (S.archive.sets[cat.key] ? 'gold' : 'muted') + '">' +
        (S.archive.sets[cat.key] ? '已集齐 · ' + rewardText(set.reward) : '集齐本类发 ' + rewardText(set.reward)) + '</b></div></div>';
    }).join('');
    $('#panel').innerHTML = '<div class="sec-title">锚定局档案</div><div class="sec-sub">ARCHIVE / 你是记录员，记录一切</div>' +
      '<div class="card hl"><h4>档案进度 <span>' + done + ' / ' + total + '</span></h4>' +
      '<div class="bar gold"><i style="width:' + (done / total * 100) + '%"></i></div>' +
      '<p class="muted">每个行为都会对应一个档案编号。达成后自动发放奖励；同一类的档案全部集齐，额外发放套装奖励。</p></div>' +
      body;
  }

  function renderLog() {
    $('#panel').innerHTML = '<div class="sec-title">记录 · 遗忘墙</div><div class="sec-sub">LOG / 每抽一个角色，墙上多一个名字</div>' +
      '<div class="card">' + (S.logs.length ? S.logs.map(function (l) {
        return '<div class="log-line"><time>' + l.t + '</time><span class="' + l.cls + '">' + esc(l.text) + '</span></div>';
      }).join('') : '<p class="muted">暂无记录</p>') + '</div>';
  }

  // ============================================================
  // Three.js 世界
  // ============================================================
  var renderer, scene, camera, world, clock, raycaster, ndc;
  var playerSprite, playerShadow, playerRing, npcSprite, nodeMeshes = [], npcMeshes = [], activeNodes = [], enemies = [], effects = [], afterImages = [];
  var farmMeshes = [], fishMeshes = [], homeMeshes = [], homeGround = null, homeGridMesh = null;
  var buildMode = false, buildSel = '', buildRot = 0;
  var homeGhost = null, homeGhostTile = null, homeGhostCell = null, homeBlockGhost = null, homeBlockGhostCell = null, homeGhostTargetY = 0;
  var colliders = [], companions = [], playerLabel = null;
  var playerPos = new THREE.Vector3(0, 0, 2);
  var facing = new THREE.Vector3(0, 0, -1);
  var dodgeVec = new THREE.Vector3(0, 0, -1);
  var keyState = {}, attackCd = 0, dodgeCd = 0, dodgeT = 0, hitStop = 0, slowmo = 0, shake = 0, skillCd = 0, burstCd = 0;
  // 触屏摇杆意图层：与键盘并行写入 inputVector（f=前后屏幕向, r=左右屏幕向，范围 -1..1）
  var touchMove = { f: 0, r: 0 };
  // 闪避距离按网格计算：家园一格 1.5 单位，闪避固定 2 格，且不受帧率/慢动作影响
  var DODGE_CELL = 1.5, DODGE_DIST = DODGE_CELL * 2, DODGE_TIME = .18, dodgeLeft = 0;
  var floatNodes = [], killQueue = [], killing = false;
  // 键位查询：所有移动/操作都走 keymap，设置页改键后立即生效
  function held(name) {
    var m = S.keymap || DEFAULT_KEYMAP, code = m[name];
    return !!(code && keyState[code]);
  }
  function actionOfCode(code) {
    var m = S.keymap || DEFAULT_KEYMAP;
    for (var i = 0; i < KEY_ACTIONS.length; i++) if (m[KEY_ACTIONS[i][0]] === code) return KEY_ACTIONS[i][0];
    return '';
  }
  function isTypingTarget(e) {
    var t = e && e.target;
    return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
  }
  var camBase = new THREE.Vector3(0, 26, 26);
  var camYaw = 0, camPitch = Math.PI / 4, camFocusY = 0, camDrag = false, pointerDown = null, camHoldTimer = null, altHeld = false;
  // 视角俯仰范围：0.06 ≈ 接近水平（可仰视高处方块），1.42 ≈ 近乎俯视
  var PITCH_MIN = .06, PITCH_MAX = 1.42;
  var VIEW = 26, VIEW_MIN = 12, VIEW_MAX = 42;
  // 普通区块 ±34；家园与 171×171 地表一致，角色可走到边缘内侧半格。
  var WORLD_HALF = 34, FARM_HALF = 84.5;
  function worldBound() {
    if (S.zone === 'cage' && mode === 'world') return { hx: 7.0, zMin: -9999, zMax: 9999 };
    if (S.zone === 'farm' && interior.active) {
      var rr = C.home.room, hw = rr.w * C.home.cell / 2 - .6, hh = rr.h * C.home.cell / 2 - .6;
      return { hx: hw, zMin: -hh, zMax: hh };
    }
    return { hx: S.zone === 'farm' ? FARM_HALF : WORLD_HALF, zMin: S.zone === 'farm' ? -FARM_HALF : -WORLD_HALF, zMax: S.zone === 'farm' ? FARM_HALF : WORLD_HALF };
  }
  var mode = 'world', prevZone = 'surface';

  // ---------- 标题画面 / 致谢 ----------
  var titleOpen = false;
  var titleSettingsOpen = false;
  var CREDITS_TEXT = [
    '【残响：锚点 · 记忆拓印鸣谢】',
    '',
    '此段残响，由孤身一人于溺域中拓印而成。',
    '',
    '无专业美术，无程序团队，唯借 AI 之器，将脑海黑深残二游世界观铸为可触之浏览器游戏。',
    '',
    '—— 视觉残响生成：豆包',
    '',
    '—— 玩法锚定 / 大纲构架：元宝',
    '',
    '—— 代码与建模织造：workbuddy + Trae',
    '',
    '—— 应用封装：Trae',
    '',
    '—— 音律回响：暂缺（留白待续）',
    '',
    '感谢诸 AI 开发者，助此个人二游残响得以锚定。',
    '',
    '本作免费开放，非商业项目，无付费之锁。',
    '',
    '其中缝合诸多玩法残片：抓宠、家园种植构造……皆为此段记忆之拼图。',
    '',
    '“记忆终会散，残响暂存于此。”'
  ].join('\n');

  function showTitle() {
    if (titleOpen) return;
    titleOpen = true;
    keyState = {};
    var el = $('#title-screen'); if (el) el.classList.remove('hidden');
  }
  function hideTitle() {
    titleOpen = false;
    var el = $('#title-screen'); if (el) el.classList.add('hidden');
    var cs = $('#credits-screen'); if (cs) cs.classList.add('hidden');
    var ts = $('#title-settings'); if (ts) ts.classList.add('hidden');
    titleSettingsOpen = false;
    settingsRoot = $('#panel');
  }
  function openTitleSettings() {
    titleSettingsOpen = true;
    var box = $('#title-settings'); if (box) box.classList.remove('hidden');
    renderSettings($('#title-settings-body'));
  }
  function closeTitleSettings() {
    titleSettingsOpen = false;
    var box = $('#title-settings'); if (box) box.classList.add('hidden');
    settingsRoot = $('#panel');
  }
  function playCredits() {
    var box = $('#credits-screen'); if (!box) return;
    box.classList.remove('hidden');
    var sc = $('#credits-scroll'); if (!sc) return;
    sc.textContent = CREDITS_TEXT;
    sc.style.animation = 'none';
    void sc.offsetHeight;
    sc.style.animation = 'creditsUp 42s linear forwards';
  }
  function stopCredits() {
    var box = $('#credits-screen'); if (box) box.classList.add('hidden');
    var sc = $('#credits-scroll'); if (sc) sc.style.animation = 'none';
  }
  function exitAnchoring() {
    hideTitle();
    titleOpen = true;
    document.body.innerHTML = '<div style="position:fixed;inset:0;background:#05060a;color:#8f9bb0;display:flex;align-items:center;justify-content:center;letter-spacing:.3em;font-size:14px">残响已暂停 · 可关闭此页</div>';
    setTimeout(function () { try { window.close(); } catch (e) {} }, 400);
  }
  function wireTitle() {
    var btns = document.querySelectorAll('[data-title]');
    for (var i = 0; i < btns.length; i++) {
      (function (b) {
        b.addEventListener('click', function () {
          var act = b.getAttribute('data-title');
          if (act === 'start') { hideTitle(); toast('已接入残响', 'gold'); }
          else if (act === 'credits') playCredits();
          else if (act === 'settings') { openTitleSettings(); }
          else if (act === 'exit') exitAnchoring();
        });
      })(btns[i]);
    }
    var skip = $('#credits-skip'); if (skip) skip.addEventListener('click', stopCredits);
    var tsc = $('#title-settings-close'); if (tsc) tsc.addEventListener('click', closeTitleSettings);
  }
  var rogueWave = 0, rogueCleared = false, rogueWavePending = false;
  var run = null; // 深潜局内状态：仅本局有效，不写入存档
  var rogueEntry = null; // 进本时的锚体快照：出本后回退到这个值
  function rogueStat(k) { return run && run.stat[k] ? run.stat[k] : 0; }
  function rogueCardById(id) { return C.rogue.cards.filter(function (c) { return c.id === id; })[0]; }
  function rogueCardsByRarity(r) { return C.rogue.cards.filter(function (c) { return c.rarity === r; }); }
  function rollRarity(pity) {
    var rs = C.rogue.rarity, keys = Object.keys(rs), total = 0, i;
    for (i = 0; i < keys.length; i++) total += rs[keys[i]].weight;
    var x = Math.random() * total;
    for (i = 0; i < keys.length; i++) { x -= rs[keys[i]].weight; if (x <= 0) return keys[i]; }
    return 'common';
  }
  // 抽 3 张牌：保底至少 1 张稀有/史诗；至少 1 张匹配当前主 C 定位
  function rollCards() {
    var pool = C.rogue.cards.slice(), out = [], i, r, pick;
    var mainRole = byId(S.team[S.active]).role || '';
    var wantClass = /主C|爆发|输出|暴击/.test(mainRole) ? 'echo' : /防御|生存|护/.test(mainRole) ? 'anchor' : /溃蚀|暗/.test(mainRole) ? 'memory' : 'echo';
    var forcedRare = run.dry >= 3;
    for (i = 0; i < 3; i++) {
      r = (i === 0 && forcedRare) ? (Math.random() < .5 ? 'rare' : 'epic') : rollRarity();
      var avail = pool.filter(function (c) { return c.rarity === r; });
      if (!avail.length) avail = pool.slice();
      pick = avail[Math.floor(Math.random() * avail.length)];
      out.push(pick);
      pool = pool.filter(function (c) { return c.id !== pick.id; });
    }
    if (!out.some(function (c) { return c.cls === wantClass; })) {
      var cands = pool.filter(function (c) { return c.cls === wantClass; });
      if (cands.length) out[2] = cands[Math.floor(Math.random() * cands.length)];
    }
    run.dry = out.some(function (c) { return c.rarity !== 'common'; }) ? 0 : run.dry + 1;
    return out;
  }
  function applyCard(card) {
    run.cards.push(card.id);
    if (run.cards.length > (S.stats.cardsMax || 0)) S.stats.cardsMax = run.cards.length;
    checkArchive(true);
    Object.keys(card.fx || {}).forEach(function (k) { run.stat[k] = (run.stat[k] || 0) + card.fx[k]; });
    if (card.cls === 'silent') run.silentCount++;
    else if (card.cls === 'echo') run.echoCount++;
    else if (card.cls === 'memory') run.memoryCount++;
    if (card.cls === 'memory' && run.memoryCount % 3 === 0) { run.stat.final = (run.stat.final || 0) + .05; }
    if (card.cls === 'echo') { run.stat.final = (run.stat.final || 0) + Math.min(.03, .03); }
    if (run.bless) Object.keys(card.fx || {}).forEach(function (k) { run.stat[k] += card.fx[k] * .08; });
    syncHp(false);
    renderTeamHud();
  }
  function rogueMult(k, base) { return base * (1 + rogueStat(k)); }
  function rogueHealPct(pct) {
    var h = Math.round(teamMaxHp() * pct);
    S.hp = Math.min(teamMaxHp(), S.hp + h);
    floatText('+' + h, playerSprite.position.clone().add(new THREE.Vector3(0, 1.8, 0)), 'heal');
    renderTeamHud();
  }
  function rogueEnd(success) {
    if (!run || run.ended) return;
    run.ended = true;
    var reached = run.wave;
    var rw = { crystal: 0, echo: 0, polish: 0, ascMat: 0, blue: 0 };
    if (success) {
      for (var i = 0; i < reached; i++) {
        var r = C.rogue.rewards[i];
        if (!r) continue;
        Object.keys(rw).forEach(function (k) { rw[k] += r[k] || 0; });
      }
      if (rw.crystal) S.res.crystal += rw.crystal;
      if (rw.echo) S.res.echo += rw.echo;
      if (rw.polish) S.res.polish += rw.polish;
      if (rw.ascMat) S.res.ascMat = (S.res.ascMat || 0) + rw.ascMat;
      if (rw.blue) S.res.talentMat = (S.res.talentMat || 0) + rw.blue;
      S.stats.rogueRuns = (S.stats.rogueRuns || 0) + 1;
      S.rogueWins++;
      questProgress('rogue', 1);
      log(S, '深潜通关第 ' + reached + ' 层：✧' + rw.crystal + ' ◈' + rw.echo, 'g');
    } else {
      log(S, '深潜于第 ' + reached + ' 层中断 · 无奖励', 'r');
    }
    save(true, true); renderRes(); renderTeamHud(); renderPanel();
    showRogueResult(success, reached, rw);
  }
  function showRogueResult(success, reached, rw) {
    var layer = $('#reveal-layer');
    var lines = Object.keys(rw).filter(function (k) { return rw[k]; }).map(function (k) {
      var names = { crystal:'残响结晶', echo:'余音', polish:'洗练剂', ascMat:'锚固结晶', blue:'记忆残响' };
      return '<div class="kv"><span>' + names[k] + '</span><b>+' + rw[k] + '</b></div>';
    }).join('');
    layer.innerHTML = '<div class="reveal-wrap" style="max-width:520px">' +
      '<div class="reveal-title">' + (success ? '深 潜 完 成' : '深 潜 中 断') + '</div>' +
      '<div class="reveal-sub">抵达第 ' + reached + ' 层 · ' + (success ? '锚点重新闭合' : '本局卡牌与碎屑已清空') + '</div>' +
      '<div class="card ' + (success ? 'gold' : 'warn') + '" style="text-align:left;margin:0 0 18px">' +
      '<div class="kv"><span>本局卡牌</span><b>' + (run ? run.cards.length : 0) + ' 张</b></div>' +
      (success ? lines : '<p class="muted">深潜失败不带回任何奖励，深潜许可已消耗。</p>') + '</div>' +
      '<button class="btn primary" id="rogue-result-return">返回大世界</button></div>';
    layer.classList.remove('hidden');
    $('#rogue-result-return').onclick = function () {
      layer.classList.add('hidden'); layer.innerHTML = '';
      run = null; rogueCleared = false; rogueWave = 0;
      exitRogue();
    };
  }
  var dungeonId = null, dungeonDone = false, dungeonPending = false;
  var interactHint = null, debugTick = 0, simTime = 0, fishAlertTick = -1;

  // ============================================================
  // 天空球 / 昼夜 / 地图氛围 / 皮肤主题特效
  // 只挂在 scene 上，不随 buildZone 的 world 清空而重建
  // ============================================================
  var skyDome = null, skyMat = null, fxClock = 0, nightMix = 0, lastDayCheck = 0;
  var moodPoints = null, moodData = [], skinPoints = null, skinData = [], skinRing = null;
  // 每套衣装的地图粒子：春分绿、夏日祭烟花、蚀月黑、新年红、圣诞冰晶
  var SKIN_FX = {
    spring:    { mode: 'rise',     color: '#7ce0a0', ring: '#4fd1a0', size: .20 },
    summer:    { mode: 'firework', color: '#d8c8ff', ring: '#ffd27a', size: .26 },
    eclipse:   { mode: 'dark',     color: '#2a2230', ring: '#5a3a6a', size: .22 },
    newyear:   { mode: 'rise',     color: '#e61a24', ring: '#ff3a3a', size: .26, solid: true },
    christmas: { mode: 'snow',     color: '#bfe8ff', ring: '#9fd8ef', size: .20 }
  };
  var skinFxMode = 'rise';
  var ambLight = null, sunLight = null, rimLight = null;
  var FX_MAX = 500;

  var nightDebug = null;
  function currentNight() {
    if (nightDebug != null) return nightDebug;
    var d = new Date(netNow());
    var h = d.getHours() + d.getMinutes() / 60;
    if (h < 5 || h >= 20) return 1;
    if (h < 7) return (7 - h) / 2;
    if (h >= 17) return (h - 17) / 3;
    return 0;
  }
  function initSkyDome() {
    if (skyDome || !scene) return;
    skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x121a25) },
        uHorizon: { value: new THREE.Color(0x27313d) },
        uBottom: { value: new THREE.Color(0x0a0c12) },
        uTime: { value: 0 }, uNight: { value: 0 }, uStar: { value: .6 }, uTheme: { value: 0 }
      },
      vertexShader: [
        'varying vec3 vDir;',
        'void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uBottom;',
        'uniform float uTime; uniform float uNight; uniform float uStar; uniform float uTheme;',
        'varying vec3 vDir;',
        'float h21(vec3 p){ p=fract(p*0.3183099+vec3(.1,.2,.3)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }',
        'void main(){',
        '  float y = vDir.y;',
        '  vec3 c = mix(uBottom, uHorizon, smoothstep(-0.30, 0.05, y));',
        '  c = mix(c, uTop, smoothstep(0.02, 0.72, y));',
        // 星点：只在夜空出现，闪烁由 uTime 驱动
        '  float st = step(0.9965, h21(floor(vDir*170.0)));',
        '  c += vec3(st * uStar * uNight * (0.55 + 0.45*sin(uTime*1.8 + vDir.x*30.0)));',
        // 主题流光：皮肤主题 >0 时给天顶染一层脉动色（仍保持暗调）
        '  if (uTheme > 0.5) {',
        '    float pulse = 0.5 + 0.5*sin(uTime*0.6 + y*7.0);',
        '    c += uTop * 0.10 * pulse * smoothstep(0.0, 0.8, y);',
        '  }',
        '  gl_FragColor = vec4(c, 1.0);',
        '}'
      ].join('\n')
    });
    skyDome = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 12), skyMat);
    skyDome.renderOrder = -100;
    skyDome.frustumCulled = false;
    scene.add(skyDome);
  }
  function makePoints(n, size) {
    var geo = new THREE.BufferGeometry();
    var pos = new Float32Array(n * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({ size: size, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending });
    var pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    return pts;
  }
  function initFxLayers() {
    if (moodPoints || !scene) return;
    moodPoints = makePoints(140, .13);
    for (var i = 0; i < 140; i++) {
      moodData.push({ x: (Math.random() - .5) * 46, y: Math.random() * 11, z: (Math.random() - .5) * 46,
        sp: .3 + Math.random() * .9, ph: Math.random() * 6.28 });
    }
    skinPoints = makePoints(30, .22);
    for (var j = 0; j < 30; j++) {
      skinData.push({ x: (Math.random() - .5) * 3, y: Math.random() * 3.2, z: (Math.random() - .5) * 2.4,
        sp: .35 + Math.random() * .7, ph: Math.random() * 6.28 });
    }
    skinRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.35, 40),
      new THREE.MeshBasicMaterial({ color: 0x4fd1c5, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false })
    );
    skinRing.rotation.x = -Math.PI / 2;
    skinRing.visible = false;
    scene.add(skinRing);
    syncSkinTheme();
  }
  function syncSkyTheme() {
    if (!skyMat) return;
    var m = C.zoneMood[S.zone] || C.zoneMood.surface;
    var sk = S.skin && S.skin.equipped ? skinById(S.skin.equipped) : null;
    nightMix = currentNight();
    var dim = 1 - nightMix * .55;
    function tint(hex, f) {
      var c = new THREE.Color(hex);
      c.r *= f; c.g *= f; c.b *= f;
      return c;
    }
    skyMat.uniforms.uTop.value.copy(tint(m.top, dim));
    skyMat.uniforms.uHorizon.value.copy(tint(m.horizon, dim));
    skyMat.uniforms.uBottom.value.copy(tint(m.bottom, 1 - nightMix * .25));
    skyMat.uniforms.uNight.value = nightMix;
    skyMat.uniforms.uStar.value = .35 + nightMix * .65;
    skyMat.uniforms.uTheme.value = sk ? sk.theme : 0;
    if (scene.fog) scene.fog.color.copy(tint(m.horizon, .72 + nightMix * .16));
    if (scene.background && scene.background.set) scene.background.set(tint(m.bottom, 1 - nightMix * .2));
    // 昼夜也作用于场景光照：夜里压暗主光、保留冷色轮廓光
    if (ambLight) ambLight.intensity = .55 - nightMix * .26;
    if (sunLight) { sunLight.intensity = .75 - nightMix * .52; sunLight.color.setHex(nightMix > .55 ? 0x8fa8d8 : 0xcfe5ff); }
    if (rimLight) rimLight.intensity = .35 + nightMix * .18;
    // 记忆囚笼：压到几乎无光，只留走廊吊灯
    if (S.zone === 'cage') {
      if (ambLight) ambLight.intensity = .16;
      if (sunLight) sunLight.intensity = .07;
      if (rimLight) rimLight.intensity = .42;
      if (scene.fog) scene.fog.density = .075;
    } else if (scene.fog) scene.fog.density = .016;
    if (moodPoints) {
      var col = new THREE.Color(m.particle);
      if (sk) col.lerp(new THREE.Color(sk.accent), .35);
      moodPoints.material.color.copy(col);
      moodPoints.material.opacity = .45 + nightMix * .4;
      moodPoints.material.size = .10 + (m.density / 140) * .08;
    }
  }
  function syncSkinTheme() {
    if (!skinPoints || !skinRing) return;
    var sk = S.skin && S.skin.equipped ? skinById(S.skin.equipped) : null;
    skinPoints.visible = !!sk;
    skinRing.visible = !!sk;
    if (sk) {
      var fx = SKIN_FX[sk.id] || { mode: 'rise', color: sk.color, ring: sk.accent, size: .22 };
      skinFxMode = fx.mode;
      skinPoints.material.color.copy(new THREE.Color(fx.color));
      skinPoints.material.size = fx.size || .22;
      // 黑色/纯红粒子必须用普通混合，加法混合会把颜色冲淡成白色
      var solid = fx.mode === 'dark' || fx.solid;
      skinPoints.material.blending = solid ? THREE.NormalBlending : THREE.AdditiveBlending;
      skinPoints.material.opacity = solid ? .9 : .8;
      skinPoints.material.needsUpdate = true;
      skinRing.material.color.copy(new THREE.Color(fx.ring || fx.color));
    }
    syncSkyTheme();
  }
  function updateFxLayers(dt) {
    fxClock += dt;
    if (!skyDome || !playerSprite) return;
    // 天空球跟随相机位置（不跟随旋转），昼夜每 30 秒按网络时间重算一次
    skyDome.position.copy(camera.position);
    skyMat.uniforms.uTime.value = fxClock;
    if (fxClock - lastDayCheck > 30) { lastDayCheck = fxClock; syncSkyTheme(); }
    var zone = (C.zoneMood[S.zone] || C.zoneMood.surface);
    if (moodPoints) {
      var arr = moodPoints.geometry.attributes.position.array;
      for (var i = 0; i < moodData.length; i++) {
        var d = moodData[i];
        if (zone.motion === 'rise') { d.y += d.sp * dt * 1.6; if (d.y > 11) d.y = 0; }
        else if (zone.motion === 'fall') { d.y -= d.sp * dt * 1.4; if (d.y < 0) d.y = 11; }
        else if (zone.motion === 'swim') { d.y += Math.sin(fxClock * d.sp + d.ph) * dt * 1.1; d.x += Math.cos(fxClock * .6 + d.ph) * dt * .5; }
        else { d.x += Math.sin(fxClock * .4 + d.ph) * dt * .35; d.y += Math.cos(fxClock * .5 + d.ph) * dt * .18; }
        if (d.x > 24) d.x -= 48; if (d.x < -24) d.x += 48;
        if (d.z > 24) d.z -= 48; if (d.z < -24) d.z += 48;
        arr[i * 3] = playerSprite.position.x + d.x;
        arr[i * 3 + 1] = d.y;
        arr[i * 3 + 2] = playerSprite.position.z + d.z;
      }
      moodPoints.geometry.attributes.position.needsUpdate = true;
    }
    if (skinPoints && skinPoints.visible) {
      var sa = skinPoints.geometry.attributes.position.array;
      var spx = playerSprite.position.x, spy = playerSprite.position.y - 1.2, spz = playerSprite.position.z;
      for (var j = 0; j < skinData.length; j++) {
        var p = skinData[j];
        if (skinFxMode === 'firework') {
          // 夏日祭：从脚边升起，到头顶后向四周炸开
          var cyc = (fxClock * .55 + p.ph) % 1;
          var ang = p.ph * 4.7;
          var rad = Math.sin(cyc * Math.PI) * (1.1 + p.sp * .6);
          sa[j * 3] = spx + Math.cos(ang) * rad;
          sa[j * 3 + 1] = spy + 1.4 + cyc * 1.9;
          sa[j * 3 + 2] = spz + Math.sin(ang) * rad;
        } else if (skinFxMode === 'dark') {
          // 蚀月祭：黑雾缓慢下坠、左右游移
          p.y -= p.sp * dt * .5;
          if (p.y < 0) p.y = 3.6;
          sa[j * 3] = spx + p.x + Math.sin(fxClock * .6 + p.ph) * .5;
          sa[j * 3 + 1] = spy + p.y;
          sa[j * 3 + 2] = spz + p.z + Math.cos(fxClock * .5 + p.ph) * .5;
        } else if (skinFxMode === 'snow') {
          // 圣诞：冰晶缓缓落下
          p.y -= p.sp * dt * .7;
          if (p.y < 0) p.y = 3.6;
          sa[j * 3] = spx + p.x + Math.sin(fxClock * .8 + p.ph) * .3;
          sa[j * 3 + 1] = spy + p.y;
          sa[j * 3 + 2] = spz + p.z + Math.cos(fxClock * .7 + p.ph) * .3;
        } else {
          // 春分 / 新年：暖色光点缓缓上升
          p.y += p.sp * dt * .8;
          if (p.y > 3.6) p.y = .1;
          sa[j * 3] = spx + p.x + Math.sin(fxClock * p.sp + p.ph) * .16;
          sa[j * 3 + 1] = spy + p.y;
          sa[j * 3 + 2] = spz + p.z + Math.cos(fxClock * p.sp + p.ph) * .14;
        }
      }
      skinPoints.geometry.attributes.position.needsUpdate = true;
      skinRing.position.set(playerSprite.position.x, .045, playerSprite.position.z);
      skinRing.material.opacity = .24 + Math.sin(fxClock * 2.2) * .1;
      skinRing.rotation.z += dt * .35;
    }
  }
  // 技能 / 普攻染色：按当前皮肤主题色生成一个简易爆发圈
  function skinBurst(pos, scale) {
    var sk = S.skin && S.skin.equipped ? skinById(S.skin.equipped) : null;
    if (!sk) return;
    var ring = new THREE.Mesh(new THREE.RingGeometry(.25, .55, 20),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(sk.color), transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, .12, pos.z);
    ring.scale.setScalar(scale || 1);
    pushEffect(ring, .45, function (f, dt) {
      f.mesh.scale.multiplyScalar(1 + dt * 3.2);
      f.mesh.material.opacity = Math.max(0, f.life / f.max) * .7;
    });
  }

  function initThree() {
    var canvas = $('#scene');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    scene = new THREE.Scene();
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
    camera.position.copy(camBase); camera.lookAt(0, 0, 0);
    ambLight = new THREE.AmbientLight(0xffffff, 0.55); scene.add(ambLight);
    sunLight = new THREE.DirectionalLight(0xcfe5ff, 0.75); sunLight.position.set(12, 24, 10); scene.add(sunLight);
    rimLight = new THREE.DirectionalLight(0x4fd1c5, 0.35); rimLight.position.set(-14, 8, -12); scene.add(rimLight);
    world = new THREE.Group(); scene.add(world);
    clock = new THREE.Clock(); raycaster = new THREE.Raycaster(); ndc = new THREE.Vector2();
    window.addEventListener('resize', onResize);
    onResize();
    // 鼠标滚轮：建造模式在任意位置都能切换方块；普通模式仍只在画布上缩放，
    // 鼠标停在 UI 面板上时由面板正常滚动（用 window 监听 + target 判定，避免被面板吞掉事件）
    window.addEventListener('wheel', function (e) {
      var step = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      if (buildMode) { e.preventDefault(); cycleBlockMat(step > 0 ? 1 : -1); return; } // 建造模式：滚轮只切换方块，不缩放
      if (e.target !== canvas) return; // 面板内保持原生滚动
      e.preventDefault();
      var next = clamp(VIEW * (step > 0 ? 1.12 : 1 / 1.12), VIEW_MIN, VIEW_MAX);
      if (Math.abs(next - VIEW) < .01) return;
      VIEW = next;
      onResize();
    }, { passive: false });
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    // 仓库拖拽：把家具从仓库面板直接拖到 3D 地图上
    canvas.addEventListener('dragover', function (e) {
      if (dragItemId == null || !buildMode) return;
      e.preventDefault();
      try { e.dataTransfer.dropEffect = 'copy'; } catch (err) { }
      ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
      ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      var hh = raycaster.intersectObject(homeGround, false);
      if (hh.length) updateHomeGhost(hh[0].point);
      else if (homeGhost) homeGhost.visible = false;
    });
    canvas.addEventListener('drop', function (e) {
      if (dragItemId == null) return;
      e.preventDefault();
      homeDropFromEvent(e);
    });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', function (e) {
      keyState[e.code] = false;
      if (e.key === 'Alt') { altHeld = false; if (camDrag) document.body.classList.add('camera-lock'); }
    });
    initSkyDome();
    initFxLayers();
    buildZone(S.zone);
    initTouchControls();
  }

  function onResize() {
    var a = window.innerWidth / window.innerHeight;
    camera.left = -VIEW * a / 2; camera.right = VIEW * a / 2;
    camera.top = VIEW / 2; camera.bottom = -VIEW / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (cineComposer) cineComposer.setSize(window.innerWidth, window.innerHeight);
  }

  function clearWorld() {
    while (world.children.length) {
      var o = world.children.pop();
      if (o.userData && typeof o.userData.dispose === 'function') { try { o.userData.dispose(); } catch (e) { } }
      if (o.geometry) o.geometry.dispose();
      if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    }
    nodeMeshes = []; npcMeshes = []; activeNodes = []; enemies = []; effects = []; afterImages = [];
    farmMeshes = []; fishMeshes = []; homeMeshes = []; homeGround = null;
    homeGhost = null; homeGhostTile = null; homeGhostCell = null; homeBlockGhost = null; homeBlockGhostCell = null; homeGridMesh = null;
    homeFxList = []; homeLights = [];
    cageGroup = null;
    colliders = []; companions = []; labels = []; rogueAlly = null;
    camFocusY = 0;
    stopCameraDrag();
  }

  function enemyTexture() {
    var cv = document.createElement('canvas'); cv.width = 128; cv.height = 192;
    var g = cv.getContext('2d');
    g.clearRect(0, 0, 128, 192);
    g.fillStyle = 'rgba(150,160,175,.85)';
    g.beginPath(); g.moveTo(26, 190); g.lineTo(44, 78); g.lineTo(84, 78); g.lineTo(104, 190); g.closePath(); g.fill();
    g.fillStyle = '#aab4c2';
    g.beginPath(); g.ellipse(64, 60, 27, 34, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2a2f3a';
    g.beginPath(); g.ellipse(54, 58, 5, 7, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(75, 58, 5, 7, 0, 0, Math.PI * 2); g.fill();
    return new THREE.CanvasTexture(cv);
  }

  function textureFromCanvas(cv) {
    var t = new THREE.CanvasTexture(cv);
    t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
    return t;
  }

  // 副本门：一圈发光的竖椭圆
  function portalTexture(colorHex) {
    var cv = document.createElement('canvas'); cv.width = 128; cv.height = 192;
    var g = cv.getContext('2d');
    var grd = g.createRadialGradient(64, 96, 4, 64, 96, 86);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(.22, colorHex);
    grd.addColorStop(.7, colorHex + '66');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.beginPath(); g.ellipse(64, 96, 46, 80, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = colorHex; g.lineWidth = 5;
    g.beginPath(); g.ellipse(64, 96, 44, 78, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(64, 96, 30, 58, 0, 0, Math.PI * 2); g.stroke();
    return new THREE.CanvasTexture(cv);
  }

  // 相机相对移动：W 永远朝屏幕上方，视角转到哪边，前后左右就跟着转
  function camMoveBasis() {
    var sy = Math.sin(camYaw), cy = Math.cos(camYaw);
    return { fx: -sy, fz: -cy, rx: cy, rz: -sy };
  }
  function inputVector() {
    var f = (held('forward') ? 1 : 0) - (held('back') ? 1 : 0) + (touchMove.f || 0);
    var r = (held('right') ? 1 : 0) - (held('left') ? 1 : 0) + (touchMove.r || 0);
    f = clamp(f, -1, 1); r = clamp(r, -1, 1);
    if (!f && !r) return null;
    var b = camMoveBasis();
    var x = b.fx * f + b.rx * r, z = b.fz * f + b.rz * r;
    var l = Math.hypot(x, z) || 1;
    return { x: x / l, z: z / l };
  }
  // 实体名牌：Sprite 始终朝向相机，因此永远平行于视角
  var labelCache = {}, labels = [];
  function labelTexture(text, color) {
    var key = text + '|' + color;
    if (labelCache[key]) return labelCache[key];
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    var g = cv.getContext('2d');
    g.fillStyle = 'rgba(8,10,16,.82)';
    g.strokeStyle = color || '#4fd1c5'; g.lineWidth = 2;
    g.beginPath(); g.roundRect ? g.roundRect(10, 8, 236, 48, 8) : g.rect(10, 8, 236, 48);
    g.fill(); g.stroke();
    g.fillStyle = '#f0f4fa'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold ' + (text.length > 8 ? 22 : 27) + 'px system-ui, sans-serif';
    g.fillText(text, 128, 33);
    labelCache[key] = textureFromCanvas(cv);
    return labelCache[key];
  }
  function addLabel(target, text, offset, color) {
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(text, color), transparent: true, depthWrite: false, depthTest: false }));
    sp.scale.set(3.0, .75, 1); sp.renderOrder = 20;
    world.add(sp);
    var rec = { sprite: sp, target: target, offset: offset, text: text, color: color };
    labels.push(rec);
    return rec;
  }
  function setLabelText(rec, text, color) {
    if (!rec) return;
    rec.text = text; rec.color = color;
    rec.sprite.material.map = labelTexture(text, color);
    rec.sprite.material.needsUpdate = true;
  }
  // 移除单个名牌：切人重建队友时必须清掉旧名牌，否则会残留在地图上
  function removeLabel(rec) {
    if (!rec) return;
    var i = labels.indexOf(rec);
    if (i >= 0) labels.splice(i, 1);
    if (world) world.remove(rec.sprite);
    if (rec.sprite.material) rec.sprite.material.dispose();
  }
  function updateLabels() {
    labels.forEach(function (l) {
      var t = l.target;
      if (!t) return;
      l.sprite.position.set(t.position.x, t.position.y + l.offset, t.position.z);
      l.sprite.visible = t.visible !== false;
    });
  }

  function makePortraitCanvas(char) {
    // 直接复用缓存的 canvas，避免 dataURL 异步加载导致首帧空白
    return portraitCanvas(char, 192, 288, true);
  }
  // 地图纸片人贴图：file:// 下 canvas 会被判定为“污染”，上传 WebGL 会变黑，
  // 所以本地打开时直接用图片本身做纹理，http(s) 下才走 canvas 合成。
  function portraitTexture(char) {
    if (location.protocol === 'file:') {
      var tex = new THREE.Texture();
      tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
      var img = new Image();
      img.onload = function () { tex.image = img; tex.needsUpdate = true; };
      img.src = artPathOf(char);
      return tex;
    }
    return textureFromCanvas(makePortraitCanvas(char));
  }

  function bindMapPortrait(sp, c, opacity) {
    if (!sp || !sp.material || !c) return;
    if (window.Char3D) Char3D.dispose(sp);
    if (sp.material.map) sp.material.map.dispose();
    sp.material.map = portraitTexture(c);
    sp.material.opacity = opacity == null ? 1 : opacity;
    sp.material.transparent = true;
    sp.material.depthWrite = false;
    sp.material.needsUpdate = true;
    sp.visible = true;
  }
  function refreshPlayerSprite() {
    if (!playerSprite) return;
    var c = byId(S.team[S.active]); if (!c) return;
    if (window.Char3D && window.Char3D.enabled) {
      Char3D.refresh(playerSprite, c);
      setLabelText(playerLabel, c.name, c.c1);
      return;
    }
    bindMapPortrait(playerSprite, c, 1);
    setLabelText(playerLabel, c.name, c.c1);
  }
  // 地图角色 2D / 3D 切换（界面立绘不受影响）
  var char3dMode = 1; // 0 = 2D 立绘 / 1 = 体素 3D / 2 = 洛奇风 3D
  function toggleChar3D() {
    if (!window.Char3D) return;
    char3dMode = (char3dMode + 1) % 3;
    var on = char3dMode > 0;
    Char3D.enabled = on;
    if (on) {
      if (Char3D.setStyle) Char3D.setStyle(char3dMode === 2 ? 'smooth' : 'voxel');
      var pc = byId(S.team[S.active]);
      if (playerSprite && pc) Char3D.attach(playerSprite, pc, { centerY: 1.5, height: 3 });
      companions.forEach(function (cp) { if (cp && cp.sprite) Char3D.attach(cp.sprite, cp.ch, { centerY: 1.4, height: 2.55 }); });
      npcMeshes.forEach(function (sp) { var cc = sp.userData && sp.userData.npcChar; if (cc) Char3D.attach(sp, cc, { centerY: sp.scale.y * .5, height: sp.scale.y }); });
      toast(char3dMode === 2 ? '洛奇风 3D（V 切回 2D 立绘）' : '体素 3D（V 切换洛奇风）', 'gold');
    } else {
      if (playerSprite) refreshPlayerSprite();
      companions.forEach(function (cp) { bindMapPortrait(cp.sprite, cp.ch, .92); });
      refreshNpcTextures();
      toast('已切回 2D 立绘（V 开启体素 3D）', 'gold');
    }
    if (currentTab === 'char' && typeof startBlockyPreview === 'function') {
      setTimeout(function () { if (currentTab === 'char') startBlockyPreview(byId(S.team[S.active])); }, 60);
    }
  }

  // 队友：全部在地图上显示，非主控角色跟随并自主辅助
  function disposeCompanions() {
    companions.forEach(function (cp) {
      if (window.Char3D) Char3D.dispose(cp.sprite);
      world.remove(cp.sprite); world.remove(cp.ring);
      removeLabel(cp.label);
      if (cp.sprite.material.map) cp.sprite.material.map.dispose();
      cp.sprite.material.dispose(); cp.ring.geometry.dispose(); cp.ring.material.dispose();
    });
    companions = [];
  }
  function createCompanions() {
    disposeCompanions();
    S.team.forEach(function (id, i) {
      if (i === S.active) return;
      var c = byId(id); if (!c) return;
      var m = new THREE.SpriteMaterial({ map: portraitTexture(c), transparent: true, depthWrite: false, opacity: .92 });
      var sp = new THREE.Sprite(m); sp.scale.set(1.7, 2.55, 1);
      var off = (companions.length % 2 === 0 ? -1 : 1) * (1.7 + Math.floor(companions.length / 2) * 1.1);
      sp.position.set(off, 1.4, 3.2); world.add(sp);
      var lb = addLabel(sp, c.name, 1.55, c.c1);
      var ring = new THREE.Mesh(new THREE.RingGeometry(.44, .52, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(c.c1), transparent: true, opacity: .65, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(off, .035, 3.2); world.add(ring);
      if (window.Char3D && window.Char3D.enabled) Char3D.attach(sp, c, { centerY: 1.4, height: 2.55 });
      companions.push({ sprite: sp, ring: ring, label: lb, ch: c, cd: rand(.4, 1.4), heal: /治疗|复活/.test(c.role), slot: companions.length, path: [], pathT: 0 });
    });
  }
  function refreshCompanions() { if (world) createCompanions(); }

  function nodeReady(n) {
    if (n.kind === 'plot' || n.kind === 'fish' || n.kind === 'cage') return true;
    if (n.kind === 'event') {
      var ev = echoEventById(n.eventId);
      return !ev || echoCdLeft(ev) <= 0;
    }
    var t = S.gather[n.id] || 0;
    if (!t) return true;
    if (n.respawn === 0) return false;
    return Date.now() - t >= n.respawn;
  }

  // 网格 A*：队友绕开废墟碰撞盒寻找最短跟随路径
  // 寻路网格覆盖家园整张地图；其他区块只使用其中央区域。
  var PATH_MIN = -84, PATH_CELL = 1.2, PATH_N = Math.round(168 / PATH_CELL) + 1;
  function gridIdx(p) {
    return {
      i: clamp(Math.round((p.x - PATH_MIN) / PATH_CELL), 0, PATH_N - 1),
      j: clamp(Math.round((p.z - PATH_MIN) / PATH_CELL), 0, PATH_N - 1)
    };
  }
  function gridWorld(i, j) { return { x: PATH_MIN + i * PATH_CELL, z: PATH_MIN + j * PATH_CELL }; }
  function gridBlocked(i, j, r) {
    var p = gridWorld(i, j);
    return colliders.some(function (c) { return Math.abs(p.x - c.x) < c.hx + r && Math.abs(p.z - c.z) < c.hz + r; });
  }
  function Heap() { this.a = []; }
  Heap.prototype.push = function (n) {
    var a = this.a; a.push(n); var i = a.length - 1;
    while (i > 0) { var p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; var t = a[p]; a[p] = a[i]; a[i] = t; i = p; }
  };
  Heap.prototype.pop = function () {
    var a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last; var i = 0;
      while (true) {
        var l = i * 2 + 1, r = l + 1, m = i;
        if (l < a.length && a[l].f < a[m].f) m = l;
        if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === i) break;
        var t = a[m]; a[m] = a[i]; a[i] = t; i = m;
      }
    }
    return top;
  };
  function findPath(from, to, radius) {
    var s = gridIdx(from), g = gridIdx(to), N = PATH_N;
    var si = s.j * N + s.i, gi = g.j * N + g.i;
    if (gridBlocked(g.i, g.j, radius)) {
      var found = false;
      for (var d = 1; d <= 2 && !found; d++) {
        for (var dj = -d; dj <= d && !found; dj++) for (var di = -d; di <= d; di++) {
          var ni = g.i + di, nj = g.j + dj;
          if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
          if (!gridBlocked(ni, nj, radius)) { g = { i: ni, j: nj }; found = true; break; }
        }
      }
      gi = g.j * N + g.i;
    }
    if (si === gi) return [];
    var size = N * N;
    var gScore = new Float64Array(size).fill(Infinity), came = new Int32Array(size).fill(-1), closed = new Uint8Array(size);
    var open = new Heap();
    gScore[si] = 0;
    open.push({ id: si, f: 0 });
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (open.a.length) {
      var cur = open.pop();
      if (closed[cur.id]) continue;
      if (cur.id === gi) break;
      closed[cur.id] = 1;
      var ci = cur.id % N, cj = Math.floor(cur.id / N);
      for (var k = 0; k < dirs.length; k++) {
        var di2 = dirs[k][0], dj2 = dirs[k][1], ni2 = ci + di2, nj2 = cj + dj2;
        if (ni2 < 0 || nj2 < 0 || ni2 >= N || nj2 >= N || gridBlocked(ni2, nj2, radius)) continue;
        if (di2 && dj2 && (gridBlocked(ci + di2, cj, radius) || gridBlocked(ci, cj + dj2, radius))) continue;
        var nid = nj2 * N + ni2;
        if (closed[nid]) continue;
        var step = (di2 && dj2) ? 1.414 : 1;
        var ng = gScore[cur.id] + step;
        if (ng < gScore[nid]) {
          gScore[nid] = ng; came[nid] = cur.id;
          open.push({ id: nid, f: ng + Math.hypot(ni2 - g.i, nj2 - g.j) });
        }
      }
    }
    if (came[gi] === -1) return [];
    var path = [], id2 = gi, guard = 0;
    while (id2 !== si && guard++ < 500) {
      path.push(gridWorld(id2 % N, Math.floor(id2 / N)));
      id2 = came[id2];
      if (id2 < 0) return [];
    }
    path.reverse();
    return path;
  }

  // 简易圆柱-盒体碰撞：把角色推出最近的碰撞面
  // 该格可站立的最高方块顶面（世界绝对高度），只取脚底附近/以下的
  function homeSupportTop(x, z, feet) {
    if (S.zone !== 'farm') return -Infinity;
    var fl = homeFloor(), best = -Infinity;
    for (var i = 0; i < S.home.blocks.length; i++) {
      var b = S.home.blocks[i];
      if (String(b.floor).split('#')[0] !== fl) continue;
      var p = homeCenter(b.x, b.z);
      if (Math.abs(x - p.x) >= C.home.cell * .5 || Math.abs(z - p.z) >= C.home.cell * .5) continue;
      var top = (b.y + 1) * C.home.cell;
      if (top <= feet + .35 && top > best) best = top;
    }
    return best;
  }
  function resolveCollisions(pos, radius, flying) {
    colliders.forEach(function (c) {
      if (flying) {
        // 浮筏升空：只有两格及以下的自建方块可越过；场景里的建筑/高物保留整体碰撞
        if (c.blockId != null) {
          if ((c.by + 1) * C.home.cell <= 2.05) return;
        }
      }
      if (c.blockId != null) {
        if (String(c.bf).split('#')[0] !== homeFloor()) return;  // 只在同一空间（田垄/房间）生效
        var feet = pos.y - 1.5;
        var top = (c.by + 1) * C.home.cell, bottom = c.by * C.home.cell;
        if (top <= feet + .35) return;                    // 能踩上去 / 已站在上面
        if (bottom >= feet + 1.6) return;                 // 整块在头顶上方
        // 其余情况当墙：脚低于方块顶就挡（跳起来越过顶面才不挡）
      }
      var dx = pos.x - c.x, dz = pos.z - c.z;
      var px = c.hx + radius - Math.abs(dx), pz = c.hz + radius - Math.abs(dz);
      if (px > 0 && pz > 0) {
        if (px < pz) pos.x += (dx >= 0 ? 1 : -1) * px;
        else pos.z += (dz >= 0 ? 1 : -1) * pz;
      }
    });
    var bd = worldBound();
    pos.x = clamp(pos.x, -bd.hx, bd.hx); pos.z = clamp(pos.z, bd.zMin, bd.zMax);
  }

  // ---------- 互动点避让：不与场景建模 / 其他 NPC / 采集点重合 ----------
  var placedSpots = [];
  function freeSpot(x, z, r) {
    r = r || .9;
    function ok(px, pz) {
      if (window.SceneArt && SceneArt.canStand && !SceneArt.canStand(px, pz, r)) return false;
      for (var i = 0; i < placedSpots.length; i++) {
        var p = placedSpots[i];
        if (Math.hypot(p.x - px, p.z - pz) < p.r + r) return false;
      }
      return true;
    }
    var found = ok(x, z) ? { x: x, z: z } : null;
    for (var rad = 1; rad <= 14 && !found; rad += .9) {
      for (var i = 0; i < 20; i++) {
        var a = i * Math.PI / 10 + rad;
        var px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad;
        if (ok(px, pz)) { found = { x: px, z: pz }; break; }
      }
    }
    if (!found) found = { x: x, z: z };
    placedSpots.push({ x: found.x, z: found.z, r: r });
    return found;
  }

  function makeProceduralNodes(zoneId) {
    var rnd = seeded('echo_anchor_' + zoneId);
    var fixed = C.gatherNodes.filter(function (n) { return n.zone === zoneId; });
    var out = fixed.slice();
    for (var i = 0; i < 34; i++) {
      var a = rnd() * Math.PI * 2;
      var d = 6 + rnd() * 29;
      var x = Math.cos(a) * d, zz = Math.sin(a) * d;
      var tooClose = false;
      for (var j = 0; j < out.length; j++) {
        if (Math.hypot(out[j].x - x, out[j].z - zz) < 2.4) { tooClose = true; break; }
      }
      if (!tooClose && colliders.some(function (c) { return Math.abs(x - c.x) < c.hx + 1 && Math.abs(zz - c.z) < c.hz + 1; })) tooClose = true;
      if (tooClose) continue;
      var r = rnd();
      var type = r < .62 ? 'herb' : r < .90 ? 'ore' : 'chest';
      var tpl = C.procNodeTemplates[type];
      var reward = {};
      var mul = zoneId === 'surface' ? 1 : zoneId === 'abyss' ? 2 : zoneId === 'corridor' ? 1.6 : 1.3;
      Object.keys(tpl.reward).forEach(function (k) { reward[k] = Math.round(tpl.reward[k] * mul); });
      out.push({
        id: 'p_' + zoneId + '_' + i, zone: zoneId, type: type,
        label: tpl.labels[Math.floor(rnd() * tpl.labels.length)],
        x: x, z: zz, respawn: tpl.respawn, reward: reward, procedural: true
      });
    }
    return out;
  }

  function spawnEnemy(x, z, power, tex, opts) {
    opts = opts || {};
    var em = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: .9 });
    var sp = new THREE.Sprite(em);
    var sc = opts.scale || 1;
    sp.scale.set(1.5 * sc, 2.25 * sc, 1);
    sp.position.set(x, 1.13, z);
    world.add(sp);
    // 深潜一层 100 只，普通小怪不挂名牌，省下 100 个 Sprite 的绘制
    var label = null;
    if (opts.label !== false) label = addLabel(sp, opts.name || '无名众', 1.5 * sc, '#e5677a');
    var e = {
      sprite: sp, home: new THREE.Vector3(x, 1.13, z), hp: power, max: power,
      speed: opts.speed || (1.0 + power / 120), cd: rand(.4, 2), flash: 0,
      atkCd: opts.atkCd || 1.7, dmg: opts.dmg || 0, label: label,
      aggro: false, wanderT: rand(0, 3), wander: new THREE.Vector3(x, 1.13, z)
    };
    enemies.push(e);
    return e;
  }

  function addNpc(name, x, z, colorHex, action, scale) {
    // 同时避开场景建筑、其他 NPC 与采集点（包括刷新后的新位置）
    var np = freeSpot(x, z, (scale || 1.7) * .5);
    x = np.x; z = np.z;
    var slug = C.npcArt[name];
    var c = { id: 'npc_' + name, name: name, title: name, c1: colorHex, c2: '#222833', art: slug ? 'assets/char/' + slug + '.png' : '' };
    var m = new THREE.SpriteMaterial({ map: portraitTexture(c), transparent: true, depthWrite: false, opacity: .92 });
    var sp = new THREE.Sprite(m);
    var s = scale || 1.7;
    sp.scale.set(s, s * 1.5, 1);
    sp.position.set(x, s * .75, z);
    sp.userData = { npcName: name, action: action, artSlug: slug, npcChar: c };
    world.add(sp); npcMeshes.push(sp);
    if (window.Char3D && window.Char3D.enabled) Char3D.attach(sp, c, { centerY: s * .75, height: s * 1.5 });
    addLabel(sp, name, s * .9 + .45, colorHex);
    return sp;
  }

  // V 切回 2D 时，主角、队友与 NPC 统一重新绑定真实立绘。
  // file:// 下不能走 canvas 合成贴图，bindMapPortrait 内部会自动改用原图纹理。
  function refreshNpcTextures() {
    if (window.Char3D && window.Char3D.enabled) return;
    if (!npcMeshes || !npcMeshes.length) return;
    npcMeshes.forEach(function (sp) {
      var c = sp.userData && sp.userData.npcChar;
      if (c) bindMapPortrait(sp, c, .92);
    });
  }

  var rogueOrbs = [];
  function spawnOrb(x, z, value) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0x8be9d8, transparent: true, opacity: .9 }));
    m.position.set(x, .6, z); world.add(m);
    rogueOrbs.push({ mesh: m, value: value, phase: Math.random() * 6 });
  }
  // 深潜小怪数值：以进本时玩家数值为基准，每层成长 = 玩家成长的 1.5 倍
  function rogueEnemyStats(wave) {
    var cfg = C.rogue.enemy;
    var scale = 1 + (wave - 1) * cfg.layerGrow * cfg.playerMul;
    var baseHp = (run && run.baseHp) || teamMaxHp();
    return {
      scale: scale,
      hp: Math.max(1, Math.round(baseHp * cfg.hpBase * scale)),
      dmg: Math.max(1, Math.round(baseHp * cfg.dmgBase * scale))
    };
  }
  function spawnWave(wave) {
    rogueWave = wave; rogueWavePending = false;
    if (run) run.wave = wave;
    // 清掉上一层的尸体，避免 enemies 数组越滚越大
    enemies = enemies.filter(function (e) {
      if (!e.dead) return true;
      if (e.label) removeLabel(e.label);
      if (world) world.remove(e.sprite);
      if (e.sprite.material) e.sprite.material.dispose();
      return false;
    });
    // 经验珠每颗都有独立 geometry/material，跨层不回收会持续吃显存
    rogueOrbs.forEach(function (o) {
      if (world) world.remove(o.mesh);
      if (o.mesh.geometry) o.mesh.geometry.dispose();
      if (o.mesh.material) o.mesh.material.dispose();
    });
    rogueOrbs = [];
    var n = C.rogue.waves[wave - 1] || C.rogue.perLayer || 100;
    var tex = enemyTexture();
    var st = rogueEnemyStats(wave);
    var speed = C.rogue.enemy.speed + (wave - 1) * .12;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, d = rand(8, 30);
      var x = clamp(Math.cos(a) * d, -30, 30), z = clamp(Math.sin(a) * d + 2, -30, 30);
      var e = spawnEnemy(x, z, st.hp, tex, {
        speed: speed, dmg: st.dmg, atkCd: C.rogue.enemy.atkCd, label: false, scale: rand(.9, 1.1)
      });
      // 每层最后一只为精英，掉更多碎屑
      if (i === n - 1 && e) {
        e.elite = true; e.hp = Math.round(e.hp * 3.2); e.max = e.hp;
        e.sprite.scale.multiplyScalar(1.4);
        e.label = addLabel(e.sprite, '深潜精英', 2.1, '#f6c177');
      }
    }
    toast('回声深潜 · 第 ' + wave + ' 层 / ' + C.rogue.waves.length + ' 层 · ' + n + ' 只小怪', 'gold');
  }

  // ============================================================
  // 家园构造：第五地图（静默田垄）12×12 网格，数据驱动 + 点击放置
  // ============================================================
  // ============================================================
  // 家园构造：静默田垄网格 + 家具仓库 + 房子内部空间
  // 家具是「实例」：每件有 id / 所在格 / 旋转 / 楼层；收进仓库时 cell = null
  // 楼层：farm（大世界田垄）/ room:<房子格key>（一层）/ room:<房子格key>:-1（地下室）/ :1（二层）
  // ============================================================
  var homeFxList = [], homeLights = [], interior = { active: false, key: '', level: 0, arrival: 'door' };
  var dragItemId = null, storeSelId = null, lastStore = null;

  // ===== 我的世界式方块：挖掉采集 / 自由放置 / 无限 Y 层（正负都可） =====
  var selBlockKey = null, homeBlockGroup = null, buildBarOpen = false;
  function blockMat(key) { return C.home.blockMats.filter(function (m) { return m.key === key; })[0] || null; }
  function blockAt(x, y, z) {
    var fl = homeFloorForBlock(y);
    for (var i = 0; i < S.home.blocks.length; i++) {
      var b = S.home.blocks[i];
      if (b.x === x && b.y === y && b.z === z && b.floor === fl) return b;
    }
    return null;
  }
  function renderHomeBlocks() {
    if (!world) return;
    if (homeBlockGroup && homeBlockGroup.parent === world) world.remove(homeBlockGroup);
    // 方块碰撞体：按方块 id 维护，重建前先清掉旧的
    for (var ci = colliders.length - 1; ci >= 0; ci--) if (colliders[ci].blockId != null) colliders.splice(ci, 1);
    var g = new THREE.Group(), c = C.home.cell * .96;
    S.home.blocks.forEach(function (b) {
      var m = blockMat(b.key); if (!m) return;
      if (String(b.floor).split('#')[0] !== homeFloor()) return; // 只渲染当前空间（田垄/房间）的方块
      var p = homeCenter(b.x, b.z);
      var mat = new THREE.MeshStandardMaterial({
        color: m.color, roughness: .85,
        emissive: m.emissive ? m.color : 0x000000, emissiveIntensity: m.emissive ? .6 : 0,
        transparent: !!m.transparent, opacity: m.transparent ? .58 : 1
      });
      var mesh = new THREE.Mesh(new THREE.BoxGeometry(c, c, c), mat);
      mesh.position.set(p.x, (b.y + .5) * C.home.cell, p.z);
      mesh.userData.blockId = b.id;
      g.add(mesh);
      // 同层、同空间的方块占位碰撞（玻璃也会挡住身体）
      colliders.push({ x: p.x, z: p.z, hx: C.home.cell * .48, hz: C.home.cell * .48, by: b.y, bf: b.floor, blockId: b.id });
    });
    world.add(g); homeBlockGroup = g;
  }
  function placeHomeBlock(gx, gz, y) {
    var m = blockMat(selBlockKey);
    if (!m) return false;
    if (!S.home.blockInv[selBlockKey]) { toast('没有「' + m.name + '」，先用黑市币购买', 'red'); return false; }
    y = y | 0; // 由鼠标指向的地面/方块面决定，指哪建哪
    if (blockAt(gx, y, gz)) { toast('这一格已有方块（Y=' + y + '）', 'red'); return false; }
    S.home.blockInv[selBlockKey]--;
    S.home.blocks.push({ id: S.home.blockNextId++, x: gx, y: y, z: gz, key: selBlockKey, floor: homeFloorForBlock(y) });
    save(true); renderHomeBlocks();
    toast('放置 ' + m.name + ' · Y=' + y, 'gold');
    return true;
  }
  function mineHomeBlock(gx, gz, y) {
    y = y | 0;
    var b = blockAt(gx, y, gz);
    if (!b) return false;
    S.home.blocks = S.home.blocks.filter(function (x) { return x.id !== b.id; });
    S.home.blockInv[b.key] = (S.home.blockInv[b.key] || 0) + 1;
    save(true); renderHomeBlocks();
    toast('挖出 ' + (blockMat(b.key) || { name: '方块' }).name + ' ×1 · 已返还库存', 'gold');
    return true;
  }
  function blockById(id) {
    for (var i = 0; i < S.home.blocks.length; i++) if (S.home.blocks[i].id === id) return S.home.blocks[i];
    return null;
  }
  function buyHomeBlock(key, n) {
    var m = blockMat(key); if (!m) return false;
    n = n || 1;
    var cost = m.price * n;
    if (S.res.black < cost) { toast('黑市币不足 · 需要 ' + cost, 'red'); return false; }
    S.res.black -= cost;
    S.home.blockInv[key] = (S.home.blockInv[key] || 0) + n;
    save(true); renderRes(); refreshBuildBar();
    toast('黑市购入 ' + m.name + ' ×' + n + ' · 黑市币 -' + cost, 'gold');
    return true;
  }
  function homeKey(gx, gz) { return gx + ',' + gz; }
  function houseFloorKey(key, level) {
    var base = 'room:' + key;
    return level ? base + ':' + level : base; // 一层沿用旧 key，兼容已有存档
  }
  function isHouseFloor(floor, key) {
    var base = 'room:' + key;
    return floor === base || String(floor).indexOf(base + ':') === 0;
  }
  function homeFloor() { return interior.active ? houseFloorKey(interior.key, interior.level || 0) : 'farm'; }
  function homeFloorForBlock(y) { return homeFloor() + '#' + y; }
  function homeCtx() {
    if (interior.active) {
      var r = C.home.room, cl = C.home.cell;
      return { floor: homeFloor(), ox: -(r.w * cl) / 2, oz: -(r.h * cl) / 2, gw: r.w, gh: r.h, cell: cl };
    }
    return { floor: 'farm', ox: C.home.originX, oz: C.home.originZ, gw: C.home.gridSize, gh: C.home.gridSize, cell: C.home.cell };
  }
  function homeCenter(gx, gz) {
    var c = homeCtx();
    return { x: c.ox + (gx + .5) * c.cell, z: c.oz + (gz + .5) * c.cell };
  }
  function homeCellAt(point) {
    if (!point) return null;
    var c = homeCtx();
    var gx = Math.floor((point.x - c.ox) / c.cell), gz = Math.floor((point.z - c.oz) / c.cell);
    if (gx < 0 || gz < 0 || gx >= c.gw || gz >= c.gh) return null;
    return { x: gx, z: gz, key: homeKey(gx, gz) };
  }
  function homeBuildById(key) { return C.home.builds.filter(function (b) { return b.key === key; })[0]; }
  function homeItemById(id) {
    for (var i = 0; i < S.home.items.length; i++) if (S.home.items[i].id === id) return S.home.items[i];
    return null;
  }
  function homeItemsOf(floor) {
    return S.home.items.filter(function (it) { return it.floor === floor && it.cell != null; });
  }
  function homeStoreItems() {
    return S.home.items.filter(function (it) { return it.cell == null; });
  }
  // 家具占用哪些格（多格家具以 anchor 为中心格）
  function homeFootCells(item) {
    var b = homeBuildById(item.key);
    var f = (b && b.foot) || { w: 1, d: 1 };
    var w = f.w, d = f.d, rot = item.rot || 0;
    if (rot % 4 === 1 || rot % 4 === 3) { var t = w; w = d; d = t; }
    var p = item.cell.split(','), gx = +p[0], gz = +p[1];
    var x0 = gx - Math.floor((w - 1) / 2), z0 = gz - Math.floor((d - 1) / 2);
    var out = [];
    for (var i = 0; i < w; i++) for (var j = 0; j < d; j++) out.push(homeKey(x0 + i, z0 + j));
    return out;
  }
  function homeOccMap(floor) {
    var map = {};
    homeItemsOf(floor).forEach(function (it) {
      homeFootCells(it).forEach(function (k) { map[k] = it; });
    });
    return map;
  }
  function homeItemAt(floor, cellKey) { return homeOccMap(floor)[cellKey] || null; }

  // 旋转后取外接矩形，斜放也不穿模
  function homeHitbox(shape, rot) {
    var hb = C.home.hitbox[shape] || { hx: .5, hz: .5 };
    var a = (rot || 0) * Math.PI / 4;
    var c = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
    return { hx: hb.hx * c + hb.hz * sn, hz: hb.hx * sn + hb.hz * c };
  }
  // 家具实际碰撞盒：按 collide 类型展开（全格 / 无 / 两侧立柱 / 四面墙留门 / 挂在别的家具上）
  function homeBoxesFor(b, rot, cellKey) {
    if (!b || !cellKey) return [];
    var p = cellKey.split(','), gx = +p[0], gz = +p[1];
    var ctr = homeCenter(gx, gz), cl = C.home.cell;
    var type = b.collide || 'full';
    if (type === 'none') return [];
    if (type === 'mount') {
      // 窗户自带一块薄碰撞（挂在房子墙上时由墙负责，不重复加，见 buildHomeMesh）
      var hbw = homeHitbox('window', rot);
      return [{ x: ctr.x, z: ctr.z, hx: hbw.hx, hz: hbw.hz }];
    }
    if (type === 'full') {
      var hb = homeHitbox(b.shape || b.key, rot);
      return [{ x: ctr.x, z: ctr.z, hx: hb.hx, hz: hb.hz }];
    }
    if (type === 'sides') {
      // 拱门：左右两根立柱有碰撞，中间那一格可以走
      var along = (rot % 4 === 0 || rot % 4 === 2);
      var hb2 = C.home.hitbox[b.shape] || { hx: .22, hz: .22 };
      var out = [];
      [-1, 1].forEach(function (sd) {
        out.push(along
          ? { x: ctr.x + sd * cl, z: ctr.z, hx: hb2.hx, hz: hb2.hz }
          : { x: ctr.x, z: ctr.z + sd * cl, hx: hb2.hx, hz: hb2.hz });
      });
      return out;
    }
    if (type === 'walls') {
      // 房子：四面墙，门所在的一边中间留 1 格宽的洞
      var half = cl * 1.5, th = .16, door = rot % 4;
      var boxes = [];
      // 0:+z 门朝 +z；1:+x；2:-z；3:-x
      var sides = [
        { n: 0, x: ctr.x, z: ctr.z + half, hx: half, hz: th },
        { n: 1, x: ctr.x + half, z: ctr.z, hx: th, hz: half },
        { n: 2, x: ctr.x, z: ctr.z - half, hx: half, hz: th },
        { n: 3, x: ctr.x - half, z: ctr.z, hx: th, hz: half }
      ];
      sides.forEach(function (s) {
        if (s.n !== door) { boxes.push({ x: s.x, z: s.z, hx: s.hx, hz: s.hz }); return; }
        // 门边：拆成左右两段，中间 1 格留空
        var segHalf = (half * 2 - cl) / 4;   // 每段半长
        var off = cl / 2 + segHalf;          // 段中心偏移
        if (s.n === 0 || s.n === 2) {
          boxes.push({ x: ctr.x - off, z: s.z, hx: segHalf, hz: th });
          boxes.push({ x: ctr.x + off, z: s.z, hx: segHalf, hz: th });
        } else {
          boxes.push({ x: s.x, z: ctr.z - off, hx: th, hz: segHalf });
          boxes.push({ x: s.x, z: ctr.z + off, hx: th, hz: segHalf });
        }
      });
      return boxes;
    }
    return [];
  }
  function homeDoorPos(item) {
    var b = homeBuildById(item.key);
    var p = item.cell.split(','), ctr = homeCenter(+p[0], +p[1]);
    var half = C.home.cell * 1.5 + .9;
    var d = (item.rot || 0) % 4;
    return {
      x: ctr.x + (d === 1 ? half : d === 3 ? -half : 0),
      z: ctr.z + (d === 0 ? half : d === 2 ? -half : 0),
      cx: ctr.x, cz: ctr.z
    };
  }

  // ---------- 低模家具（全部纯色几何体，不用贴图） ----------
  function homeMeshFor(shape, color) {
    var g = new THREE.Group();
    var mat = new THREE.MeshStandardMaterial({ color: color, roughness: .78, metalness: .1, emissive: color, emissiveIntensity: .12 });
    var dark = new THREE.MeshStandardMaterial({ color: 0x2b3541, roughness: 1 });
    var glow = function (c, o) { return new THREE.MeshBasicMaterial({ color: c, transparent: o != null, opacity: o == null ? 1 : o }); };
    // 圆形底座只给带立柱的家具，桌椅窗户这类有自己支脚的不要垫片
    var needBase = ['lantern', 'statue'].indexOf(shape) >= 0;
    if (needBase) {
      var foot = new THREE.Mesh(new THREE.CylinderGeometry(.58, .62, .09, 12), dark);
      foot.position.y = .045; g.add(foot);
    }
    if (shape === 'fence') {
      [-.5, 0, .5].forEach(function (x) {
        var post = new THREE.Mesh(new THREE.BoxGeometry(.16, 1.18, .16), mat);
        post.position.set(x, .62, 0); g.add(post);
        var cap = new THREE.Mesh(new THREE.ConeGeometry(.14, .22, 4), mat);
        cap.position.set(x, 1.34, 0); g.add(cap);
      });
      [.5, .95].forEach(function (y) {
        var rail = new THREE.Mesh(new THREE.BoxGeometry(1.2, .11, .11), mat);
        rail.position.set(0, y, 0); g.add(rail);
      });
    } else if (shape === 'lantern') {
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(.09, .14, 1.55, 6), mat);
      pole.position.y = .83; g.add(pole);
      var lamp = new THREE.Mesh(new THREE.OctahedronGeometry(.44), glow(0xf6c177, .95));
      lamp.position.y = 1.82; g.add(lamp);
      var halo = new THREE.Mesh(new THREE.RingGeometry(.48, .6, 16), glow(0xf6c177, .32));
      halo.rotation.x = -Math.PI / 2; halo.position.y = .1; g.add(halo);
    } else if (shape === 'statue') {
      var base = new THREE.Mesh(new THREE.CylinderGeometry(.46, .54, .34, 6), mat);
      base.position.y = .2; g.add(base);
      var body = new THREE.Mesh(new THREE.ConeGeometry(.44, 1.5, 5), mat);
      body.position.y = 1.12; g.add(body);
      var head = new THREE.Mesh(new THREE.OctahedronGeometry(.3), glow(0xb794f4));
      head.position.y = 2.04; g.add(head);
    } else if (shape === 'planter') {
      var box = new THREE.Mesh(new THREE.BoxGeometry(1.32, .42, 1.14), mat);
      box.position.y = .24; g.add(box);
      for (var i = 0; i < 5; i++) {
        var sprout = new THREE.Mesh(new THREE.ConeGeometry(.15, .58, 4),
          new THREE.MeshStandardMaterial({ color: 0x9fd8c8, emissive: 0x183c36, emissiveIntensity: .4 }));
        sprout.position.set(-.44 + i * .22, .68, (i % 2 ? .22 : -.22)); g.add(sprout);
      }
    } else if (shape === 'bench') {
      var seat = new THREE.Mesh(new THREE.BoxGeometry(1.32, .16, .52), mat);
      seat.position.y = .52; g.add(seat);
      var back = new THREE.Mesh(new THREE.BoxGeometry(1.32, .52, .12), mat);
      back.position.set(0, .84, -.22); g.add(back);
      [-.55, .55].forEach(function (x) {
        var leg = new THREE.Mesh(new THREE.BoxGeometry(.13, .5, .44), mat);
        leg.position.set(x, .27, 0); g.add(leg);
        var arm = new THREE.Mesh(new THREE.BoxGeometry(.12, .12, .52), mat);
        arm.position.set(x, .72, 0); g.add(arm);
      });
    } else if (shape === 'table') {
      var top = new THREE.Mesh(new THREE.BoxGeometry(1.16, .1, .74), mat);
      top.position.y = .76; g.add(top);
      var lip = new THREE.Mesh(new THREE.BoxGeometry(1.2, .05, .78), dark);
      lip.position.y = .7; g.add(lip);
      [-.48, .48].forEach(function (x) {
        [-.28, .28].forEach(function (z) {
          var leg = new THREE.Mesh(new THREE.BoxGeometry(.1, .72, .1), mat);
          leg.position.set(x, .36, z); g.add(leg);
        });
      });
    } else if (shape === 'chair') {
      var cs = new THREE.Mesh(new THREE.BoxGeometry(.54, .09, .54), mat);
      cs.position.y = .46; g.add(cs);
      var cb = new THREE.Mesh(new THREE.BoxGeometry(.54, .52, .09), mat);
      cb.position.set(0, .72, -.23); g.add(cb);
      [-.2, .2].forEach(function (x) {
        [-.2, .2].forEach(function (z) {
          var leg = new THREE.Mesh(new THREE.BoxGeometry(.08, .46, .08), mat);
          leg.position.set(x, .23, z); g.add(leg);
        });
      });
    } else if (shape === 'chandelier') {
      // 吊灯：细吊杆 + 吸顶盘 + 吊链 + 环形灯架 + 四盏下垂灯罩
      var cbase = new THREE.Mesh(new THREE.CylinderGeometry(.23, .29, .1, 10), dark);
      cbase.position.y = .05; g.add(cbase);
      var cpole = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, 2.5, 6), dark);
      cpole.position.y = 1.35; g.add(cpole);
      var ccap = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .06, 10), mat);
      ccap.position.y = 2.62; g.add(ccap);
      for (var ci = 0; ci < 3; ci++) {
        var link = new THREE.Mesh(new THREE.TorusGeometry(.055, .016, 4, 8), dark);
        link.position.y = 2.36 - ci * .12;
        link.rotation.x = Math.PI / 2;
        link.rotation.z = ci % 2 ? Math.PI / 2 : 0;
        g.add(link);
      }
      var ring = new THREE.Mesh(new THREE.TorusGeometry(.46, .042, 6, 16), mat);
      ring.rotation.x = Math.PI / 2; ring.position.y = 1.95; g.add(ring);
      for (var ai = 0; ai < 4; ai++) {
        var ang = ai * Math.PI / 2 + Math.PI / 4;
        var ax = Math.cos(ang) * .46, az = Math.sin(ang) * .46;
        var arm = new THREE.Mesh(new THREE.BoxGeometry(.46, .04, .04), mat);
        arm.position.set(ax * .5, 2.06, az * .5);
        arm.rotation.y = -ang; g.add(arm);
        // 灯罩：截锥，挂在圆环下方（顶沿低于环底，避免穿插）
        var hook = new THREE.Mesh(new THREE.BoxGeometry(.028, .07, .028), dark);
        hook.position.set(ax, 1.9, az); g.add(hook);
        var shade = new THREE.Mesh(new THREE.CylinderGeometry(.075, .155, .19, 8), mat);
        shade.position.set(ax, 1.78, az); g.add(shade);
        var bulb = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), glow(0xffd9a0));
        bulb.position.set(ax, 1.67, az); g.add(bulb);
        var lip = new THREE.Mesh(new THREE.TorusGeometry(.152, .014, 4, 12), glow(0xffe6bb, .6));
        lip.rotation.x = Math.PI / 2; lip.position.set(ax, 1.688, az); g.add(lip);
        var drop2 = new THREE.Mesh(new THREE.OctahedronGeometry(.055, 0), glow(0xc9b8f0, .7));
        drop2.position.set(Math.cos(ang + Math.PI / 4) * .46, 1.83, Math.sin(ang + Math.PI / 4) * .46); g.add(drop2);
      }
    } else if (shape === 'lamp') {
      // 台灯：小圆底座 + 短灯杆 + 截锥灯罩（宽口朝下）
      var lbase = new THREE.Mesh(new THREE.CylinderGeometry(.155, .185, .07, 10), dark);
      lbase.position.y = .035; g.add(lbase);
      var lpole = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .36, 6), mat);
      lpole.position.y = .25; g.add(lpole);
      var lshade = new THREE.Mesh(new THREE.CylinderGeometry(.08, .19, .2, 10), mat);
      lshade.position.y = .52; g.add(lshade);
      var lbulb = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 6), glow(0xffe0b0));
      lbulb.position.y = .4; g.add(lbulb);
      var llip = new THREE.Mesh(new THREE.TorusGeometry(.188, .013, 4, 12), glow(0xffe8c4, .55));
      llip.rotation.x = Math.PI / 2; llip.position.y = .428; g.add(llip);
    } else if (shape === 'waterfall') {
      var rock = new THREE.Mesh(new THREE.BoxGeometry(1.24, .52, 1.0), new THREE.MeshStandardMaterial({ color: 0x4a5361, roughness: 1 }));
      rock.position.y = .26; g.add(rock);
      var rockTop = new THREE.Mesh(new THREE.BoxGeometry(1.0, .18, .82), new THREE.MeshStandardMaterial({ color: 0x59636f, roughness: 1 }));
      rockTop.position.y = .58; g.add(rockTop);
      // 顶部岩檐：水从檐口落下来，不像凭空悬着
      var lip = new THREE.Mesh(new THREE.BoxGeometry(1.0, .2, .3), new THREE.MeshStandardMaterial({ color: 0x4f5865, roughness: 1 }));
      lip.position.set(0, 2.02, .16); g.add(lip);
      var sheets = [];
      for (var wi = 0; wi < 3; wi++) {
        var sheet = new THREE.Mesh(new THREE.PlaneGeometry(.86 - wi * .14, 1.5),
          new THREE.MeshBasicMaterial({ color: 0xaee8ff, transparent: true, opacity: .34 - wi * .07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
        sheet.position.set(0, 1.32 - wi * .1, .28 + wi * .1);
        g.add(sheet); sheets.push(sheet);
      }
      var drops = [];
      for (var di = 0; di < 10; di++) {
        var drop = new THREE.Mesh(new THREE.BoxGeometry(.06, .16, .06), glow(0xcfeeff, .8));
        drop.position.set(rand(-.36, .36), rand(.7, 2.0), rand(.22, .46));
        drop.userData.vy = rand(1.6, 2.6);
        g.add(drop); drops.push(drop);
      }
      var mist = new THREE.Mesh(new THREE.RingGeometry(.42, .56, 18), glow(0xbfe8f6, .18));
      mist.rotation.x = -Math.PI / 2; mist.position.y = .6; g.add(mist);
      g.userData.fx = { sheets: sheets, drops: drops, mist: mist };
    } else if (shape === 'arch') {
      var span = C.home.cell;  // 3 格宽 = 2 × cell
      [-1, 1].forEach(function (sd) {
        var post = new THREE.Mesh(new THREE.BoxGeometry(.42, 2.7, .42), mat);
        post.position.set(sd * span, 1.35, 0); g.add(post);
        var capB = new THREE.Mesh(new THREE.BoxGeometry(.56, .14, .56), mat);
        capB.position.set(sd * span, 2.76, 0); g.add(capB);
        var baseB = new THREE.Mesh(new THREE.BoxGeometry(.56, .18, .56), dark);
        baseB.position.set(sd * span, .09, 0); g.add(baseB);
      });
      var arc = new THREE.Mesh(new THREE.TorusGeometry(span, .19, 6, 14, Math.PI), mat);
      arc.position.y = 2.76; g.add(arc);
      var key = new THREE.Mesh(new THREE.BoxGeometry(.3, .3, .3), mat);
      key.position.y = 2.76 + span; key.rotation.z = Math.PI / 4; g.add(key);
      var inlay = new THREE.Mesh(new THREE.TorusGeometry(span, .05, 5, 14, Math.PI), glow(0xc9b8f0, .55));
      inlay.position.set(0, 2.76, .21); g.add(inlay);
    } else if (shape === 'house') {
      var hw = C.home.cell * 1.5;            // 2.25
      var wallH = 2.8, th = .22;
      var gbase = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, .2, hw * 2), dark);
      gbase.position.y = .1; g.add(gbase);
      // 后墙 / 左右墙
      var backW = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, wallH, th), mat);
      backW.position.set(0, wallH / 2 + .2, -hw + th / 2); g.add(backW);
      [-1, 1].forEach(function (sd) {
        var side = new THREE.Mesh(new THREE.BoxGeometry(th, wallH, hw * 2), mat);
        side.position.set(sd * (hw - th / 2), wallH / 2 + .2, 0); g.add(side);
      });
      // 前墙：中间留 1 格宽的门洞
      var segW = (hw * 2 - C.home.cell) / 2;
      [-1, 1].forEach(function (sd) {
        var seg = new THREE.Mesh(new THREE.BoxGeometry(segW, wallH, th), mat);
        seg.position.set(sd * (C.home.cell / 2 + segW / 2), wallH / 2 + .2, hw - th / 2); g.add(seg);
      });
      var lintel = new THREE.Mesh(new THREE.BoxGeometry(C.home.cell + .2, .3, th + .06), mat);
      lintel.position.set(0, wallH - .1 + .2, hw - th / 2); g.add(lintel);
      // 门框
      [-1, 1].forEach(function (sd) {
        var jamb = new THREE.Mesh(new THREE.BoxGeometry(.12, wallH - .4, th + .1), dark);
        jamb.position.set(sd * (C.home.cell / 2 - .06), (wallH - .4) / 2 + .2, hw - th / 2); g.add(jamb);
      });
      // 门内的一小段暗色通道，暗示里面还有空间
      var doorway = new THREE.Mesh(new THREE.PlaneGeometry(C.home.cell - .2, wallH - .5),
        new THREE.MeshBasicMaterial({ color: 0x0a0c12 }));
      doorway.position.set(0, (wallH - .5) / 2 + .2, hw - th - .02); g.add(doorway);
      // 屋顶：四棱锥
      var roof = new THREE.Mesh(new THREE.ConeGeometry(hw * 1.52, 1.5, 4),
        new THREE.MeshStandardMaterial({ color: 0x5a6070, roughness: 1, flatShading: true }));
      roof.position.y = wallH + .95; roof.rotation.y = Math.PI / 4; g.add(roof);
      var chimney = new THREE.Mesh(new THREE.BoxGeometry(.36, .9, .36), mat);
      chimney.position.set(hw * .5, wallH + 1.0, -hw * .45); g.add(chimney);
    } else if (shape === 'window') {
      var fw = .92, fh = 1.16;
      [[-fw / 2, 0], [fw / 2, 0]].forEach(function (p) {
        var bar = new THREE.Mesh(new THREE.BoxGeometry(.08, fh, .1), mat);
        bar.position.set(p[0], fh / 2, 0); g.add(bar);
      });
      [0, fh].forEach(function (y) {
        var bar2 = new THREE.Mesh(new THREE.BoxGeometry(fw + .08, .09, .12), mat);
        bar2.position.set(0, y, 0); g.add(bar2);
      });
      var glass = new THREE.Mesh(new THREE.PlaneGeometry(fw - .08, fh - .09),
        new THREE.MeshBasicMaterial({ color: 0x9fd8ef, transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false }));
      glass.position.y = fh / 2; g.add(glass);
      // 窗棂：一竖一横，让轮廓一眼认得出是窗
      var mull = new THREE.Mesh(new THREE.BoxGeometry(.05, fh - .1, .085), mat);
      mull.position.set(0, fh / 2, 0); g.add(mull);
      var tran = new THREE.Mesh(new THREE.BoxGeometry(fw - .06, .05, .085), mat);
      tran.position.set(0, fh * .66, 0); g.add(tran);
      var sill = new THREE.Mesh(new THREE.BoxGeometry(fw + .26, .08, .22), dark);
      sill.position.y = -.02; g.add(sill);
    }
    return g;
  }

  // ---------- 渲染与碰撞 ----------
  function addHomeLight(item, p) {
    var b = homeBuildById(item.key);
    if (!b || !b.light) return;
    if (homeLights.length >= 8) return;
    var h = item.key === 'chandelier' ? 1.9 : .55;
    var l = new THREE.PointLight(b.color, .85, 10, 2);
    l.position.set(p.x, h, p.z);
    world.add(l); homeLights.push({ id: item.id, light: l });
  }
  function buildHomeMesh(item) {
    var b = homeBuildById(item.key);
    if (!b) return;
    var p = item.cell.split(','), ctr = homeCenter(+p[0], +p[1]);
    var rot = item.rot || 0;
    var m = homeMeshFor(b.shape || b.key, b.color);
    var y = 0;
    // 窗户：装在别的家具上，抬高到宿主家具的高度
    if (b.mount && item.host) {
      var hostItem = homeItemAt(item.floor, item.host);
      var hostB = hostItem && homeBuildById(hostItem.key);
      y = hostB ? ({ house: 1.35, arch: 1.9 }[hostB.key] || .95) : .9;
    }
    m.position.set(ctr.x, y, ctr.z);
    m.rotation.y = rot * Math.PI / 4;
    m.userData.homeId = item.id;
    m.traverse(function (o) { if (o.isMesh) o.userData.homeId = item.id; });
    world.add(m); homeMeshes.push(m);
    var boxes = homeBoxesFor(b, rot, item.cell);
    // 窗户装在房子墙上时，墙已经有碰撞，不再重复加一层
    if (b.mount && item.host) {
      var hostItem = homeItemAt(item.floor, item.host);
      var hostB = hostItem && homeBuildById(hostItem.key);
      if (hostB && hostB.door) boxes = [];
    }
    boxes.forEach(function (bx) {
      colliders.push({ x: bx.x, z: bx.z, hx: bx.hx, hz: bx.hz, homeId: item.id });
    });
    addHomeLight(item, ctr);
    if (b.fx === 'water' && m.userData.fx) homeFxList.push({ item: item, g: m, fx: m.userData.fx, t: Math.random() * 6 });
  }
  function removeHomeMesh(id) {
    for (var i = homeMeshes.length - 1; i >= 0; i--) {
      if (homeMeshes[i].userData.homeId === id) {
        world.remove(homeMeshes[i]); homeMeshes.splice(i, 1);
      }
    }
    for (var j = colliders.length - 1; j >= 0; j--) if (colliders[j].homeId === id) colliders.splice(j, 1);
    for (var k = homeFxList.length - 1; k >= 0; k--) if (homeFxList[k].item.id === id) homeFxList.splice(k, 1);
    for (var li = homeLights.length - 1; li >= 0; li--) {
      if (homeLights[li].id === id) { world.remove(homeLights[li].light); homeLights.splice(li, 1); }
    }
  }
  function rebuildHomeMeshes() {
    homeMeshes.forEach(function (m) { world.remove(m); });
    homeMeshes = [];
    homeFxList = [];
    homeLights.forEach(function (o) { world.remove(o.light); });
    homeLights = [];
    for (var j = colliders.length - 1; j >= 0; j--) if (colliders[j].homeId != null) colliders.splice(j, 1);
    homeItemsOf(homeFloor()).forEach(function (it) { buildHomeMesh(it); });
  }
  function buildHomeWorld() {
    var c = homeCtx();
    var side = c.gw * c.cell, sideZ = c.gh * c.cell;
    var cx = c.ox + side / 2, cz = c.oz + sideZ / 2;
    homeGround = new THREE.Mesh(new THREE.PlaneGeometry(side, sideZ),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    homeGround.rotation.x = -Math.PI / 2;
    homeGround.position.set(cx, .012, cz);
    homeGround.userData.isHomeGround = true;
    world.add(homeGround);
    homeGridMesh = new THREE.GridHelper(Math.max(side, sideZ), Math.max(c.gw, c.gh), 0x4fd1c5, 0x4fd1c5);
    homeGridMesh.material.transparent = true; homeGridMesh.material.opacity = .14;
    homeGridMesh.position.set(cx, .022, cz);
    homeGridMesh.visible = buildMode;
    world.add(homeGridMesh);
    homeItemsOf(c.floor).forEach(function (it) { buildHomeMesh(it); });
    renderHomeBlocks();
    if (buildMode) makeHomeGhost();
  }
  function updateHomeFx(dt) {
    for (var i = 0; i < homeFxList.length; i++) {
      var f = homeFxList[i];
      f.t += dt;
      var fx = f.fx;
      // 水幕：三层错相位上下循环
      fx.sheets.forEach(function (s, k) {
        var ph = (f.t * .55 + k * .33) % 1;
        s.position.y = 1.9 - ph * .95;
        s.material.opacity = (.34 - k * .05) * (1 - Math.abs(ph - .5) * .5);
      });
      // 水滴下落
      fx.drops.forEach(function (d) {
        d.position.y -= d.userData.vy * dt;
        if (d.position.y < .58) { d.position.y = 1.95; d.position.x = rand(-.36, .36); }
      });
      // 水雾呼吸
      if (fx.mist) fx.mist.material.opacity = .12 + Math.sin(f.t * 1.6) * .06;
    }
  }

  // ---------- 放置 / 收纳 / 仓库 ----------
  function canPay(cost) {
    return Object.keys(cost).every(function (k) { return (S.res[k] || 0) >= cost[k]; });
  }
  function payHomeCost(cost, refund) {
    Object.keys(cost).forEach(function (k) {
      var n = refund ? Math.floor(cost[k] / 2) : cost[k];
      S.res[k] = (S.res[k] || 0) + (refund ? n : -n);
    });
  }
  function homeCanPlace(b, rot, cellKey, ignoreId) {
    var c = homeCtx();
    var p = cellKey.split(','), gx = +p[0], gz = +p[1];
    var f = b.foot || { w: 1, d: 1 };
    var w = f.w, d = f.d;
    if (rot % 4 === 1 || rot % 4 === 3) { var t = w; w = d; d = t; }
    var x0 = gx - Math.floor((w - 1) / 2), z0 = gz - Math.floor((d - 1) / 2);
    if (x0 < 0 || z0 < 0 || x0 + w > c.gw || z0 + d > c.gh) return { ok: false, msg: '超出可建造范围' };
    var occ = homeOccMap(c.floor);
    if (b.mount) {
      // 窗户：只能装在已有的家具上，不占用格子也不产生碰撞
      var host = occ[cellKey];
      if (!host || host.id === ignoreId) return { ok: false, msg: '窗户只能装在别的家具上' };
      return { ok: true, host: host };
    }
    for (var i = 0; i < w; i++) for (var j = 0; j < d; j++) {
      var other = occ[homeKey(x0 + i, z0 + j)];
      if (other && other.id !== ignoreId) return { ok: false, msg: '这一格已经有家具了' };
    }
    var boxes = homeBoxesFor(b, rot, cellKey);
    for (var bi = 0; bi < boxes.length; bi++) {
      var bx = boxes[bi];
      if (playerSprite && Math.abs(playerSprite.position.x - bx.x) < bx.hx + .55 && Math.abs(playerSprite.position.z - bx.z) < bx.hz + .55) {
        return { ok: false, msg: '你站的位置放不下' };
      }
      for (var ci = 0; ci < colliders.length; ci++) {
        var o = colliders[ci];
        if (o.homeId === ignoreId) continue;
        if (Math.abs(o.x - bx.x) < o.hx + bx.hx + .04 && Math.abs(o.z - bx.z) < o.hz + bx.hz + .04) {
          return { ok: false, msg: '和别的东西贴太近了' };
        }
      }
    }
    return { ok: true, host: null };
  }
  function homePlaceAt(cellKey, key, rot, itemId) {
    var b = homeBuildById(key);
    if (!b) return false;
    var chk = homeCanPlace(b, rot, cellKey, itemId);
    if (!chk.ok) { toast(chk.msg, 'red'); return false; }
    var item = itemId != null ? homeItemById(itemId) : null;
    if (!item) {
      if (!canPay(b.cost)) { toast('材料不足 · ' + costLabel(b.cost), 'red'); return false; }
      payHomeCost(b.cost, false);
      item = { id: S.home.nextId++, key: b.key, cell: cellKey, rot: rot || 0, floor: homeFloor(), host: null };
      S.home.items.push(item);
    } else {
      item.cell = cellKey; item.rot = rot || 0; item.floor = homeFloor();
      item.host = chk.host ? chk.host.cell : null;
    }
    if (b.mount && chk.host) item.host = chk.host.cell;
    if (itemId != null) storeSelId = null;   // 仓库物品放下后取消选中，避免下一次误用
    S.home.built = S.home.items.filter(function (o) { return o.cell != null; }).length;
    buildHomeMesh(item);
    save(true); renderRes(); refreshBuildBar();
    toast('已放置：' + b.name + (rot ? ' · 旋转 ' + rot * 45 + '°' : ''), 'gold');
    return true;
  }
  function placeHome(c) { return homePlaceAt(c.key, buildSel, buildRot, null); }
  // 右键：把这件家具收进仓库（不消耗、不返还，物件本身进仓库）
  function storeHomeAt(c) {
    var it = homeItemAt(homeFloor(), c.key);
    if (!it) { toast('这里没有家具 · 左键放置', 'red'); return false; }
    lastStore = { id: it.id, key: it.key, cell: it.cell };
    var b = homeBuildById(it.key);
    var hostCell = it.cell;
    removeHomeMesh(it.id);
    var detached = [];
    // 房子被收走：里面的家具一起回仓库，避免孤立数据
    if (b && b.door) {
      S.home.items.forEach(function (o) {
        if (isHouseFloor(o.floor, hostCell)) { o.floor = 'farm'; o.cell = null; o.host = null; detached.push(o.id); }
      });
    }
    // 装在这件家具上的窗户一起回仓库
    S.home.items.forEach(function (o) {
      if (o !== it && o.host && o.host === hostCell && o.floor === it.floor) { o.cell = null; o.host = null; detached.push(o.id); }
    });
    lastStore.detached = detached;
    it.cell = null; it.host = null;
    S.home.built = S.home.items.filter(function (o) { return o.cell != null; }).length;
    save(true); renderRes(); refreshBuildBar();
    toast('已收进仓库：' + (b ? b.name : '家具') + ' · 从下方仓库拖回地图即可', 'gold');
    return true;
  }
  // 仓库里出售（返还一半材料）
  function sellStoreItem(id) {
    var it = homeItemById(id);
    if (!it || it.cell != null) return false;
    var b = homeBuildById(it.key);
    if (b) payHomeCost(b.cost, true);
    S.home.items = S.home.items.filter(function (o) { return o.id !== id; });
    save(true); renderRes(); refreshBuildBar();
    toast('已出售，返还一半材料', 'gold');
    return true;
  }
  function storeToWarehouse(id) {
    var it = homeItemById(id);
    if (!it || it.cell == null) return false;
    removeHomeMesh(it.id);
    it.cell = null; it.host = null;
    save(true); refreshBuildBar();
    return true;
  }

  // ---------- 建造模式 UI ----------
  function disposeHomeGhost() {
    if (homeGhost) { world.remove(homeGhost); homeGhost = null; }
    if (homeGhostTile) { world.remove(homeGhostTile); homeGhostTile = null; }
    if (homeBlockGhost) { world.remove(homeBlockGhost); homeBlockGhost = null; }
    homeBlockGhostCell = null;
    homeGhostCell = null;
  }
  // 方块预览：半透明红色立方体（不是家具/栅栏）
  function makeBlockGhost() {
    if (homeBlockGhost) { world.remove(homeBlockGhost); homeBlockGhost = null; }
    if (!buildMode || S.zone !== 'farm' || !selBlockKey) return;
    var c = C.home.cell * .96;
    homeBlockGhost = new THREE.Mesh(new THREE.BoxGeometry(c, c, c),
      new THREE.MeshBasicMaterial({ color: 0xff4d4d, transparent: true, opacity: .38, depthWrite: false }));
    homeBlockGhost.visible = false;
    world.add(homeBlockGhost);
  }
  // 鼠标指向哪里就放哪里：先命中已有方块（按命中面决定堆叠/相邻），否则落在地面 Y=0
  function pickHomeBlockTarget() {
    var hits = [];
    if (homeBlockGroup && homeBlockGroup.children.length) hits = hits.concat(raycaster.intersectObjects(homeBlockGroup.children, false));
    if (homeGround) hits = hits.concat(raycaster.intersectObject(homeGround, false));
    if (!hits.length) return null;
    hits.sort(function (a, b) { return a.distance - b.distance; });
    var hit = hits[0];
    if (hit.object === homeGround || !hit.object.userData || hit.object.userData.blockId == null) {
      var c = homeCellAt(hit.point);
      return c ? { x: c.x, z: c.z, y: 0, key: c.key } : null;
    }
    var b = blockById(hit.object.userData.blockId);
    if (!b) return null;
    var ctx = homeCtx(), cc = C.home.cell;
    var cx = ctx.ox + (b.x + .5) * cc, cz = ctx.oz + (b.z + .5) * cc;
    var lx = hit.point.x - cx, lz = hit.point.z - cz, ly = hit.point.y - (b.y + .5) * cc;
    var ax = Math.abs(lx), az = Math.abs(lz), ay = Math.abs(ly);
    var nx = b.x, ny = b.y, nz = b.z;
    if (ay >= ax && ay >= az) ny = b.y + (ly >= 0 ? 1 : -1);        // 命中上/下面 → 往上叠 / 往下垫
    else if (ax >= az) nx = b.x + (lx >= 0 ? 1 : -1);               // 命中侧面 → 贴着放
    else nz = b.z + (lz >= 0 ? 1 : -1);
    if (nx < 0 || nz < 0 || nx >= ctx.gw || nz >= ctx.gh) return null;
    return { x: nx, z: nz, y: ny, key: homeKey(nx, nz) };
  }
  // 鼠标下方最近的已有方块（右键挖掘用）
  function pickHomeBlockUnderCursor() {
    if (!homeBlockGroup || !homeBlockGroup.children.length) return null;
    var hits = raycaster.intersectObjects(homeBlockGroup.children, false);
    if (!hits.length) return null;
    return blockById(hits[0].object.userData.blockId);
  }
  function applyBlockGhostTarget(t) {
    if (!homeBlockGhost || !buildMode || S.zone !== 'farm' || !selBlockKey) return;
    if (!t) { homeBlockGhost.visible = false; homeBlockGhostCell = null; return; }
    homeBlockGhostCell = t;
    homeGhostTargetY = t.y;
    var hl = document.getElementById('bb-height');
    if (hl) hl.textContent = t.y;
    var p = homeCenter(t.x, t.z);
    homeBlockGhost.position.set(p.x, (t.y + .5) * C.home.cell, p.z);
    var occupied = !!blockAt(t.x, t.y, t.z);
    homeBlockGhost.material.color.setHex(occupied ? 0xffffff : 0xff4d4d);
    homeBlockGhost.material.opacity = occupied ? .16 : .38;
    homeBlockGhost.visible = true;
  }
  // 按当前 raycaster 指向刷新预览
  function updateBlockGhost() {
    if (!homeBlockGhost || !buildMode || S.zone !== 'farm' || !selBlockKey) return;
    applyBlockGhostTarget(pickHomeBlockTarget());
  }
  function makeHomeGhost() {
    disposeHomeGhost();
    if (!buildMode || S.zone !== 'farm' || !homeGround) return;
    var b = homeBuildById(buildSel);
    if (!b) return;
    homeGhost = homeMeshFor(b.shape || b.key, b.color);
    homeGhost.traverse(function (o) {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      o.material.transparent = true;
      o.material.opacity = .5;
      o.material.depthWrite = false;
      if (o.material.color) o.material.color.setHex(b.color);
    });
    homeGhost.visible = false;
    world.add(homeGhost);
    var f = b.foot || { w: 1, d: 1 };
    var w = f.w, d = f.d;
    if (buildRot % 4 === 1 || buildRot % 4 === 3) { var t = w; w = d; d = t; }
    homeGhostTile = new THREE.Mesh(new THREE.PlaneGeometry(C.home.cell * w * .94, C.home.cell * d * .94),
      new THREE.MeshBasicMaterial({ color: 0x64d6a0, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }));
    homeGhostTile.rotation.x = -Math.PI / 2;
    homeGhostTile.visible = false;
    world.add(homeGhostTile);
  }
  function updateHomeGhost(point) {
    if (!buildMode || S.zone !== 'farm' || !homeGhost) return;
    var cell = homeCellAt(point);
    homeGhostCell = cell;
    if (!cell) { homeGhost.visible = false; if (homeGhostTile) homeGhostTile.visible = false; return; }
    var p = homeCenter(cell.x, cell.z);
    homeGhost.position.set(p.x, .015, p.z);
    homeGhost.rotation.y = buildRot * Math.PI / 4;
    homeGhost.visible = true;
    if (homeGhostTile) {
      homeGhostTile.position.set(p.x, .03, p.z);
      homeGhostTile.visible = true;
      var b = homeBuildById(buildSel);
      var chk = b ? homeCanPlace(b, buildRot, cell.key, null) : { ok: false };
      var affordable = b ? canPay(b.cost) : false;
      homeGhostTile.material.color.setHex(chk.ok && affordable ? 0x64d6a0 : 0xc45b5b);
    }
  }
  function costLabel(cost) {
    if (!Object.keys(cost).length) return '免费';
    return Object.keys(cost).map(function (k) {
      return ({ coin: '缄默币', dust: '三星碎片', polish: '洗练剂', crystal: '残响结晶' }[k] || k) + ' ×' + cost[k];
    }).join(' · ');
  }
  // 建造模式滚轮：轮换方块材料（不缩放画面）
  function cycleBlockMat(dir) {
    var mats = C.home.blockMats || [];
    if (!mats.length) return;
    var idx = -1;
    for (var i = 0; i < mats.length; i++) if (mats[i].key === selBlockKey) { idx = i; break; }
    if (idx < 0) idx = dir > 0 ? -1 : 0;
    idx = ((idx + dir) % mats.length + mats.length) % mats.length;
    var m = mats[idx];
    selBlockKey = m.key; storeSelId = null; buildSel = '';
    disposeHomeGhost(); makeBlockGhost(); refreshBuildBar();
    if (homeBlockGhostCell) applyBlockGhostTarget(homeBlockGhostCell);
    toast('方块：' + m.name + ' · 持有 ' + (S.home.blockInv[m.key] || 0) + '（滚轮切换）', 'gold');
  }
  // 当前选中的方块材料
  function selMatName() {
    var m = blockMat(selBlockKey); return m ? m.name : '';
  }
  function refreshBuildBar() {
    var bar = $('#build-bar'); if (!bar) return;
    var kinds = C.home.builds.map(function (b) {
      return '<button class="bb ' + (buildSel === b.key ? 'on' : '') + '" data-build="' + b.key + '" title="' + esc(b.desc) + '">' +
        esc(b.name) + ' <small>' + costLabel(b.cost) + '</small></button>';
    }).join('');
    var store = homeStoreItems();
    var storeHtml = store.length
      ? store.map(function (it) {
        var b = homeBuildById(it.key);
        var stepDeg = (b && b.foot && (b.foot.w > 1 || b.foot.d > 1)) ? 90 : 45;
        return '<div class="bs-item ' + (storeSelId === it.id ? 'on' : '') + '" draggable="true" data-store="' + it.id + '" title="拖到地图上放置 · 点「×」出售">' +
          '<b>' + esc(b ? b.name : '家具') + '</b>' +
          '<small>' + (it.rot ? '旋转 ' + it.rot * stepDeg + '°' : '未旋转') + '</small>' +
          '<i class="bs-sell" data-sell="' + it.id + '" title="出售，返还一半材料">×</i></div>';
      }).join('')
      : '<span class="bs-empty">仓库是空的 · 右键地图上的家具可以收进来</span>';
    var mats = C.home.blockMats.map(function (m) {
      var inv = S.home.blockInv[m.key] || 0;
      return '<button class="bb mat ' + (selBlockKey === m.key ? 'on' : '') + '" data-mat="' + m.key + '" title="点击选中 · 再点一次购买 1 个 · 左键放地图 · 右键挖掉">' +
        '<i style="background:#' + m.color.toString(16).padStart(6, '0') + '"></i>' + esc(m.name) +
        '<small>持有 ' + inv + ' · ' + m.price + ' 黑市币</small></button>';
    }).join('');
    // 面板默认收成一条窄栏（不挡地图、不再错位）；点按钮再展开完整内容
    var show = buildBarOpen;
    bar.innerHTML =
      '<div class="bb-line bb-mini"><button class="bb" id="bar-toggle" title="展开 / 收起建造面板">' + (buildBarOpen ? '收起 ▼' : '展开 ▲') + '</button>' +
      '<span class="bb-matlabel">方块：<b>' + esc(selMatName() || '—') + '</b>（滚轮切换）· 持有 <b>' + (S.home.blockInv[selBlockKey] || 0) + '</b></span>' +
      '<span class="bb-matlabel">空间：<b>' + (interior.active ? houseLevelName(interior.level || 0) : '家园全域') + '</b></span>' +
      '<span class="bb-matlabel">高度 <b id="bb-height">' + (homeGhostTargetY | 0) + '</b></span>' +
      '<button class="bb exit" id="build-exit">退出</button></div>' +
      (show ?
        '<div class="bb-line">' + kinds + '</div>' +
        '<div class="bb-line bb-mats"><span class="bb-matlabel">方块材料 · 黑市币 <b>' + S.res.black + '</b></span>' + mats +
        '<button class="bb" id="black-exchange">缄默币 5000 → 黑市币 500</button></div>' +
        '<div class="bb-store"><div class="bs-head">家具仓库 <span>' + store.length + ' 件 · 拖到地图上放置 · 点「×」出售</span></div>' +
        '<div class="bs-list">' + storeHtml + '</div></div>'
        : '');
    var tg = $('#bar-toggle');
    if (tg) tg.onclick = function () { buildBarOpen = !buildBarOpen; refreshBuildBar(); };
    var be = $('#black-exchange');
    if (be) be.onclick = function () {
      if (S.res.coin < 5000) { toast('缄默币不足', 'red'); return; }
      S.res.coin -= 5000; S.res.black += 500;
      save(true); renderRes(); refreshBuildBar();
      toast('兑换成功 · 黑市币 +500', 'gold');
    };
    $$('[data-mat]').forEach(function (el) {
      el.onclick = function () {
        var k = el.dataset.mat;
        if (selBlockKey === k) buyHomeBlock(k, 1);
        else {
          selBlockKey = k; storeSelId = null; buildSel = '';
          disposeHomeGhost(); makeBlockGhost(); refreshBuildBar();
          if (homeBlockGhostCell) applyBlockGhostTarget(homeBlockGhostCell);
        }
      };
    });
    $$('[data-build]').forEach(function (el) {
      el.onclick = function () {
        buildSel = el.dataset.build;
        storeSelId = null; selBlockKey = null;
        if (homeBlockGhost) { world.remove(homeBlockGhost); homeBlockGhost = null; }
        refreshBuildBar(); makeHomeGhost();
        if (homeGhostCell) updateHomeGhost(homeCenter(homeGhostCell.x, homeGhostCell.z));
      };
    });
    $$('[data-sell]').forEach(function (el) {
      el.onclick = function (e) { e.stopPropagation(); sellStoreItem(+el.dataset.sell); };
    });
    $$('[data-store]').forEach(function (el) {
      el.onclick = function () {
        var id = +el.dataset.store;
        storeSelId = storeSelId === id ? null : id;
        refreshBuildBar();
      };
      el.ondragstart = function (e) {
        dragItemId = +el.dataset.store;
        storeSelId = dragItemId;
        var di = homeItemById(dragItemId);
        if (di) { buildSel = di.key; buildRot = di.rot || 0; makeHomeGhost(); }
        try { e.dataTransfer.setData('text/plain', String(dragItemId)); e.dataTransfer.effectAllowed = 'copy'; } catch (err) { }
      };
      el.ondragend = function () { dragItemId = null; };
    });
    var ex = $('#build-exit');
    if (ex) ex.onclick = function () { toggleBuild(false); };
  }
  // 拖拽落到 3D 地图上
  function homeDropFromEvent(e) {
    if (dragItemId == null || !homeGround) return;
    var it = homeItemById(dragItemId);
    if (!it) return;
    ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
    ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    var hit = raycaster.intersectObject(homeGround, false);
    if (!hit.length) return;
    var cell = homeCellAt(hit[0].point);
    if (!cell) return;
    homePlaceAt(cell.key, it.key, it.rot || 0, it.id);
    dragItemId = null;
    storeSelId = null;
    refreshBuildBar();
  }
  // R 键：旋转；多格家具按 90° 步进，单格按 45°
  function rotateBuild() {
    if (!buildMode || S.zone !== 'farm') { toast('建造模式下才能旋转家具（B 键进入建造）', 'red'); return; }
    var cur = buildSel ? homeBuildById(buildSel) : null;
    var step = cur && cur.foot && (cur.foot.w > 1 || cur.foot.d > 1) ? 2 : 1;
    if (homeGhostCell) {
      var it = homeItemAt(homeFloor(), homeGhostCell.key);
      if (it) {
        var ib = homeBuildById(it.key);
        var istep = ib && ib.foot && (ib.foot.w > 1 || ib.foot.d > 1) ? 2 : 1;
        var nr = (it.rot + istep) % 8;
        var chk = homeCanPlace(ib, nr, it.cell, it.id);
        if (!chk.ok) { toast('这个角度放不下：' + chk.msg, 'red'); return; }
        it.rot = nr;
        removeHomeMesh(it.id);
        buildHomeMesh(it);
        save(true);
        toast('已旋转 ' + nr * 45 + '°', 'gold');
        return;
      }
    }
    buildRot = (buildRot + step) % 8;
    makeHomeGhost();
    if (homeGhostCell) updateHomeGhost(homeCenter(homeGhostCell.x, homeGhostCell.z));
    toast('放置角度 ' + buildRot * 45 + '° · R 继续旋转', 'gold');
  }
  function toggleBuild(on) {
    if (on && S.zone !== 'farm') { toast('家园构造只在第五地图「静默田垄」开放', 'red'); return; }
    buildMode = !!on;
    document.body.classList.toggle('build-mode', buildMode);
    if (!buildMode) { buildSel = ''; selBlockKey = null; storeSelId = null; disposeHomeGhost(); }
    else if (!buildSel || !homeBuildById(buildSel)) buildSel = (C.home.builds[0] || {}).key || '';
    if (homeGridMesh) homeGridMesh.visible = buildMode;
    var bar = $('#build-bar'), tip = $('#build-tip');
    if (bar) bar.classList.toggle('show', buildMode);
    if (tip) tip.classList.toggle('show', buildMode);
    if (buildMode) {
      refreshBuildBar(); if (selBlockKey) { disposeHomeGhost(); makeBlockGhost(); } else makeHomeGhost();
      toast('建造模式：滚轮切换方块 · 左键放置 · 右键挖掉 · R 旋转 · B 退出', 'gold');
    }
  }

  // ---------- 单件家具预览出图（调试 / 图鉴用） ----------
  var pieceRenderer = null;
  function pieceShot(key) {
    var b = homeBuildById(key);
    if (!b) return '';
    try {
      if (!pieceRenderer) {
        pieceRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        pieceRenderer.setSize(420, 420);
        pieceRenderer.setPixelRatio(1);
        pieceRenderer.outputEncoding = THREE.sRGBEncoding;
      }
      var sc = new THREE.Scene();
      sc.add(new THREE.AmbientLight(0xffffff, .58));
      var d1 = new THREE.DirectionalLight(0xffffff, .95); d1.position.set(3, 6, 4); sc.add(d1);
      var d2 = new THREE.DirectionalLight(0x8090b0, .45); d2.position.set(-4, 3, -3); sc.add(d2);
      var g = homeMeshFor(b.shape || b.key, b.color);
      sc.add(g);
      var box = new THREE.Box3().setFromObject(g);
      var size = box.getSize(new THREE.Vector3());
      var ctr = box.getCenter(new THREE.Vector3());
      var maxDim = Math.max(size.x, size.y, size.z, .8);
      var cam = new THREE.PerspectiveCamera(32, 1, .1, 120);
      var dist = maxDim * 2.0;
      cam.position.set(ctr.x + dist * .72, ctr.y + dist * .58, ctr.z + dist * .95);
      cam.lookAt(ctr);
      pieceRenderer.setClearColor(0x1a1f28, 1);
      pieceRenderer.render(sc, cam);
      var url = pieceRenderer.domElement.toDataURL('image/png');
      sc.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
      });
      return url;
    } catch (e) { console.warn('piece render failed', e); return ''; }
  }

  // ---------- 房子内部空间 ----------
  function houseItemAtDoor() {
    if (S.zone !== 'farm' || interior.active || !playerSprite) return null;
    var best = null;
    homeItemsOf('farm').forEach(function (it) {
      var b = homeBuildById(it.key);
      if (!b || !b.door) return;
      var p = homeDoorPos(it);
      var d = Math.hypot(playerSprite.position.x - p.x, playerSprite.position.z - p.z);
      if (d < 2.4 && (!best || d < best.d)) best = { item: it, d: d };
    });
    return best;
  }
  function enterHouse(item) {
    if (!item) return;
    interior = { active: true, key: item.cell, level: 0, arrival: 'door' };
    buildZone('farm');
    toast('灰壁小屋 · 一层 · 30×30 格，楼梯通往地下室与二层', 'gold');
  }
  function exitHouse() {
    if (!interior.active) return;
    var key = interior.key;
    interior = { active: false, key: '', level: 0, arrival: 'door' };
    buildZone('farm');
    var it = homeItemAt('farm', key);
    if (it && playerSprite) {
      var p = homeDoorPos(it);
      playerSprite.position.set(p.x, 1.5, p.z);
      playerPos.copy(playerSprite.position);
      vy = 0; grounded = true; jumpT = 0;
    }
    toast('回到田垄', 'gold');
  }
  function houseLevelName(level) {
    return level < 0 ? '地下室' : level > 0 ? '二层' : '一层';
  }
  // 两条固定楼梯井：右侧通二层，左侧通地下室；切层后仍在对应楼梯口。
  function houseStairPoint(shaft) {
    var r = C.home.room, cl = C.home.cell;
    return {
      x: (shaft === 'up' ? 1 : -1) * (r.w * cl / 2 - 3 * cl),
      z: -r.h * cl / 2 + 3 * cl
    };
  }
  function houseStairsHere() {
    if (!interior.active) return [];
    var lv = interior.level || 0;
    if (lv === 0) return [
      { shaft: 'up', target: 1, verb: '上楼', label: '楼梯 · 上至二层' },
      { shaft: 'down', target: -1, verb: '下楼', label: '楼梯 · 下至地下室' }
    ];
    if (lv > 0) return [{ shaft: 'up', target: 0, verb: '下楼', label: '楼梯 · 返回一层' }];
    return [{ shaft: 'down', target: 0, verb: '上楼', label: '楼梯 · 返回一层' }];
  }
  function changeHouseFloor(stair) {
    if (!interior.active || !stair || stair.target === (interior.level || 0)) return;
    fadeSwap(function () {
      interior.level = stair.target;
      interior.arrival = stair.shaft;
      buildZone('farm');
    });
    toast(stair.verb + ' · ' + houseLevelName(stair.target), 'gold');
  }
  function addHouseStair(stair) {
    var p = houseStairPoint(stair.shaft), g = new THREE.Group();
    var mat = new THREE.MeshStandardMaterial({ color: 0x76614c, roughness: .92 });
    var railMat = new THREE.MeshStandardMaterial({ color: 0xb89a68, roughness: .75 });
    for (var i = 0; i < 10; i++) {
      var sh = .36 * (i + 1);
      var step = new THREE.Mesh(new THREE.BoxGeometry(2.5, sh, .54), mat);
      step.position.set(0, sh / 2, 2.45 - i * .54);
      g.add(step);
    }
    [-1, 1].forEach(function (sd) {
      var rail = new THREE.Mesh(new THREE.BoxGeometry(.1, .12, 5.8), railMat);
      rail.position.set(sd * 1.32, 2.05, 0);
      rail.rotation.x = -.56;
      g.add(rail);
    });
    g.position.set(p.x, 0, p.z);
    world.add(g);
    addLabel(g, stair.label, 4.15, '#f6c177');
    colliders.push({ x: p.x, z: p.z, hx: 1.35, hz: 2.95, houseStair: true });
  }
  function buildInteriorWorld() {
    var r = C.home.room, cl = C.home.cell;
    var w = r.w * cl, h = r.h * cl, lv = interior.level || 0;
    var bg = lv < 0 ? 0x100f16 : lv > 0 ? 0x1c1720 : 0x14111a;
    var floorColor = lv < 0 ? 0x3d3942 : lv > 0 ? 0x685442 : 0x5a4636;
    scene.background = new THREE.Color(bg);
    scene.fog = new THREE.FogExp2(bg, .008);
    // 每次只构建当前层，避免上层地板遮住一层；三层共用 15 格总高，每层 5 格。
    var floor = new THREE.Mesh(new THREE.BoxGeometry(w, .3, h),
      new THREE.MeshStandardMaterial({ color: floorColor, roughness: 1 }));
    floor.position.y = -.15; world.add(floor);
    var rug = new THREE.Mesh(new THREE.PlaneGeometry(w - 2.4, h - 2.4),
      new THREE.MeshStandardMaterial({ color: floorColor, roughness: 1 }));
    rug.rotation.x = -Math.PI / 2; rug.position.y = .005; world.add(rug);
    var wallMat = new THREE.MeshStandardMaterial({ color: lv < 0 ? 0x302d35 : 0x3d342c, roughness: 1 });
    var lh = r.levelH || 7.5, th = .3, wh = lh;
    var back = new THREE.Mesh(new THREE.BoxGeometry(w, wh, th), wallMat);
    back.position.set(0, wh / 2, -h / 2); world.add(back);
    [-1, 1].forEach(function (sd) {
      var side = new THREE.Mesh(new THREE.BoxGeometry(th, wh, h), wallMat);
      side.position.set(sd * (w / 2), wh / 2, 0); world.add(side);
    });
    var segW = (w - cl) / 2, frontH = .65;
    [-1, 1].forEach(function (sd) {
      // 镜头所在的一侧只保留矮墙沿，防止高墙把刚进门的角色与房间完全挡住。
      var seg = new THREE.Mesh(new THREE.BoxGeometry(segW, frontH, th), wallMat);
      seg.position.set(sd * (cl / 2 + segW / 2), frontH / 2, h / 2); world.add(seg);
    });
    var amb = new THREE.AmbientLight(0xffffff, lv < 0 ? .45 : .62); world.add(amb);
    var lamp = new THREE.PointLight(0xffd9a0, lv < 0 ? .8 : 1.25, 65, 2);
    lamp.position.set(0, lh - .4, 0); world.add(lamp);
    [-1, 1].forEach(function (sd) {
      var beam = new THREE.Mesh(new THREE.BoxGeometry(w, .18, .18), wallMat);
      beam.position.set(0, lh - .14, sd * (h / 2 - .2)); world.add(beam);
    });
    // 碰撞：四面墙；一层门洞可以靠近房门交互，但不能直接走出场景。
    colliders.push({ x: 0, z: -h / 2, hx: w / 2, hz: th / 2 });
    colliders.push({ x: -w / 2, z: 0, hx: th / 2, hz: h / 2 });
    colliders.push({ x: w / 2, z: 0, hx: th / 2, hz: h / 2 });
    [-1, 1].forEach(function (sd) {
      colliders.push({ x: sd * (cl / 2 + segW / 2), z: h / 2, hx: segW / 2, hz: th / 2 });
    });
    houseStairsHere().forEach(addHouseStair);

    var startX = 0, startZ = h / 2 - 2.2;
    if (interior.arrival === 'up' || interior.arrival === 'down') {
      var sp = houseStairPoint(interior.arrival);
      startX = sp.x; startZ = sp.z + 4.3;
    }
    var cc = byId(S.team[S.active]) || C.characters[0];
    var cpmat = new THREE.SpriteMaterial({ map: portraitTexture(cc), transparent: true, depthWrite: false });
    playerSprite = new THREE.Sprite(cpmat);
    playerSprite.scale.set(2.0, 3.0, 1);
    playerPos.set(startX, 1.5, startZ);
    playerSprite.position.copy(playerPos); world.add(playerSprite);
    if (window.Char3D && window.Char3D.enabled) Char3D.attach(playerSprite, cc, { centerY: 1.5, height: 3 });
    playerLabel = addLabel(playerSprite, cc.name, 1.95, cc.c1);
    playerShadow = new THREE.Mesh(new THREE.CircleGeometry(.62, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .45 }));
    playerShadow.rotation.x = -Math.PI / 2; playerShadow.position.set(startX, .03, startZ); world.add(playerShadow);
    playerRing = new THREE.Mesh(new THREE.RingGeometry(.72, .82, 28), new THREE.MeshBasicMaterial({ color: 0xf6c177, transparent: true, opacity: .55, side: THREE.DoubleSide }));
    playerRing.rotation.x = -Math.PI / 2; playerRing.position.set(startX, .04, startZ); world.add(playerRing);
    createCompanions();
    if (lv === 0) addNpc('房门', 0, h / 2 - 1.1, '#f6c177', 'houseExit', 1.8);
    // 每层有独立的家具 / 方块 floor key，建造内容互不混叠。
    buildHomeWorld();
  }

  function buildFarmWorld() {
    C.farm.plots.forEach(function (p) {
      if (p.ox == null) { p.ox = p.x; p.oz = p.z; } // 记住原始坐标，避免每次进农场都被越推越远
      var fp = freeSpot(p.ox, p.oz, 1.15); p.x = fp.x; p.z = fp.z;
      var g = new THREE.Group();
      var soil = new THREE.Mesh(new THREE.BoxGeometry(1.7, .22, 1.7), new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1 }));
      soil.position.y = .11; g.add(soil);
      var sprout = new THREE.Mesh(new THREE.ConeGeometry(.36, .95, 6), new THREE.MeshStandardMaterial({ color: 0x9fd88a, emissive: 0x203820, emissiveIntensity: .35 }));
      sprout.position.y = .62; sprout.visible = false; g.add(sprout);
      var ring = new THREE.Mesh(new THREE.RingGeometry(.86, .98, 24), new THREE.MeshBasicMaterial({ color: 0x9fd88a, transparent: true, opacity: .5, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring);
      g.position.set(p.x, 0, p.z);
      var node = { id: 'plot_' + p.id, kind: 'plot', plotId: p.id, label: '农田 ' + p.id.slice(1), x: p.x, z: p.z, respawn: 0 };
      [soil, sprout].forEach(function (m) { m.userData.nodeId = node.id; });
      g.userData = { node: node, kind: 'plot', plotId: p.id, sprout: sprout, ring: ring, phase: Math.random() * 6 };
      world.add(g); nodeMeshes.push(g); farmMeshes.push(g); activeNodes.push(node);
      addLabel(g, node.label, 1.55, '#9fd88a');
    });
    C.farm.fishing.spots.forEach(function (s) {
      if (s.ox == null) { s.ox = s.x; s.oz = s.z; }
      var fp = freeSpot(s.ox, s.oz, 1.8); s.x = fp.x; s.z = fp.z;
      var g = new THREE.Group();
      var water = new THREE.Mesh(new THREE.CircleGeometry(1.5, 28), new THREE.MeshStandardMaterial({ color: 0x2b6f8c, emissive: 0x123f55, emissiveIntensity: .5, roughness: .25, transparent: true, opacity: .9 }));
      water.rotation.x = -Math.PI / 2; water.position.y = .05; g.add(water);
      var ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.62, 28), new THREE.MeshBasicMaterial({ color: 0x79bcd6, transparent: true, opacity: .5, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = .04; g.add(ring);
      var bob = new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 8), new THREE.MeshBasicMaterial({ color: 0xf6c177 }));
      bob.position.y = .28; bob.visible = false; g.add(bob);
      water.userData.nodeId = 'fish_' + s.id; bob.userData.nodeId = 'fish_' + s.id;
      g.position.set(s.x, 0, s.z);
      var node = { id: 'fish_' + s.id, kind: 'fish', spotId: s.id, label: '水湾 ' + s.id.slice(1), x: s.x, z: s.z, respawn: 0 };
      g.userData = { node: node, kind: 'fish', spotId: s.id, bob: bob, ring: ring, phase: Math.random() * 6 };
      world.add(g); nodeMeshes.push(g); fishMeshes.push(g); activeNodes.push(node);
      addLabel(g, node.label, 1.5, '#79bcd6');
    });
    refreshFarmVisuals();
  }

  function updateFishAlerts() {
    var layer = $('#fish-alert-layer'); if (!layer) return;
    var pending = C.farm.fishing.spots.filter(function (s) {
      var t = S.farm.casts[s.id] || 0;
      return t > 0 && t <= Date.now();
    });
    layer.innerHTML = pending.map(function (s) {
      return '<div class="fish-alert">❗ 水湾 ' + s.id.slice(1) + ' 有鱼上钩 · 按 E 收竿</div>';
    }).join('');
  }
  function refreshFarmVisuals() {
    farmMeshes.forEach(function (g) {
      var st = plotStage(g.userData.plotId), sp = g.userData.sprout;
      var sd = st.seed ? seedDef(st.seed) : null;
      sp.visible = !!sd;
      if (sd) {
        sp.material.color.set(sd.color);
        var f = st.key === 'ready' ? 1 : st.key === 'growing' ? .58 : .3;
        sp.scale.set(f, f, f);
        g.userData.ring.material.color.set(st.key === 'ready' ? 0xf6c177 : 0x9fd88a);
      } else g.userData.ring.material.color.set(0x9fd88a);
    });
    fishMeshes.forEach(function (g) {
      var id = g.userData.spotId;
      g.userData.bob.visible = !!(S.farm.casts[id] && S.farm.casts[id] > Date.now());
    });
    nodeMeshes.forEach(function (g) {
      var n = g.userData && g.userData.node;
      if (!n || n.kind !== 'cage' || !g.userData.ring) return;
      var info = cageInfo(n.cageId);
      g.userData.ring.material.color.set(info ? 0xf6c177 : 0x9fd8ef);
      g.userData.ring.material.opacity = info ? .72 : .4;
    });
  }

  // 世界特殊节点：残响裂隙（收容）、回声带事件、农场寄养笼
  var RIFT_SPOTS = {
    surface: [{ x: -10, z: 8.5 }, { x: 10.5, z: -9 }],
    echo: [{ x: -10.5, z: 1.5 }, { x: 10, z: 9.5 }],
    abyss: [{ x: -9.5, z: -9.5 }, { x: 9.5, z: 2.5 }],
    corridor: [{ x: 9.5, z: 9.5 }, { x: -9.5, z: 2.5 }]
  };
  function addRiftNode(x, z, color) {
    var g = new THREE.Group();
    var core = new THREE.Mesh(new THREE.IcosahedronGeometry(.46, 0),
      new THREE.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: .85, transparent: true, opacity: .85, roughness: .3 }));
    core.position.y = .95; g.add(core);
    var shell = new THREE.Mesh(new THREE.TorusGeometry(.62, .045, 8, 26),
      new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: .7 }));
    shell.position.y = .95; shell.rotation.x = Math.PI / 2; g.add(shell);
    return { g: g, core: core, shell: shell };
  }
  function addEventNode(x, z, color) {
    var g = new THREE.Group();
    var shard = new THREE.Mesh(new THREE.ConeGeometry(.24, .95, 5),
      new THREE.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: .55, transparent: true, opacity: .78 }));
    shard.position.y = .85; shard.rotation.z = .25; g.add(shard);
    var halo = new THREE.Mesh(new THREE.RingGeometry(.42, .52, 20),
      new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: .55, side: THREE.DoubleSide }));
    halo.position.y = .06; halo.rotation.x = -Math.PI / 2; g.add(halo);
    return { g: g, shard: shard, halo: halo };
  }
  function buildSpecialNodes(id) {
    var isFarm = id === 'farm', isRogue = id === 'rogue', isDungeon = id === 'dungeon';
    if (isRogue || isDungeon) return;
    // 残响裂隙：世界区块各 2 处
    (RIFT_SPOTS[id] || []).forEach(function (p, i) {
      var made = addRiftNode(p.x, p.z, 0xb794f4);
      var node = { id: 'rift_' + id + '_' + i, kind: 'rift', zone: id, label: '残响裂隙', x: p.x, z: p.z, respawn: C.resonance.rift.respawn };
      made.g.position.set(p.x, 0, p.z);
      made.g.userData = { node: node, ring: made.shell, phase: Math.random() * 6, mesh: made.core };
      made.g.traverse(function (o) { if (o.isMesh) o.userData.nodeId = node.id; });
      made.g.visible = nodeReady(node);
      world.add(made.g); nodeMeshes.push(made.g); activeNodes.push(node);
      addLabel(made.g, node.label, 1.9, '#b794f4');
    });
    // 回声带事件：每处独立冷却
    if (id === 'echo') {
      C.echoEvents.forEach(function (ev) {
        var made = addEventNode(ev.x, ev.z, 0x7f9cf5);
        var node = { id: 'echo_' + ev.id, kind: 'event', eventId: ev.id, label: ev.name, x: ev.x, z: ev.z, respawn: 0 };
        made.g.position.set(ev.x, 0, ev.z);
        made.g.userData = { node: node, ring: made.halo, phase: Math.random() * 6, mesh: made.shard };
        made.g.traverse(function (o) { if (o.isMesh) o.userData.nodeId = node.id; });
        made.g.visible = nodeReady(node);
        world.add(made.g); nodeMeshes.push(made.g); activeNodes.push(node);
        addLabel(made.g, node.label, 1.85, '#7f9cf5');
      });
    }
    // 农场寄养笼
    if (isFarm) {
      C.ranch.cages.forEach(function (c) {
        var g = new THREE.Group();
        var base = new THREE.Mesh(new THREE.BoxGeometry(1.9, .14, 1.9),
          new THREE.MeshStandardMaterial({ color: 0x3a3348, roughness: 1 }));
        base.position.y = .07; g.add(base);
        var barMat = new THREE.MeshStandardMaterial({ color: 0x9fd8ef, emissive: 0x2a5a6a, emissiveIntensity: .45, transparent: true, opacity: .55 });
        for (var b = 0; b < 4; b++) {
          var bar = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1.1, 6), barMat);
          bar.position.set(b < 2 ? -.8 : .8, .58, b % 2 ? -.8 : .8);
          g.add(bar);
        }
        var top = new THREE.Mesh(new THREE.BoxGeometry(1.9, .1, 1.9), barMat);
        top.position.y = 1.14; g.add(top);
        var ring = new THREE.Mesh(new THREE.RingGeometry(.95, 1.06, 24),
          new THREE.MeshBasicMaterial({ color: 0x9fd8ef, transparent: true, opacity: .4, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring);
        var node = { id: 'cage_' + c.id, kind: 'cage', cageId: c.id, label: '寄养笼 ' + c.id.slice(1).toUpperCase(), x: c.x, z: c.z, respawn: 0 };
        g.position.set(c.x, 0, c.z);
        g.userData = { node: node, ring: ring, phase: Math.random() * 6, mesh: top };
        g.traverse(function (o) { if (o.isMesh) o.userData.nodeId = node.id; });
        world.add(g); nodeMeshes.push(g); activeNodes.push(node);
        addLabel(g, node.label, 1.8, '#9fd8ef');
      });
    }
    refreshFarmVisuals();
    // 家园家具只属于第五地图「静默田垄」；其他区块不渲染、不参与碰撞
    if (isFarm) buildHomeWorld();
  }

  // ============================================================
  // 记忆囚笼：一条直线走廊，无限延伸，越走越暗
  // 走廊整体是一段固定长度的重复结构，玩家前进时把整组前移，视觉上无缝
  // ============================================================
  var cageGroup = null, cageLastDepth = 0;
  var CAGE_LEN = 240, CAGE_STEP = 20, CAGE_W = 7.0;
  function buildCageWorld() {
    var z = C.cageZone;
    scene.background = new THREE.Color(z.fog);
    scene.fog = new THREE.FogExp2(z.fog, .075);
    var g = new THREE.Group(); world.add(g); cageGroup = g;
    // 地面
    var floor = new THREE.Mesh(new THREE.BoxGeometry(CAGE_W * 2, .4, CAGE_LEN),
      new THREE.MeshStandardMaterial({ color: z.ground, roughness: 1 }));
    floor.position.y = -.2; g.add(floor);
    // 中央导引线
    var line = new THREE.Mesh(new THREE.BoxGeometry(.16, .04, CAGE_LEN),
      new THREE.MeshBasicMaterial({ color: z.accent, transparent: true, opacity: .28 }));
    line.position.y = .03; g.add(line);
    var wallMat = new THREE.MeshStandardMaterial({ color: 0x0d0f15, roughness: 1, metalness: .1 });
    [-1, 1].forEach(function (sd) {
      var wall = new THREE.Mesh(new THREE.BoxGeometry(.5, 5.2, CAGE_LEN), wallMat);
      wall.position.set(sd * (CAGE_W + .25), 2.4, 0); g.add(wall);
      // 墙上等距的暗紫色记忆纹
      for (var i = 0; i < CAGE_LEN / CAGE_STEP; i++) {
        var zz = -CAGE_LEN / 2 + CAGE_STEP * (i + .5);
        var rune = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1),
          new THREE.MeshBasicMaterial({ color: z.accent, transparent: true, opacity: .1 + (i % 3) * .04, side: THREE.DoubleSide }));
        rune.position.set(sd * (CAGE_W + .01), 2.2, zz);
        rune.rotation.y = sd * Math.PI / 2;
        g.add(rune);
      }
    });
    // 每 20 米：门框 + 吊灯 + 地面刻字块
    for (var k = 0; k < CAGE_LEN / CAGE_STEP; k++) {
      var zz2 = -CAGE_LEN / 2 + CAGE_STEP * k;
      var frame = new THREE.Group();
      var fm = new THREE.MeshStandardMaterial({ color: 0x1b1d26, roughness: .9 });
      [-1, 1].forEach(function (sd) {
        var pil = new THREE.Mesh(new THREE.BoxGeometry(.34, 5, .34), fm);
        pil.position.set(sd * (CAGE_W - .3), 2.5, 0); frame.add(pil);
      });
      var beam = new THREE.Mesh(new THREE.BoxGeometry(CAGE_W * 2 - .3, .28, .34), fm);
      beam.position.set(0, 4.9, 0); frame.add(beam);
      var lampMat = new THREE.MeshBasicMaterial({ color: 0xf6c177, transparent: true, opacity: .8 });
      var lamp = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), lampMat);
      lamp.position.set(0, 4.5, 0); frame.add(lamp);
      var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color: 0xf6c177, transparent: true, opacity: .35, depthWrite: false }));
      halo.scale.set(2.6, 2.6, 1); halo.position.set(0, 4.45, 0); frame.add(halo);
      frame.position.z = zz2; g.add(frame);
    }
    // 空气里的记忆尘
    var dustGeo = new THREE.BufferGeometry();
    var arr = new Float32Array(160 * 3);
    for (var d = 0; d < 160; d++) {
      arr[d * 3] = rand(-CAGE_W + .4, CAGE_W - .4);
      arr[d * 3 + 1] = rand(.3, 4.4);
      arr[d * 3 + 2] = rand(-CAGE_LEN / 2, CAGE_LEN / 2);
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    var dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
      size: .12, map: dotTexture(), color: z.accent, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    g.add(dust); g.userData.dust = dust;
    // 光照：只留一点点
    ambLight.intensity = .18; sunLight.intensity = .1; rimLight.intensity = .5;
  }
  function cageDepthNow() {
    if (!playerSprite) return 0;
    return Math.max(0, 2 - playerSprite.position.z);
  }
  function cageNoteEl(note) {
    var layer = $('#cage-notes');
    if (!layer) return;
    var el = document.createElement('div');
    el.className = 'cage-note ' + note.side;
    el.innerHTML = '<span>' + esc(note.text) + '</span>';
    layer.appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 8600);
    setTimeout(function () { el.remove(); }, 11200);
  }
  function updateCage(dt) {
    if (!S.quest.cage) S.quest.cage = { open: true, depth: 0, done: false, seen: [] };
    var cg = S.quest.cage;
    var depth = Math.max(cg.depth || 0, cageDepthNow());
    cg.depth = depth;
    if (depth > (S.cage.best || 0)) S.cage.best = depth;
    // 走廊随玩家前移，形成无限延伸
    if (cageGroup) {
      cageGroup.position.z = Math.round(playerSprite.position.z / (CAGE_LEN / 2)) * (CAGE_LEN / 2);
      var dust = cageGroup.userData.dust;
      if (dust) dust.rotation.y += dt * .04;
    }
    // 边缘 2D 记忆文字
    (C.cageNotes || []).forEach(function (n) {
      if (depth < n.depth || cg.seen.indexOf(n.depth) >= 0) return;
      cg.seen.push(n.depth);
      cageNoteEl(n);
      if (debugTick % 2 === 0) save(true);
    });
    var hud = $('#cage-depth');
    if (hud) {
      var target = 190;
      hud.innerHTML = '<b>记忆囚笼</b><span>深度 ' + Math.floor(depth) + ' / ' + target + ' m</span>' +
        '<i style="width:' + clamp(depth / target * 100, 0, 100) + '%"></i>';
      hud.classList.remove('hidden');
    }
    if (depth >= 190 && !cg.done) finishCage();
  }
  function finishCage() {
    var cg = S.quest.cage;
    if (!cg || cg.done) return;
    cg.done = true;
    var q = C.quests.filter(function (x) { return x.id === 'ch3'; })[0];
    var extra = ({ sister: '你放走了莱伦的妹妹。莫娜的爱人从此没有人记得。',
      lover: '你放走了莫娜的爱人。莱伦的妹妹从此没有人记得。',
      child: '你放走了无名孩童——上一任锚定者。城市开始萧条。' })[S.quest.choice] || '';
    log(S, '记忆囚笼：走到尽头，镜子里的人和你同一张脸。', 'g');
    save(true);
    if (q && S.quest.step === C.quests.indexOf(q)) finishQuest(q, extra, function () { teleport('corridor'); });
    else { toast('囚笼已走完 · 返回回廊', 'gold'); teleport('corridor'); }
  }
  function cageExit() {
    if (S.zone !== 'cage') return;
    toast('你退回走廊入口 · 囚笼还没走完', 'red');
    teleport('corridor');
  }

  function buildZone(id) {
    clearWorld();
    placedSpots.length = 0;
    raft.mesh = null; raft.flying = false; raft.y = .16; raft.baseY = 0; raft.healT = 0;
    clearRaftStars();
    if (window.Char3D && Char3D.setPose) Char3D.setPose(playerSprite, '');
    if (window.Char3D && Char3D.setFootprints) Char3D.setFootprints(footprintMap());
    if (window.Char3D && Char3D.setBacks) Char3D.setBacks(backMap());
    if (window.SceneArt && SceneArt.clearWalk) SceneArt.clearWalk();
    if (id !== 'farm' && buildMode) toggleBuild(false);
    // 离开静默田垄时，房子内部状态要一起重置
    if (id !== 'farm' && interior.active) interior = { active: false, key: '', level: 0, arrival: 'door' };
    var z = getZone(id);
    var isRogue = id === 'rogue';
    var isDungeon = id === 'dungeon';
    var isFarm = id === 'farm';
    if (!isRogue && !isDungeon) { if (!S.echo.visited) S.echo.visited = {}; S.echo.visited[id] = 1; }
    scene.background = new THREE.Color(z.fog);
    scene.fog = new THREE.FogExp2(z.fog, 0.016);
    syncSkyTheme();

    // 房子内部：独立房间，比外观大得多，同样可以自由建造
    if (id === 'farm' && interior.active) { buildInteriorWorld(); return; }

    // 记忆囚笼：独立构建（无废墟 / 无采集 / 无小怪），一条直线走廊
    if (id === 'cage') {
      buildCageWorld();
      var cc = byId(S.team[S.active]) || C.characters[0];
      var cpmat = new THREE.SpriteMaterial({ map: portraitTexture(cc), transparent: true, depthWrite: false });
      playerSprite = new THREE.Sprite(cpmat);
      playerSprite.scale.set(2.0, 3.0, 1);
      playerPos.set(0, 1.5, 2); playerSprite.position.copy(playerPos); world.add(playerSprite);
      if (window.Char3D && window.Char3D.enabled) Char3D.attach(playerSprite, cc, { centerY: 1.5, height: 3 });
      playerLabel = addLabel(playerSprite, cc.name, 1.95, cc.c1);
      playerShadow = new THREE.Mesh(new THREE.CircleGeometry(.62, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .45 }));
      playerShadow.rotation.x = -Math.PI / 2; playerShadow.position.set(0, .03, 2); world.add(playerShadow);
      playerRing = new THREE.Mesh(new THREE.RingGeometry(.72, .82, 28), new THREE.MeshBasicMaterial({ color: z.accent, transparent: true, opacity: .6, side: THREE.DoubleSide }));
      playerRing.rotation.x = -Math.PI / 2; playerRing.position.set(0, .04, 2); world.add(playerRing);
      createCompanions();
      addNpc('囚笼出口', 0, 4.6, '#f6c177', 'cageExit', 1.8);
      var cd0 = $('#cage-depth'); if (cd0) cd0.classList.remove('hidden');
      return;
    }

    // 低模废墟 / 碎石：实例化渲染 + 碰撞盒（出生点、NPC、采集点周围留空）
    var dummy = new THREE.Object3D();
    var rr = seeded('ruins_' + id);
    var ruinData = [], tries = 0;
    var reserved = [{ x: 0, z: 2 }, { x: 4.5, z: -3.5 }, { x: C.rogue.npc.x, z: C.rogue.npc.z }, { x: C.cooking.npc.x, z: C.cooking.npc.z }];
    if (isFarm) {
      C.farm.plots.forEach(function (p) { reserved.push({ x: p.x, z: p.z }); });
      C.farm.fishing.spots.forEach(function (s) { reserved.push({ x: s.x, z: s.z }); });
      reserved.push({ x: C.farm.buyer.x, z: C.farm.buyer.z });
      reserved.push({ x: C.trade.npc.x, z: C.trade.npc.z });
    }
    C.quests.forEach(function (q) { if (q.zone === id) reserved.push({ x: q.x, z: q.z }); });
    C.gatherNodes.forEach(function (n) { if (n.zone === id) reserved.push({ x: n.x, z: n.z }); });
    C.training.dungeons.forEach(function (d) { if (d.zone === id) reserved.push({ x: d.x, z: d.z }); });
    (RIFT_SPOTS[id] || []).forEach(function (p) { reserved.push({ x: p.x, z: p.z }); });
    // NPC 分散站位也列入保留区，避免被场景建筑压住
    var artSpots = (window.SceneArt && SceneArt.npcSpots) ? SceneArt.npcSpots(id) : null;
    if (artSpots) artSpots.forEach(function (p) { reserved.push({ x: p[0], z: p[1] }); });

    if (!isRogue && !isDungeon && window.SceneArt) {
      // 五个区块：用「场景原画」裁切贴图 + 代码几何重建可走进去的 3D 房间
      SceneArt.build({ id: id, root: world, scene: scene, colliders: colliders, reserved: reserved, accent: z.accent });
    } else {
    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 150),
      new THREE.MeshStandardMaterial({ color: z.ground, roughness: 1, metalness: 0 })
    );
    ground.rotation.x = -Math.PI / 2; world.add(ground);

    // 网格只铺在可行走区域附近：原先 150 格网格在黑边雾区留下白色交点方块
    var grid = new THREE.GridHelper(90, 45, z.accent, z.accent);
    grid.material.transparent = true; grid.material.opacity = isRogue ? 0.12 : 0.055; grid.position.y = 0.02; world.add(grid);

    // 低模废墟 / 碎石：实例化渲染 + 碰撞盒（出生点、NPC、采集点周围留空）
    var dummy = new THREE.Object3D();
    var rr = seeded('ruins_' + id);
    var ruinData = [], tries = 0;
    while (ruinData.length < (isFarm ? 18 : 110) && tries++ < 900) {
      var a = rr() * Math.PI * 2, d = 11 + rr() * 44;
      var rx = Math.cos(a) * d, rz = Math.sin(a) * d;
      var sc = .5 + rr() * 1.7;
      var blocked = reserved.some(function (p) { return Math.hypot(p.x - rx, p.z - rz) < 2.6; });
      if (blocked) continue;
      var h = sc * (.6 + rr() * 2.2);
      ruinData.push({ x: rx, z: rz, y: .2 + rr() * .7, sc: sc, h: h, ry: rr() * 3.14, rx: (rr() - .5) * .4, rz: (rr() - .5) * .3 });
      colliders.push({ x: rx, z: rz, hx: sc * .3, hz: sc * .3 });
    }
    var ruins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 1, 0.5), new THREE.MeshStandardMaterial({ color: z.ground, roughness: 1 }), ruinData.length);
    ruinData.forEach(function (r, i) {
      dummy.position.set(r.x, r.y, r.z);
      dummy.rotation.set(r.rx, r.ry, r.rz);
      dummy.scale.set(r.sc, r.h, r.sc);
      dummy.updateMatrix(); ruins.setMatrixAt(i, dummy.matrix);
    });
    ruins.instanceMatrix.needsUpdate = true; world.add(ruins);

    var rocks = new THREE.InstancedMesh(new THREE.BoxGeometry(.62, .5, .62), new THREE.MeshStandardMaterial({ color: z.accent, roughness: .9, transparent: true, opacity: .55 }), 70);
    for (var k = 0; k < 70; k++) {
      var a2 = Math.random() * Math.PI * 2, d2 = rand(8, 52);
      dummy.position.set(Math.cos(a2) * d2, .18, Math.sin(a2) * d2);
      dummy.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
      var s2 = rand(.4, 1.6); dummy.scale.set(s2, s2 * .7, s2);
      dummy.updateMatrix(); rocks.setMatrixAt(k, dummy.matrix);
    }
    rocks.instanceMatrix.needsUpdate = true; world.add(rocks);
    }

    // 采集点：固定点位 + 程序化自然点位，未刷新时隐藏（农场换成农田/水湾）
    if (!isRogue && !isDungeon && !isFarm) {
      activeNodes = makeProceduralNodes(id);
      activeNodes.forEach(function (n) {
        var fp = freeSpot(n.x, n.z, 1.05);
        n.x = fp.x; n.z = fp.z;
        var g = new THREE.Group();
        var color = n.type === 'ore' ? 0x7f9cf5 : n.type === 'chest' ? 0xf6c177 : 0x4fd1c5;
        var mat = new THREE.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: .6, roughness: .35 });
        var mesh;
        if (n.type === 'ore') {
          mesh = new THREE.Group();
          var core = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 0), mat);
          var shard = new THREE.Mesh(new THREE.OctahedronGeometry(.26, 0), mat);
          shard.position.set(.4, .2, -.2); shard.rotation.z = .4;
          mesh.add(core); mesh.add(shard);
        } else if (n.type === 'chest') {
          mesh = new THREE.Mesh(new THREE.BoxGeometry(.7, .5, .5), mat);
        } else {
          mesh = new THREE.Group();
          var h1 = new THREE.Mesh(new THREE.ConeGeometry(.34, .9, 5), mat); h1.position.x = -.18;
          var h2 = new THREE.Mesh(new THREE.ConeGeometry(.28, .7, 5), mat); h2.position.set(.2, -.1, .12);
          var h3 = new THREE.Mesh(new THREE.ConeGeometry(.22, .55, 5), mat); h3.position.set(.05, -.16, -.22);
          mesh.add(h1); mesh.add(h2); mesh.add(h3);
        }
        mesh.position.y = n.type === 'chest' ? .3 : .55;
        mesh.userData.nodeId = n.id;
        g.add(mesh);
        var ring = new THREE.Mesh(new THREE.RingGeometry(.55, .63, 24), new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: .45, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring);
        g.position.set(n.x, 0, n.z);
        g.visible = nodeReady(n);
        g.userData = { node: n, mesh: mesh, ring: ring, phase: Math.random() * 6 };
        world.add(g);
        nodeMeshes.push(g);
        addLabel(g, n.label, 1.75, '#' + color.toString(16).padStart(6, '0'));
      });
    }
    if (isFarm) buildFarmWorld();
    buildSpecialNodes(id);

    // 玩家纸片
    var pc = byId(S.team[S.active]) || C.characters[0];
    var pmat = new THREE.SpriteMaterial({ map: portraitTexture(pc), transparent: true, depthWrite: false });
    playerSprite = new THREE.Sprite(pmat);
    playerSprite.scale.set(2.0, 3.0, 1);
    playerPos.set(0, 1.5, 2); playerSprite.position.copy(playerPos); world.add(playerSprite);
    if (window.Char3D && window.Char3D.enabled) Char3D.attach(playerSprite, pc, { centerY: 1.5, height: 3 });
    playerLabel = addLabel(playerSprite, pc.name, 1.95, pc.c1);
    playerShadow = new THREE.Mesh(new THREE.CircleGeometry(.62, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .38 }));
    playerShadow.rotation.x = -Math.PI / 2; playerShadow.position.set(0, .03, 2); world.add(playerShadow);
    playerRing = new THREE.Mesh(new THREE.RingGeometry(.72, .82, 28), new THREE.MeshBasicMaterial({ color: z.accent, transparent: true, opacity: .75, side: THREE.DoubleSide }));
    playerRing.rotation.x = -Math.PI / 2; playerRing.position.set(0, .04, 2); world.add(playerRing);
    createCompanions();

    // NPC：大世界有记录员 + 肉鸽入口 + 烹饪点 + 主线交差对象 + 试炼门；副本内有出口
    if (isRogue) {
      addNpc('返回大世界', 0, -3.2, '#f6c177', 'rogueExit', 1.9);
      addNpc('溺域商贩', 4.2, -2.6, '#8be9d8', 'rogueShop', 1.8);
    } else if (isDungeon) {
      addNpc('返回大世界', 0, -3.2, '#f6c177', 'dungeonExit', 1.9);
    } else {
      var sp = artSpots || [];
      var at = function (i, dx, dz) { return sp[i] ? { x: sp[i][0], z: sp[i][1] } : { x: dx, z: dz }; };
      var loreAt = at(0, 4.5, -3.5);
      addNpc(z.npc, loreAt.x, loreAt.z, '#' + z.accent.toString(16).padStart(6, '0'), isFarm ? 'farmLore' : 'lore', 1.7);
      if (!isFarm) {
        var rogueAt = at(1, C.rogue.npc.x, C.rogue.npc.z);
        addNpc(C.rogue.npc.name, rogueAt.x, rogueAt.z, C.rogue.npc.color, 'rogueEnter', 1.9);
      }
      if (isFarm) {
        addNpc(C.farm.buyer.name, C.farm.buyer.x, C.farm.buyer.z, C.farm.buyer.color, 'farmBuyer', 1.9);
        addNpc(C.trade.npc.name, C.trade.npc.x, C.trade.npc.z, C.trade.npc.color, 'trade', 1.9);
        addNpc('返回缄默地', 0, -3.4, '#f6c177', 'farmExit', 1.9);
      }
      if (id === 'surface') {
        var cookAt = at(2, C.cooking.npc.x, C.cooking.npc.z);
        addNpc(C.cooking.npc.name, cookAt.x, cookAt.z, C.cooking.npc.color, 'cook', 1.9);
      }
      var qNpcs = {};
      C.quests.forEach(function (q, qi) {
        if (q.zone !== id) return;
        if (!qNpcs[q.npc] || qi === S.quest.step) qNpcs[q.npc] = { q: q, current: qi === S.quest.step };
      });
      Object.keys(qNpcs).forEach(function (name) {
        var e = qNpcs[name];
        addNpc(name, e.q.x, e.q.z, e.current ? '#f6c177' : '#7f9cf5', 'quest:' + e.q.id, 1.75);
      });
      // 材料副本门：每个区块最多 1 个
      C.training.dungeons.filter(function (d) { return d.zone === id; }).forEach(function (d) {
        var mat = new THREE.SpriteMaterial({ map: portalTexture(d.color), transparent: true, depthWrite: false, opacity: .92 });
        var gate = new THREE.Sprite(mat); gate.scale.set(2.6, 3.9, 1);
        gate.position.set(d.x, 1.95, d.z);
        gate.userData = { npcName: d.name, action: 'dungeon:' + d.id };
        world.add(gate); npcMeshes.push(gate);
        addLabel(gate, d.name, 2.25, d.color);
        var gr = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.16, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(d.color), transparent: true, opacity: .5, side: THREE.DoubleSide }));
        gr.rotation.x = -Math.PI / 2; gr.position.set(d.x, .04, d.z); world.add(gr);
      });
    }

    // 敌人：大世界为领地型，不主动追击；肉鸽按波次生成；副本一次刷满
    if (isRogue) {
      rogueCleared = false;
      spawnWave(1);
    } else if (isDungeon) {
      dungeonDone = false; dungeonPending = false;
      var dd = currentDungeon();
      if (dd) {
        var dtex = enemyTexture();
        for (var di = 0; di < dd.count; di++) {
          var da = Math.random() * Math.PI * 2, dr = rand(6, 13);
          spawnEnemy(Math.cos(da) * dr, Math.sin(da) * dr, dd.power, dtex);
        }
      }
    } else if (!isFarm) {
      var etex = enemyTexture();
      var count = 7 + z.pollution * 3;
      for (var e = 0; e < count; e++) {
        // 出生点只在当前区块的可行走区域里取（避开建筑、断崖、深渊）
        var sx = 0, sz = 0, okSpot = false;
        for (var et = 0; et < 50; et++) {
          var a3 = Math.random() * Math.PI * 2, d3 = rand(9, 28);
          sx = Math.cos(a3) * d3; sz = Math.sin(a3) * d3;
          if (!window.SceneArt || !SceneArt.canStand || SceneArt.canStand(sx, sz, 1.1)) { okSpot = true; break; }
        }
        if (!okSpot) continue;
        spawnEnemy(sx, sz, 30 + z.pollution * 8, etex);
      }
    }
  }

  // 主线已改为完整文字版：记忆囚笼保留为独立可选地图，不再锁死区域地图
  function cageLocked() { return false; }
  function teleport(id) {
    if (mode !== 'world') { toast('副本 / 深潜中无法使用区块传送，请先返回大世界', 'red'); return; }
    if (cageLocked() && id !== 'cage') {
      toast('莫娜的话还在耳边：现在只能往记忆囚笼里走，别的地方进不去', 'red');
      return;
    }
    if (id === S.zone) { toast('已在该区块'); return; }
    var f = $('#fade'); f.classList.add('on');
    setTimeout(function () {
      S.zone = id; save(true); buildZone(id);
      var cdh = $('#cage-depth'); if (cdh && id !== 'cage') cdh.classList.add('hidden');
      checkArchive(true);
      renderPanel(); f.classList.remove('on');
      var z = getZone(id);
      toast('传送至 ' + z.name + ' · ' + z.sub, 'gold');
    }, 290);
  }

  function floatText(text, worldPos, cls) {
    // 深潜 100 只怪密集命中时，飘字 DOM 会瞬间堆到数百个，这里封顶并复用回收
    if (floatNodes.length >= 40) {
      var old = floatNodes.shift();
      if (old && old.parentNode) old.parentNode.removeChild(old);
    }
    var v = worldPos.clone().project(camera);
    var x = (v.x * .5 + .5) * window.innerWidth, y = (-v.y * .5 + .5) * window.innerHeight;
    var d = document.createElement('div'); d.className = 'dmg ' + (cls || '');
    d.textContent = text; d.style.left = x + 'px'; d.style.top = y + 'px';
    $('#app').appendChild(d);
    floatNodes.push(d);
    setTimeout(function () {
      d.remove();
      var ix = floatNodes.indexOf(d);
      if (ix >= 0) floatNodes.splice(ix, 1);
    }, 760);
  }

  function gatherNode(node) {
    if (node.kind === 'plot') { farmPlotAction(node.plotId); return; }
    if (node.kind === 'fish') { fishAction(node.spotId); return; }
    if (node.kind === 'cage') { containTab = 'ranch'; setTab('contain'); return; }
    if (node.kind === 'event') { openEchoEvent(node); return; }
    if (node.kind === 'rift') {
      var rt = S.gather[node.id] || 0;
      if (rt && Date.now() - rt < node.respawn) { toast('裂隙尚未重新张开：' + lastGatherText(node.id)); return; }
      openRift(node); return;
    }
    var t = S.gather[node.id] || 0;
    if (node.respawn === 0 && t > 0) { toast('此处已被取走（一次性）'); return; }
    if (node.respawn > 0 && Date.now() - t < node.respawn) { toast('尚未刷新：' + lastGatherText(node.id)); return; }
    S.gather[node.id] = Date.now();
    var msg = [];
    Object.keys(node.reward).forEach(function (k) {
      var v = node.reward[k];
      if (S.res[k] !== undefined) S.res[k] += v;
      var names = { crystal: '残响结晶', coin: '缄默币', polish: '洗练剂', echo: '余音', flowCoin: '流通金' };
      msg.push((names[k] || k) + '+' + v);
    });
    // 锄大地额外产出同名烹饪调料
    S.seasonings[node.label] = (S.seasonings[node.label] || 0) + 1;
    msg.push(node.label + '调料+1');
    if (node.type === 'ore') {
      S.trade.mats.ore = (S.trade.mats.ore || 0) + 1;
      msg.push('拾遗工房矿石+1');
    }
    var cb = buffValue('coin');
    if (cb > 0 && node.reward.coin) {
      var extra = Math.round(node.reward.coin * cb);
      S.res.coin += extra; msg.push('丰饶加成+' + extra);
    }
    questProgress('gather', 1);
    if (node.zone === 'echo') questProgress('gatherEcho', 1);
    S.stats.gathered++;
    log(S, '采集 ' + node.label + '：' + msg.join(' / '), 'g');
    save(true); renderRes();
    toast('采集 ' + node.label + ' · ' + msg.join(' / '), 'gold');
    floatText('+' + node.label, new THREE.Vector3(node.x, 2.2, node.z), 'heal');
    var g = nodeMeshes.filter(function (x) { return x.userData.node && x.userData.node.id === node.id; })[0];
    if (g) {
      g.scale.setScalar(1.25);
      setTimeout(function () { g.visible = false; g.scale.setScalar(1); }, 140);
    }
  }

  // ---------- NPC 交互：烹饪 / 主线 / 独立肉鸽 ----------
  function openCookingPanel() {
    var layer = $('#reveal-layer');
    var ing = Object.keys(S.seasonings || {}).filter(function (k) { return S.seasonings[k] > 0; })
      .map(function (k) { return { key: k, label: k + '调料', count: S.seasonings[k], kind: 'spice' }; });
    if (S.res.dust > 0) ing.push({ key: 'dust', label: '记忆残片', count: S.res.dust, kind: 'res' });
    if (S.res.coin >= 5000) ing.push({ key: 'coin', label: '缄默币 ×5000', count: Math.floor(S.res.coin / 5000), kind: 'coin' });
    var chosen = [];
    function draw() {
      layer.innerHTML = '<div class="reveal-wrap" style="max-width:620px">' +
        '<div class="reveal-title">灶 火 · 拾 味</div>' +
        '<div class="reveal-sub">投入任意材料，随机烹饪出带不同效果与时长的事物</div>' +
        '<div class="card hl" style="text-align:left;margin:0 0 16px"><p>“调料是采集物自己的名字。名字留住了，味道就还在。”</p>' +
        '<div>' + (ing.length ? ing.map(function (x) {
          return '<span class="ingredient ' + (chosen.indexOf(x.key) >= 0 ? 'sel' : '') + '" data-ing="' + esc(x.key) + '">' + esc(x.label) + ' <small>×' + x.count + '</small></span>';
        }).join('') : '<p class="muted">先去锄大地采点东西吧，任何材料都能下锅。</p>') + '</div>' +
        '<p class="muted">已投入 ' + chosen.length + ' 份 · 材料越多，效果越强（最多 +45%）</p></div>' +
        '<div class="row" style="justify-content:center">' +
        '<button class="btn primary" id="do-cook">下 锅</button>' +
        '<button class="btn" id="close-cook">离开灶台</button></div></div>';
      layer.classList.remove('hidden');
      $$('[data-ing]').forEach(function (el) {
        el.onclick = function () {
          var k = el.dataset.ing, idx = chosen.indexOf(k);
          if (idx >= 0) chosen.splice(idx, 1); else chosen.push(k);
          draw();
        };
      });
      $('#close-cook').onclick = function () { layer.classList.add('hidden'); layer.innerHTML = ''; };
      $('#do-cook').onclick = function () {
        if (!chosen.length) { toast('至少投入一份材料', 'red'); return; }
        chosen.forEach(function (k) {
          if (k === 'coin') S.res.coin -= 5000;
          else if (k === 'dust') S.res.dust -= 1;
          else S.seasonings[k] = Math.max(0, (S.seasonings[k] || 0) - 1);
        });
        var eff = pick(C.cooking.effects);
        var mul = 1 + Math.min(.45, (chosen.length - 1) * .15);
        var val = eff.key === 'regen' ? Math.round(rand(eff.min, eff.max) * mul * 10) / 10
          : Math.round(rand(eff.min, eff.max) * mul * 100) / 100;
        var dur = Math.round(rand(eff.dur[0], eff.dur[1]));
        var food = { name: pick(C.cooking.names) + ' · ' + eff.name, key: eff.key, value: val, dur: dur, desc: eff.desc };
        S.foods.push(food);
        log(S, '烹饪 ' + food.name + '：' + eff.desc + ' ' + dur + 's', 'g');
        save(true); renderRes();
        showCookResult(food);
        if (currentTab === 'bag') renderPanel();
      };
    }
    function showCookResult(food) {
      layer.innerHTML = '<div class="reveal-wrap" style="max-width:520px">' +
        '<div class="reveal-title">出 锅</div>' +
        '<div class="reveal-sub">' + esc(food.desc) + ' · 持续 ' + food.dur + ' 秒</div>' +
        '<div class="card gold" style="text-align:left;margin:0 0 18px">' +
        '<div class="kv"><span>' + esc(food.name) + '</span><b>' +
        (food.key === 'regen' ? food.value + '/s' : '+' + Math.round(food.value * 100) + '%') + '</b></div>' +
        '<p class="muted">食用后，效果与剩余时间会常驻显示在大世界右下角。</p></div>' +
        '<div class="row" style="justify-content:center">' +
        '<button class="btn primary" id="cook-eat">立即食用</button>' +
        '<button class="btn" id="cook-keep">收进背包</button></div></div>';
      layer.classList.remove('hidden');
      $('#cook-eat').onclick = function () {
        var idx = S.foods.indexOf(food);
        layer.classList.add('hidden'); layer.innerHTML = '';
        if (idx >= 0) eatFood(idx);
      };
      $('#cook-keep').onclick = function () {
        layer.classList.add('hidden'); layer.innerHTML = '';
        toast('已收进背包 · 可在背包里食用', 'gold');
      };
    }
    draw();
  }

  function questTalk(id) {
    var q = C.quests.filter(function (x) { return x.id === id; })[0];
    if (!q) return;
    var cur = questCur();
    if (!cur) { toast(q.npc + '：主线已经走完了，剩下的路你自己选。'); return; }
    if (q.id !== cur.id) {
      toast(q.npc + '：' + (C.quests.indexOf(q) < S.quest.step ? '这一段你已经走过了。' : '先把眼前的事做完。'));
      return;
    }
    if (q.objective.type === 'story') { vnStart(q.storyId); return; }
    if (!questGoalDone(q)) { toast(q.npc + '：' + q.line); return; }
    if (q.objective.type === 'choice') { openChoicePanel(q); return; }
    finishQuest(q, null, q.id === 'ch7' ? openEnding : null);
  }

  function openChoicePanel(q) {
    var layer = $('#reveal-layer');
    var isCh3 = q.id === 'ch3';
    var options = isCh3 ? [
      { k: 'sister', t: '释放莱伦的妹妹', d: '莱伦恢复完整记忆；莫娜的爱人彻底消失，工坊词条技术出现缺陷。' },
      { k: 'lover', t: '释放莫娜的爱人', d: '莫娜重获幸福；莱伦的妹妹消失，采集产出降低。' },
      { k: 'child', t: '释放无名孩童', d: '孩童是上一任锚定者；你得到全部记忆碎片，但城市陷入萧条。' }
    ] : [
      { k: 'mirror', t: '接过碎镜', d: '镜中人和你同一张脸。你终于知道，自己是被抹去的那一轮残响。' }
    ];
    layer.innerHTML = '<div class="reveal-wrap" style="max-width:720px">' +
      '<div class="reveal-title">记 忆 囚 笼</div><div class="reveal-sub">' + esc(q.line) + '</div>' +
      '<div>' + options.map(function (o) {
        return '<div class="choice-card" data-choice="' + o.k + '"><b>' + esc(o.t) + '</b><p class="muted">' + esc(o.d) + '</p></div>';
      }).join('') + '</div></div>';
    layer.classList.remove('hidden');
    $$('[data-choice]').forEach(function (el) {
      el.onclick = function () {
        var k = el.dataset.choice;
        var extra = options.filter(function (o) { return o.k === k; })[0].d;
        S.quest.choice = k;
        if (k === 'sister') { S.quest.progress.gatherEcho = Math.max(0, questCount('gatherEcho') - 2); }
        if (k === 'lover') { S.quest.progress.reroll = Math.max(0, questCount('reroll') - 1); }
        if (k === 'child') { S.res.echo += 60; }
        questProgress('choice_' + q.id, 1);
        layer.classList.add('hidden'); layer.innerHTML = '';
        if (isCh3) {
          // 选完不放人走：区域地图锁死，只能进记忆囚笼把这条走廊走完
          S.quest.cage = { open: true, depth: 0, done: false, seen: [] };
          save(true); renderPanel();
          toast('莫娜：三个囚笼只放一个。剩下的路，你自己走。', 'gold');
          fadeSwap(function () { teleport('cage'); });
          return;
        }
        finishQuest(q, extra);
      };
    });
  }

  function openEnding() {
    var layer = $('#reveal-layer');
    layer.innerHTML = '<div class="reveal-wrap" style="max-width:620px">' +
      '<div class="reveal-title">终 焉 锚 点</div>' +
      '<div class="reveal-sub">两条路，都没有回头</div>' +
      '<div class="choice-card" data-ending="cycle"><b>顺从轮回</b><p class="muted">继续置换，完成全图鉴，世界维持循环，你再次失去记忆。</p></div>' +
      '<div class="choice-card" data-ending="break"><b>打破轮回</b><p class="muted">摧毁锚点，所有记忆回归，残响世界崩塌，所有角色消失。</p></div></div>';
    layer.classList.remove('hidden');
    $$('[data-ending]').forEach(function (el) {
      el.onclick = function () {
        S.quest.ending = el.dataset.ending;
        S.quest.done = true; save(true); renderPanel();
        layer.classList.add('hidden'); layer.innerHTML = '';
        toast(S.quest.ending === 'break' ? '锚点已碎 · 世界安静了' : '下一轮轮回已开启', 'gold');
      };
    });
  }

  function npcAction(action, name) {
    if (action === 'rogueEnter') { openRoguePanel(); return; }
    if (action === 'rogueExit') { exitRogue(); return; }
    if (action === 'rogueShop') { openRogueShop(); return; }
    if (action === 'dungeonExit') { exitDungeon(); return; }
    if (action === 'cook') { openCookingPanel(); return; }
    if (action === 'farmBuyer') { openBuyerPanel(); return; }
    if (action === 'trade') { openTradePanel('sell'); return; }
    if (action === 'farmExit') { teleport('surface'); return; }
    if (action === 'cageExit') { cageExit(); return; }
    if (action === 'houseExit') { exitHouse(); return; }
    if (action === 'farmLore') { toast('慈姑：“种子会记住浇水的人。别偷懒。”'); return; }
    if (action.indexOf('dungeon:') === 0) { openDungeonPanel(action.slice(8)); return; }
    if (action.indexOf('quest:') === 0) { questTalk(action.slice(6)); return; }
    toast(name + '：锚定局不记录你的名字，只记录你欠下的债。');
  }

  // ---------- 材料副本 ----------
  function currentDungeon() {
    return C.training.dungeons.filter(function (d) { return d.id === dungeonId; })[0] || null;
  }
  function grantDungeonReward(d, table) {
    var got = [];
    Object.keys(table).forEach(function (k) {
      if (S.res[k] === undefined) return;
      S.res[k] += table[k];
      got.push((C.training.materials[k] ? C.training.materials[k].name : k) + ' +' + table[k]);
    });
    return got;
  }
  function openDungeonPanel(id) {
    var d = C.training.dungeons.filter(function (x) { return x.id === id; })[0];
    if (!d) return;
    var layer = $('#reveal-layer');
    var cleared = !!S.train.cleared[id];
    var mat = C.training.materials[d.material];
    layer.innerHTML = '<div class="reveal-wrap" style="max-width:520px">' +
      '<div class="reveal-title">' + esc(d.name) + '</div>' +
      '<div class="reveal-sub">锚固试炼 · ' + esc(getZone(d.zone).name) + '</div>' +
      '<div class="card hl" style="text-align:left;margin:0 0 16px">' +
      '<p>' + esc(d.desc) + '</p>' +
      '<div class="kv"><span>消耗锚定力</span><b>' + d.cost + ' / 当前 ' + S.res.stamina + '</b></div>' +
      '<div class="kv"><span>挑战产出</span><b class="gold">' + mat.icon + ' ' + mat.name + ' ×' + d.reward[d.material] + '</b></div>' +
      '<div class="kv"><span>扫荡产出</span><b>' + (cleared ? mat.icon + ' ' + mat.name + ' ×' + d.sweep[d.material] : '需先通关一次解锁') + '</b></div>' +
      '<div class="kv"><span>敌人</span><b>' + d.count + ' 只 · 战力 ' + d.power + '</b></div>' +
      '</div>' +
      '<div class="row" style="justify-content:center;gap:10px">' +
      '<button class="btn primary" id="do-dungeon">挑战 · -' + d.cost + ' 锚定力</button>' +
      '<button class="btn gold" id="sweep-dungeon"' + (cleared ? '' : ' disabled') + '>扫荡 · -' + d.cost + '</button>' +
      '<button class="btn" id="close-dungeon">关闭</button></div></div>';
    layer.classList.remove('hidden');
    $('#do-dungeon').onclick = function () { layer.classList.add('hidden'); layer.innerHTML = ''; enterDungeon(id); };
    $('#sweep-dungeon').onclick = function () { sweepDungeon(id); };
    $('#close-dungeon').onclick = function () { layer.classList.add('hidden'); layer.innerHTML = ''; };
  }
  function spendStamina(d) {
    if (S.res.stamina < d.cost) { toast('锚定力不足 · 需要 ' + d.cost + ' 点（每分钟回 1）', 'red'); return false; }
    S.res.stamina -= d.cost;
    return true;
  }
  function sweepDungeon(id) {
    var d = C.training.dungeons.filter(function (x) { return x.id === id; })[0];
    if (!d) return;
    if (!S.train.cleared[id]) { toast('需先通关一次才能扫荡', 'red'); return; }
    if (!spendStamina(d)) return;
    var got = grantDungeonReward(d, d.sweep);
    log(S, '扫荡 ' + d.name + '：' + got.join(' · '), 'g');
    save(true); renderPanel(); renderRes();
    var layer = $('#reveal-layer'); layer.classList.add('hidden'); layer.innerHTML = '';
    toast('扫荡完成 · ' + got.join(' · '), 'gold');
  }
  function enterDungeon(id) {
    var d = C.training.dungeons.filter(function (x) { return x.id === id; })[0];
    if (!d) return;
    if (mode !== 'world') { toast('请先返回大世界', 'red'); return; }
    if (!spendStamina(d)) return;
    dungeonId = id; prevZone = S.zone; mode = 'dungeon'; dungeonDone = false;
    save(true);
    fadeSwap(function () {
      buildZone('dungeon'); renderPanel(); renderTracker();
      toast('进入 ' + d.name + ' · 锚定力 -' + d.cost, 'gold');
    });
  }
  function exitDungeon() {
    if (mode !== 'dungeon') return;
    mode = 'world'; dungeonId = null; dungeonDone = false;
    save(true);
    fadeSwap(function () {
      buildZone(S.zone); renderPanel(); renderTracker();
      toast('返回 ' + getZone(S.zone).name, 'gold');
    });
  }
  function completeDungeon() {
    if (mode !== 'dungeon' || dungeonDone) return;
    dungeonDone = true;
    var d = currentDungeon();
    if (!d) { exitDungeon(); return; }
    var first = !S.train.cleared[d.id];
    var got = grantDungeonReward(d, d.reward);
    S.train.cleared[d.id] = true;
    log(S, '通关 ' + d.name + '：' + got.join(' · ') + (first ? '（首通 · 已解锁扫荡）' : ''), 'g');
    save(true); renderRes();
    var layer = $('#reveal-layer');
    var mat = C.training.materials[d.material];
    layer.innerHTML = '<div class="reveal-wrap" style="max-width:520px">' +
      '<div class="reveal-title">试 炼 完 成</div>' +
      '<div class="reveal-sub">' + esc(d.name) + ' · 房间正在重置</div>' +
      '<div class="card gold" style="text-align:left;margin:0 0 18px">' +
      '<div class="kv"><span>' + mat.icon + ' ' + mat.name + '</span><b>+' + d.reward[d.material] + '</b></div>' +
      '<div class="kv"><span>锚定力</span><b>' + S.res.stamina + ' / 200</b></div>' +
      '<p class="muted">' + (first ? '首通完成，之后可直接在门口消耗 30 锚定力扫荡。' : '再次通关，产出与首通一致。') + '</p></div>' +
      '<button class="btn primary" id="dungeon-return">返回大世界</button></div>';
    layer.classList.remove('hidden');
    $('#dungeon-return').onclick = function () { layer.classList.add('hidden'); layer.innerHTML = ''; exitDungeon(); };
  }

  function renderRoguePanel() {
    if (!run) { $('#panel').innerHTML = '<div class="sec-title">回声深潜</div><div class="sec-sub">当前不在深潜中</div>'; return; }
    var cls = C.rogue.classes;
    var cardRows = run.cards.length
      ? run.cards.map(function (id) {
          var c = rogueCardById(id); if (!c) return '';
          var rr = C.rogue.rarity[c.rarity];
          return '<div class="gear-row"><b style="color:' + cls[c.cls].color + '">' + esc(c.name) + '</b>' +
            '<span style="color:' + rr.color + ';font-size:11px">' + rr.name + '</span></div>' +
            '<div class="muted" style="font-size:11px;margin:-4px 0 6px">' + esc(c.desc) + '</div>';
        }).join('')
      : '<p class="muted">尚未获得卡牌 · 击杀敌人捡经验珠升级后三选一</p>';
    var aliveN = enemies.filter(function (e) { return !e.dead; }).length;
    var st = rogueEnemyStats(run.wave);
    $('#panel').innerHTML =
      '<div class="sec-title">回声深潜</div><div class="sec-sub">第 ' + run.wave + '/' + C.rogue.waves.length + ' 层 · Lv.' + run.level + ' · 本层剩余 ' + aliveN + ' 只</div>' +
      '<div class="card hl"><h4>局内资源</h4>' +
      '<div class="kv"><span>溺域碎屑</span><b>◈ ' + run.shards + '</b></div>' +
      '<div class="kv"><span>经验</span><b>' + run.exp + ' / ' + (C.rogue.levelExpBase + (run.level - 1) * 25) + '</b></div>' +
      '<div class="kv"><span>护盾</span><b>' + (run.shield || 0) + '</b></div>' +
      '<div class="kv"><span>攻击加成（本局）</span><b class="gold">+' + Math.round((run.atkBonus || 0) / Math.max(1, run.baseAtk) * 100) + '%</b></div>' +
      '<div class="kv"><span>锚体加成（本局）</span><b class="gold">+' + Math.round(run.hpBonus || 0) + '</b></div>' +
      '<div class="kv"><span>缄默币</span><b class="muted">不产出 · 货币隔离</b></div></div>' +
      '<div class="card"><h4>本层小怪 <span>100 只 · 主动索敌</span></h4>' +
      '<div class="kv"><span>单只锚体 / 伤害</span><b>' + st.hp + ' / ' + st.dmg + '</b></div>' +
      '<div class="kv"><span>成长倍率（相对进本）</span><b>×' + st.scale.toFixed(2) + ' · 每层为玩家成长的 1.5 倍</b></div>' +
      '<p class="muted">小怪移速快、全图追击；清完一层自动下一层。死亡或放弃时，攻击与锚体回退到进本前的数值。</p></div>' +
      '<div class="card"><h4>本局卡牌 <span>' + run.cards.length + ' 张</span></h4>' + cardRows + '</div>' +
      '<div class="card warn"><h4>规则</h4><p class="muted">卡牌仅本局有效，结算后清空。深潜内死亡无惩罚但无奖励。按 E 与「溺域商贩」交易，清完一层自动进入下一层。</p></div>' +
      '<div class="row"><button class="btn" id="rp-shop">打开深潜商店</button><button class="btn" id="rp-exit">放弃深潜</button></div>';
    $('#rp-shop').onclick = openRogueShop;
    $('#rp-exit').onclick = function () { if (run && !run.ended) rogueEnd(false); };
  }
  function renderRogueHud() {
    var el = $('#rogue-hud');
    if (!el) return;
    if (!run || mode !== 'rogue') { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    var cfgs = C.rogue.classes, cnt = { anchor:0, echo:0, memory:0, silent:0 };
    run.cards.forEach(function (id) { var c = rogueCardById(id); if (c) cnt[c.cls]++; });
    el.innerHTML = '<div class="rh-line"><b>第 ' + run.wave + '/' + C.rogue.waves.length + ' 层</b>' +
      '<span>Lv.' + run.level + '</span><span>◈ ' + run.shards + ' 碎屑</span>' +
      '<span>经验 ' + run.exp + '/' + (C.rogue.levelExpBase + (run.level - 1) * 25) + '</span></div>' +
      '<div class="rh-cards">Ⅰ锚定 ' + cnt.anchor + ' · Ⅱ残响 ' + cnt.echo + ' · Ⅲ记忆 ' + cnt.memory + ' · Ⅳ缄默 ' + cnt.silent + '</div>' +
      '<button class="btn tiny" id="rh-shop">深潜商店</button>';
    $('#rh-shop').onclick = openRogueShop;
  }
  function openRogueShop() {
    if (!run) return;
    var layer = $('#reveal-layer');
    var rows = C.rogue.shop.map(function (s) {
      var used = run.bought[s.key] || 0;
      return '<div class="shop-row"><div><b>' + esc(s.name) + '</b><div class="muted">' + esc(s.desc) + '</div></div>' +
        '<div class="shop-act"><span class="price">◈ ' + s.price + '</span><span class="muted">' + (s.limit - used) + '/' + s.limit + '</span>' +
        '<button class="btn tiny" data-buy="' + s.key + '"' + (used >= s.limit || run.shards < s.price ? ' disabled' : '') + '>购买</button></div></div>';
    }).join('');
    layer.innerHTML = '<div class="reveal-wrap" style="max-width:600px">' +
      '<div class="reveal-title">深 潜 商 店</div>' +
      '<div class="reveal-sub">溺域碎屑 ' + run.shards + ' · 仅本局有效 · 不产出缄默币</div>' +
      '<div class="card hl" style="text-align:left;margin:0 0 16px">' + rows + '</div>' +
      '<button class="btn primary" id="shop-close">返回战斗</button></div>';
    layer.classList.remove('hidden');
    $$('[data-buy]').forEach(function (btn) {
      btn.onclick = function () {
        var s = C.rogue.shop.filter(function (x) { return x.key === btn.dataset.buy; })[0];
        if (!s || (run.bought[s.key] || 0) >= s.limit || run.shards < s.price) return;
        run.shards -= s.price; run.bought[s.key] = (run.bought[s.key] || 0) + 1;
        if (s.key === 'potion') rogueHealPct(.30);
        else if (s.key === 'bandage') rogueHealPct(.15);
        else if (s.key === 'bomb') {
          enemies.forEach(function (e) { if (!e.dead) { e.hp -= Math.round(charStats(S.team[S.active]).atk * 2); if (e.hp <= 0) killEnemy(e); } });
        } else if (s.key === 'key') {
          run.shards += 0;
          var e = spawnEnemy(rand(-6, 6), rand(-6, 6), 120 + run.wave * 14, enemyTexture());
          e.elite = true; e.sprite.scale.multiplyScalar(1.5);
          toast('隐藏精英房已开启', 'gold');
        } else if (s.key === 'bless') {
          run.bless = true;
          Object.keys(run.stat).forEach(function (k) { run.stat[k] *= 1.08; });
        } else if (s.key === 'reroll') {
          layer.classList.add('hidden'); layer.innerHTML = ''; openCardChoice(); return;
        }
        syncHp(false); renderRogueHud(); renderTeamHud();
        openRogueShop();
      };
    });
    $('#shop-close').onclick = function () { layer.classList.add('hidden'); layer.innerHTML = ''; };
  }
  function openRoguePanel() {
    var layer = $('#reveal-layer');
    layer.innerHTML = '<div class="reveal-wrap" style="max-width:520px">' +
      '<div class="reveal-title">回 声 深 潜</div>' +
      '<div class="reveal-sub">独立玩法 · 与大世界锄大地完全分离</div>' +
      '<div class="card hl" style="text-align:left;margin:0 0 18px">' +
      '<p>「大世界是折旧的世界。往下走，才是还没写完的世界。」</p>' +
      '<div class="kv"><span>门票</span><b>▣ 深潜许可 ×' + C.rogue.ticketCost + '（持有 ' + S.res.perm + '）</b></div>' +
      '<div class="kv"><span>结构</span><b>' + C.rogue.waves.length + ' 层 × ' + C.rogue.perLayer + ' 只 · 击杀掉经验珠 · 升级三选一卡牌</b></div>' +
      '<div class="kv"><span>小怪</span><b>主动索敌 · 移速快 · 每层数值按玩家成长的 1.5 倍提升</b></div>' +
      '<div class="kv"><span>局内成长</span><b>升级同时提高攻击与锚体，出本回退到进本数值</b></div>' +
      '<div class="kv"><span>卡牌池</span><b>' + C.rogue.cards.length + ' 张 · 锚定/残响/记忆/缄默四类</b></div>' +
      '<div class="kv"><span>局内货币</span><b>◈ 溺域碎屑 · 商店买道具 / 重抽卡牌</b></div>' +
      '<div class="kv"><span>规则</span><b>卡牌仅本局有效 · 不产出缄默币 · 失败无奖励</b></div>' +
      '<div class="kv"><span>5 层满通</span><b>✧ 溺水域结晶 385 / ◈40 / ✦3 / 锚固结晶50 / 残响3</b></div>' +
      '<div class="kv"><span>已完成</span><b>' + S.rogueWins + ' 次</b></div></div>' +
      '<div class="row" style="justify-content:center">' +
      '<button class="btn primary" id="enter-rogue">进入深潜</button>' +
      '<button class="btn" id="close-rogue">再逛逛</button></div></div>';
    layer.classList.remove('hidden');
    $('#enter-rogue').onclick = function () { layer.classList.add('hidden'); enterRogue(); };
    $('#close-rogue').onclick = function () { layer.classList.add('hidden'); layer.innerHTML = ''; };
  }

  function fadeSwap(fn) {
    var f = $('#fade'); f.classList.add('on');
    setTimeout(function () { fn(); f.classList.remove('on'); }, 290);
  }

  function enterRogue() {
    if (mode === 'rogue') return;
    if (S.res.perm < C.rogue.ticketCost) { toast('深潜许可不足 · 需 ' + C.rogue.ticketCost + ' 张', 'red'); return; }
    S.res.perm -= C.rogue.ticketCost;
    rogueEntry = { hp: S.hp, maxHp: S.maxHp };
    run = {
      wave: 1, level: 1, exp: 0, shards: C.rogue.shardsPerWave, cards: [], bought: {},
      stat: { hp:0, atk:0, def:0, crit:0, critdmg:0, spd:0, cdr:0, dr:0, regen:0, ls:0, shield:0, aoe:0, dd:0, final:0 },
      baseHp: teamMaxHp(), baseAtk: (charStats(S.team[S.active]) || {}).atk || 40,
      hpBonus: 0, atkBonus: 0, depth: 0,
      silentCount:0, echoCount:0, memoryCount:0, dry:0, bless:false, ended:false, rerolled:0, choices: null
    };
    rogueOrbs.forEach(function (o) { world.remove(o.mesh); });
    rogueOrbs = [];
    prevZone = S.zone; mode = 'rogue';
    save(true, true);
    fadeSwap(function () {
      buildZone('rogue'); setTab('home'); renderTracker(); renderRogueHud();
      spawnRogueAlly();
      toast('已离开大世界 · 回声深潜开始 · 消耗 1 张许可', 'gold');
      // 第 1 波已由 buildZone('rogue') 内 spawnWave(1) 生成，此处不再重复刷怪
    });
  }
  // 深潜协战：把修复到 90% 的残响体作为召唤物带进深潜
  function spawnRogueAlly() {
    rogueAlly = null;
    var key = S.contain.active, o = key && S.contain.owned[key], sp = key && resSpecies(key);
    if (!o || !sp || !resUnlock(o, 'assist')) return;
    var g = new THREE.Group();
    var core = new THREE.Mesh(new THREE.OctahedronGeometry(.34, 0),
      new THREE.MeshStandardMaterial({ color: sp.color, emissive: sp.color, emissiveIntensity: .9, transparent: true, opacity: .86 }));
    core.position.y = 1.0; g.add(core);
    var ring = new THREE.Mesh(new THREE.RingGeometry(.4, .48, 20),
      new THREE.MeshBasicMaterial({ color: sp.color, transparent: true, opacity: .6, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .04; g.add(ring);
    g.position.set(-1.6, 0, 2.4); world.add(g);
    addLabel(g, sp.name + ' · 协战', 1.65, sp.color);
    rogueAlly = { g: g, core: core, ring: ring, sp: sp, o: o, cd: .8, dmg: sp.assist.dmg };
  }

  function exitRogue() {
    if (mode !== 'rogue') return;
    mode = 'world';
    // 回到大世界：攻击与锚体回退到进深潜前的数值
    if (rogueEntry) {
      S.maxHp = teamMaxHp();
      S.hp = clamp(rogueEntry.hp, 1, S.maxHp);
      rogueEntry = null;
    }
    renderTeamHud();
    renderRogueHud();
    fadeSwap(function () {
      buildZone(prevZone); renderPanel(); renderTracker();
      toast('返回 ' + getZone(prevZone).name, 'gold');
    });
  }

  function completeRogue() {
    if (rogueCleared) return;
    rogueCleared = true;
    rogueEnd(true);
  }

  // ---------- 溺域浮筏（P 召唤 · E 升空 / 降落）----------
  var raft = { mesh: null, y: .16, baseY: 0, flying: false, healT: 0 };
  function raftAllowed() { return mode === 'world'; }
  // ---------- 锚定载具（坐骑皮肤） ----------
  function mtById(id) { return (C.mounts || []).filter(function (m) { return m.id === id; })[0]; }
  function mountColor(id) {
    var def = { boat: '#7fb6c9', swing: '#c9c2b4', eye: '#8a3038' };
    return (S.mt.colors && S.mt.colors[id]) || def[id] || '#8fb6c9';
  }
  function raftMat(hex, op) {
    return new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex), transparent: true, opacity: op == null ? .5 : op,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
  }
  function decorateRaft(g, id) {
    var col = mountColor(id);
    var i;
    if (id === 'boat') {
      var hullM = new THREE.MeshLambertMaterial({ color: new THREE.Color(col) });
      [-1.12, 1.12].forEach(function (sx) {
        var side = new THREE.Mesh(new THREE.BoxGeometry(.14, .42, 2.2), hullM);
        side.position.set(sx, .18, 0); g.add(side);
      });
      var bow = new THREE.Mesh(new THREE.BoxGeometry(2.2, .42, .14), hullM);
      bow.position.set(0, .18, -1.1); g.add(bow);
      var circles = [];
      for (i = 0; i < 4; i++) {
        var r = new THREE.Mesh(new THREE.RingGeometry(.55 + i * .28, .62 + i * .28, 36), raftMat(col, .34 - i * .05));
        r.rotation.x = -Math.PI / 2; r.position.y = -.06 - i * .12;
        g.add(r); circles.push(r);
      }
      g.userData.circles = circles;
    } else if (id === 'swing') {
      var frameM = new THREE.MeshLambertMaterial({ color: new THREE.Color(col) });
      [-.95, .95].forEach(function (sx) {
        var post = new THREE.Mesh(new THREE.BoxGeometry(.12, 2.3, .12), frameM);
        post.position.set(sx, 1.1, 0); g.add(post);
      });
      var bar = new THREE.Mesh(new THREE.BoxGeometry(2.1, .12, .16), frameM);
      bar.position.set(0, 2.28, 0); g.add(bar);
      var figures = [];
      for (i = 0; i < 5; i++) {
        var fg = new THREE.Group();
        var fm = raftMat('#ffffff', .22);
        var bd = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, .3, 8), fm); bd.position.y = .2; fg.add(bd);
        var hd = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 8), fm); hd.position.y = .43; fg.add(hd);
        fg.position.set(-.8 + i * .4, 2.34, 0);
        g.add(fg); figures.push(fg);
      }
      g.userData.figures = figures;
      var cv = document.createElement('canvas'); cv.width = cv.height = 32;
      var x = cv.getContext('2d');
      var gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
      g.userData.starTex = new THREE.CanvasTexture(cv);
      g.userData.starT = 0;
    } else if (id === 'eye') {
      g.children.forEach(function (ch) {
        if (ch !== g.userData.rune && ch !== g.userData.core) ch.visible = false;
      });
      var ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, .13, 10, 40), new THREE.MeshLambertMaterial({ color: new THREE.Color(col) }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = .12; g.add(ring);
      var eyeG = new THREE.Group(); eyeG.position.y = .3;
      var white = new THREE.Mesh(new THREE.SphereGeometry(.62, 18, 14), new THREE.MeshLambertMaterial({ color: 0x1a0508 }));
      white.scale.set(1, .55, 1); eyeG.add(white);
      var iris = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 12), new THREE.MeshBasicMaterial({ color: 0xb01020 }));
      iris.position.y = .3; iris.scale.set(1, .35, 1); eyeG.add(iris);
      var pupil = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), new THREE.MeshBasicMaterial({ color: 0x050102 }));
      pupil.position.y = .42; pupil.scale.set(1, .3, 1); eyeG.add(pupil);
      var lid = new THREE.Mesh(new THREE.SphereGeometry(.66, 18, 12, 0, Math.PI * 2, 0, Math.PI * .5), new THREE.MeshLambertMaterial({ color: new THREE.Color(col) }));
      lid.scale.set(1, .5, 1); lid.position.y = .05; lid.visible = false; eyeG.add(lid);
      g.add(eyeG);
      g.userData.eye = { group: eyeG, iris: iris, pupil: pupil, lid: lid, t: 0 };
    }
  }
  var raftStars = [];
  function spawnRaftStar() {
    if (!raft.mesh || !raft.mesh.userData.starTex) return;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: raft.mesh.userData.starTex, transparent: true, opacity: .9,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    sp.scale.set(.22, .22, .22);
    sp.position.set(
      raft.mesh.position.x + (Math.random() - .5) * 1.2,
      raft.mesh.position.y + .4 + Math.random() * .8,
      raft.mesh.position.z + .6 + Math.random() * .4
    );
    sp.userData.life = 0;
    sp.userData.vx = (Math.random() - .5) * .3;
    sp.userData.vy = .25 + Math.random() * .2;
    sp.userData.vz = .5 + Math.random() * .4;
    world.add(sp); raftStars.push(sp);
  }
  function updateRaftStars(dt) {
    for (var i = raftStars.length - 1; i >= 0; i--) {
      var s = raftStars[i];
      s.userData.life += dt;
      s.position.x += s.userData.vx * dt;
      s.position.y += s.userData.vy * dt;
      s.position.z += s.userData.vz * dt;
      s.material.opacity = Math.max(0, .9 - s.userData.life);
      if (s.userData.life > .95) { world.remove(s); s.material.dispose(); raftStars.splice(i, 1); }
    }
  }
  function clearRaftStars() {
    raftStars.forEach(function (s) { world.remove(s); s.material.dispose(); });
    raftStars = [];
  }
  function buyMount(id) {
    var m = mtById(id);
    if (!m) return false;
    if (!S.mt.owned[id]) {
      if (S.res.crystal < m.price) { toast('残响结晶不足 · 需 ' + fmt(m.price), 'red'); return false; }
      S.res.crystal -= m.price;
      S.mt.owned[id] = 1;
      log(S, '补给站：购入锚定载具「' + m.name + '」', 'g');
    }
    S.mt.equipped = id;
    rebuildRaftSkin();
    save(true); renderPanel();
    toast('已装备「' + m.name + '」 · P 召唤 / E 升空', 'gold');
    return true;
  }
  function toggleMount(id) {
    if (S.mt.equipped === id) {
      S.mt.equipped = '';
      rebuildRaftSkin(); save(true); renderPanel();
      toast('已还原为默认浮筏', 'gold');
      return;
    }
    buyMount(id);
  }
  function recolorMount(hex) {
    var id = S.mt.equipped;
    if (!id || !S.mt.owned[id]) return;
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    if (S.mt.colors[id] === hex) return;
    if (S.res.crystal < 5000) { toast('残响结晶不足 · 染色需 5000', 'red'); return; }
    S.res.crystal -= 5000;
    S.mt.colors[id] = hex;
    rebuildRaftSkin(); save(true); renderPanel();
    toast('载具已染色', 'gold');
  }
  function rebuildRaftSkin() {
    if (!raft.mesh) return;
    var pos = raft.mesh.position.clone();
    var flying = raft.flying;
    clearRaftStars();
    world.remove(raft.mesh);
    raft.mesh = makeRaftMesh();
    raft.mesh.position.copy(pos);
    world.add(raft.mesh);
    raft.flying = flying;
    if (flying && window.Char3D && Char3D.setPose) {
      var md = S.mt.equipped ? mtById(S.mt.equipped) : null;
      Char3D.setPose(playerSprite, md ? md.pose : '');
    }
  }

  function makeRaftMesh() {
    var g = new THREE.Group();
    var m1 = new THREE.MeshLambertMaterial({ color: 0x6a4a2c });
    var m2 = new THREE.MeshLambertMaterial({ color: 0x8a6038 });
    for (var i = 0; i < 5; i++) {
      var p = new THREE.Mesh(new THREE.BoxGeometry(2.2, .14, .38), i % 2 ? m1 : m2);
      p.position.set(0, 0, -.86 + i * .43); g.add(p);
    }
    var postM = new THREE.MeshLambertMaterial({ color: 0x3a2a1c });
    [[-.95, -.95], [.95, -.95], [-.95, .95], [.95, .95]].forEach(function (q) {
      var post = new THREE.Mesh(new THREE.BoxGeometry(.12, .46, .12), postM);
      post.position.set(q[0], .16, q[1]); g.add(post);
    });
    var rune = new THREE.Mesh(new THREE.RingGeometry(.52, .64, 24),
      new THREE.MeshBasicMaterial({ color: 0x6fd6e8, transparent: true, opacity: .8, side: THREE.DoubleSide }));
    rune.rotation.x = -Math.PI / 2; rune.position.y = .1; g.add(rune);
    var core = new THREE.Mesh(new THREE.OctahedronGeometry(.16, 0),
      new THREE.MeshBasicMaterial({ color: 0x9be8ff, transparent: true, opacity: .85 }));
    core.position.y = .24; g.add(core);
    g.userData.rune = rune; g.userData.core = core;
    if (S.mt && S.mt.equipped) decorateRaft(g, S.mt.equipped);
    g.userData.dispose = function () { if (g.parent) g.parent.remove(g); };
    return g;
  }
  function summonRaft() {
    if (!raftAllowed()) { toast('副本 / 深潜中无法召唤溺域浮筏', 'red'); return; }
    if (!playerSprite) return;
    if (raft.mesh) { toast('溺域浮筏已在场 · 走上去按 E 升空', 'gold'); return; }
    var g = makeRaftMesh();
    var bd = worldBound();
    // 跟随主控角色当前所站高度：站在高台上召唤，浮筏就出现在同一层
    var baseY = Math.max(0, playerSprite.position.y - FEET_OFF);
    g.position.set(
      clamp(playerSprite.position.x + facing.x * 2.4, -bd.hx, bd.hx), baseY + .09,
      clamp(playerSprite.position.z + facing.z * 2.4, bd.zMin, bd.zMax)
    );
    world.add(g);
    raft.mesh = g; raft.baseY = baseY; raft.y = baseY + .16; raft.flying = false; raft.healT = 0;
    toast('溺域浮筏已锚定 · 走上去按 E 升空', 'gold');
  }
  function dismissRaft() {
    if (!raft.mesh) return;
    raft.flying = false;
    if (window.Char3D && Char3D.setPose) Char3D.setPose(playerSprite, '');
    clearRaftStars();
    if (raft.mesh.parent) raft.mesh.parent.remove(raft.mesh);
    raft.mesh = null; raft.y = .16; raft.baseY = 0;
    toast('溺域浮筏已收束', 'gold');
  }
  function toggleRaft() {
    if (raft.flying) { landRaft(); return; }
    if (raft.mesh) { dismissRaft(); return; }
    summonRaft();
  }
  function boardRaft() {
    if (!raft.mesh || raft.flying) return;
    raft.flying = true;
    var md = S.mt && S.mt.equipped ? mtById(S.mt.equipped) : null;
    if (window.Char3D && Char3D.setPose) Char3D.setPose(playerSprite, md ? md.pose : '');
    toast('浮筏升空 · 无敌并缓慢回血 · 再按 E 降落', 'gold');
  }
  function landRaft() {
    if (!raft.flying) return;
    raft.flying = false;
    if (window.Char3D && Char3D.setPose) Char3D.setPose(playerSprite, '');
    toast('浮筏已落回地面', 'gold');
  }
  function updateRaft(dt) {
    if (!raft.mesh) return;
    var targetY = raft.baseY + (raft.flying ? 3.4 : .16);
    raft.y += (targetY - raft.y) * Math.min(1, dt * 2.6);
    if (Math.abs(targetY - raft.y) < .01) raft.y = targetY;
    if (raft.flying && playerSprite) {
      raft.mesh.position.x = playerSprite.position.x;
      raft.mesh.position.z = playerSprite.position.z;
    }
    raft.mesh.position.y = raft.y - .07;
    if (raft.mesh.userData.core) raft.mesh.userData.core.rotation.y += dt * 2.2;
    if (raft.mesh.userData.rune) raft.mesh.userData.rune.material.opacity = .55 + Math.sin(performance.now() * .004) * .25;
    // 载具皮肤特效
    var ud = raft.mesh.userData;
    var now = performance.now() * .001;
    if (ud.circles) {
      ud.circles.forEach(function (r, i) {
        var s = 1 + Math.sin(now * 2 - i * .7) * .12;
        r.scale.set(s, s, 1);
        r.material.opacity = .26 + Math.sin(now * 2.4 - i) * .1;
      });
    }
    if (ud.figures) {
      ud.figures.forEach(function (f, i) {
        f.position.y = 2.34 + Math.sin(now * 1.6 + i) * .06;
        f.rotation.y = Math.sin(now + i) * .3;
      });
    }
    if (ud.eye) {
      ud.eye.t += dt;
      var cyc = ud.eye.t % 4.2;
      var blink = cyc < .28 ? Math.sin(cyc / .28 * Math.PI) : 0;
      ud.eye.lid.visible = blink > .02;
      ud.eye.lid.scale.y = Math.max(.02, .5 * blink);
      ud.eye.iris.material.color.setHex(blink > .5 ? 0x30060a : 0xb01020);
    }
    if (S.mt && S.mt.equipped === 'swing' && raft.flying && playerSprite) {
      ud.starT = (ud.starT || 0) + dt;
      var moved = Math.hypot(playerSprite.position.x - (raft._lx || 0), playerSprite.position.z - (raft._lz || 0)) > .02;
      if (ud.starT > .07 && moved) { ud.starT = 0; spawnRaftStar(); }
    }
    if (playerSprite) { raft._lx = playerSprite.position.x; raft._lz = playerSprite.position.z; }
    updateRaftStars(dt);
    if (raft.flying) {
      raft.healT += dt;
      if (raft.healT >= 1) {
        raft.healT = 0;
        if (S.hp < S.maxHp) {
          S.hp = Math.min(S.maxHp, S.hp + Math.max(1, Math.round(S.maxHp * .02)));
          renderTeamHud();
        }
      }
    } else raft.healT = 0;
  }

  function nearestInteract() {
    if (!playerSprite) return null;
    var best = null;
    npcMeshes.forEach(function (n) {
      var d = Math.hypot(n.position.x - playerSprite.position.x, n.position.z - playerSprite.position.z);
      if (d < 3.2 && (!best || d < best.dist)) best = { kind: 'npc', obj: n, dist: d };
    });
    // 房子门：走近就能推门进内部空间
    var door = houseItemAtDoor();
    if (door && (!best || door.d < best.dist)) {
      best = { kind: 'door', item: door.item, dist: door.d };
    }
    // 室内楼梯：一层可去地下室 / 二层，其他楼层只能返回一层。
    houseStairsHere().forEach(function (stair) {
      var p = houseStairPoint(stair.shaft);
      var d = Math.hypot(playerSprite.position.x - p.x, playerSprite.position.z - (p.z + 3.6));
      if (d < 3.2 && (!best || d < best.dist)) best = { kind: 'stairs', stair: stair, dist: d };
    });
    nodeMeshes.forEach(function (g) {
      if (!g.visible) return;
      var n = g.userData.node;
      var d = Math.hypot(n.x - playerSprite.position.x, n.z - playerSprite.position.z);
      if (d < 2.8 && (!best || d < best.dist)) best = { kind: 'node', obj: n, dist: d };
    });
    if (raft.flying) best = { kind: 'raft', obj: raft.mesh, dist: 0 };
    else if (raft.mesh) {
      var dr = Math.hypot(raft.mesh.position.x - playerSprite.position.x, raft.mesh.position.z - playerSprite.position.z);
      if (dr < 3.4 && (!best || dr < best.dist)) best = { kind: 'raft', obj: raft.mesh, dist: dr };
    }
    return best;
  }

  function interactNearest() {
    var it = nearestInteract();
    if (!it) { toast('附近没有可交互对象'); return; }
    if (it.kind === 'npc') npcAction(it.obj.userData.action, it.obj.userData.npcName);
    else if (it.kind === 'door') enterHouse(it.item);
    else if (it.kind === 'stairs') changeHouseFloor(it.stair);
    else if (it.kind === 'raft') { if (raft.flying) landRaft(); else boardRaft(); }
    else gatherNode(it.obj);
  }

  function updateInteractHint() {
    var el = $('#interact-hint');
    var it = nearestInteract();
    if (!it) { el.classList.add('hidden'); return; }
    var text = it.kind === 'npc'
      ? '<span class="key">E</span> 交谈 / 进入 · ' + esc(it.obj.userData.npcName)
      : it.kind === 'door'
        ? '<span class="key">E</span> 推门进去 · 灰壁小屋'
        : it.kind === 'stairs'
          ? '<span class="key">E</span> ' + it.stair.verb + ' · ' + houseLevelName(it.stair.target)
          : it.kind === 'raft'
          ? (raft.flying ? '<span class="key">E</span> 降落 · 溺域浮筏' : '<span class="key">E</span> 升空 · 溺域浮筏')
          : '<span class="key">E</span> ' +
        ({ plot: '播种 / 照料 / 收获', fish: '抛竿 / 收竿', rift: '查看裂隙 · 抛网收容', event: '触发回声事件', cage: '寄养 / 收取' }[it.obj.kind] || '采集') +
        ' · ' + esc(it.obj.label);
    if (el.innerHTML !== text) el.innerHTML = text;
    el.classList.remove('hidden');
  }

  // ---------- Three.js 技能特效（按分享方案：粒子 / 拖尾 / 法阵 / 泛光近似 / 震动 / 定帧） ----------
  var dotTex = null;
  function dotTexture() {
    if (dotTex) return dotTex;
    var cv = document.createElement('canvas'); cv.width = cv.height = 64;
    var g = cv.getContext('2d');
    var rg = g.createRadialGradient(32, 32, 1, 32, 32, 31);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.35, 'rgba(255,255,255,.75)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    dotTex = new THREE.CanvasTexture(cv);
    return dotTex;
  }
  function pushEffect(obj, life, tick) {
    if (effects.length >= 48) {
      var old = effects.shift();
      try { world.remove(old.mesh); old.mesh.geometry.dispose(); old.mesh.material.dispose(); } catch (e) { }
    }
    world.add(obj);
    effects.push({ mesh: obj, life: life, max: life, tick: tick, custom: !!tick });
  }
  function vfxParticles(pos, color, count, speed, life, gravity) {
    count = Math.min(96, count);
    var geo = new THREE.BufferGeometry();
    var arr = new Float32Array(count * 3), vel = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      arr[i * 3] = pos.x; arr[i * 3 + 1] = pos.y + .2; arr[i * 3 + 2] = pos.z;
      var a = Math.random() * Math.PI * 2, s = speed * (.35 + Math.random() * .85);
      vel[i * 3] = Math.cos(a) * s; vel[i * 3 + 1] = rand(.4, 1.8) * speed; vel[i * 3 + 2] = Math.sin(a) * s;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    var mat = new THREE.PointsMaterial({ size: .3, color: new THREE.Color(color), map: dotTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    var pts = new THREE.Points(geo, mat);
    pushEffect(pts, life, function (f, dt) {
      var a = geo.attributes.position.array;
      for (var j = 0; j < count; j++) {
        a[j * 3] += vel[j * 3] * dt; a[j * 3 + 1] += vel[j * 3 + 1] * dt; a[j * 3 + 2] += vel[j * 3 + 2] * dt;
        vel[j * 3 + 1] -= (gravity === undefined ? 2.2 : gravity) * dt;
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = Math.max(0, f.life / f.max);
    });
  }
  function vfxRing(pos, color, from, to, life, vertical) {
    var m = new THREE.Mesh(
      new THREE.RingGeometry(Math.max(.05, from), Math.max(.12, from) + .08, 40),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: .9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    m.rotation.x = vertical ? 0 : -Math.PI / 2;
    m.position.set(pos.x, vertical ? pos.y || 1.2 : .12, pos.z);
    pushEffect(m, life, function (f, dt) {
      var t = 1 - f.life / f.max;
      var sc = 1 + (to / Math.max(.05, from) - 1) * t;
      m.scale.set(sc, sc, 1);
      m.material.opacity = .9 * (1 - t);
    });
  }
  function vfxThread(from, to, color, life) {
    var mid = from.clone().add(to).multiplyScalar(.5);
    mid.y += 1.1 + rand(0, .6);
    var curve = new THREE.QuadraticBezierCurve3(from.clone().setY(1.1), mid, to.clone().setY(1.1));
    var pts = curve.getPoints(18);
    var geo = new THREE.BufferGeometry().setFromPoints(pts);
    var mat = new THREE.LineBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
    pushEffect(new THREE.Line(geo, mat), life, function (f) { mat.opacity = Math.max(0, f.life / f.max); });
  }
  function vfxRune(pos, color, radius, life) {
    for (var i = 0; i < 3; i++) (function (n) {
      var m = new THREE.Mesh(new THREE.RingGeometry(radius - .06 - n * .18, radius - n * .18, 6 + n * 4),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: .6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(pos.x, .1 + n * .015, pos.z);
      pushEffect(m, life, function (f, dt) {
        m.rotation.z += dt * (n % 2 ? -.8 : 1.1);
        m.material.opacity = .6 * Math.max(0, f.life / f.max);
      });
    })(i);
  }
  function vfxShards(pos, color, count, life) {
    count = Math.min(16, count);
    for (var i = 0; i < count; i++) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(rand(.12, .3), rand(.18, .42)),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false }));
      m.position.set(pos.x, 1 + rand(0, .8), pos.z);
      var a = Math.random() * Math.PI * 2, sp = rand(2, 5);
      var vx = Math.cos(a) * sp, vz = Math.sin(a) * sp, vy = rand(1.5, 4);
      pushEffect(m, life, function (f, dt) {
        m.position.x += vx * dt; m.position.z += vz * dt; m.position.y += vy * dt;
        vy -= 7 * dt; m.rotation.z += dt * 6;
        m.material.opacity = .9 * Math.max(0, f.life / f.max);
      });
    }
  }
  function vfxFlash(color, opacity) {
    var d = document.createElement('div');
    d.className = 'vfx-flash'; d.style.background = color; d.style.opacity = Math.min(.18, opacity || .18);
    $('#toast-layer').appendChild(d);
    requestAnimationFrame(function () { d.style.transition = 'opacity .18s'; d.style.opacity = '0'; });
    setTimeout(function () { d.remove(); }, 220);
  }
  function skillCfg() {
    var id = S.team[S.active];
    return C.skills[id] || { color: byId(id) ? byId(id).c1 : '#4fd1c5', vfx: 'slash' };
  }
  function spawnSlash(dir, kind) {
    kind = kind || 'basic';
    var sk = skillCfg(), col = sk.color, pat = sk.vfx;
    var pos = playerSprite.position.clone().add(new THREE.Vector3(dir.x * 1.1, 0, dir.z * 1.1));
    // 通用刀光：所有角色共享的打击反馈
    var m = new THREE.Mesh(
      new THREE.RingGeometry(.9, 1.5, 20, 1, -Math.PI * .4, Math.PI * .8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(col), transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2; m.position.set(pos.x, .12, pos.z);
    m.rotation.z = Math.atan2(dir.z, dir.x);
    pushEffect(m, .22);
    var scale = kind === 'burst' ? 3 : kind === 'skill' ? 1.8 : 1;
    vfxRing(playerSprite.position, col, .7 * scale, 3.4 * scale, kind === 'burst' ? .8 : .4);
    // 按方案的角色化形态
    if (pat === 'bell' || pat === 'law' || pat === 'scale') {
      vfxRune(playerSprite.position, col, (kind === 'burst' ? 3.4 : 2.1) * scale, kind === 'burst' ? 1.1 : .55);
      vfxParticles(pos, col, kind === 'basic' ? 18 : 40, kind === 'burst' ? 6 : 3.4, .7, .6);
      if (kind === 'burst') { vfxFlash(col, .18); vfxShards(pos, col, 12, 1); }
    } else if (pat === 'thread' || pat === 'wind') {
      enemies.forEach(function (e) {
        if (!e.dead && Math.hypot(e.sprite.position.x - pos.x, e.sprite.position.z - pos.z) < 5)
          vfxThread(playerSprite.position, e.sprite.position, col, .45);
      });
      if (!enemies.length) vfxThread(playerSprite.position, pos.clone().add(new THREE.Vector3(dir.x * 4, 0, dir.z * 4)), col, .4);
      vfxParticles(pos, col, kind === 'burst' ? 60 : 22, 4.5, .65, 1.2);
    } else if (pat === 'fire' || pat === 'seed' || pat === 'ice') {
      vfxRune(playerSprite.position, col, 2.2 * scale, .6);
      vfxParticles(pos, col, kind === 'burst' ? 72 : 30, kind === 'burst' ? 5 : 3, 1.1, -1.2);
      if (kind === 'burst') vfxFlash(col, .15);
    } else if (pat === 'sound' || pat === 'water') {
      vfxRing(playerSprite.position, col, .4, 4.2 * scale, .7);
      vfxRing(playerSprite.position, col, .2, 2.8 * scale, .55);
      vfxParticles(pos, col, 26, 2.6, .8, .4);
    } else if (pat === 'shadow' || pat === 'silent') {
      if (pat !== 'silent') vfxShards(pos, col, kind === 'burst' ? 14 : 6, .8);
      vfxRing(playerSprite.position, col, .5, 2.8 * scale, .5);
      if (kind === 'burst') { vfxFlash('#05070c', .18); slowmo = .25; }
    } else {
      vfxParticles(pos, col, kind === 'basic' ? 14 : 34, 3.2, .6);
      if (kind === 'burst') vfxShards(pos, col, 10, .9);
    }
    if (kind === 'burst') { shake = .6; hitStop = .1; }
    else if (kind === 'skill') shake = .25;
  }
  function damageEnemies(dir, mult, radius, label) {
    var hit = 0;
    enemies.forEach(function (e) {
      if (e.dead) return;
      var dx = e.sprite.position.x - playerSprite.position.x, dz = e.sprite.position.z - playerSprite.position.z;
      var dist = Math.sqrt(dx * dx + dz * dz);
      var dot = dist > 0 ? (dx * dir.x + dz * dir.z) / dist : 1;
      if (dist < radius && dot > .35) {
        var critRate = .2 + (mode === 'rogue' ? rogueStat('crit') : 0);
        var crit = Math.random() < critRate;
        var rogueAtk = mode === 'rogue'
          ? (1 + rogueStat('atk') + rogueStat('final') + (run && run.baseAtk ? run.atkBonus / run.baseAtk : 0))
          : 1;
        var aoeMult = mode === 'rogue' && rogueStat('aoe') > 0 ? 1 : 1;
        var dmg = Math.round((12 + Math.random() * 6) * mult * (crit ? 1.7 : 1) * (1 + buffValue('atk')) * (1 + resonanceBonus().atk) * rogueAtk * charPower(S.team[S.active]) * aoeMult);
        e.hp -= dmg; e.flash = .1; hit++;
        if (mode === 'rogue' && rogueStat('shield') > 0) run.shield = Math.round(charStats(S.team[S.active]).atk * rogueStat('shield'));
        floatText(String(dmg), e.sprite.position.clone().add(new THREE.Vector3(0, 1.2, 0)), crit ? 'crit' : '');
        if (crit) slowmo = .05;
        if (e.hp <= 0) killEnemy(e);
      }
    });
    if (hit) {
      S.energy = Math.min(100, (S.energy || 0) + (label === 'burst' ? 0 : hit * (label === 'skill' ? 18 : 14)));
      if (Math.random() < .25) {
        var id = S.team[S.active];
        if (!S.bonds[id]) S.bonds[id] = { value: 0 };
        S.bonds[id].value = Math.min(C.bonds.max, S.bonds[id].value + 1);
      }
    }
    return hit;
  }
  function castSkill(isBurst) {
    if (mode === 'dungeon' && !enemies.length) return;
    if (isBurst) {
      if ((S.energy || 0) < 100) { toast('共鸣未满 · 命中敌人可积累', 'red'); return; }
      if (burstCd > 0) return;
      S.energy = 0; burstCd = 2;
      var dir = facing.clone();
      spawnSlash(dir, 'burst');
      skinBurst(playerSprite.position, 2.4);
      var sk = skillCfg();
      floatText(sk.burst ? sk.burst.name : '大招', playerSprite.position.clone().add(new THREE.Vector3(0, 2.2, 0)), 'crit');
      damageEnemies(dir, 4.5, 7, 'burst');
    } else {
      if (skillCd > 0) { toast('小技冷却 ' + skillCd.toFixed(1) + 's', 'red'); return; }
      skillCd = 6;
      var d = facing.clone();
      spawnSlash(d, 'skill');
      skinBurst(playerSprite.position, 1.5);
      var s2 = skillCfg();
      floatText(s2.skill ? s2.skill.name : '小技能', playerSprite.position.clone().add(new THREE.Vector3(0, 2, 0)), 'heal');
      damageEnemies(d, 2.3, 4.6, 'skill');
    }
    if (window.Char3D) Char3D.playAttack(playerSprite);
    save(true); renderTeamHud();
  }

  // 击杀用队列展开而不是递归：卡牌溅射连锁时，100 只怪不会叠 100 层调用栈
  function killEnemy(e) {
    if (!e || e.dead || e.queued) return;
    e.queued = true;
    killQueue.push(e);
    if (killing) return;
    killing = true;
    while (killQueue.length) {
      var cur = killQueue.shift();
      cur.queued = false;
      if (!cur.dead) killOne(cur);
    }
    killing = false;
  }
  function killOne(e) {
    S.res.coin += mode === 'rogue' ? 0 : 600; // 深潜内不产出缄默币，货币隔离
    S.stats.kills++;
    var activeId = S.team[S.active];
    if (mode === 'rogue' && run) {
      // 击杀掉经验珠，由玩家接触吸收
      spawnOrb(e.sprite.position.x, e.sprite.position.z, C.rogue.orbExp);
      if (e.elite) { run.shards += C.rogue.shardsElite; floatText('+' + C.rogue.shardsElite + ' 碎屑', e.sprite.position.clone().add(new THREE.Vector3(0, 2, 0)), 'gold'); }
      // 焚档余烬 / 溺域侵蚀：击杀溅射（入队，交给上面的循环处理）
      if (rogueStat('aoe') > 0) {
        var splash = Math.round(18 * rogueStat('aoe'));
        for (var si = 0; si < enemies.length; si++) {
          var o = enemies[si];
          if (o === e || o.dead || o.queued) continue;
          var sdx = o.sprite.position.x - e.sprite.position.x, sdz = o.sprite.position.z - e.sprite.position.z;
          if (sdx * sdx + sdz * sdz < 12.25) {
            o.hp -= splash; o.flash = .1;
            if (o.hp <= 0) killEnemy(o);
          }
        }
      }
      if (rogueStat('regen') > 0 && Math.random() < .2) rogueHealPct(rogueStat('regen') * 5);
    } else {
      var ups = gainExp(activeId, mode === 'world' ? 35 : 90);
      if (ups) toast(byId(activeId).name + ' 锚定深度提升 ' + ups + ' 级', 'gold');
    }
    questProgress('kill', 1);
    if (mode === 'world' && S.zone === 'abyss') questProgress('killAbyss', 1);
    floatText('消散', e.sprite.position.clone().add(new THREE.Vector3(0, 1.6, 0)), 'heal');
    e.sprite.visible = false; e.dead = true;
    // save() 会 JSON.stringify 整个存档并同步写盘；深潜里逐只击杀会产生几十次卡顿
    if (mode === 'rogue' && run) {
      run.killsSinceSave = (run.killsSinceSave || 0) + 1;
      if (run.killsSinceSave >= 10) { run.killsSinceSave = 0; save(true); renderRes(); }
    } else { save(true); renderRes(); }
  }
  function absorbOrb(o) {
    run.exp += o.value;
    var need = C.rogue.levelExpBase + (run.level - 1) * 25;
    while (run.exp >= need) {
      run.exp -= need; run.level++;
      need = C.rogue.levelExpBase + (run.level - 1) * 25;
      // 升级同时提高攻击与锚体上限（仅本局）
      var lg = C.rogue.levelGain;
      var addHp = Math.round(run.baseHp * lg.hp);
      run.hpBonus += addHp;
      run.atkBonus += run.baseAtk * lg.atk;
      var nm = Math.round(run.baseHp + run.hpBonus);
      S.hp = Math.min(nm, S.hp + addHp);
      S.maxHp = nm;
      floatText('Lv.' + run.level + ' · 锚体+' + addHp, playerSprite.position.clone().add(new THREE.Vector3(0, 2.8, 0)), 'gold');
      openCardChoice();
    }
    floatText('+' + o.value + ' 经验', playerSprite.position.clone().add(new THREE.Vector3(0, 2.4, 0)), 'heal');
    renderRogueHud();
  }
  function openCardChoice() {
    run.choices = rollCards();
    run.rerolled = 0;
    var layer = $('#reveal-layer');
    var cards = run.choices.map(function (c, i) {
      var cls = C.rogue.classes[c.cls], rr = C.rogue.rarity[c.rarity];
      return '<div class="rogue-card rarity-' + c.rarity + '" data-card="' + i + '">' +
        '<div class="rc-top"><span class="rc-id">' + c.id + '</span><span class="rc-rarity" style="color:' + rr.color + '">' + rr.name + '</span></div>' +
        '<div class="rc-name" style="color:' + cls.color + '">' + esc(c.name) + '</div>' +
        '<div class="rc-cls">' + cls.name + ' · ' + ({ passive:'被动属性', attack:'攻击形态', special:'特殊机制' }[c.kind]) + '</div>' +
        '<div class="rc-desc">' + esc(c.desc) + '</div></div>';
    }).join('');
    layer.innerHTML = '<div class="reveal-wrap" style="max-width:760px">' +
      '<div class="reveal-title">升 级 · 三 选 一</div>' +
      '<div class="reveal-sub">第 ' + run.level + ' 级 · 卡牌仅本局有效</div>' +
      '<div class="rogue-cards">' + cards + '</div>' +
      '<div class="row" style="justify-content:center;margin-top:16px">' +
      '<button class="btn" id="rc-reroll">重抽（60碎屑 · 剩余 ' + (C.rogue.rerollMax - run.rerolled) + ' 次 / 持有 ' + run.shards + '）</button></div></div>';
    layer.classList.remove('hidden');
    $$('[data-card]').forEach(function (el) {
      el.onclick = function () {
        var c = run.choices[+el.dataset.card];
        applyCard(c); layer.classList.add('hidden'); layer.innerHTML = '';
        toast('获得卡牌：' + c.name, 'gold'); renderRogueHud();
      };
    });
    $('#rc-reroll').onclick = function () {
      if (run.rerolled >= C.rogue.rerollMax) { toast('本局重抽次数已用尽', 'red'); return; }
      if (run.shards < C.rogue.shop.filter(function (s) { return s.key === 'reroll'; })[0].price) { toast('溺域碎屑不足', 'red'); return; }
      run.shards -= 60; run.rerolled++;
      openCardChoice();
    };
  }

  function attack(point) {
    if (attackCd > 0) return;
    attackCd = .42;
    var dir = new THREE.Vector3(point.x - playerSprite.position.x, 0, point.z - playerSprite.position.z);
    if (dir.lengthSq() < .01) dir.copy(facing); else dir.normalize();
    facing.copy(dir);
    if (window.Char3D) Char3D.playAttack(playerSprite);
    spawnSlash(dir, 'basic');
    skinBurst(playerSprite.position, .8);
    hitStop = .045; shake = .12;
    var hit = damageEnemies(dir, 1, 2.8, 'basic');
    if (!hit) floatText('·', point.clone().add(new THREE.Vector3(0, .5, 0)));
  }

  var jumpT = 0, JUMP_TIME = .52;
  var vy = 0, grounded = true, airJumps = 1, GRAVITY = 26, JUMP_V = 10.6, FEET_OFF = 1.5;
  function doJump() {
    if (dodgeT > 0 || !playerSprite) return;
    if (grounded) { vy = JUMP_V; grounded = false; airJumps = 1; }      // 地面起跳
    else if (airJumps > 0) { vy = JUMP_V * .95; airJumps--; }            // 空中二段跳
    else return;
    jumpT = JUMP_TIME;
  }
  function dodge() {
    if (dodgeCd > 0) return;
    dodgeCd = .85; dodgeT = DODGE_TIME; dodgeLeft = DODGE_DIST; slowmo = .06;
    // 按住方向键：朝该方向（相机基准）短距离闪避；没按方向键：朝镜头正前方，也就是屏幕上方
    var iv = inputVector();
    if (iv) dodgeVec.set(iv.x, 0, iv.z).normalize();
    else {
      var b = camMoveBasis();
      dodgeVec.set(b.fx, 0, b.fz).normalize();
    }
    facing.copy(dodgeVec);
    for (var i = 0; i < 3; i++) {
      var _aiM = (window.Char3D && window.Char3D.enabled)
        ? new THREE.SpriteMaterial({ color: 0x9b6bff, transparent: true, opacity: .4 - i * .1, depthWrite: false })
        : new THREE.SpriteMaterial({ map: playerSprite.material.map, transparent: true, opacity: .4 - i * .1, depthWrite: false });
      var m = new THREE.Sprite(_aiM);
      m.scale.copy(playerSprite.scale);
      m.position.copy(playerSprite.position).add(new THREE.Vector3(-dodgeVec.x * i * .55, 0, -dodgeVec.z * i * .55));
      world.add(m); afterImages.push({ sprite: m, life: .32 - i * .05, max: .32 });
    }
    floatText('闪避', playerSprite.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 'heal');
  }

  function switchChar() {
    if (S.team.length < 2) return;
    S.active = (S.active + 1) % S.team.length;
    save(true); refreshPlayerSprite(); refreshCompanions(); renderTeamHud(); renderPanel();
    var c = byId(S.team[S.active]);
    toast('切换至 ' + (c ? c.name : '?') + ' · 共鸣窗口 +25%', 'gold');
  }

  function onKeyDown(e) {
    if (e.key === 'Alt') {
      altHeld = true;
      if (camDrag) document.body.classList.remove('camera-lock');
      return;
    }
    if (isTypingTarget(e)) return;
    if (e.code === 'Escape' && radial.open) { closeRadial(false); e.preventDefault(); return; }
    if (titleOpen) { e.preventDefault(); return; }
    if (e.code === 'KeyV') { toggleChar3D(); e.preventDefault(); return; }
    if (e.code === 'KeyM') {
      if (S.uiHidden) { S.uiHidden = false; applyUiHidden(); save(true); }
      var mb = document.querySelector('.nav-btn[data-tab="map"]');
      if (mb) { mb.click(); toast('区块地图', 'gold'); }
      e.preventDefault(); return;
    }
    if (e.code === 'KeyP') { toggleRaft(); e.preventDefault(); return; }
    keyState[e.code] = true;
    var act = actionOfCode(e.code);
    if (!act) return;
    // 移动键由 animate 轮询，不在这里触发
    if (act === 'forward' || act === 'back' || act === 'left' || act === 'right') return;
    if (act === 'radial') {
      e.preventDefault();
      if (e.repeat) return;
      if (radial.open) closeRadial(false); else openRadial('key');
      return;
    }
    e.preventDefault();
    if (e.repeat) return;
    if (act === 'dodge' || act === 'dodgeAlt') dodge();
    else if (act === 'interact') interactNearest();
    else if (act === 'burst') castSkill(true);
    else if (act === 'switchChar') switchChar();
    else if (act === 'build') toggleBuild(!buildMode);
    else if (act === 'rotate') rotateBuild();
    else if (act === 'jump') doJump();
    else if (act === 'ui') { S.uiHidden = !S.uiHidden; applyUiHidden(); save(true); }
  }

  // ============================================================
  // 触屏控制（手机适配）：泽诺尼亚3 风格圆形按键 + 虚拟摇杆
  // 仅在触摸设备（或 ?touch=1 / 设置开启）显示；与键盘并行，不改变原有玩法
  // ============================================================
  function touchUiEnabled() {
    var s = S.touchUi;            // true / false / undefined(auto)
    if (s === true) return true;
    if (s === false) return false;
    if (location.search.indexOf('touch=1') >= 0) return true;
    return ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;
  }
  function touchZoom(factor) {
    var next = clamp(VIEW * factor, VIEW_MIN, VIEW_MAX);
    if (Math.abs(next - VIEW) < .01) return;
    VIEW = next; onResize();
  }
  function touchOpenMap() {
    if (S.uiHidden) { S.uiHidden = false; applyUiHidden(); save(true); }
    var mb = document.querySelector('.nav-btn[data-tab="map"]');
    if (mb) { mb.click(); toast('区块地图', 'gold'); }
  }
  // ---------- 环形菜单（手机端「⋯」/ 电脑端 Tab） ----------
  // 每套菜单由若干槽位组成：入口(act) + 名称 + 颜色 + 角度
  // 探索 / 建造两套，存 S.radial.world.slots / S.radial.build.slots
  var RADIAL_LIBRARY = {
    raft: { name: '浮筏', icon: '⌂' },
    switch: { name: '切人', icon: '⇄' },
    build: { name: '建造', icon: '⚒' },
    unbuild: { name: '退出建造', icon: '⏏' },
    rotate: { name: '旋转', icon: '↻' },
    blockprev: { name: '上一块', icon: '◀' },
    blocknext: { name: '下一块', icon: '▶' },
    zoomin: { name: '放大', icon: '＋' },
    zoomout: { name: '缩小', icon: '－' },
    toggle3d: { name: '2D/3D', icon: '▣' },
    map: { name: '地图', icon: '◇' },
    hideui: { name: '界面', icon: '◧' },
    attack: { name: '普攻', icon: '⚔' },
    skill: { name: '小技', icon: '✦' },
    burst: { name: '大招', icon: '✺' },
    interact: { name: '交互', icon: '✋' },
    dodge: { name: '闪避', icon: '»' },
    jump: { name: '跳跃', icon: '↑' }
  };
  var RADIAL_DEF_COLOR = {
    raft: '#5b8dd6', switch: '#57a86b', build: '#c08b3e', unbuild: '#c05a3e',
    rotate: '#9a6fc4', blockprev: '#4f97a8', blocknext: '#4f97a8',
    zoomin: '#5f9e6a', zoomout: '#5f9e6a', toggle3d: '#b39b52',
    map: '#7e6cc4', hideui: '#6c7a8f', attack: '#c08050', skill: '#4f8fb0',
    burst: '#9a6fc4', interact: '#5f9e6a', dodge: '#7f8fa8', jump: '#6c7a8f'
  };
  var RADIAL_DEFAULTS = {
    world: ['raft', 'switch', 'build', 'map', 'toggle3d', 'zoomin', 'zoomout', 'hideui'],
    build: ['unbuild', 'rotate', 'blockprev', 'blocknext', 'zoomin', 'zoomout', 'toggle3d', 'map', 'hideui']
  };
  var radial = {
    open: false, setKey: 'world', el: null, ring: null, hub: null, box: null,
    idx: -1, by: '', sx: 0, sy: 0, armed: false,
    slotEdit: -1, holdIdx: -1, holdTimer: 0, holdSX: 0, holdSY: 0
  };
  function radialSlots(setKey) {
    if (!S.radial) S.radial = {};
    var R = S.radial[setKey];
    if (!R || typeof R !== 'object') { R = {}; S.radial[setKey] = R; }
    if (!R.slots || !R.slots.length) {
      var defs = RADIAL_DEFAULTS[setKey] || [];
      R.slots = defs.map(function (act, i) {
        var old = R[act] || {}; // 旧版按动作保存 {angle,color}
        return {
          act: act,
          name: (typeof old.name === 'string' && old.name) ? old.name : RADIAL_LIBRARY[act].name,
          color: old.color || RADIAL_DEF_COLOR[act] || '#6c7a8f',
          angle: (typeof old.angle === 'number' && isFinite(old.angle)) ? old.angle : (-90 + i * (360 / defs.length))
        };
      });
      Object.keys(R).forEach(function (k) { if (k !== 'slots') delete R[k]; });
    }
    return R.slots;
  }
  function radialLibName(act) { return (RADIAL_LIBRARY[act] || {}).name || act; }
  function radialLibIcon(act) { return (RADIAL_LIBRARY[act] || {}).icon || '·'; }
  function radialRadius() { return clamp(Math.min(window.innerWidth, window.innerHeight) * .30, 92, 168); }
  function ensureRadialDom() {
    if (radial.el) return;
    var el = document.createElement('div');
    el.id = 'radial-menu';
    el.innerHTML = '<div class="radial-ring"></div><button type="button" class="radial-hub"></button>';
    document.body.appendChild(el);
    radial.el = el;
    radial.ring = el.querySelector('.radial-ring');
    radial.hub = el.querySelector('.radial-hub');
    // 点击空白：取消；编辑模式下点中心「完成」也取消
    el.addEventListener('pointerdown', function (e) {
      if (e.target === el || e.target === radial.ring || e.target === radial.hub) {
        e.preventDefault(); closeRadial(false);
      }
    });
  }
  function buildRadialItems() {
    var R = radialRadius(), ring = radial.ring, slots = radialSlots(radial.setKey);
    ring.innerHTML = '';
    slots.forEach(function (sl, i) {
      var wrap = document.createElement('div');
      wrap.className = 'ritem-wrap';
      wrap.dataset.idx = i;
      wrap.style.transform = 'rotate(' + sl.angle + 'deg) translate(' + R + 'px) rotate(' + (-sl.angle) + 'deg)';
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ritem';
      b.style.setProperty('--c', sl.color);
      b.innerHTML = '<span class="ricon">' + radialLibIcon(sl.act) + '</span><span class="rname">' + sl.name + '</span>';
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (radial.slotEdit >= 0) return;
        radial.idx = i; radial.armed = true; radialMark();
        radial.holdIdx = i; radial.holdSX = e.clientX; radial.holdSY = e.clientY;
        if (radial.holdTimer) clearTimeout(radial.holdTimer);
        // 长按该项：立即弹出名称 / 入口编辑（位置不变）
        radial.holdTimer = setTimeout(function () {
          radial.holdTimer = 0;
          if (radial.open && radial.holdIdx === i) radialOpenSlotEdit(i);
        }, 420);
        try { b.setPointerCapture(e.pointerId); } catch (err) { }
      });
      b.addEventListener('pointerup', function (e) {
        e.stopPropagation();
        if (radial.holdTimer) { clearTimeout(radial.holdTimer); radial.holdTimer = 0; }
        radial.holdIdx = -1;
        if (radial.slotEdit >= 0) return;
        if (radial.by !== 'touch') closeRadial(true); // 鼠标点击执行（触摸端由 window 松手统一执行）
      });
      b.addEventListener('pointercancel', function () {
        if (radial.holdTimer) { clearTimeout(radial.holdTimer); radial.holdTimer = 0; }
        radial.holdIdx = -1;
      });
      wrap.appendChild(b);
      ring.appendChild(wrap);
    });
    radial.hub.style.left = (window.innerWidth / 2) + 'px';
    radial.hub.style.top = (window.innerHeight / 2) + 'px';
  }
  function radialMark() {
    if (!radial.ring) return;
    for (var i = 0; i < radial.ring.children.length; i++) {
      var k = radial.ring.children[i];
      k.classList.toggle('sel', +k.dataset.idx === radial.idx);
    }
  }
  function radialPick(x, y) {
    if (!radial.open || radial.slotEdit >= 0) return;
    var dx = x - window.innerWidth / 2, dy = y - window.innerHeight / 2;
    if (Math.hypot(dx, dy) < 42) { if (radial.idx !== -1) { radial.idx = -1; radialMark(); } return; }
    var a = Math.atan2(dy, dx) * 180 / Math.PI, best = -1, bestD = 1e9;
    var slots = radialSlots(radial.setKey);
    for (var i = 0; i < slots.length; i++) {
      var d = Math.abs(((slots[i].angle - a) % 360 + 540) % 360 - 180);
      if (d < bestD) { bestD = d; best = i; }
    }
    var nidx = bestD < 26 ? best : -1;
    if (nidx !== radial.idx) { radial.idx = nidx; radialMark(); }
  }
  // 长按 3 秒：编辑该项「名称 / 入口」，位置保持不变
  function radialOpenSlotEdit(i) {
    var slots = radialSlots(radial.setKey), sl = slots[i];
    if (!sl) return;
    radial.slotEdit = i;
    radial.idx = -1; radialMark();
    if (!radial.box) {
      var box = document.createElement('div');
      box.className = 'radial-editbox';
      radial.el.appendChild(box);
      radial.box = box;
    }
    radial.box.innerHTML =
      '<div class="reb-head"><span>编辑入口</span><button type="button" class="reb-done">完成</button></div>' +
      '<div class="reb-row"><label>名称</label><input class="reb-name" maxlength="6" value="' + String(sl.name || '').replace(/"/g, '&quot;') + '"></div>' +
      '<div class="reb-chips">' + Object.keys(RADIAL_LIBRARY).map(function (act) {
        return '<button type="button" class="reb-chip' + (act === sl.act ? ' on' : '') + '" data-act="' + act + '">' +
          '<span>' + radialLibIcon(act) + '</span>' + radialLibName(act) + '</button>';
      }).join('') + '</div>';
    radial.box.classList.add('on');
    if (radial.hub) radial.hub.classList.add('hidden');
    var wrap = radial.ring.children[i];
    if (wrap) wrap.classList.add('editing');
    var input = radial.box.querySelector('.reb-name');
    input.addEventListener('input', function () {
      sl.name = input.value.slice(0, 6);
      var nm = wrap && wrap.querySelector('.rname');
      if (nm) nm.textContent = sl.name || radialLibName(sl.act);
      save(true);
    });
    radial.box.querySelectorAll('.reb-chip').forEach(function (chip) {
      chip.onclick = function () {
        var act = chip.dataset.act;
        var wasDefault = !sl.name || sl.name === radialLibName(sl.act);
        sl.act = act;
        if (wasDefault) sl.name = radialLibName(act);
        input.value = sl.name;
        radial.box.querySelectorAll('.reb-chip').forEach(function (c2) { c2.classList.toggle('on', c2 === chip); });
        if (wrap) {
          var ic = wrap.querySelector('.ricon'), nm2 = wrap.querySelector('.rname');
          if (ic) ic.textContent = radialLibIcon(act);
          if (nm2) nm2.textContent = sl.name;
        }
        save(true);
      };
    });
    radial.box.querySelector('.reb-done').onclick = function () { radialCloseSlotEdit(); };
  }
  function radialCloseSlotEdit() {
    if (radial.slotEdit < 0) return;
    var i = radial.slotEdit;
    radial.slotEdit = -1;
    if (radial.box) { radial.box.classList.remove('on'); radial.box.innerHTML = ''; }
    if (radial.hub) radial.hub.classList.remove('hidden');
    var wrap = radial.ring && radial.ring.children[i];
    if (wrap) wrap.classList.remove('editing');
    save(true);
  }
  function openRadial(by, x, y) {
    if (radial.open || titleOpen) return;
    ensureRadialDom();
    radial.setKey = buildMode ? 'build' : 'world';
    radial.slotEdit = -1;
    if (radial.box) { radial.box.classList.remove('on'); radial.box.innerHTML = ''; }
    if (radial.hub) radial.hub.classList.remove('hidden');
    buildRadialItems();
    radial.open = true; radial.by = by || ''; radial.idx = -1;
    radial.sx = (typeof x === 'number') ? x : 0; radial.sy = (typeof y === 'number') ? y : 0;
    radial.armed = by !== 'touch'; // 触摸端要先拖动一段距离才算选中，避免误触
    radial.hub.textContent = by === 'key' ? '点击选择 · Esc 关闭' : '拖动选择 · 长按项编辑';
    radial.el.classList.add('on');
    document.body.classList.add('radial-active');
    stopCameraDrag();
    if (by !== 'touch' && typeof x === 'number') radialPick(x, y);
  }
  function closeRadial(activate) {
    if (!radial.open) return;
    var idx = radial.idx;
    radial.open = false; radial.idx = -1;
    if (radial.holdTimer) { clearTimeout(radial.holdTimer); radial.holdTimer = 0; }
    radial.holdIdx = -1;
    radialCloseSlotEdit();
    if (radial.el) radial.el.classList.remove('on');
    document.body.classList.remove('radial-active');
    if (activate && idx >= 0) {
      var sl = radialSlots(radial.setKey)[idx];
      if (sl && TOUCH_ACTIONS[sl.act]) {
        try { TOUCH_ACTIONS[sl.act](); } catch (err) { console.error('radial:' + sl.act, err); }
        toast(sl.name, 'gold');
      }
    }
  }
  // 拖动选中 / 松开执行（触摸端）
  window.addEventListener('pointermove', function (e) {
    if (!radial.open) return;
    if (radial.holdIdx >= 0) {
      // 长按过程中移动手指 → 取消长按，按滑动选择处理
      if (Math.hypot(e.clientX - radial.holdSX, e.clientY - radial.holdSY) > 14) {
        if (radial.holdTimer) { clearTimeout(radial.holdTimer); radial.holdTimer = 0; }
        radial.holdIdx = -1;
      }
    }
    if (radial.slotEdit >= 0) return;
    if (radial.by === 'touch' && !radial.armed && radial.holdIdx < 0) {
      if (Math.hypot(e.clientX - radial.sx, e.clientY - radial.sy) < 18) return;
      radial.armed = true;
    }
    radialPick(e.clientX, e.clientY);
  }, { passive: true });
  window.addEventListener('pointerup', function () {
    if (radial.open && radial.by === 'touch' && radial.slotEdit < 0) closeRadial(radial.armed);
  });
  window.addEventListener('pointercancel', function () {
    if (radial.open && radial.by === 'touch' && radial.slotEdit < 0) closeRadial(false);
  });

  var TOUCH_ACTIONS = {
    attack: function () { if (!playerSprite) return; attack(playerSprite.position.clone().add(facing)); },
    skill: function () { castSkill(false); },
    burst: function () { castSkill(true); },
    interact: function () { interactNearest(); },
    dodge: function () { dodge(); },
    jump: function () { doJump(); },
    raft: function () { toggleRaft(); },
    switch: function () { switchChar(); },
    build: function () { toggleBuild(!buildMode); },
    unbuild: function () { if (buildMode) toggleBuild(false); },
    rotate: function () { rotateBuild(); },
    blockprev: function () { cycleBlockMat(-1); },
    blocknext: function () { cycleBlockMat(1); },
    zoomin: function () { touchZoom(1 / 1.12); },
    zoomout: function () { touchZoom(1.12); },
    toggle3d: function () { toggleChar3D(); },
    map: function () { touchOpenMap(); },
    hideui: function () { S.uiHidden = !S.uiHidden; applyUiHidden(); save(true); }
  };
  function initTouchControls() {
    if (!touchUiEnabled() || $('#touch-layer')) return;
    document.body.classList.add('touch-mode');
    var layer = document.createElement('div');
    layer.id = 'touch-layer';
    layer.innerHTML =
      '<div class="touch-joy" id="touch-joy"><div class="joy-knob"></div></div>' +
      '<div class="touch-cluster">' +
        '<button class="tbtn t-attack" data-act="attack" data-repeat="1" title="普攻"><span class="ticon">⚔</span><span class="tlabel">普攻</span></button>' +
        '<button class="tbtn t-skill" data-act="skill" title="小技"><span class="ticon">✦</span><span class="tlabel">小技</span></button>' +
        '<button class="tbtn t-burst" data-act="burst" title="大招"><span class="ticon">✺</span><span class="tlabel">大招</span></button>' +
        '<button class="tbtn t-interact" data-act="interact" title="交互 / 采集"><span class="ticon">✋</span><span class="tlabel">交互</span></button>' +
        '<button class="tbtn t-dodge" data-act="dodge" title="闪避"><span class="ticon">»</span><span class="tlabel">闪避</span></button>' +
        '<button class="tbtn t-jump" data-act="jump" title="跳跃"><span class="ticon">↑</span><span class="tlabel">跳跃</span></button>' +
      '</div>' +
      '<div class="touch-radial">' +
        '<button class="tbtn t-radial-trigger" id="touch-radial" title="按住展开环形菜单 · 继续长按可编辑">⋯</button>' +
      '</div>';
    document.body.appendChild(layer);

    // 虚拟摇杆：固定中心，输出归一化屏幕方向（上=前进）
    (function bindJoystick(base) {
      var knob = base.querySelector('.joy-knob');
      var pid = null, cx = 0, cy = 0, R = 1;
      function setVec(dx, dy) {
        var r = Math.hypot(dx, dy);
        if (r > R) { dx = dx / r * R; dy = dy / r * R; }
        knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
        touchMove.f = -dy / R; touchMove.r = dx / R;
      }
      function reset() { knob.style.transform = ''; touchMove.f = 0; touchMove.r = 0; pid = null; }
      base.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        R = base.clientWidth / 2;
        var rect = base.getBoundingClientRect();
        cx = rect.left + rect.width / 2; cy = rect.top + rect.height / 2;
        pid = e.pointerId;
        try { base.setPointerCapture(pid); } catch (err) { }
        setVec(e.clientX - cx, e.clientY - cy);
      });
      base.addEventListener('pointermove', function (e) {
        if (e.pointerId !== pid) return;
        setVec(e.clientX - cx, e.clientY - cy);
      });
      function end(e) { if (e.pointerId === pid) reset(); }
      base.addEventListener('pointerup', end);
      base.addEventListener('pointercancel', end);
    })($('#touch-joy'));

    // 动作按钮：按下触发一次；普攻按住连发（attackCd 自行节流）
    $$('#touch-layer .tbtn[data-act]').forEach(function (el) {
      var fn = TOUCH_ACTIONS[el.dataset.act];
      if (!fn) return;
      var repeat = el.dataset.repeat === '1';
      var pressing = false, raf = 0;
      function loop() { if (!pressing) return; fn(); raf = requestAnimationFrame(loop); }
      el.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        try { el.setPointerCapture(e.pointerId); } catch (err) { }
        el.classList.add('on'); pressing = true; fn();
        if (repeat) raf = requestAnimationFrame(loop);
      });
      function release() {
        if (!pressing) return;
        pressing = false; el.classList.remove('on');
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      }
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
    });

    // 右侧「⋯」：按住展开环形菜单，拖动选择、松手执行
    var trig = $('#touch-radial');
    if (trig) {
      trig.addEventListener('pointerdown', function (e) {
        e.preventDefault(); e.stopPropagation();
        trig.classList.add('on');
        openRadial('touch', e.clientX, e.clientY);
      });
      function trigUp() { trig.classList.remove('on'); }
      trig.addEventListener('pointerup', trigUp);
      trig.addEventListener('pointercancel', trigUp);
      trig.addEventListener('pointerleave', trigUp);
    }

    // 标题 / 对话 / 过场打开时整体隐藏触屏层（避免误触与遮挡）
    var obs = new MutationObserver(function () {
      var hide = !$('#title-screen').classList.contains('hidden')
        || !$('#vn-layer').classList.contains('hidden')
        || !$('#cine-layer').classList.contains('hidden');
      layer.classList.toggle('hidden', hide);
    });
    ['#title-screen', '#vn-layer', '#cine-layer'].forEach(function (sel) {
      var el = $(sel); if (el) obs.observe(el, { attributes: true, attributeFilter: ['class'] });
    });
    if (!$('#title-screen').classList.contains('hidden')) layer.classList.add('hidden');
  }
  // 设置页切换触屏显示模式后立即生效（无需刷新页面）
  function applyTouchUiNow() {
    var layer = $('#touch-layer');
    if (touchUiEnabled()) {
      document.body.classList.add('touch-mode');
      if (!layer) initTouchControls();
    } else if (layer) {
      layer.remove();
      document.body.classList.remove('touch-mode');
    }
  }

  function startCameraDrag() {
    camDrag = true;
    if (!altHeld) document.body.classList.add('camera-lock');
  }
  function stopCameraDrag() {
    camDrag = false;
    document.body.classList.remove('camera-lock');
    if (camHoldTimer) { clearTimeout(camHoldTimer); camHoldTimer = null; }
  }
  function onPointerDown(e) {
    if (e.button === 2) {
      e.preventDefault();
      if (buildMode && S.zone === 'farm' && homeGround) {
        ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
        ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(ndc, camera);
        var hitB = pickHomeBlockUnderCursor();
        if (hitB) {   // 右键挖掉鼠标正指着的那个方块（任意高度）
          if (mineHomeBlock(hitB.x, hitB.z, hitB.y)) { updateBlockGhost(); return; }
        }
        var gh = raycaster.intersectObject(homeGround, false);
        if (gh.length) {
          var cell = homeCellAt(gh[0].point);
          if (cell) {
            if (mineHomeBlock(cell.x, cell.z, 0)) { updateBlockGhost(); return; }
            if (storeHomeAt(cell)) updateHomeGhost(gh[0].point);
          }
        }
        return;
      }
      castSkill(false); return;
    }
    if (e.button !== 0) return;
    pointerDown = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, t: Date.now(), acted: false };
    // 左键按下后，只要拖动超过 8px 就进入自由视角旋转（建造模式同样可用；原地点击仍按放置/攻击处理）
  }
  function onPointerMove(e) {
    if (buildMode && S.zone === 'farm' && homeGround && (homeGhost || homeBlockGhost)) {
      ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
      ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      var hhit = raycaster.intersectObject(homeGround, false);
      if (hhit.length) updateHomeGhost(hhit[0].point);
      else {
        if (homeGhost) homeGhost.visible = false;
        if (homeGhostTile) homeGhostTile.visible = false;
      }
      // 方块预览自己会同时检测「方块 + 地面」，即使没打到地面也能贴在高处方块上
      updateBlockGhost();
    }
    if (!pointerDown || altHeld) return;
    if (!camDrag) {
      if (Math.hypot(e.clientX - pointerDown.x, e.clientY - pointerDown.y) <= 8) return;
      startCameraDrag();
    }
    var dx = e.clientX - pointerDown.lastX;
    var dy = e.clientY - pointerDown.lastY;
    pointerDown.lastX = e.clientX; pointerDown.lastY = e.clientY;
    camYaw -= dx * .006;
    // 鼠标往上拖 → 俯仰角变小 → 镜头压低，可以仰视高处的方块/台阶
    camPitch = clamp(camPitch + dy * .004, PITCH_MIN, PITCH_MAX);
  }
  function onPointerUp(e) {
    if (camHoldTimer) { clearTimeout(camHoldTimer); camHoldTimer = null; }
    var wasDrag = camDrag, p = pointerDown;
    stopCameraDrag(); pointerDown = null;
    if (wasDrag || !p) return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8 || Date.now() - p.t > 900) return;
    handleWorldClick(e);
  }
  function handleWorldClick(e) {
    ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
    ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    // 建造模式：只对家园地面拾取，优先级高于战斗/采集
    if (buildMode && S.zone === 'farm' && homeGround) {
      // 方块模式：按鼠标指向的地面/方块面放置（指哪建哪），右键挖掉
      if (selBlockKey) {
        var bt = pickHomeBlockTarget();
        if (bt) { placeHomeBlock(bt.x, bt.z, bt.y); updateBlockGhost(); }
        return;
      }
      var gh = raycaster.intersectObject(homeGround, false);
      if (gh.length) {
        var cell = homeCellAt(gh[0].point);
        // 仓库里选中了物品：优先把它放到这一格
        if (cell && storeSelId != null) {
          var sit = homeItemById(storeSelId);
          if (sit && homePlaceAt(cell.key, sit.key, sit.rot || 0, sit.id)) { storeSelId = null; refreshBuildBar(); }
          updateHomeGhost(gh[0].point);
          return;
        }
        if (cell && placeHome(cell)) updateHomeGhost(gh[0].point);
      }
      return;
    }
    // 优先 NPC（肉鸽入口 / 出口）
    var nhits = raycaster.intersectObjects(npcMeshes, false);
    if (nhits.length) {
      var nsp = nhits[0].object;
      var nd = Math.hypot(nsp.position.x - playerSprite.position.x, nsp.position.z - playerSprite.position.z);
      if (nd < 3.6) { npcAction(nsp.userData.action, nsp.userData.npcName); return; }
      else { toast('走近 ' + nsp.userData.npcName + ' 再交互'); return; }
    }
    // 其次采集点
    var hits = [];
    nodeMeshes.forEach(function (g) { if (g.visible) hits = hits.concat(raycaster.intersectObject(g, true)); });
    if (hits.length) {
      var id = hits[0].object.userData.nodeId;
      if (id) {
        var n = findNode(id);
        var d = Math.hypot(playerSprite.position.x - n.x, playerSprite.position.z - n.z);
        if (d < 3.2) { gatherNode(n); return; }
        else { toast('距离太远，走近一点'); return; }
      }
    }
    var p = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p)) attack(p);
  }

  function animate() {
    requestAnimationFrame(animate);
    debugTick++;
    var dt = Math.min(clock.getDelta(), .05);
    var rawDt = dt;
    simTime += dt;
    // 锚定牌局看门狗：轮到 AI 却没有任何待执行的回合（计时器丢了/被顶掉）时自动续上，避免卡死在出牌点
    if (ddzGame && !ddzGame.over && ddzGame.phase === 'play' && ddzGame.turn !== 0 && !ddzAiTimer && Date.now() - ddzAiAt > 1500) ddzAiTurn();
    if (Math.floor(simTime / 3) !== fishAlertTick) { fishAlertTick = Math.floor(simTime / 3); updateFishAlerts(); }
    // 程序化动画期间独占渲染：主世界暂停，动画结束自动恢复
    if (cine) {
      updateCine(dt);
      if (cine) {
        cineGrade.uniforms.uTime.value = cine.t;
        cineComposer.render();
      }
      return;
    }
    updateFxLayers(dt);
    if (titleOpen) { renderer.render(scene, camera); return; }
    updateRaft(dt);
    // 关键：两个计时器都必须吃未缩放的 dt。原来 hitStop 先把 dt 置 0，
    // 下一行 slowmo -= 0 永远减不完，一次暴击就把整局卡在 0.25 倍速。
    if (hitStop > 0) hitStop = Math.max(0, hitStop - rawDt);
    if (slowmo > 0) slowmo = Math.max(0, slowmo - rawDt);
    if (hitStop > 0) dt = 0;
    else if (slowmo > 0) dt *= .25;
    attackCd = Math.max(0, attackCd - dt); dodgeCd = Math.max(0, dodgeCd - dt);
    skillCd = Math.max(0, skillCd - dt); burstCd = Math.max(0, burstCd - dt);

    // 移动：方向以相机为基准
    var iv = inputVector();
    var moving = !!iv;
    if (moving) {
      // 闪避期间位移只由 dodgeVec 提供，避免方向键移动叠加导致闪避距离翻倍
      var speed = dodgeT > 0 ? 0 : 6.2;
      var bd0 = worldBound();
      playerSprite.position.x = clamp(playerSprite.position.x + iv.x * speed * dt, -bd0.hx, bd0.hx);
      playerSprite.position.z = clamp(playerSprite.position.z + iv.z * speed * dt, bd0.zMin, bd0.zMax);
      facing.set(iv.x, 0, iv.z);
    }
    if (dodgeT > 0) {
      // 按剩余距离推进，撞墙就扣实际走过的距离；用 rawDt 计时，慢动作不影响闪避长度
      dodgeT = Math.max(0, dodgeT - rawDt);
      var bd1 = worldBound();
      var step = Math.min(dodgeLeft, DODGE_DIST * rawDt / DODGE_TIME);
      var px = playerSprite.position.x, pz = playerSprite.position.z;
      playerSprite.position.x = clamp(px + dodgeVec.x * step, -bd1.hx, bd1.hx);
      playerSprite.position.z = clamp(pz + dodgeVec.z * step, bd1.zMin, bd1.zMax);
      dodgeLeft = Math.max(0, dodgeLeft - Math.hypot(playerSprite.position.x - px, playerSprite.position.z - pz));
    }
    // 竖直物理（Minecraft 式）：脚底高度 + 重力 + 可站立面（地面/方块顶面）
    var layerY = 0; // 放置高度已改为跟随鼠标指向，玩家始终踩在真实地面/方块顶上
    var feet = playerSprite.position.y - FEET_OFF;
    // 若脚卡在方块内部（刚放置方块 / 换层后）且没在往墙里挤 → 抬到方块顶面（可连续顶着叠层）
    if (S.zone === 'farm' && !moving) {
      for (var pass = 0; pass < 8; pass++) {
        var lifted = false;
        for (var ui = 0; ui < S.home.blocks.length; ui++) {
          var ub = S.home.blocks[ui];
          if (String(ub.floor).split('#')[0] !== homeFloor()) continue;
          var up = homeCenter(ub.x, ub.z);
          if (Math.abs(playerSprite.position.x - up.x) >= C.home.cell * .5 || Math.abs(playerSprite.position.z - up.z) >= C.home.cell * .5) continue;
          var uTop = (ub.y + 1) * C.home.cell, uBot = ub.y * C.home.cell;
          if (feet >= uBot - .06 && feet < uTop - .02) { feet = uTop; lifted = true; }
        }
        if (!lifted) break;
      }
      if (feet > playerSprite.position.y - FEET_OFF) vy = 0;
    }
    var support = Math.max(layerY, homeSupportTop(playerSprite.position.x, playerSprite.position.z, feet));
    vy -= GRAVITY * rawDt;
    feet += vy * rawDt;
    if (feet <= support) { feet = support; vy = 0; grounded = true; airJumps = 1; }
    else if (feet > support + .02) grounded = false;
    if (jumpT > 0) jumpT = Math.max(0, jumpT - rawDt);
    // 只有真正走动时才上下起伏；站立完全静止（3D 模型会跟随这个高度，站立浮动会很明显）
    var bob = (grounded && moving) ? Math.abs(Math.sin(simTime * 11)) * .09 : 0;
    playerSprite.position.y = raft.flying ? (raft.y + FEET_OFF) : (feet + FEET_OFF + bob);
    if (!raft.flying) resolveCollisions(playerSprite.position, .55);
    else resolveCollisions(playerSprite.position, .55, true);
    // 撞到方块侧面被推回后，脚下支撑面可能变了，重新贴一次地面
    var newSupport = Math.max(layerY, homeSupportTop(playerSprite.position.x, playerSprite.position.z, feet));
    if (feet < newSupport && !raft.flying) { feet = newSupport; vy = 0; grounded = true; airJumps = 1; support = newSupport; playerSprite.position.y = feet + FEET_OFF + bob; }
    else support = newSupport;
    playerPos.copy(playerSprite.position);
    playerShadow.position.set(playerSprite.position.x, .03 + support, playerSprite.position.z);
    if (playerRing) {
      playerRing.position.set(playerSprite.position.x, .04 + support, playerSprite.position.z);
      playerRing.material.opacity = .55 + Math.sin(performance.now() * .004) * .2;
    }

    // 队友：跟随主控，靠近敌人时自主辅助（治疗回血，其他普攻）
    companions.forEach(function (cp) {
      var side = cp.slot % 2 === 0 ? -1 : 1, row = Math.floor(cp.slot / 2);
      var tx = playerSprite.position.x + side * (1.7 + row * 1.1), tz = playerSprite.position.z + 2.2 + row * 1.2;
      cp.pathT -= dt;
      if (cp.pathT <= 0 || !cp.path.length || Math.abs(tx - (cp.goalX || 0)) > 1.2 || Math.abs(tz - (cp.goalZ || 0)) > 1.2) {
        cp.path = findPath(cp.sprite.position, { x: tx, z: tz }, .5);
        cp.pathT = .65; cp.goalX = tx; cp.goalZ = tz;
      }
      while (cp.path.length && Math.hypot(cp.path[0].x - cp.sprite.position.x, cp.path[0].z - cp.sprite.position.z) < .6) cp.path.shift();
      var wp = cp.path.length ? cp.path[0] : { x: tx, z: tz };
      var dx = wp.x - cp.sprite.position.x, dz = wp.z - cp.sprite.position.z, d = Math.hypot(dx, dz);
      if (d > .15) {
        var sp = Math.min(d, 6.1 * dt);
        cp.sprite.position.x += dx / d * sp; cp.sprite.position.z += dz / d * sp;
      }
      resolveCollisions(cp.sprite.position, .45);
      cp.sprite.position.y = 1.4 + Math.sin(performance.now() * .003 + cp.slot) * .05;
      cp.ring.position.set(cp.sprite.position.x, .035, cp.sprite.position.z);
      cp.cd -= dt;
      if (cp.cd <= 0) {
        var target = enemies.filter(function (e) {
          return !e.dead && Math.hypot(e.sprite.position.x - cp.sprite.position.x, e.sprite.position.z - cp.sprite.position.z) < 5.2;
        })[0];
        if (target) {
          cp.cd = 1.1;
          if (window.Char3D) Char3D.playAttack(cp.sprite);
          if (cp.heal) {
            if (S.hp < S.maxHp) {
              var h = Math.min(5, S.maxHp - S.hp); S.hp += h;
              floatText('+' + h, playerSprite.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 'heal');
            }
          } else {
            var dmg = 5 + Math.round(Math.random() * 4);
            target.hp -= dmg; target.flash = .1;
            floatText(String(dmg), target.sprite.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 'small');
            if (target.hp <= 0) killEnemy(target);
          }
        }
      }
    });

    // 敌人：领地型 AI。大世界只在玩家靠近时进入警戒并攻击，不会主动追出领地
    var z = getZone(mode === 'rogue' ? 'rogue' : mode === 'dungeon' ? 'dungeon' : S.zone);
    S.san = clamp(S.san + z.pollution * dt * .8 * (1 - Math.min(.85, buffValue('anti'))), 0, 100);
    // 记忆囚笼：推进深度、贴边记忆文字、走到底结算
    if (mode === 'world' && S.zone === 'cage') updateCage(dt);
    // 家园特效：瀑布流水
    if (mode === 'world' && homeFxList.length) updateHomeFx(dt);
    // 污染 1 / 3 的区块：进入后每秒持续流失锚体
    var pollDrain = (mode === 'world' && (z.pollution === 1 || z.pollution === 3)) ? z.pollution * .9 : 0;
    if (pollDrain > 0) {
      if (!raft.flying) S.hp -= pollDrain * dt;
      if (S.hp <= 0) {
        S.hp = teamMaxHp(); S.san = 0;
        if (playerSprite) { playerSprite.position.set(0, 1.5, 2); vy = 0; grounded = true; jumpT = 0; }
        toast('污染侵蚀过深 · 锚点重构，已返回据点', 'red');
      }
    }
    if (debugTick % 15 === 0) {
      var zw = $('#zone-warn');
      if (zw) {
        if (pollDrain > 0) {
          zw.classList.remove('hidden');
          zw.innerHTML = '<b>污染 ' + z.pollution + '</b><span>' + z.name + ' · 每秒 -' + pollDrain.toFixed(1) + ' 锚体</span>';
        } else zw.classList.add('hidden');
      }
    }
    var rg = buffValue('regen');
    if (rg > 0) S.hp = Math.min(teamMaxHp(), S.hp + rg * dt);
    if (debugTick % 30 === 0) { renderTeamHud(); renderBuffs(); }
    if (debugTick % 60 === 0 && S.zone === 'farm' && mode === 'world') refreshFarmVisuals();
    if (S.san >= 100) { S.san = 0; toast('污染崩溃：锚体结构不稳', 'red'); S.hp = Math.max(10, S.hp - 15); }
    // 大世界领地型；深潜小怪全图索敌、主动贴脸（一层 100 只）
    var AGGRO = mode === 'world' ? 3.6 : mode === 'rogue' ? 999 : 5.6;
    var LEASH = mode === 'world' ? 6.2 : mode === 'rogue' ? 999 : 16;
    // 100 只怪如果同时命中就是每 1.6 秒 400 点伤害，必秒。数量不变，
    // 但同一时刻最多 8 只能进入攻击动作，其余围在身边等待空位（近战令牌）。
    var meleeTokens = mode === 'rogue' ? 8 : 99, attackers = 0, hpDead = false;
    enemies.forEach(function (e) {
      if (hpDead || e.dead) return;
      var dx = playerSprite.position.x - e.sprite.position.x, dz = playerSprite.position.z - e.sprite.position.z;
      var d = Math.hypot(dx, dz);
      var homeD = Math.hypot(e.sprite.position.x - e.home.x, e.sprite.position.z - e.home.z);

      if (d < AGGRO || (e.aggro && homeD < LEASH)) {
        e.aggro = true;
        if (d > 1.55 && homeD < LEASH) {
          e.sprite.position.x += dx / d * e.speed * dt;
          e.sprite.position.z += dz / d * e.speed * dt;
        } else if (d <= 1.55) {
          if (attackers >= meleeTokens) return;
          attackers++;
          e.cd -= dt;
          if (e.cd <= 0) {
            // 抖动冷却，避免 100 只怪长期同步到同一帧轮流命中
            e.cd = (e.atkCd || 1.7) * (.85 + Math.random() * .35);
            if (dodgeT <= 0 && !raft.flying) {
              var dmg = e.dmg || (5 + z.pollution);
              if (mode === 'rogue' && run) {
                dmg = Math.max(1, Math.round(dmg * (1 - Math.min(.7, rogueStat('dr')))));
                if (run.shield > 0) { var abs = Math.min(run.shield, dmg); run.shield -= abs; dmg -= abs; }
              }
              S.hp -= dmg;
              floatText('-' + dmg, e.sprite.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 'crit');
              renderTeamHud();
              if (S.hp <= 0) {
                if (mode === 'rogue' && run) {
                  rogueEnd(false);
                  hpDead = true; // 结算后立刻停止本帧剩余 99 只的扣血与飘字
                } else {
                  S.hp = teamMaxHp(); S.san = 0;
                  playerSprite.position.set(0, 1.5, 2);
                  vy = 0; grounded = true; jumpT = 0;
                  toast('锚点重构 · 已返回据点', 'red');
                }
              }
            }
          }
        }
      } else {
        e.aggro = false;
        // 领地内缓慢游荡；脱离太远则返回出生点
        e.wanderT -= dt;
        if (e.wanderT <= 0) {
          e.wanderT = rand(2, 5);
          e.wander.set(e.home.x + rand(-2.2, 2.2), 1.13, e.home.z + rand(-2.2, 2.2));
        }
        var tx = homeD > LEASH ? e.home.x : e.wander.x;
        var tz = homeD > LEASH ? e.home.z : e.wander.z;
        var wd = Math.hypot(tx - e.sprite.position.x, tz - e.sprite.position.z);
        if (wd > .12) {
          e.sprite.position.x += (tx - e.sprite.position.x) / wd * e.speed * .35 * dt;
          e.sprite.position.z += (tz - e.sprite.position.z) / wd * e.speed * .35 * dt;
        }
      }
      e.sprite.position.y = 1.13 + Math.sin(performance.now() * .002 + e.sprite.position.x) * .06;
      if (e.flash > 0) { e.flash -= dt; e.sprite.material.color.setHex(0xe5677a); }
      else e.sprite.material.color.setHex(e.aggro ? 0xffc2c2 : 0xffffff);
    });

    // 深潜：经验珠吸收 + 卡牌持续回血
    if (mode === 'rogue' && run && !run.ended) {
      rogueOrbs.forEach(function (o) {
        o.mesh.position.y = .6 + Math.sin(performance.now() * .004 + o.phase) * .16;
        o.mesh.rotation.y += dt * 2;
        var d = Math.hypot(playerSprite.position.x - o.mesh.position.x, playerSprite.position.z - o.mesh.position.z);
        if (d < 1.3) { o.gone = true; absorbOrb(o); }
      });
      rogueOrbs = rogueOrbs.filter(function (o) {
        if (!o.gone) return true;
        world.remove(o.mesh);
        if (o.mesh.geometry) o.mesh.geometry.dispose();
        if (o.mesh.material) o.mesh.material.dispose();
        return false;
      });
      var rg = rogueStat('regen');
      if (rg > 0) S.hp = Math.min(teamMaxHp(), S.hp + teamMaxHp() * rg * dt);
      var ls = rogueStat('ls');
      if (ls < 0) S.hp = Math.max(1, S.hp - teamMaxHp() * Math.abs(ls) * dt);
      if (debugTick % 10 === 0) renderRogueHud();
    }

    // 深潜协战：残响体召唤物跟随主控并自动攻击
    if (mode === 'rogue' && rogueAlly && playerSprite) {
      var al = rogueAlly;
      var atx = playerSprite.position.x - 1.7, atz = playerSprite.position.z + 1.3;
      var adx = atx - al.g.position.x, adz = atz - al.g.position.z, ad = Math.hypot(adx, adz);
      if (ad > .25) {
        var asp = Math.min(ad, 6.6 * dt);
        al.g.position.x += adx / ad * asp; al.g.position.z += adz / ad * asp;
      }
      al.core.position.y = 1.0 + Math.sin(performance.now() * .005) * .12;
      al.core.rotation.y += dt * 1.8;
      al.cd -= dt;
      if (al.cd <= 0) {
        var atkTarget = enemies.filter(function (e) {
          return !e.dead && Math.hypot(e.sprite.position.x - al.g.position.x, e.sprite.position.z - al.g.position.z) < 6;
        })[0];
        if (atkTarget) {
          al.cd = 1.5;
          var admg = Math.round((8 + Math.random() * 5) * (1 + al.dmg));
          atkTarget.hp -= admg; atkTarget.flash = .1;
          floatText(String(admg), atkTarget.sprite.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 'small');
          vfxThread(al.g.position.clone().setY(1.0), atkTarget.sprite.position.clone().setY(1.1), al.sp.color, .3);
          if (atkTarget.hp <= 0) killEnemy(atkTarget);
        }
      }
    }

    // 肉鸽波次推进 / 通关
    if (mode === 'rogue' && !rogueCleared && !rogueWavePending) {
      var alive = enemies.filter(function (e) { return !e.dead; }).length;
      if (alive === 0) {
        rogueWavePending = true;
        if (rogueWave < C.rogue.waves.length) {
          setTimeout(function () { if (mode === 'rogue') spawnWave(rogueWave + 1); }, 1200);
        } else {
          setTimeout(function () { if (mode === 'rogue') completeRogue(); }, 800);
        }
      }
    }

    // 材料副本：清空即结算
    if (mode === 'dungeon' && !dungeonDone && !dungeonPending) {
      var dAlive = enemies.filter(function (e) { return !e.dead; }).length;
      if (dAlive === 0) {
        dungeonPending = true;
        setTimeout(function () { if (mode === 'dungeon') completeDungeon(); }, 700);
      }
    }

    // 锚定力回复：每 60 秒 1 点
    S.staminaAcc = (S.staminaAcc || 0) + dt;
    if (S.staminaAcc >= 60) {
      S.staminaAcc -= 60;
      if (S.res.stamina < 200) { S.res.stamina++; S.staminaTs = Date.now(); renderRes(); }
    }

    // 采集点浮动与刷新显示
    nodeMeshes.forEach(function (g) {
      var n = g.userData.node;
      if (!g.visible && nodeReady(n)) g.visible = true;
      if (n.kind) { g.userData.ring.material.opacity = .38 + Math.sin(performance.now() * .002 + g.userData.phase) * .14; return; }
      g.userData.mesh.position.y = (n.type === 'chest' ? .3 : .55) + Math.sin(performance.now() * .002 + g.userData.phase) * .12;
      g.userData.mesh.rotation.y += dt * .5;
    });

    updateInteractHint();
    updateLabels();

    // 特效
    effects.forEach(function (f) { f.life -= dt; if (f.tick) f.tick(f, dt); else f.mesh.material.opacity = Math.max(0, f.life / f.max) * .85; });
    effects = effects.filter(function (f) { if (f.life <= 0) { world.remove(f.mesh); f.mesh.geometry.dispose(); f.mesh.material.dispose(); return false; } return true; });
    afterImages.forEach(function (f) { f.life -= dt; f.sprite.material.opacity = Math.max(0, f.life / f.max) * .4; });
    afterImages = afterImages.filter(function (f) { if (f.life <= 0) { world.remove(f.sprite); f.sprite.material.dispose(); return false; } return true; });

    // 相机跟随：XZ 跟角色，Y 跟角色所在的站立面（站在多高的台阶/方块上，镜头就抬到那一层）
    shake = Math.max(0, shake - dt);
    var R = 36.8;
    var groundY = isFinite(support) ? support : 0;
    var pFeet = playerSprite.position.y - FEET_OFF;
    // 浮筏升空/降落时支撑面仍是地面，镜头必须改跟角色真实高度，否则会留在地面、落地时猛跳
    var focusBase = (raft.mesh && pFeet > groundY + 0.4) ? pFeet : groundY;
    var focusY = focusBase + 1.1;
    camFocusY += (focusY - camFocusY) * Math.min(1, dt * 7);
    var camOffset = new THREE.Vector3(
      Math.sin(camYaw) * Math.cos(camPitch) * R,
      Math.sin(camPitch) * R,
      Math.cos(camYaw) * Math.cos(camPitch) * R
    );
    var target = new THREE.Vector3(playerSprite.position.x, camFocusY, playerSprite.position.z).add(camOffset);
    camera.position.lerp(target, camDrag ? .22 : .12);
    if (shake > 0) { camera.position.x += rand(-shake, shake); camera.position.y += rand(-shake, shake); }
    camera.lookAt(playerSprite.position.x, camFocusY, playerSprite.position.z);
    if (window.SceneArt && SceneArt.tick) SceneArt.tick(playerSprite.position.x, playerSprite.position.z);
    if (window.Char3D) Char3D.update(dt);

    renderer.render(scene, camera);
  }

  // ============================================================
  // 程序化动画：开屏 / 抽卡（独立场景，复用主渲染器）
  // ============================================================
  var cine = null;
  var INTRO_SEEN = 'echo_anchor_intro_seen_v1';
  var cineLayer = null, cineCaptionEl = null, cineSkipBtn = null, cineFlash = null;

  // ---- 后处理管线：Bloom 辉光 + 电影调色（暗角 / 色差 / 颗粒 / 色调映射）----
  var cineComposer = null, cineBloom = null, cineGrade = null, cineRenderPass = null;
  var CineGradeShader = {
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uChroma: { value: 0 },
      uVignette: { value: 0 },
      uGrain: { value: 0 },
      uTint: { value: new THREE.Color(0xffffff) },
      uTintMix: { value: 0 }
    },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: [
      'uniform sampler2D tDiffuse; uniform float uTime, uChroma, uVignette, uGrain, uTintMix;',
      'uniform vec3 uTint; varying vec2 vUv;',
      'float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}',
      'void main(){',
      ' vec2 uv=vUv; vec2 d=uv-0.5;',
      // 色差：边缘越强，RGB 采样偏移越大
      ' float ca=uChroma*dot(d,d)*0.06;',
      ' vec3 col;',
      ' col.r=texture2D(tDiffuse,uv+d*ca).r;',
      ' col.g=texture2D(tDiffuse,uv).g;',
      ' col.b=texture2D(tDiffuse,uv-d*ca).b;',
      // 色调映射（轻量 filmic），保留高光不过曝
      ' col=col/(col+vec3(0.72))*1.24;',
      // 色调染色
      ' col=mix(col,col*uTint,uTintMix);',
      // 暗角
      ' float vig=1.0-uVignette*dot(d,d)*1.35;',
      ' col*=clamp(vig,0.0,1.0);',
      // 胶片颗粒
      ' float g=(hash(uv*vec2(1024.0,768.0)+uTime*37.0)-0.5)*uGrain;',
      ' col+=vec3(g);',
      ' gl_FragColor=vec4(max(col,0.0),1.0);',
      '}'
    ].join('\n')
  };
  function cineEnsureComposer() {
    if (cineComposer) return;
    var w = window.innerWidth, h = window.innerHeight;
    cineComposer = new THREE.EffectComposer(renderer);
    cineComposer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    cineComposer.setSize(w, h);
    cineRenderPass = new THREE.RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
    cineBloom = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), 0.9, 0.5, 0.22);
    cineGrade = new THREE.ShaderPass(CineGradeShader);
    cineGrade.uniforms.uTint.value.setHex(0xffffff);
    cineComposer.addPass(cineRenderPass);
    cineComposer.addPass(cineBloom);
    cineComposer.addPass(cineGrade);
  }
  function cineSeg(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }

  function cineTextCanvas(text, color, w, h) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var tex = new THREE.CanvasTexture(cv);
    tex.userData = { cv: cv, g: cv.getContext('2d'), text: text, color: color || '#e4ded2', shown: -1 };
    return tex;
  }
  function cineDrawText(tex, shown) {
    var d = tex.userData;
    if (d.shown === shown) return;
    d.shown = shown;
    var g = d.g, cv = d.cv;
    g.clearRect(0, 0, cv.width, cv.height);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 132px "Songti SC", "Noto Serif SC", serif';
    g.shadowColor = d.color; g.shadowBlur = 30;
    g.fillStyle = d.color;
    g.fillText(d.text.slice(0, shown), cv.width / 2, cv.height / 2);
    tex.needsUpdate = true;
  }
  function cineShards(count, color, size) {
    var pos = new Float32Array(count * 3), sizes = new Float32Array(count), seeds = [];
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2, r = .5 + Math.random() * 3.4;
      seeds.push({ a: a, r: r, y: -1.4 + Math.random() * 3.2, sp: .6 + Math.random() * 1.1 });
      pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = seeds[i].y; pos[i * 3 + 2] = Math.sin(a) * r;
      sizes[i] = size * (.55 + Math.random() * 1.2);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    // 散景光斑：圆形 + 边缘柔化 + 中心高光，尺寸随机，叠加混合
    var mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0 },
        uScale: { value: window.innerHeight * .5 } },
      vertexShader: [
        'attribute float aSize; uniform float uScale; varying float vB;',
        'void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0);',
        ' gl_PointSize=max(1.0,aSize*uScale/max(0.1,-mv.z));',
        ' vB=aSize; gl_Position=projectionMatrix*mv; }'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uColor; uniform float uOpacity; varying float vB;',
        'void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d);',
        ' if(r>0.5) discard;',
        ' float core=pow(1.0-r*2.0,1.6);',      // 中心亮核
        ' float halo=smoothstep(0.5,0.12,r)*0.45;', // 柔化光晕
        ' float a=(core+halo)*uOpacity;',
        ' gl_FragColor=vec4(uColor*(0.7+core*0.65),a); }'
      ].join('\n'),
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending
    });
    // 兼容原有 mat.opacity 赋值
    Object.defineProperty(mat, 'opacity', {
      get: function () { return mat.uniforms.uOpacity.value; },
      set: function (v) { mat.uniforms.uOpacity.value = v; }
    });
    return { points: new THREE.Points(geo, mat), geo: geo, mat: mat, pos: pos, seeds: seeds, count: count };
  }
  function cineMoveShards(sh, p, mode) {
    for (var i = 0; i < sh.count; i++) {
      var s = sh.seeds[i];
      var a = s.a + p * s.sp * (mode === 'burst' ? 3 : 5);
      var r, y;
      if (mode === 'burst') { r = s.r * (.15 + p * 1.7); y = s.y + p * 1.2; }
      else if (mode === 'fall') { r = s.r * (1 - p * .9); y = s.y - p * 2.2; }
      else { r = s.r * (1.2 - p * 1.1); y = s.y + p * 2.4; }
      sh.pos[i * 3] = Math.cos(a) * r; sh.pos[i * 3 + 1] = y; sh.pos[i * 3 + 2] = Math.sin(a) * r;
    }
    sh.geo.attributes.position.needsUpdate = true;
  }
  function cineCharTexture(ch) {
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 680;
    var g = cv.getContext('2d');
    var img = ch ? artOf(ch) : null;
    if (img) {
      var s = Math.max(512 / img.width, 680 / img.height);
      var dw = img.width * s, dh = img.height * s;
      g.drawImage(img, (512 - dw) / 2, 0, dw, dh);
    } else {
      g.fillStyle = '#232b37'; g.fillRect(0, 0, 512, 680);
      g.fillStyle = '#76849a'; g.font = '160px serif'; g.textAlign = 'center';
      g.fillText('?', 256, 420);
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.userData = { img: img, path: ch ? artPathOf(ch) : '', cv: cv, g: g };
    return tex;
  }
  function cineRefreshArt() {
    if (!cine || cine.type !== 'pull') return;
    var tex = cine.props.art.material.map, d = tex.userData;
    if (!d || d.img || !d.path || !ART[d.path]) return;
    d.img = ART[d.path];
    var img = d.img, g = d.g, cv = d.cv;
    g.clearRect(0, 0, cv.width, cv.height);
    var s = Math.max(cv.width / img.width, cv.height / img.height);
    var dw = img.width * s, dh = img.height * s;
    g.drawImage(img, (cv.width - dw) / 2, 0, dw, dh);
    tex.needsUpdate = true;
  }
  function cineSetCaption(text) {
    if (!cineCaptionEl || !cine || cine.caption === text) return;
    cine.caption = text;
    cineCaptionEl.textContent = text;
    cineCaptionEl.classList.toggle('show', !!text);
  }

  // 开屏：打字机 → 撕纸 → 碎片飘进溺域裂隙
  function buildIntroScene() {
    var sc = new THREE.Scene(); sc.background = new THREE.Color(0x04060a);
    var cam = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, .1, 200);
    cam.position.set(0, 1.9, 4.8); cam.lookAt(0, 1.2, 0);
    sc.add(new THREE.AmbientLight(0xffffff, .07));
    var lamp = new THREE.PointLight(0xffd9a0, 0, 14); lamp.position.set(.7, 2.9, 1.9); sc.add(lamp);
    var metal = new THREE.MeshStandardMaterial({ color: 0x202832, roughness: .9 });
    var base = new THREE.Mesh(new THREE.BoxGeometry(3.4, .24, 2.2), metal); sc.add(base);
    var body = new THREE.Mesh(new THREE.BoxGeometry(2.8, .48, 1.7), metal);
    body.position.set(0, .26, -.2); sc.add(body);
    var roller = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, 2.5, 12),
      new THREE.MeshStandardMaterial({ color: 0x303b48, roughness: .8 }));
    roller.rotation.z = Math.PI / 2; roller.position.set(0, .8, -.6); sc.add(roller);
    var keyMat = new THREE.MeshStandardMaterial({ color: 0xb9c1cd, roughness: .6 }), keys = [];
    for (var r = 0; r < 3; r++) for (var c = 0; c < 6; c++) {
      var k = new THREE.Mesh(new THREE.BoxGeometry(.22, .09, .22), keyMat);
      k.position.set(-1.15 + c * .46, .54, -.38 + r * .46); sc.add(k); keys.push(k);
    }
    var tex = cineTextCanvas('残响：锚点', '#e4ded2', 1024, 440);
    cineDrawText(tex, 0);
    var paper = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.3),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
    paper.position.set(0, 1.5, -.42); paper.rotation.x = -.1; sc.add(paper);
    var rift = new THREE.Mesh(new THREE.RingGeometry(.9, 2.2, 32),
      new THREE.MeshBasicMaterial({ color: 0x4fd1c5, transparent: true, opacity: 0, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    rift.position.set(0, .6, -11); rift.scale.setScalar(.2); sc.add(rift);
    var shards = cineShards(60, 0x9fd8c8, .14); shards.points.visible = false; sc.add(shards.points);
    return { scene: sc, camera: cam, props: { lamp: lamp, keys: keys, tex: tex, paper: paper, rift: rift, shards: shards } };
  }
  function updateIntro(p) {
    var q = cine.props, t = cine.t;
    q.lamp.intensity = cineSeg(p, 0, .12) * 2.4;
    var typing = p < .42;
    q.keys.forEach(function (k, i) {
      k.position.y = .54 + (typing ? Math.max(0, Math.sin(t * 17 + i * 1.9)) * .08 : 0);
    });
    cineDrawText(q.tex, Math.floor(cineSeg(p, .16, .40) * 5));
    var tear = cineSeg(p, .42, .58);
    q.paper.visible = tear < .95;
    if (tear > 0) {
      q.paper.position.y = 1.5 + tear * 1.5;
      q.paper.position.z = -.42 - tear * 2.2;
      q.paper.rotation.z = tear * .55;
      q.paper.rotation.x = -.1 - tear * .6;
      q.paper.material.opacity = 1 - tear * .3;
    }
    var fly = cineSeg(p, .55, .85);
    if (fly > 0) {
      q.shards.points.visible = true;
      q.shards.mat.opacity = Math.sin(fly * Math.PI) * .9;
      cineMoveShards(q.shards, fly, 'fall');
      q.shards.points.position.z = -fly * 6;
      q.rift.material.opacity = cineSeg(p, .58, .8) * .5;
      q.rift.scale.setScalar(.2 + cineSeg(p, .58, .88) * 1.15);
      q.rift.rotation.z += .008;
      cine.camera.position.z = 4.8 - cineSeg(p, .6, .95) * 3.2;
      cine.camera.lookAt(0, .6 + cineSeg(p, .6, .95) * .4, -2);
    }
    cineFlash.style.opacity = cineSeg(p, .86, 1) * .92;
    cineSetCaption(p < .16 ? '锚 定 局 · 启 动' : p < .42 ? '记 忆 归 档 协 议' :
      p < .58 ? '残 响 ： 锚 点' : p < .85 ? '碎 片 归 入 溺 域' : '');
  }

  // 抽卡：3/4/5 星三套完全不同的时间轴
  function buildPullScene(rarity, ch) {
    var five = rarity === 5, four = rarity === 4;
    var color = five ? 0xc4434b : four ? 0x4fd1c5 : 0x77808e;
    var sc = new THREE.Scene(); sc.background = new THREE.Color(five ? 0x060205 : 0x04070b);
    var cam = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, .1, 200);
    cam.position.set(0, .2, 7.5); cam.lookAt(0, .1, 0);
    sc.add(new THREE.AmbientLight(0xffffff, .35));
    var key = new THREE.DirectionalLight(color, .8); key.position.set(2, 5, 4); sc.add(key);
    var rings = [];
    for (var i = 0; i < 3; i++) {
      var rm = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0,
        side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
      var rg = new THREE.Mesh(new THREE.RingGeometry(1.1 + i * .55, 1.14 + i * .55, 48), rm);
      rg.rotation.x = -Math.PI / 2; rg.position.y = -1.5; sc.add(rg); rings.push(rg);
    }
    // 体积光柱：周期横向柔化 + 底部亮顶部散 + 流动尘埃噪声（比纯色半透明平面高级很多）
    var beamMat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0 }, uTime: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: [
        'uniform vec3 uColor; uniform float uOpacity,uTime; varying vec2 vUv;',
        'float noise(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}',
        'void main(){',
        ' float side=0.62+0.38*cos(vUv.x*6.28318);',   // 正面亮、背面暗，接缝连续
        ' float vertical=pow(1.0-vUv.y,0.85)*smoothstep(0.0,0.16,vUv.y);',
        ' float dust=0.75+noise(vec2(vUv.x*11.0,vUv.y*22.0-uTime*1.6))*0.4;',
        ' float streak=0.82+0.18*sin(vUv.x*46.0+uTime*2.0);',
        ' gl_FragColor=vec4(uColor*(0.75+side*0.5),clamp(side*vertical*dust*streak*uOpacity,0.0,1.0));',
        '}'
      ].join('\n'),
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
    });
    Object.defineProperty(beamMat, 'opacity', {
      get: function () { return beamMat.uniforms.uOpacity.value; },
      set: function (v) { beamMat.uniforms.uOpacity.value = v; }
    });
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(.75, 1.15, 6, 32, 1, true), beamMat);
    beam.position.y = 1.3; beam.scale.y = .01; sc.add(beam);
    var shards = cineShards(five ? 200 : four ? 60 : 14, color, five ? .11 : four ? .09 : .07);
    sc.add(shards.points);
    var tex = cineCharTexture(ch);
    if (!four && !five) { tex.repeat.set(.55, .55); tex.offset.set(.22, .32); }
    var art = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    art.position.set(0, .3, .4); art.scale.setScalar(.86); sc.add(art);
    var frame = new THREE.Group();
    var fm = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
    [[0, 1.78, 3.1, .05], [0, -1.18, 3.1, .05], [-1.55, .3, .05, 2.96], [1.55, .3, .05, 2.96]].forEach(function (a) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(a[2], a[3], .04), fm);
      m.position.set(a[0], a[1], .2); frame.add(m);
    });
    sc.add(frame);
    var rift = null, anchor = null;
    if (five) {
      var mat = new THREE.ShaderMaterial({
        uniforms: { uProgress: { value: 0 }, uTime: { value: 0 }, uColor: { value: new THREE.Color(color) } },
        vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: [
          'uniform float uProgress; uniform float uTime; uniform vec3 uColor; varying vec2 vUv;',
          'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
          'void main(){',
          ' float n=hash(vec2(floor(vUv.y*18.0),floor(uTime*9.0)));',
          ' float crack=abs(vUv.x-0.5+n*0.06);',
          ' float open=smoothstep(0.34,0.02,crack)*uProgress;',
          ' float edge=smoothstep(0.06,0.0,abs(crack-0.03))*uProgress;',
          ' vec3 col=mix(vec3(0.02,0.0,0.02),uColor,edge*0.8+open*0.16);',
          ' gl_FragColor=vec4(col,open*0.55+edge*0.4);',
          '}'
        ].join('\n'),
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
      });
      rift = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), mat);
      rift.position.set(0, .3, -2.5); sc.add(rift);
      var ag = new THREE.Group();
      var am = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: .9,
        blending: THREE.AdditiveBlending, depthWrite: false });
      var shaft = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 5, 8), am); ag.add(shaft);
      var tip = new THREE.Mesh(new THREE.OctahedronGeometry(.28), am); tip.position.y = -2.5; ag.add(tip);
      var cross = new THREE.Mesh(new THREE.BoxGeometry(.5, .06, .06), am); cross.position.y = -2.25; ag.add(cross);
      ag.position.set(0, 6, 1); ag.visible = false; sc.add(ag); anchor = ag;
    }
    return { scene: sc, camera: cam, props: { color: color, five: five, four: four, rings: rings,
      beam: beam, shards: shards, art: art, frame: frame, rift: rift, anchor: anchor } };
  }
  function updatePull(p) {
    var q = cine.props, five = q.five, four = q.four, t = cine.t;
    q.rings.forEach(function (r, i) {
      r.material.opacity = Math.sin(Math.PI * clamp((p - i * .03) / .9, 0, 1)) * (five ? .75 : .55);
      r.rotation.z += .006 + i * .003;
    });
    var beamSeg = five ? cineSeg(p, .12, .3) : four ? cineSeg(p, .1, .3) : cineSeg(p, .05, .25);
    // 立绘凝聚前光柱淡出，避免遮挡人物洗白画面
    var beamFade = 1 - cineSeg(p, five ? .5 : four ? .58 : .42, five ? .72 : four ? .78 : .62);
    q.beam.scale.y = .01 + beamSeg * 1.1;
    q.beam.material.opacity = (beamSeg > 0 ? .16 + Math.sin(Math.PI * beamSeg) * .42 : 0) * beamFade * (five ? 1 : four ? .85 : .5);
    if (q.beam.material.uniforms) q.beam.material.uniforms.uTime.value = t;
    q.beam.rotation.y += .01;
    var shardSeg = five ? cineSeg(p, .28, .62) : four ? cineSeg(p, .3, .68) : cineSeg(p, .25, .6);
    q.shards.mat.opacity = Math.sin(Math.PI * shardSeg) * (five ? .95 : .8);
    cineMoveShards(q.shards, shardSeg, five ? (p < .42 ? 'burst' : 'gather') : four ? 'gather' : 'fall');
    // 立绘立刻出现：首帧即有不透明度，0.2 秒内补满；后面的光效只做“加持”，不再遮住人物
    var artSeg = clamp(.24 + .76 * cineSeg(p, .01, .09), 0, 1);
    q.art.material.opacity = artSeg;
    q.art.scale.setScalar(.9 + artSeg * .1);
    if (!four && !five) {
      var fade = cineSeg(p, .8, .98);
      q.art.material.opacity = artSeg * (1 - fade);
      q.art.scale.setScalar(1 - fade * .5);
    }
    // 五星：立绘周围持续一层呼吸光晕，强化“立刻可见”
    if (five) {
      q.frame.children.forEach(function (m) { m.material.opacity = Math.max(m.material.opacity, .18 + Math.sin(t * 3) * .07); });
    }
    q.frame.children.forEach(function (m) {
      m.material.opacity = cineSeg(p, five ? .86 : four ? .9 : .78, 1) * (five ? .7 + Math.sin(t * 12) * .3 : .6);
    });
    if (five) {
      q.rift.material.uniforms.uProgress.value = cineSeg(p, .1, .3);
      q.rift.material.uniforms.uTime.value = t;
      var ap = cineSeg(p, .78, .9);
      q.anchor.visible = ap > 0;
      q.anchor.position.y = 6 - ap * 6.2;
      q.anchor.children.forEach(function (m) { m.material.opacity = ap > .98 ? 1 - ap : .9; });
      var sh = cineSeg(p, .8, .95) * .12;
      cine.camera.position.x = (Math.random() - .5) * sh;
      cine.camera.position.y = .2 + (Math.random() - .5) * sh;
    }
    cineFlash.style.opacity = five ? cineSeg(p, .94, 1) * .85 : 0;
    cineSetCaption(five
      ? (p < .12 ? '记 忆 封 印' : p < .3 ? '溺 域 裂 隙' : p < .6 ? '残 响 洪 流' :
         p < .82 ? '重 组' : p < .94 ? '锚 定' : '残 响 体 · 重 组')
      : four ? (p < .3 ? '置 换 仪 式' : p < .68 ? '碎 片 凝 聚' : '记 忆 碎 片 · 归 位') : '残 渣');
  }
  function startCine(type, opts) {
    opts = opts || {};
    var built = type === 'intro' ? buildIntroScene() : buildPullScene(opts.rarity || 1, opts.ch);
    cineEnsureComposer();
    cineRenderPass.scene = built.scene;
    cineRenderPass.camera = built.camera;
    // 按类型/星级配置辉光与调色：五星最强最红，四星冷白，三星几乎无辉光
    var rarity = opts.rarity || 1;
    if (type === 'intro') {
      cineBloom.strength = 0.55; cineBloom.radius = 0.45; cineBloom.threshold = 0.6;
      cineGrade.uniforms.uChroma.value = 0.45; cineGrade.uniforms.uVignette.value = 0.8;
      cineGrade.uniforms.uGrain.value = 0.045; cineGrade.uniforms.uTintMix.value = 0.06;
      cineGrade.uniforms.uTint.value.setHex(0xbcd4d0);
    } else if (rarity === 5) {
      cineBloom.strength = 0.9; cineBloom.radius = 0.5; cineBloom.threshold = 0.62;
      cineGrade.uniforms.uChroma.value = 0.9; cineGrade.uniforms.uVignette.value = 1.0;
      cineGrade.uniforms.uGrain.value = 0.05; cineGrade.uniforms.uTintMix.value = 0.1;
      cineGrade.uniforms.uTint.value.setHex(0xffc4b8);
    } else if (rarity === 4) {
      cineBloom.strength = 0.6; cineBloom.radius = 0.42; cineBloom.threshold = 0.65;
      cineGrade.uniforms.uChroma.value = 0.55; cineGrade.uniforms.uVignette.value = 0.85;
      cineGrade.uniforms.uGrain.value = 0.04; cineGrade.uniforms.uTintMix.value = 0.08;
      cineGrade.uniforms.uTint.value.setHex(0xbfe2ff);
    } else {
      cineBloom.strength = 0.22; cineBloom.radius = 0.3; cineBloom.threshold = 0.75;
      cineGrade.uniforms.uChroma.value = 0.15; cineGrade.uniforms.uVignette.value = 0.7;
      cineGrade.uniforms.uGrain.value = 0.07; cineGrade.uniforms.uTintMix.value = 0.04;
      cineGrade.uniforms.uTint.value.setHex(0x9aa5b8);
    }
    cine = { type: type, t: 0, dur: type === 'intro' ? 7.4 : (opts.rarity === 5 ? 8.2 : opts.rarity === 4 ? 4.6 : 3.2),
      scene: built.scene, camera: built.camera, props: built.props, onEnd: opts.onEnd || null,
      rarity: opts.rarity || 0, caption: '', results: opts.results || null };
    cineLayer.classList.remove('hidden');
    document.body.classList.add('cine-active');
    cineSkipBtn.style.display = 'block';
    cineSkipBtn.innerHTML = type === 'intro'
      ? (localStorage.getItem(INTRO_SEEN) ? '点击跳过开屏 <span>›</span>' : '点击跳过 <span>›</span>')
      : '跳过动画 <span>›</span>';
    cineFlash.style.opacity = 0;
    cineSetCaption('');
  }
  function updateCine(dt) {
    if (!cine) return;
    cine.t += dt;
    var p = clamp(cine.t / cine.dur, 0, 1);
    if (cine.type === 'intro') updateIntro(p); else { cineRefreshArt(); updatePull(p); }
    if (p >= 1) finishCine();
  }
  function finishCine() {
    if (!cine) return;
    var c = cine; cine = null;
    document.body.classList.remove('cine-active');
    cineLayer.classList.add('hidden');
    cineCaptionEl.classList.remove('show');
    cineFlash.style.opacity = 0;
    c.scene.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
    if (c.type === 'intro') localStorage.setItem(INTRO_SEEN, '1');
    if (c.type === 'intro') setTimeout(showTitle, 260);
    if (c.onEnd) c.onEnd(c.results);
  }
  function skipCine() {
    if (videoIntroActive) { finishVideoIntro(); return; }
    finishCine();
  }

  // ============================================================
  // 视频开屏：替换原程序化「锚定局启动」动画，每次启动播放一次
  // ============================================================
  var introVideoEl = null;
  var videoIntroActive = false;
  var videoIntroTimer = 0;
  function startVideoIntro() {
    if (!introVideoEl) introVideoEl = $('#intro-video');
    if (!introVideoEl) { showTitle(); return; }
    finishVideoIntro(true);   // 复位上一次状态
    videoIntroActive = true;
    introVideoEl.src = 'assets/intro.mp4';
    introVideoEl.load();
    cineLayer.classList.remove('hidden');
    cineLayer.classList.add('video-intro');
    document.body.classList.add('cine-active');
    introVideoEl.style.display = 'block';
    cineCaptionEl.classList.remove('show');
    cineFlash.style.opacity = 0;
    cineSkipBtn.style.display = 'none';
    cineSkipBtn.innerHTML = '跳过开屏 <span>›</span>';
    function tryPlay() {
      try {
        var p = introVideoEl.play();
        if (p && p.then) p.catch(function () {
          // 浏览器自动播放策略拦截带声音播放 → 静音重试，保证一定能播
          introVideoEl.muted = true;
          introVideoEl.play().catch(function () { cineSkipBtn.style.display = 'block'; });
        });
      } catch (e) { cineSkipBtn.style.display = 'block'; }
    }
    if (introVideoEl.readyState >= 2) tryPlay();
    else introVideoEl.addEventListener('canplay', tryPlay, { once: true });
    // 拿到时长后按 (时长+4s) 兜底；极端情况 60s 硬兜底，避免卡死在开屏
    introVideoEl.addEventListener('loadedmetadata', function onMeta() {
      introVideoEl.removeEventListener('loadedmetadata', onMeta);
      var dur = isFinite(introVideoEl.duration) && introVideoEl.duration > 0 ? introVideoEl.duration : 15;
      clearTimeout(videoIntroTimer);
      videoIntroTimer = setTimeout(function () { if (videoIntroActive) finishVideoIntro(); }, (dur + 4) * 1000);
    });
    clearTimeout(videoIntroTimer);
    videoIntroTimer = setTimeout(function () { if (videoIntroActive) finishVideoIntro(); }, 60000);
  }
  function finishVideoIntro(silent) {
    if (!videoIntroActive && !silent) return;
    videoIntroActive = false;
    clearTimeout(videoIntroTimer);
    if (introVideoEl) {
      try { introVideoEl.pause(); } catch (e) {}
      introVideoEl.style.display = 'none';
    }
    cineLayer.classList.remove('video-intro');
    cineLayer.classList.add('hidden');
    document.body.classList.remove('cine-active');
    cineSkipBtn.style.display = 'block';
    localStorage.setItem(INTRO_SEEN, '1');
    if (!silent) setTimeout(showTitle, 200);
  }

  // ============================================================
  // 启动
  // ============================================================
  // 名称解释：鼠标停留 1 秒显示（对界面里出现的名词统一生效）
  var GLOSSARY = {
    '区块地图': '查看全部区块、采集点、副本入口，可直接传送。按 M 快速打开。',
    '残响结晶': '稀有货币，来自战斗、深潜与宝箱；用于衣装、足印、背载等外观。',
    '缄默币': '农场与据点通用货币，靠种植、销赃和日常任务获得。',
    '锚定力': '行动体力，进入试炼门、深潜等消耗，随时间恢复。',
    '记忆完整度': '残响体的收容进度，降到 0 才能收容。',
    '污染': '区块环境值，1/3 级会持续掉血，烹饪「净浊」只能减缓积累。',
    '好感': '与柘/白鹿/绥/枢的关系值，决定主线分支与结局。',
    '共鸣': '角色之间的连携值，影响合击与技能加成。',
    '收容': '把残响体完整度降为 0 后捕获，可在收容室修复、寄养。',
    '深潜': '肉鸽式连续战斗，带出材料与残响结晶，失败会损失部分收获。',
    '农场': '静默田垄，无小怪，可种植、钓鱼、寄养残响体。',
    '试炼门': '材料副本入口，每次消耗 30 锚定力，通关后可扫荡。',
    '衣装': '主角皮肤，改变大世界 3D 模型配色与界面立绘。',
    '锚定足印': '脚下的光环特效，每个角色可单独穿戴，仅 3D 模式可见。',
    '回响背载': '背上的光翼/披风，每个角色可单独穿戴并自定义颜色。',
    '溺域浮筏': 'P 召唤的浮空筏，E 升空，升空期间回血且无敌，副本内不可用。',
    '残响体': '可收容的记忆残片，修复后可寄养或派去深潜协战。',
    '锚点': '存档点，死亡后从此处重构。',
    '记忆囚笼': '主线专属走廊，走完才会解锁其他区块。',
    '回声带': '可探索区块，蓝色光点为回声事件。',
    '溺域': '高污染区块，持续掉血，产出稀有材料。',
    '缄默地': '低污染区块，适合前期采集。',
    '残响回廊': '中后期区块，敌人密集。',
    '静默田垄': '农场区块，无小怪。'
  };
  var tipEl = null, tipTimer = 0;
  function initGlossaryTips() {
    if (tipEl) return;
    tipEl = document.createElement('div');
    tipEl.id = 'tip';
    document.body.appendChild(tipEl);
    function hideTip() { clearTimeout(tipTimer); if (tipEl) tipEl.classList.remove('on'); }
    document.addEventListener('mouseover', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('button, .nav-btn, .kv span, .kv b, h4, .skin-name, .sec-title, .zone-card b, [data-tip]') : null;
      if (!el) { hideTip(); return; }
      var txt = ((el.dataset && el.dataset.tip) || (el.textContent || '')).replace(/\s+/g, '');
      if (txt.length > 18) return;
      var desc = GLOSSARY[txt];
      if (!desc) {
        for (var k in GLOSSARY) {
          if (txt.indexOf(k) >= 0 && txt.length - k.length <= 4) { desc = GLOSSARY[k]; break; }
        }
      }
      if (!desc) { hideTip(); return; }
      hideTip();
      tipTimer = setTimeout(function () {
        tipEl.textContent = desc;
        tipEl.classList.add('on');
      }, 1000);
    });
    document.addEventListener('mousemove', function (e) {
      if (!tipEl.classList.contains('on')) return;
      var x = Math.min(e.clientX + 14, window.innerWidth - 280);
      var y = Math.min(e.clientY + 16, window.innerHeight - 90);
      tipEl.style.left = x + 'px';
      tipEl.style.top = y + 'px';
    });
    document.addEventListener('mouseout', function (e) {
      if (e.target && e.target.closest && e.target.closest('button, .nav-btn, .kv span, .kv b, h4, .skin-name, .sec-title, .zone-card b, [data-tip]')) hideTip();
    });
  }

  function applyUiHidden() {
    document.body.classList.toggle('ui-hidden', !!S.uiHidden);
    $('#btn-ui-toggle').textContent = S.uiHidden ? '✕ 显示界面' : '☰ 界面';
    renderTracker();
  }

  function bindUI() {
    initGlossaryTips();
    $$('.nav-btn').forEach(function (b) { b.onclick = function () { setTab(b.dataset.tab); }; });
    $('#btn-ui-toggle').onclick = function () {
      S.uiHidden = !S.uiHidden; applyUiHidden(); save(true);
    };
    $('#btn-save').onclick = function () { save(); };
    $('#btn-build').onclick = function () {
      var needTeleport = S.zone !== 'farm';
      if (needTeleport) teleport('farm');
      // 传送有 290ms 淡出延迟，等落地区块后再进入建造模式
      setTimeout(function () { toggleBuild(true); }, needTeleport ? 360 : 0);
    };
    $('#btn-reset').onclick = function () {
      if (!confirm('确定清空本地存档？此操作不可撤销。')) return;
      skipSave = true;
      localStorage.removeItem(SAVE_KEY);
      location.reload();
    };
  }

  // 仅用于自动化验证：?debug=1 时暴露少量内部钩子
  if (location.search.indexOf('debug=1') >= 0) {
    window.__ECHO_DEBUG = {
      playIntro: function () { startVideoIntro(); },
      playPull: function (rarity, id) {
        startCine('pull', { rarity: +rarity || 5, ch: id ? byId(id) : byId(UP_ID), onEnd: function () { } });
      },
      skipCine: skipCine,
      getCine: function () {
        return cine ? { type: cine.type, t: +cine.t.toFixed(2), dur: cine.dur, rarity: cine.rarity, caption: cine.caption } : null;
      },
      getPullArt: function () {
        if (!cine || !cine.props || !cine.props.art) return null;
        var p = clamp(cine.t / cine.dur, 0, 1);
        return { t: +cine.t.toFixed(2), dur: cine.dur, p: +p.toFixed(3), opacity: +cine.props.art.material.opacity.toFixed(3), visible: cine.props.art.visible };
      },
      getTeamMaxHp: function () { return teamMaxHp(); },
      getBounds: function () { var b = worldBound(); return { hx: b.hx, zMin: b.zMin, zMax: b.zMax, view: VIEW, worldHalf: WORLD_HALF }; },
      getMode: function () { return mode; },
      getNodeCount: function () { return activeNodes.length; },
      getNodes: function () { return activeNodes.slice(0, 8).map(function (n) { return { id: n.id, label: n.label, x: +n.x.toFixed(2), z: +n.z.toFixed(2), ready: nodeReady(n), type: n.type }; }); },
      getEnemyCount: function () { return enemies.filter(function (e) { return !e.dead; }).length; },
      getEnemyInfo: function () { return enemies.filter(function (e) { return !e.dead; }).map(function (e) { return { x: +e.sprite.position.x.toFixed(2), z: +e.sprite.position.z.toFixed(2), hx: +e.home.x.toFixed(2), hz: +e.home.z.toFixed(2), aggro: e.aggro }; }); },
      setPlayerPos: function (x, z) { playerPos.set(x, 1.5, z); if (playerSprite) playerSprite.position.copy(playerPos); },
      getPlayerPos: function () { return playerSprite ? [+playerSprite.position.x.toFixed(2), +playerSprite.position.z.toFixed(2)] : null; },
      getNpcInfo: function () { return npcMeshes.map(function (n) { return { name: n.userData.npcName, x: n.position.x, z: n.position.z, action: n.userData.action }; }); },
      getTitleOpen: function () { return titleOpen; },
      summonRaft: summonRaft,
      dismissRaft: dismissRaft,
      boardRaft: boardRaft,
      landRaft: landRaft,
      getRaft: function () { return { has: !!raft.mesh, flying: raft.flying, baseY: +raft.baseY.toFixed(2), y: +raft.y.toFixed(2), meshY: raft.mesh ? +raft.mesh.position.y.toFixed(2) : null, x: raft.mesh ? +raft.mesh.position.x.toFixed(2) : null, z: raft.mesh ? +raft.mesh.position.z.toFixed(2) : null }; },
      getPlayerY: function () { return playerSprite ? +playerSprite.position.y.toFixed(2) : null; },
      setPlayerY: function (v) { if (playerSprite) playerSprite.position.y = v; },
      gotoZone: teleport,
      getFarmSpots: function () {
        return (C.farm.fishing.spots || []).map(function (s) {
          return { x: +s.x.toFixed(2), z: +s.z.toFixed(2), ok: !(window.SceneArt && SceneArt.canStand) || SceneArt.canStand(s.x, s.z, 1.4) };
        });
      },
      fpBuy: buyFootprint,
      fpToggle: toggleFootprint,
      fpMap: footprintMap,
      fpWorn: function () { return JSON.parse(JSON.stringify(S.fp.worn)); },
      fpOwned: function () { return Object.keys(S.fp.owned); },
      cycle3d: function () { toggleChar3D(); return char3dMode; },
      mode3d: function () { return char3dMode; },
      spriteInfo: function () {
        function info(sp) {
          return sp && sp.material ? {
            hasMap: !!sp.material.map, op: sp.material.opacity, vis: sp.visible,
            src: sp.material.map && sp.material.map.image ? (sp.material.map.image.src || 'canvas') : ''
          } : null;
        }
        var out = info(playerSprite) || {};
        out.player = info(playerSprite);
        out.companions = companions.map(function (cp) { return info(cp.sprite); });
        out.npcs = npcMeshes.map(info);
        return out;
      },
      bkBuy: buyBack,
      bkToggle: toggleBack,
      bkRecolor: recolorBack,
      bkMap: backMap,
      bkWorn: function () { return JSON.parse(JSON.stringify(S.bk.worn)); },
      mtBuy: buyMount,
      mtToggle: toggleMount,
      mtRecolor: recolorMount,
      mtState: function () { return { owned: Object.keys(S.mt.owned), equipped: S.mt.equipped, colors: S.mt.colors }; },
      raftFx: function () {
        if (!raft.mesh) return null;
        var ud = raft.mesh.userData;
        return {
          circles: ud.circles ? ud.circles.length : 0,
          figures: ud.figures ? ud.figures.length : 0,
          hasEye: !!ud.eye,
          lidVisible: ud.eye ? ud.eye.lid.visible : null,
          stars: raftStars.length
        };
      },
      getTick: function () { return debugTick; },
      getSimTime: function () { return +simTime.toFixed(3); },
      getColliders: function () { return colliders.slice(0, 6); },
      getCompanions: function () { return companions.map(function (c) { return { name: c.ch.name, x: +c.sprite.position.x.toFixed(2), z: +c.sprite.position.z.toFixed(2), heal: c.heal, path: c.path.length }; }); },
      getFacing: function () { return [+facing.x.toFixed(3), +facing.z.toFixed(3)]; },
      getDodgeVec: function () { return [+dodgeVec.x.toFixed(3), +dodgeVec.z.toFixed(3)]; },
      setKeyState: function (code, v) { keyState[code] = !!v; },
      doDodge: function () { dodge(); return [+dodgeVec.x.toFixed(3), +dodgeVec.z.toFixed(3)]; },
      getTimers: function () { return { hitStop: +hitStop.toFixed(3), slowmo: +slowmo.toFixed(3), attackCd: +attackCd.toFixed(3), dodgeT: +dodgeT.toFixed(3), dodgeLeft: +dodgeLeft.toFixed(3) }; },
      doAttack: function (x, z) { attack(new THREE.Vector3(x, 1, z)); return { hitStop: +hitStop.toFixed(3), slowmo: +slowmo.toFixed(3) }; },
      setAttackCd: function (v) { attackCd = Math.max(0, +v || 0); return attackCd; },
      setHp: function (v) { S.hp = clamp(+v, 1, teamMaxHp()); renderTeamHud(); return +S.hp.toFixed(2); },
      getSaveWrites: function () { return saveWrites; },
      getDmgCount: function () { return document.querySelectorAll('#app .dmg').length; },
      getEffectCount: function () { return effects.length; },
      getOrbCount: function () { return rogueOrbs.length; },
      getKillQueue: function () { return killQueue.length; },
      getView: function () { return +VIEW.toFixed(3); },
      getFrustum: function () { return { view: +VIEW.toFixed(3), top: +camera.top.toFixed(3), right: +(camera.right / Math.max(.001, window.innerWidth / window.innerHeight)).toFixed(3) }; },
      setView: function (v) { VIEW = clamp(+v || VIEW, VIEW_MIN, VIEW_MAX); onResize(); return +VIEW.toFixed(3); },
      getLabelCount: function () { return labels.length; },
      getLabelTexts: function () { return labels.map(function (l) { return l.text; }); },
      getLabels: function () { return labels.slice(0, 8).map(function (l) { return { text: l.text, x: +l.sprite.position.x.toFixed(2), y: +l.sprite.position.y.toFixed(2), z: +l.sprite.position.z.toFixed(2) }; }); },
      getLook: getLook,
      getCam: function () { return { yaw: +camYaw.toFixed(3), pitch: +camPitch.toFixed(3), focusY: +camFocusY.toFixed(3), drag: camDrag, cursorHidden: document.body.classList.contains('camera-lock') }; },
      setCam: function (yaw, pitch) { camYaw = yaw; camPitch = clamp(pitch, PITCH_MIN, PITCH_MAX); },
      getCamera: function () { return camera ? { x: +camera.position.x.toFixed(2), y: +camera.position.y.toFixed(2), z: +camera.position.z.toFixed(2), focusY: +camFocusY.toFixed(2) } : null; },
      getState: function () { return { quest: S.quest, seasonings: S.seasonings, foods: S.foods, buffs: S.buffs }; },
      getGachaPool: function () { return { pool: S.gachaPool, featured: S.pity.count, standard: S.pityStd.count }; },
      // 每日补给（仅 ?debug=1 暴露，便于验证跨天 / 回拨逻辑）
      getDaily: function () {
        var n = netNow(), k = dayKeyOf(n);
        return { day: S.dailyDay, today: k, claimed: S.dailyDay === k, skewMs: Math.round(netSkew), crystal: S.res.crystal, wait: fmtDayWait(nextMidnight(n) - n), cfg: C.daily.crystal };
      },
      claimDaily: claimDaily,
      setDailyDay: function (d) { S.dailyDay = d; save(true); renderPanel(); },
      setDailyClaim: function (t) { S.dailyClaim = t; save(true); },
      getSupply: function () {
        return {
          crystal: S.res.crystal, stamina: S.res.stamina, perm: S.res.perm, coin: S.res.coin, polish: S.res.polish,
          tonicBought: tonicToday(), passLeft: supplyLeft('passUntil'), contractLeft: supplyLeft('contractUntil'),
          passDay: S.supply.passDay, contractDay: S.supply.contractDay, today: supplyDay()
        };
      },
      setSupplyField: function (k, v) { S.supply[k] = v; save(true); renderPanel(); },
      setRes: function (k, v) { S.res[k] = v; save(true); renderPanel(); },
      getRes: function () { return JSON.parse(JSON.stringify(S.res)); },
      getSkin: function () {
        var mc = byId('mc');
        return { owned: Object.keys(S.skin.owned), equipped: S.skin.equipped, path: artPathOf(mc),
          theme: skyMat ? skyMat.uniforms.uTheme.value : -1, particles: skinPoints ? skinPoints.visible : false };
      },
      buySkin: buySkin, equipSkin: equipSkin,
      getFx: function () {
        return { zone: S.zone, night: +currentNight().toFixed(3),
          top: skyMat ? skyMat.uniforms.uTop.value.getHexString() : '',
          fog: scene.fog ? scene.fog.color.getHexString() : '',
          mood: moodPoints ? moodPoints.material.color.getHexString() : '',
          moodCount: moodPoints ? moodPoints.geometry.attributes.position.count : 0,
          amb: ambLight ? +ambLight.intensity.toFixed(2) : null, sun: sunLight ? +sunLight.intensity.toFixed(2) : null };
      },
      getMini: function () {
        return { card: JSON.parse(JSON.stringify(S.minigame.card)), dice: JSON.parse(JSON.stringify(S.minigame.dice)),
          seq: JSON.parse(JSON.stringify(S.minigame.seq)), tap: JSON.parse(JSON.stringify(S.minigame.tap)),
          cardLive: !!cardGame, diceLive: !!diceGame, seqLive: !!seqGame, tapLive: !!tapGame, sub: miniSub,
          seqRound: seqGame ? seqGame.round : 0, seqShowing: seqGame ? seqGame.showing : false,
          tapHits: tapGame ? tapGame.hits : 0,
          stamina: S.res.stamina, coin: S.res.coin, dust: S.res.dust, wool: S.ranch.mats.wool, perm: S.res.perm };
      },
      seqStart: seqStart, seqPress: seqPress, seqEnd: seqEnd,
      tapStart: tapStart, tapEnd: tapEnd,
      setQuestStep: function (n) { S.quest.step = n; save(true); renderPanel(); renderTracker(); },
      openChoice: function (id) { var q = C.quests.filter(function (x) { return x.id === id; })[0]; if (q) openChoicePanel(q); return !!q; },
      // 回声续章：状态 / 章节 / 选项 / 结局，供回归脚本驱动
      vnState: function () { return JSON.parse(JSON.stringify(S.quest.vn)); },
      vnConfig: function () { return JSON.parse(JSON.stringify(vnCfg())); },
      vnChapters: function () {
        return vnCfg().chapters.map(function (x) { return { id: x.id, name: x.name, unlocked: vnUnlocked(x), done: vnDone().indexOf(x.id) >= 0, nodes: x.nodes.length }; });
      },
      vnStart: function (id) { return vnStart(id); },
      vnChoose: function (i) { vnChoose(i); return vnSession ? { idx: vnSession.idx, reply: !!vnSession.reply, ending: vnSession.ending } : { closed: true }; },
      vnNode: function () {
        if (!vnSession) return null;
        var n = vnSession.reply || vnSession.ch.nodes[vnSession.idx];
        return n ? { who: n.who, text: n.text, choices: (n.choices || []).map(function (c) { return c.t; }) } : null;
      },
      vnEnding: function () { return vnPickEnding(); },
      vnForceEnding: function () {
        if (!vnSession) vnSession = { id: 'finale', ch: vnChapter('finale'), idx: 0, replay: false };
        vnResolveEnding();
        return S.quest.vn.ending;
      },
      vnReset: function () {
        S.quest.vn = JSON.parse(JSON.stringify(freshState().quest.vn));
        S.quest.done = false; S.quest.step = 0; S.rogueWins = 0;
        save(true); renderPanel(); renderTracker();
      },
      vnUnlock: function () { S.quest.done = true; save(true); renderPanel(); renderTracker(); },
      vnSetAff: function (k, v) { if (S.quest.vn.aff[k] !== undefined) S.quest.vn.aff[k] = v; save(true); },
      vnSetStat: function (k, v) { if (S.quest.vn.stat[k] !== undefined) S.quest.vn.stat[k] = v; save(true); },
      vnClose: function () { vnClose(); },
      addFood: function (key, val, dur, name) {
        S.foods.push({ key: key, value: val, dur: dur, name: name || '测试料理', desc: '测试用' });
        save(true); if (currentTab === 'bag') renderPanel();
      },
      eatFood: function (i) { eatFood(i); },
      getCage: function () {
        return {
          locked: cageLocked(), zone: S.zone, depth: (S.quest.cage && S.quest.cage.depth) || 0,
          open: !!(S.quest.cage && S.quest.cage.open), done: !!(S.quest.cage && S.quest.cage.done),
          seen: (S.quest.cage && S.quest.cage.seen) || [], notes: C.cageNotes.length,
          hud: ($('#cage-depth') || {}).textContent || '', notesOnScreen: document.querySelectorAll('.cage-note').length,
          group: !!cageGroup, step: S.quest.step
        };
      },
      enterCage: function () { teleport('cage'); },
      finishCage: finishCage,
      getKeys: function () { return Object.assign({}, S.keymap); },
      setKey: function (act, code) { assignKey(act, code); renderPanel(); },
      keyLabel: keyLabel,
      getRogueEnemy: function () { return run ? rogueEnemyStats(run.wave) : rogueEnemyStats(1); },
      getRoguePlayer: function () { return run ? { baseHp: run.baseHp, hpBonus: run.hpBonus, baseAtk: run.baseAtk, atkBonus: run.atkBonus, maxHp: S.maxHp, hp: S.hp } : null; },
      getZoneInfo: function () { var z = getZone(S.zone); return { zone: S.zone, pollution: z.pollution, name: z.name }; },
      getCel: function (id) {
        var c = byId(id || S.charSel);
        if (!c) return null;
        return {
          hasArt: charHasArt(c), art: charHasArt(c) ? heroArtUrl(c).slice(0, 60) : '',
          url: charHasArt(c) ? '' : celShot(c, true).slice(0, 40),
          hair: CEL_HAIR[Math.max(0, C.characters.indexOf(c)) % CEL_HAIR.length]
        };
      },
      cardStart: cardStart, cardFlip: cardFlip, cardEnd: cardEnd,
      diceStart: diceStart, diceRoll: diceRoll, diceBet: diceBet, diceEnd: diceEnd,
      setStamina: function (v) { S.res.stamina = v; save(true); renderRes(); },
      giveRes: function (k, n) { if (S.res[k] === undefined) return false; S.res[k] += n; save(true); renderRes(); return true; },
      setMiniDay: function (k, day) { S.minigame[k].day = day; save(true); },
      getHome: function () {
        var occ = homeOccMap(homeFloor());
        return {
          items: S.home.items.length, store: homeStoreItems().length,
          floor: homeFloor(), interior: interior.active, interiorKey: interior.key,
          level: interior.active ? (interior.level || 0) : null,
          levelName: interior.active ? houseLevelName(interior.level || 0) : '',
          stairs: houseStairsHere().map(function (st) {
            var p = houseStairPoint(st.shaft);
            return { shaft: st.shaft, target: st.target, verb: st.verb, x: p.x, z: p.z + 3.6 };
          }),
          placed: homeItemsOf(homeFloor()).length,
          cells: Object.keys(occ).length, built: S.home.built, mode: buildMode,
          sel: buildSel, meshes: homeMeshes.length, ground: !!homeGround,
          ghost: !!homeGhost, ghostVisible: homeGhost ? homeGhost.visible : false,
          ghostCell: homeGhostCell ? homeGhostCell.key : null,
          tileOk: homeGhostTile ? homeGhostTile.material.color.getHexString() : '',
          gridSize: C.home.gridSize, gridOrigin: [C.home.originX, C.home.originZ], gridVersion: S.home.gridVersion,
          room: { w: C.home.room.w, h: C.home.room.h, height: C.home.room.height },
          colCount: colliders.filter(function (c) { return c.homeId != null; }).length,
          buildRot: buildRot, lights: homeLights.length, fx: homeFxList.length,
          storeList: homeStoreItems().map(function (it) { var b = homeBuildById(it.key); return { id: it.id, key: it.key, name: b ? b.name : '', rot: it.rot }; }),
          gridLines: homeGridMesh ? homeGridMesh.visible : false
        };
      },
      getHomeItems: function () {
        return S.home.items.map(function (it) {
          return { id: it.id, key: it.key, cell: it.cell, rot: it.rot, floor: it.floor, host: it.host };
        });
      },
      // 新功能：方块建造 / 三层小屋 / 跳跃 / 钓鱼感叹号 / 新小游戏
      getBlocks: function () { return JSON.parse(JSON.stringify(S.home.blocks)); },
      getBlockInv: function () { return JSON.parse(JSON.stringify(S.home.blockInv)); },
      getBuildLayer: function () { return 0; },
      setBuildLayerTo: function () { S.home.layer = 0; },
      buyBlock: function (k, n) { return buyHomeBlock(k, n); },
      placeBlock: function (gx, gz, y) { return placeHomeBlock(gx, gz, y); },
      mineBlock: function (gx, gz, y) { return mineHomeBlock(gx, gz, y); },
      setSelBlock: function (k) { selBlockKey = k; disposeHomeGhost(); makeBlockGhost(); refreshBuildBar(); },
      getSelBlock: function () { return selBlockKey; },
      getGhostTarget: function () {
        return homeBlockGhostCell ? { x: homeBlockGhostCell.x, z: homeBlockGhostCell.z, y: homeBlockGhostCell.y, visible: homeBlockGhost ? homeBlockGhost.visible : false } : null;
      },
      projectHomePoint: function (gx, gz, wy) {
        var p = homeCenter(gx, gz);
        var v = new THREE.Vector3(p.x, wy == null ? .02 : wy, p.z).project(camera);
        return { x: Math.round((v.x + 1) / 2 * window.innerWidth), y: Math.round((1 - v.y) / 2 * window.innerHeight) };
      },
      // 方块物理 / 跳跃验证钩子
      getPhysics: function () {
        return playerSprite ? {
          y: +playerSprite.position.y.toFixed(3), feet: +(playerSprite.position.y - FEET_OFF).toFixed(3),
          vy: +vy.toFixed(3), grounded: grounded, airJumps: airJumps, jumpT: +jumpT.toFixed(3),
          zone: S.zone, build: buildMode, layer: 0
        } : null;
      },
      homeCellWorld: function (gx, gz) { var p = homeCenter(gx, gz); return { x: +p.x.toFixed(3), z: +p.z.toFixed(3) }; },
      blockColliderCount: function () { return colliders.filter(function (c) { return c.blockId != null; }).length; },
      setPlayerXZ: function (x, z) { if (playerSprite) { playerSprite.position.x = x; playerSprite.position.z = z; } },
      setPlayerPos3: function (x, y, z) { if (playerSprite) playerSprite.position.set(x, y, z); },
      resetPhysics: function () { vy = 0; grounded = true; airJumps = 1; jumpT = 0; },
      getRoom: function () { return JSON.parse(JSON.stringify(C.home.room)); },
      setFishCast: function (id, t) { S.farm.casts[id] = t; save(true); updateFishAlerts(); },
      getFishAlerts: function () { return document.querySelectorAll('#fish-alert-layer .fish-alert').length; },
      updateFishAlerts: updateFishAlerts,
      doJump: doJump, getJump: function () { return +jumpT.toFixed(3); },
      getDdz: function () { return ddzGame ? {
        phase: ddzGame.phase, landlord: ddzGame.landlord, turn: ddzGame.turn, mult: ddzGame.mult,
        hand: ddzGame.hands[0].map(function (c) { return { r: c.r, s: c.s }; }),
        bottom: ddzGame.bottom.map(function (c) { return c.r; }),
        bids: ddzGame.bids, over: ddzGame.over, result: ddzGame.result, log: ddzGame.log,
        hands: ddzGame.hands.map(function (h) { return h.length; }),
        lastPlay: ddzGame.lastPlay ? ddzGame.lastPlay.type : null, passes: ddzGame.passes
      } : null; },
      ddzStart: ddzStart, ddzBid: ddzBid, ddzDouble: ddzDouble, ddzToggle: ddzToggle,
      ddzAiTurn: ddzAiTurn,
      setDdzSpeed: function (ms) { ddzAiDelay = Math.max(0, ms | 0); },
      killDdzTimer: function () { if (ddzAiTimer) { clearTimeout(ddzAiTimer); ddzAiTimer = null; } ddzAiAt = Date.now() - 5000; },
      ddzPlay: ddzPlay, ddzPass: ddzPass, ddzPattern: ddzPattern, ddzBeat: ddzBeat,
      ddzSetLandlord: function (w) { if (ddzGame) ddzGame.landlord = w; },
      ddzForceFinish: function (w) { if (ddzGame) { ddzGame.over = false; ddzGame.phase = 'play'; ddzFinish(w); } },
      getSpider: function () { return spiderGame ? {
        done: spiderGame.done, dealsLeft: spiderGame.dealsLeft, stock: spiderGame.stock.length,
        over: spiderGame.over, cols: spiderGame.cols.map(function (c) {
          return c.map(function (x) { return { r: x.r, up: x.up }; });
        })
      } : null; },
      spiderStart: spiderStart, spiderPick: spiderPick, spiderDeal: spiderDeal,
      exchangeTicket: exchangeTicket,
      setTab: function (t) { setTab(t); },
      openTrade: function () { openTradePanel('exchange'); },
      getStory: function () {
        return {
          chapters: (window.C_STORY ? window.C_STORY.chapters : []).map(function (c) {
            return { id: c.id, name: c.name, need: c.need, nodes: c.nodes.length,
              choices: c.nodes.reduce(function (n, x) { return n + (x.choices || []).length; }, 0) };
          }),
          endings: window.C_STORY ? Object.keys(window.C_STORY.endings) : []
        };
      },
      openVn: function (id) { return vnStart(id); },
      vnInfo: function () {
        var s = vnSession;
        if (!s) return null;
        var bgEl = document.querySelector('#vn-layer .vn-bg');
        var imgEl = document.querySelector('#vn-layer .vn-portrait img');
        return {
          id: s.id, idx: s.idx, scene: s.scene,
          bg: bgEl ? bgEl.style.backgroundImage : '',
          portrait: imgEl ? imgEl.getAttribute('src') : null,
          name: (document.querySelector('#vn-layer .vn-name b') || {}).textContent || ''
        };
      },
      vnPick: function (i) { vnChoose(i); },
      getQuests: function () {
        return C.quests.map(function (q) { return { id: q.id, storyId: q.storyId, chapter: q.chapter, type: q.objective.type }; });
      },
      getStoryTexts: function () {
        return (window.C_STORY ? window.C_STORY.chapters : []).map(function (c) {
          return { id: c.id, texts: c.nodes.map(function (n) { return n.text; }) };
        });
      },
      blockyInfo: function () {
        var m = blockyModel(C.characters[0]), parts = 0, boxes = 0;
        m.traverse(function (o) { if (o.isMesh) { parts++; if (o.geometry.type === 'BoxGeometry') boxes++; } });
        return { parts: parts, boxes: boxes };
      },
      blockyAnim: function (mode, t) {
        var m = blockyModel(byId('mc') || C.characters[0]);
        animateBlocky(m, mode, +t || 0);
        var p = m.userData.parts;
        return {
          legL: +p.legL.rotation.x.toFixed(3), legR: +p.legR.rotation.x.toFixed(3),
          armR: +p.armR.rotation.x.toFixed(3), bodyY: +p.body.position.y.toFixed(3)
        };
      },
      getBlockyPreview: function () { return !!$('#blocky-canvas'); },
      getHomeCells: function (id) {
        var it = homeItemById(id);
        return it ? homeFootCells(it) : [];
      },
      storeAtPoint: function (x, z) { var c = homeCellAt({ x: x, z: z }); return c ? storeHomeAt(c) : false; },
      placeHomeAt: function (gx, gz, key, rot) {
        var it = homeItemById(storeSelId);
        return homePlaceAt(homeKey(gx, gz), key || (it && it.key) || buildSel, rot == null ? ((it && it.rot) || buildRot) : rot, it ? it.id : null);
      },
      enterHouse: function (gx, gz) {
        var it = homeItemAt('farm', homeKey(gx, gz));
        if (it) { enterHouse(it); return true; }
        return false;
      },
      exitHouse: function () { exitHouse(); },
      sellStore: function (id) { return sellStoreItem(id); },
      setStoreSel: function (id) { storeSelId = id; refreshBuildBar(); },
      pieceShot: pieceShot,
      celSimple: function (id) { var c = byId(id); return c ? celShot(c, true).length : 0; },
      getLastStore: function () { return lastStore; },
      getHomeBuilds: function () {
        return C.home.builds.map(function (b) {
          return { key: b.key, name: b.name, foot: b.foot || { w: 1, d: 1 }, collide: b.collide || 'full', light: !!b.light, fx: b.fx || '' };
        });
      },
      homeBoxes: function (key, rot, cell) { var b = homeBuildById(key); return b ? homeBoxesFor(b, rot, cell) : []; },
      testCollision: function (x, z) {
        var p = { x: x, z: z }; resolveCollisions(p, .5);
        return { x: +p.x.toFixed(2), z: +p.z.toFixed(2) };
      },
      projectHomeCell: function (gx, gz) {
        var p = homeCenter(gx, gz);
        var v = new THREE.Vector3(p.x, .02, p.z).project(camera);
        return { x: Math.round((v.x + 1) / 2 * window.innerWidth), y: Math.round((1 - v.y) / 2 * window.innerHeight) };
      },
      toggleBuild: toggleBuild,
      setBuildSel: function (k) { buildSel = k; refreshBuildBar(); },
      storeHomeAtCell: function (gx, gz) { return storeHomeAt(homeKey(gx, gz)); },
      setGachaPool: setGachaPool,
      getFarm: function () { return { zone: S.zone, seeds: S.farm.seeds, plots: S.farm.plots, crops: S.farm.crops, casts: S.farm.casts, catches: S.farm.catches, resources: { coin: S.res.coin, expBook: S.res.expBook, talentMat: S.res.talentMat, ascMat: S.res.ascMat } }; },
      buySeed: buySeed, plantSeed: plantSeed, farmPlotAction: farmPlotAction, fishAction: fishAction,
      getTrade: function () { return { res: { coin: S.res.coin, ticket: S.res.ticket, ascMat: S.res.ascMat }, goods: S.trade.goods, mats: S.trade.mats, daily: S.trade.daily, week: S.trade.week, bait: S.farm.bait, fert: S.farm.fert, blueprints: S.trade.blueprints, raw: rawCounts() }; },
      sellRaw: sellRaw, sellGood: sellGood, craftGood: craftGood, claimCommission: claimCommission,
      buyTradeItem: buyTradeItem, claimWeekly: claimWeekly, openTradePanel: openTradePanel,
      giveRaw: function (kind, n) {
        if (kind === 'ore') S.trade.mats.ore = (S.trade.mats.ore || 0) + n;
        else if (kind === 'seasoning' || kind === 'herb') S.seasonings['灰麦'] = (S.seasonings['灰麦'] || 0) + n;
        else if (kind === 'crop') S.farm.crops['灰麦'] = (S.farm.crops['灰麦'] || 0) + n;
        else if (kind === 'fish') S.farm.catches['静默鱼'] = (S.farm.catches['静默鱼'] || 0) + n;
        save(true);
      },
      resetTradePeriod: function () { S.trade.daily = { day: '', done: {} }; S.trade.week = blankWeek(); save(true); },
      advanceFarm: function (ms) {
        Object.keys(S.farm.plots).forEach(function (id) { if (S.farm.plots[id].ready) S.farm.plots[id].ready -= ms; });
        Object.keys(S.farm.casts).forEach(function (id) { S.farm.casts[id] -= ms; });
        refreshFarmVisuals(); save(true);
      },
      getFarmNodes: function () { return nodeMeshes.filter(function (g) { return g.userData.node && g.userData.node.kind; }).map(function (g) { return { id: g.userData.node.id, kind: g.userData.node.kind, x: g.userData.node.x, z: g.userData.node.z, label: g.userData.node.label }; }); },
      getBuyer: function () { return npcMeshes.filter(function (n) { return n.userData.action === 'farmBuyer'; }).map(function (n) { return { name: n.userData.npcName, x: n.position.x, z: n.position.z }; }); },
      setCam: function (yaw, pitch) { camYaw = yaw; camPitch = clamp(pitch, PITCH_MIN, PITCH_MAX); },
      getHp: function () { return S.hp; },
      setCompanionPos: function (i, x, z) { if (companions[i]) { companions[i].sprite.position.set(x, 1.4, z); companions[i].path = []; companions[i].pathT = 0; } },
      teleportZone: teleport,
      setNight: function (v) { nightDebug = v; syncSkyTheme(); },
      getWorldInfo: function () {
        var out = [], types = {}, big = [];
        if (world) world.children.forEach(function (o, i) {
          types[o.type] = (types[o.type] || 0) + 1;
          if (o.children.length > 10) {
            var bb = new THREE.Box3().setFromObject(o);
            var kids = o.children.slice(0, 8).map(function (k) {
              var wp = new THREE.Vector3(); k.getWorldPosition(wp);
              var sp = wp.clone().project(camera);
              return {
                t: k.type, mt: k.material ? k.material.type : '', vis: k.visible,
                x: +wp.x.toFixed(1), y: +wp.y.toFixed(1), z: +wp.z.toFixed(1),
                sx: +(sp.x * .5 + .5).toFixed(2), sy: +(.5 - sp.y * .5).toFixed(2)
              };
            });
            big.push({
              i: i, t: o.type, ch: o.children.length, kids: kids,
              min: [+bb.min.x.toFixed(1), +bb.min.y.toFixed(1), +bb.min.z.toFixed(1)],
              max: [+bb.max.x.toFixed(1), +bb.max.y.toFixed(1), +bb.max.z.toFixed(1)]
            });
          }
          if (i < 6) out.push({ t: o.type, x: +o.position.x.toFixed(1), y: +o.position.y.toFixed(1), z: +o.position.z.toFixed(1), ch: o.children.length, mt: o.material ? o.material.type : '' });
        });
        return {
          n: world ? world.children.length : 0, types: types, head: out, big: big,
          sceneKids: scene ? scene.children.map(function (o) {
            return {
              t: o.type, mt: o.material ? o.material.type : '', ro: o.renderOrder, vis: o.visible,
              dw: o.material ? o.material.depthWrite : null, dt: o.material ? o.material.depthTest : null,
              op: o.material && o.material.opacity != null ? o.material.opacity : null
            };
          }) : null,
          zone: S ? S.zone : null, mode: typeof mode !== 'undefined' ? mode : null,
          view: camera ? +(camera.top - camera.bottom).toFixed(1) : 0
        };
      },
      npcAction: npcAction,
      enterRogue: enterRogue,
      exitRogue: exitRogue,
      getDungeons: function () { return C.training.dungeons.map(function (d) { return { id: d.id, name: d.name, zone: d.zone, x: d.x, z: d.z, cost: d.cost, cleared: !!S.train.cleared[d.id] }; }); },
      enterDungeon: enterDungeon,
      exitDungeon: exitDungeon,
      sweepDungeon: sweepDungeon,
      openDungeonPanel: openDungeonPanel,
      getTrain: function () { return { stamina: S.res.stamina, expBook: S.res.expBook, ascMat: S.res.ascMat, talentMat: S.res.talentMat, owned: S.owned, cleared: S.train.cleared }; },
      useExpBook: useExpBook,
      ascendChar: ascendChar,
      upSkill: upSkill,
      getTracker: function () { return $('#quest-tracker').textContent; },
      getBuffText: function () { return $('#buff-hud').textContent; },
      getPower: function (id) { return charPower(id); },
      resetSave: function () { skipSave = true; localStorage.removeItem(SAVE_KEY); location.reload(); },
      buildSaveFile: function () { return buildSaveFile(); },
      verifySaveFile: function (obj) { return verifySaveFile(obj); },
      importSaveText: function (text, noReload) { return importSaveText(text, noReload); },
      saveSignOf: function (obj) { return signOf(obj); },
      saveSealOf: function (obj) { return sealOf(obj); },
      getStoredSave: function () { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } },
      toggleUi: function () { S.uiHidden = !S.uiHidden; applyUiHidden(); },
      getMC: function () { return { name: S.mc.name, gender: S.mc.gender, team: S.team, active: S.active, sel: S.charSel }; },
      setMCName: function (n) { setMCName(n); },
      setMCGender: function (g) { setMCGender(g); },
      pickChar: function (id) { S.charSel = id; renderPanel(); },
      getArtState: function () {
        return Object.keys(ART).map(function (k) { return { path: k, ok: !!ART[k], w: ART[k] ? ART[k].width : 0 }; });
      },
      // 深潜肉鸽（只读 + 导航；不提供改资源/跳层的作弊接口）
      getRogueState: function () { return run ? { wave: run.wave, level: run.level, exp: run.exp, shards: run.shards, cards: run.cards.slice(), stat: Object.assign({}, run.stat), silentCount: run.silentCount, echoCount: run.echoCount, memoryCount: run.memoryCount, ended: run.ended } : null; },
      getRogueCards: function () { return C.rogue.cards.map(function (c) { return { id: c.id, name: c.name, cls: c.cls, rarity: c.rarity }; }); },
      getRogueShop: function () { return C.rogue.shop.map(function (s) { return { key: s.key, name: s.name, price: s.price, limit: s.limit }; }); },
      getRogueRewards: function () { return C.rogue.rewards.slice(); },
      enterRogue: enterRogue,
      openRogueShop: openRogueShop,
      getHeroArtUrl: function () { var c = byId(S.charSel); return c ? artPathOf(c) : ''; },
      getSpriteMapSize: function () { return playerSprite && playerSprite.material.map ? [playerSprite.material.map.image.width, playerSprite.material.map.image.height] : null; },
      // 收容 / 档案 / 牧场 / 回声带
      getContain: function () {
        return {
          owned: JSON.parse(JSON.stringify(S.contain.owned)), active: S.contain.active, nets: S.contain.nets,
          bonus: resonanceBonus(), dust: S.res.dust, species: C.resonance.species.length,
          produce: resProducePending()
        };
      },
      captureTest: function (rarity) {
        var sp = randomSpecies(rarity || 'common', 'surface');
        captureEntity(sp, true);
        return sp ? { key: sp.key, name: sp.name, rarity: sp.rarity } : null;
      },
      repairEntity: repairEntity, fuseEntity: fuseEntity, setAssist: setAssist,
      collectResProduce: collectResProduce, buyNet: buyNet,
      openRiftAt: function (i) {
        var node = activeNodes.filter(function (n) { return n.kind === 'rift'; })[i || 0];
        if (!node) return null;
        openRift(node);
        return { id: node.id, zone: node.zone };
      },
      riftThrow: riftThrow,
      getRiftState: function () { return riftState ? { id: riftState.id, integrity: riftState.integrity } : null; },
      getRanch: function () {
        return {
          cages: JSON.parse(JSON.stringify(S.ranch.cages)), mats: JSON.parse(JSON.stringify(S.ranch.mats)),
          info: C.ranch.cages.map(function (c) { var i = cageInfo(c.id); return { id: c.id, name: i ? i.sp.name : null, stored: i ? i.stored : 0 }; })
        };
      },
      assignCage: assignCage, collectCage: collectCage, exchangeRanch: exchangeRanch,
      advanceRanch: function (ms) {
        Object.keys(S.ranch.cages).forEach(function (id) { S.ranch.cages[id].last -= ms; });
        save(true); renderPanel();
      },
      getArchive: function () {
        var done = Object.keys(S.archive.done).length;
        return { done: done, total: C.archive.entries.length, sets: S.archive.sets, entries: C.archive.entries.map(function (e) { return { id: e.id, cat: e.cat, name: e.name, cur: archiveValue(e.type), target: e.target, done: !!S.archive.done[e.id] }; }) };
      },
      checkArchive: checkArchive,
      getEcho: function () {
        return {
          explored: S.echo.explored, total: C.echoEvents.length, done: S.echo.done, visited: S.echo.visited,
          events: C.echoEvents.map(function (e) { return { id: e.id, name: e.name, x: e.x, z: e.z, cd: echoCdLeft(e), done: !!S.echo.done[e.id] }; })
        };
      },
      openEchoEvent: function (id) {
        var ev = echoEventById(id); var node = { eventId: id };
        if (!ev) return null;
        openEchoEvent(node);
        return { id: id, step: echoState ? echoState.step : null };
      },
      echoChoose: echoChoose,
      getAlly: function () { return rogueAlly ? { name: rogueAlly.sp.name, dmg: rogueAlly.dmg, x: +rogueAlly.g.position.x.toFixed(2) } : null; },
      getNewNodes: function () {
        return nodeMeshes.filter(function (g) { return g.userData.node && ['cage', 'rift', 'event'].indexOf(g.userData.node.kind) >= 0; })
          .map(function (g) { return { id: g.userData.node.id, kind: g.userData.node.kind, label: g.userData.node.label, visible: g.visible }; });
      }
    };
  }

  cineLayer = $('#cine-layer'); cineCaptionEl = $('#cine-caption');
  cineSkipBtn = $('#cine-skip'); cineFlash = $('#cine-flash');
  cineSkipBtn.onclick = skipCine;
  introVideoEl = $('#intro-video');
  // 视频开屏：点击画面呼出「跳过」按钮（若被暂停则恢复播放）；点跳过 → 进标题
  cineLayer.addEventListener('click', function (e) {
    if (!videoIntroActive) return;
    if (e.target === cineSkipBtn) return;
    cineSkipBtn.style.display = 'block';
    if (introVideoEl && introVideoEl.paused) {
      try { introVideoEl.play(); } catch (err) {}
    }
  });
  if (introVideoEl) {
    introVideoEl.addEventListener('ended', function () { finishVideoIntro(); });
    introVideoEl.addEventListener('error', function () { finishVideoIntro(); });
  }
  bindUI();
  applyUiHidden();
  // file:// 下浏览器会拦截立绘（跨域），导致大世界退化为程序化纸片人；提示改用本地服务器
  if (location.protocol === 'file:') {
    setTimeout(function () {
      toast('本地预览请用 http 打开（双击「本地预览.cmd」），file:// 方式立绘无法绑定', 'red');
    }, 2600);
  }
  initThree();
  artBooted = true;
  syncNetTime();
  applyMCName();
  // 预载剧情角色立绘（其余角色走到哪加载到哪）
  C.characters.forEach(function (c) {
    if (c.story) { if (c.artM) loadArt(c.artM); if (c.artF) loadArt(c.artF); if (c.art) loadArt(c.art); }
  });
  // 已拥有角色的立绘在首屏稳定后后台预载，避免首次打开角色页 / 置换结果时先闪一帧纸片人
  setTimeout(function () {
    Object.keys(S.owned || {}).forEach(function (id) {
      var c = byId(id);
      if (!c) return;
      var p = artPathOf(c);
      if (p) loadArt(p);
    });
  }, 1200);
  setTab('home');
  wireTitle();
  animate();
  // 每次打开游戏先播放视频开屏，结束 / 跳过后进入标题画面
  setTimeout(startVideoIntro, 320);
  setTimeout(function () { toast('原型已就绪：WASD 移动 · 左键普攻 · 右键小技 · Q 大招 · E 交互 · 空格闪避 · Tab 环形菜单', 'gold'); }, 9000);
})();
