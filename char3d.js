/* char3d.js — voxel-style 3D map characters built from reference art.
 * Replaces the flat 2D portrait sprites shown ON THE MAP ONLY.
 * UI portraits (dialog/panels) are untouched.
 * Exposes window.Char3D.
 */
(function () {
  'use strict';
  var THREE = window.THREE;
  if (!THREE) return;

  // ---- shared, cached materials -----------------------------------------
  var matCache = {};
  function M(hex, opts) {
    opts = opts || {};
    var key = hex + (opts.emissive ? '|e' + opts.emissive : '') + (opts.outline ? '|o' : '');
    if (!matCache[key]) {
      matCache[key] = new THREE.MeshLambertMaterial({
        color: new THREE.Color(hex),
        emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
        transparent: !!opts.transparent,
        opacity: opts.opacity != null ? opts.opacity : 1
      });
    }
    return matCache[key];
  }
  // darker / lighter variants for shading
  function shade(hex, amt) { // amt -1..1
    var c = new THREE.Color(hex);
    var hsl = {}; c.getHSL(hsl);
    hsl.l = Math.max(0, Math.min(1, hsl.l + amt));
    return '#' + new THREE.Color().setHSL(hsl.h, hsl.s, hsl.l).getHexString();
  }

  // ---- geometry helpers --------------------------------------------------
  function mk(geo, mat, x, y, z) {
    var m = new THREE.Mesh(geo, mat);
    if (x != null) m.position.set(x, y || 0, z || 0);
    return m;
  }
  function box(w, h, d, mat, x, y, z) { return mk(new THREE.BoxGeometry(w, h, d), mat, x, y, z); }
  function cyl(rt, rb, h, seg, mat, x, y, z) {
    var m = mk(new THREE.CylinderGeometry(rt, rb, h, seg || 6), mat, x, y, z);
    return m;
  }
  function sph(r, mat, x, y, z, seg) { return mk(new THREE.SphereGeometry(r, seg || 6, seg || 5), mat, x, y, z); }
  function cone(r, h, seg, mat, x, y, z) { return mk(new THREE.ConeGeometry(r, h, seg || 5), mat, x, y, z); }

  // outline shell (BackSide, slightly larger) — cheap pixel-art cel edge
  function addOutline(parent, geo, color, k, y) {
    var m = new THREE.Mesh(geo, M(color, { outline: true }));
    m.material.side = THREE.BackSide;
    var s = 1 + (k || 0.06);
    m.scale.set(s, s, s);
    if (y != null) m.position.y = y; // 描边壳默认在父组原点，需要手动对齐到实体中心
    parent.add(m);
    return m;
  }
  function outlinedBox(parent, w, h, d, fill, edge, x, y, z) {
    var g = new THREE.Group();
    g.add(box(w, h, d, M(fill), 0, 0, 0));
    addOutline(g, new THREE.BoxGeometry(w, h, d), edge || 0x000000, 0.05);
    if (x != null) g.position.set(x, y, z);
    parent.add(g);
    return g;
  }

  // ---- per-character config (colors authored from the reference images) --
  // fields: hair, hairStyle, outfit, outfit2, accent, skin, eyes, body, prop, scale, face
  // 额外结构字段：build(体型 slim/normal/wide/big) / hat(帽饰) / cape(披风) / pads(肩甲) / robe(长衣摆)
  var CFG = {
    mc_f:  { hair:0xd9dde6, hairStyle:'long',  outfit:0x16161d, outfit2:0x2a2a36, accent:0x9b6bff, skin:0xe8c9a8, eyes:0x6a4ab0, prop:'crystal', scale:1.0, build:'slim', robe:true },
    mc_m:  { hair:0xc9ccd4, hairStyle:'medium',outfit:0x16161d, outfit2:0x23232e, accent:0x9b6bff, skin:0xd9b894, eyes:0x5a86c8, prop:'crystal', scale:1.02, build:'normal', robe:true },
    bailu: { hair:0x1a1a20, hairStyle:'long',  outfit:0x5a4870, outfit2:0x8a8494, accent:0x7ad0a0, skin:0xe2be9a, eyes:0x3a6a4a, prop:'potions', scale:0.98, build:'slim', robe:true, cape:0x3a3048 },
    banfen:{ hair:0x3a2a55, hairStyle:'long',  outfit:0x14131c, outfit2:0x2a2438, accent:0xb070ff, skin:0xe6c6a4, eyes:0x7a4aa0, prop:'mirror', scale:0.98, build:'slim', robe:true, cape:0x1a1428 },
    sicheng:{hair:0x15151b, hairStyle:'bun',   outfit:0x525a66, outfit2:0x2c3038, accent:0xc9a24a, skin:0xdcb892, eyes:0x4a5060, prop:'scale', scale:1.0, build:'wide', robe:true, pads:0xc9a24a },
    cesier:{ hair:0x1a1a22, hairStyle:'streak',outfit:0x8a8a96, outfit2:0x15151b, accent:0xffd24a, skin:0xe0bfa0, eyes:0xffd24a, eyes2:0x9b6bff, prop:'shard', scale:1.0, build:'normal', cape:0x15151b },
    fusong:{ hair:0xb8bcc4, hairStyle:'skull', outfit:0x42536e, outfit2:0x2a3344, accent:0xd9b44a, skin:0xc8ccd4, eyes:0x6a86c8, prop:'book', scale:1.0, body:'robot', build:'wide' },
    cigu:  { hair:0xe2e2ea, hairStyle:'bun',   outfit:0x7a5a8a, outfit2:0x6a7a88, accent:0x6ab8ff, skin:0xe0c0a0, eyes:0x4a6a9a, prop:'crystal_hand', scale:0.95, build:'slim', robe:true },
    shiyin:{ hair:0x1a1a20, hairStyle:'short_flower', outfit:0x30343e, outfit2:0x15161c, accent:0x9be0c0, skin:0xe4c4a2, eyes:0x4a7a6a, prop:'bottles', scale:0.98, build:'slim', cape:0x30343e },
    wuyan: { hair:0x15151b, hairStyle:'long',  outfit:0x22242b, outfit2:0x6a6a72, accent:0xc8b890, skin:0xdcb892, eyes:0x3a3a44, prop:'tablet', scale:1.0, face:'stitched', robe:true, cape:0x1a1a20 },
    moxi:  { hair:0x15151b, hairStyle:'crown', outfit:0x17171e, outfit2:0x2a2030, accent:0xb8945a, skin:0xdcb892, eyes:0x7a4aa0, prop:'crown', scale:1.0, build:'wide', robe:true },
    zhe:   { hair:0x15151b, hairStyle:'glasses',outfit:0xc2c6d0, outfit2:0x2a2f3a, accent:0x9b6bff, skin:0xe0bfa0, eyes:0x3a3a44, prop:'book_float', scale:1.0, build:'slim', robe:true },
    chenzhong:{hair:0x15151b,hairStyle:'long', outfit:0x262a34, outfit2:0x14141a, accent:0x9b6bff, skin:0xd8b088, eyes:0x9b6bff, prop:'bell', scale:1.05, build:'big', pads:0x3a3350, cape:0x14141a, robe:true },
    louke: { hair:0xa8a8b0, hairStyle:'beard_cap', outfit:0x543a66, outfit2:0x3a2a48, accent:0xd9b44a, skin:0xd8b088, eyes:0x4a5060, prop:'pocketwatch', scale:1.0, build:'wide', hat:'cap', robe:true, cape:0x3a2a48 },
    yannv: { hair:0xe8eef6, hairStyle:'ponytail', outfit:0x8aa0b0, outfit2:0x5a6a78, accent:0xcfe6ff, skin:0xe2c4a4, eyes:0x5a86a8, prop:'bowl', scale:1.0, build:'slim', hat:'bamboo', robe:true },
    chengtuo:{hair:0x15151b,hairStyle:'bald_big', outfit:0x2a2a30, outfit2:0x3a3a42, accent:0x9b6bff, skin:0xc89870, eyes:0x3a3a44, prop:'crate', scale:1.15, body:'big', build:'big', pads:0x3a3a42 },
    kongweng:{hair:0x2a2a32,hairStyle:'messy', outfit:0x2a3040, outfit2:0x141822, accent:0x6ab8ff, skin:0xd8b088, eyes:0x3a4a6a, prop:'urn', scale:1.0, build:'wide', robe:true },
    zhiyuan:{hair:0x7a5a9a,hairStyle:'twin',  outfit:0x9ab0d8, outfit2:0x7a5a9a, accent:0xb070ff, skin:0xe4c4a2, eyes:0x5a5a8a, prop:'kite', scale:0.98, build:'slim', robe:true },
    zhishuang:{hair:0xf0f0f4,hairStyle:'braids', outfit:0xe6e6ee, outfit2:0xc8c8d4, accent:0x9ab0c8, skin:0xe6c6a4, eyes:0x4a5060, prop:'needle', scale:1.0, build:'slim', hat:'veil', robe:true },
    boss:  { hair:0xd8dce4, hairStyle:'none',  outfit:0xd8dce4, outfit2:0xa8aeb8, accent:0x9b6bff, skin:0xc8ccd4, eyes:0x9b6bff, prop:'none', scale:1.5, body:'faceless', build:'big' },
    weide: { hair:0xe2e2ea, hairStyle:'beard_long', outfit:0xc8a878, outfit2:0x8a6a48, accent:0x9b6bff, skin:0xd8b088, eyes:0x3a3a44, prop:'cook', scale:1.0, build:'wide', hat:'chef', robe:true },
    aila:  { hair:0xeaeaf0, hairStyle:'side',  outfit:0xe8e8ee, outfit2:0xc9a24a, accent:0xffe27a, skin:0xe8c6a4, eyes:0x5a7aa8, prop:'lantern', scale:1.0, build:'slim', robe:true },
    liya:  { hair:0xd8c088, hairStyle:'long',  outfit:0xe0e0e8, outfit2:0xaac0d0, accent:0x8ec8e8, skin:0xe6c6a4, eyes:0x5a86b8, prop:'ice', scale:1.0, build:'slim', robe:true },
    mona:  { hair:0x15151b, hairStyle:'bun',   outfit:0x6a6a72, outfit2:0x1a1a20, accent:0xe0203a, skin:0xe0c0a0, eyes:0xff2030, prop:'compass', scale:0.98, build:'slim' },
    lailun:{ hair:0x5a3a22, hairStyle:'beard_short', outfit:0x5a4030, outfit2:0x3a5a3a, accent:0x9b6bff, skin:0xc89870, eyes:0x3a3a44, prop:'pickaxe', scale:1.02, build:'wide', hat:'miner' },
    nilv:  { hair:0x15151b, hairStyle:'hat',   outfit:0x16161d, outfit2:0x2a2a36, accent:0xc8b890, skin:0xe0c0a0, eyes:0x3aa050, prop:'banner', scale:1.02, build:'wide', cape:0x14141a, robe:true }
  };
  // sui has no reference image — derive from game config colors
  function fallbackCfg(char) {
    var c1 = (char && char.c1) ? char.c1 : 0x9a8bd8;
    var c2 = (char && char.c2) ? char.c2 : 0x15121f;
    return { hair:0x1a1a22, hairStyle:'short', outfit:c2, outfit2:shade(c2, 0.10), accent:c1, skin:0xe0c0a0, eyes:0x3a3a44, prop:'none', scale:1.0 };
  }

  // ---- 溺域衣装（皮肤）：只覆盖主控角色的外观，配色取自“皮肤建模”参考图 ----
  var SKINS = {
    spring: { // 春分 · 记忆萌芽：藤蔓冠 + 墨绿披风
      f: { hair:0xdfe3e8, hairStyle:'long',   outfit:0xa9c9bb, outfit2:0xe8eeea, accent:0x5aa06a, belt:0x1c2024, eyes:0x8a6fc0, prop:'vines', robe:true, hat:'flowercrown', cape:0x2a3a30 },
      m: { hair:0xd7dbe2, hairStyle:'medium', outfit:0x8fc4ac, outfit2:0xe4ebe7, accent:0x4a9460, belt:0x1c2024, eyes:0x3aa080, prop:'vines', robe:true, hat:'flowercrown', cape:0x1c2024 }
    },
    summer: { // 夏日祭 · 残响花火：发簪 + 背后的和服大蝴蝶结
      f: { hair:0xe2e3ea, hairStyle:'long',   outfit:0x3a2c56, outfit2:0x6a4a8a, accent:0xc8a0e0, belt:0xb03038, eyes:0x8a6fc0, prop:'lanterns', robe:true, hat:'kanzashi', back:'ribbon' },
      m: { hair:0xdde0e8, hairStyle:'medium', outfit:0x2f2548, outfit2:0x4a3a68, accent:0xc8a0e0, belt:0x2a2234, eyes:0x8a6fc0, prop:'lanterns', robe:true, hat:'kanzashi', back:'ribbon' }
    },
    eclipse: { // 蚀月祭 · 残响裹尸
      f: { hair:0xe6e8ee, hairStyle:'long',   outfit:0x14141a, outfit2:0x241a34, accent:0x8a4ae0, belt:0x0e0e14, eyes:0x9b6bff, prop:'wings', horns:true, robe:true },
      m: { hair:0xe0e2ea, hairStyle:'medium', outfit:0x101016, outfit2:0x221630, accent:0x8a4ae0, belt:0x0e0e14, eyes:0x9b6bff, prop:'scythe', hood:true, robe:true }
    },
    christmas: { // 圣诞 · 沉没钟声
      f: { hair:0xe8eaf0, hairStyle:'long',   outfit:0x2a2a3a, outfit2:0xf0f0f4, accent:0xc02a3a, belt:0x8a1420, eyes:0x9b6bff, prop:'bells', antlers:true, robe:true },
      m: { hair:0xe4e6ee, hairStyle:'medium', outfit:0x1f5a3a, outfit2:0x14141a, accent:0xc02a3a, belt:0xc02a3a, eyes:0x9b6bff, prop:'bells', antlers:true, robe:true }
    },
    newyear: { // 新年 · 无人祭奠：偏蓝靛蓝和服 + 白毛领 + 金发笄 + 糖葫芦
      f: { hair:0xe2e3ea, hairStyle:'long',   outfit:0x24406e, outfit2:0x4a6cb0, accent:0xd8b45a, belt:0xe8ecf4, eyes:0x8a6fc0, prop:'tassel', robe:true, hat:'goldpin', fur:0xf0f0f4, hold:'tanghulu' },
      m: { hair:0xdce0e8, hairStyle:'medium', outfit:0x22385f, outfit2:0x3f5e9e, accent:0xd8b45a, belt:0xe8ecf4, eyes:0x8a6fc0, prop:'tassel', robe:true, hat:'goldpin', fur:0xf0f0f4, hold:'tanghulu' }
    }
  };
  var skinId = ''; // 当前穿着的衣装 id（仅主控角色生效）

  function cfgFor(char) {
    var slug = slugOf(char);
    var base = CFG[slug] || fallbackCfg(char);
    if (base && (slug === 'mc_f' || slug === 'mc_m') && skinId && SKINS[skinId]) {
      var ov = SKINS[skinId][slug === 'mc_m' ? 'm' : 'f'];
      if (ov) {
        var merged = {}, k;
        for (k in base) merged[k] = base[k];
        for (k in ov) merged[k] = ov[k];
        merged.slug = slug + '@' + skinId;
        return merged;
      }
    }
    return base;
  }
  function slugOf(char) {
    if (!char) return null;
    if (char.id === 'mc' || char.isMc) {
      var g = (window.GAME_CONFIG && window.GAME_CONFIG.mc) ? window.GAME_CONFIG.mc.gender : 'f';
      return g === 'm' ? 'mc_m' : 'mc_f';
    }
    var art = char.art || char.artF || char.artM;
    if (!art) return char.id;
    return art.split('/').pop().replace(/\.[^.]+$/, '');
  }

  // ---- blank transparent texture for hiding the anchor sprite portrait --
  var blankTex = null;
  function getBlank() {
    if (!blankTex) {
      var c = document.createElement('canvas'); c.width = c.height = 2;
      blankTex = new THREE.CanvasTexture(c);
      blankTex.needsUpdate = true;
    }
    return blankTex;
  }

  // ---- hair / head builders ---------------------------------------------
  function buildHead(rig, cfg) {
    var headY = 2.32;
    var skin = M(cfg.skin);
    var hair = M(cfg.hair);
    var head, headGroup = new THREE.Group();
    if (cfg.body === 'faceless') {
      head = box(0.46, 0.5, 0.46, M(0xd8dce4), 0, headY, 0);
      headGroup.add(head);
      addOutline(headGroup, new THREE.BoxGeometry(0.46, 0.5, 0.46), 0x1a1a22, 0.05, headY);
      // purple cracks
      var crack = box(0.04, 0.34, 0.01, M(0x9b6bff, { emissive: 0x4a1a6a }), 0, headY, 0.24);
      headGroup.add(crack);
      rig.add(headGroup);
      rig.userData.parts.head = headGroup;
      return;
    }
    if (cfg.body === 'robot') {
      // metal skull head
      head = box(0.44, 0.46, 0.44, M(0xb0b4bc), 0, headY, 0);
      headGroup.add(head);
      addOutline(headGroup, new THREE.BoxGeometry(0.44, 0.46, 0.44), 0x1a1a22, 0.05, headY);
      // eye sockets glowing
      headGroup.add(box(0.10, 0.06, 0.02, M(0x6a86c8, { emissive: 0x3a4a8a }), -0.1, headY + 0.02, 0.23));
      headGroup.add(box(0.10, 0.06, 0.02, M(0x6a86c8, { emissive: 0x3a4a8a }), 0.1, headY + 0.02, 0.23));
      // jaw seam
      headGroup.add(box(0.4, 0.02, 0.02, M(0x4a5060), 0, headY - 0.1, 0.23));
      rig.add(headGroup);
      rig.userData.parts.head = headGroup;
      // a top plate
      headGroup.add(box(0.46, 0.08, 0.46, M(0x8a8e96), 0, headY + 0.24, 0));
      return;
    }
    // normal head
    head = box(0.42, 0.42, 0.42, skin, 0, headY, 0);
    headGroup.add(head);
    addOutline(headGroup, new THREE.BoxGeometry(0.42, 0.42, 0.42), 0x1a1a22, 0.05, headY);
    // eyes
    var eyeCol = M(cfg.eyes || 0x2a2a34, (cfg.eyes && (cfg.eyes === 0xff2030 || cfg.eyes === 0x9b6bff)) ? { emissive: shade(cfg.eyes, -0.3) } : {});
    headGroup.add(box(0.07, 0.07, 0.02, eyeCol, -0.1, headY + 0.02, 0.22));
    if (cfg.eyes2) headGroup.add(box(0.07, 0.07, 0.02, M(cfg.eyes2), 0.1, headY + 0.02, 0.22));
    else headGroup.add(box(0.07, 0.07, 0.02, eyeCol, 0.1, headY + 0.02, 0.22));
    // mouth
    if (cfg.face === 'stitched') {
      headGroup.add(box(0.16, 0.02, 0.02, M(0x3a2a2a), 0, headY - 0.1, 0.22));
      for (var i = -2; i <= 2; i++) headGroup.add(box(0.02, 0.05, 0.02, M(0x6a4a4a), i * 0.04, headY - 0.1, 0.22));
    } else {
      headGroup.add(box(0.1, 0.02, 0.02, M(0x7a3a3a), 0, headY - 0.1, 0.22));
    }
    // glasses
    if (cfg.hairStyle === 'glasses') {
      headGroup.add(box(0.16, 0.1, 0.02, M(0x1a1a22), -0.09, headY + 0.03, 0.23));
      headGroup.add(box(0.16, 0.1, 0.02, M(0x1a1a22), 0.09, headY + 0.03, 0.23));
    }
    rig.add(headGroup);
    rig.userData.parts.head = headGroup;

    // ---- hair ----
    var hs = cfg.hairStyle;
    function addHairBox(w, h, d, x, y, z) { headGroup.add(box(w, h, d, hair, x, y, z)); }
    // base top + back hair
    addHairBox(0.46, 0.12, 0.46, 0, headY + 0.24, 0);
    addHairBox(0.46, 0.30, 0.12, 0, headY + 0.02, -0.18);
    if (hs === 'long' || hs === 'streak') {
      addHairBox(0.46, 0.7, 0.14, 0, headY - 0.2, -0.22);
      addHairBox(0.12, 0.55, 0.14, -0.24, headY - 0.15, -0.18);
      addHairBox(0.12, 0.55, 0.14, 0.24, headY - 0.15, -0.18);
    }
    if (hs === 'long') {
      // bangs
      addHairBox(0.40, 0.10, 0.08, 0, headY + 0.18, 0.20);
      addHairBox(0.14, 0.24, 0.08, -0.16, headY + 0.05, 0.20);
      addHairBox(0.14, 0.24, 0.08, 0.16, headY + 0.05, 0.20);
    }
    if (hs === 'medium') {
      addHairBox(0.42, 0.20, 0.16, 0, headY + 0.08, -0.18);
      addHairBox(0.40, 0.08, 0.08, 0, headY + 0.18, 0.20);
    }
    if (hs === 'streak') {
      addHairBox(0.06, 0.5, 0.10, 0.18, headY, -0.20); // white streak
      headGroup.add(box(0.06, 0.5, 0.10, M(0xf0f0f4), 0.18, headY, -0.20));
    }
    if (hs === 'bun') {
      addHairBox(0.2, 0.2, 0.2, 0, headY + 0.30, -0.06);
    }
    if (hs === 'twin') {
      addHairBox(0.18, 0.5, 0.18, -0.28, headY - 0.05, -0.04);
      addHairBox(0.18, 0.5, 0.18, 0.28, headY - 0.05, -0.04);
      addHairBox(0.10, 0.3, 0.10, -0.30, headY - 0.32, -0.04);
      addHairBox(0.10, 0.3, 0.10, 0.30, headY - 0.32, -0.04);
      // ribbons
      headGroup.add(box(0.14, 0.05, 0.05, M(cfg.accent), -0.28, headY + 0.22, 0));
      headGroup.add(box(0.14, 0.05, 0.05, M(cfg.accent), 0.28, headY + 0.22, 0));
    }
    if (hs === 'short_flower') {
      addHairBox(0.40, 0.10, 0.08, 0, headY + 0.18, 0.20);
      // white flower
      headGroup.add(box(0.12, 0.12, 0.05, M(0xf0f0f4), -0.2, headY + 0.2, 0.2));
      headGroup.add(box(0.05, 0.05, 0.02, M(cfg.accent), -0.2, headY + 0.2, 0.23));
    }
    if (hs === 'glasses') {
      addHairBox(0.40, 0.10, 0.08, 0, headY + 0.18, 0.20);
      addHairBox(0.42, 0.18, 0.14, 0, headY + 0.06, -0.18);
    }
    if (hs === 'messy') {
      for (var a = 0; a < 6; a++) {
        var ang = (a / 6) * Math.PI * 2;
        addHairBox(0.10, 0.18, 0.10, Math.cos(ang) * 0.18, headY + 0.26 + (a % 2) * 0.06, Math.sin(ang) * 0.18);
      }
    }
    if (hs === 'crown') {
      var crown = new THREE.Group();
      crown.add(box(0.44, 0.10, 0.44, M(0x1a1a22), 0, headY + 0.28, 0));
      for (var b = 0; b < 6; b++) crown.add(box(0.08, 0.18, 0.08, M(0x1a1a22), -0.18 + b * 0.072, headY + 0.40, 0));
      crown.add(box(0.10, 0.10, 0.02, M(0x9b6bff), 0, headY + 0.30, 0.22));
      rig.add(crown); crown.position.set(0, 0, 0);
      headGroup.add(crown); // attach to head group? simpler add to headGroup
    }
    if (hs === 'hat') {
      // top hat
      headGroup.add(box(0.42, 0.08, 0.42, M(0x14141a), 0, headY + 0.24, 0));
      headGroup.add(box(0.30, 0.26, 0.30, M(0x14141a), 0, headY + 0.41, 0));
      headGroup.add(box(0.30, 0.04, 0.06, M(0x3a2a2a), 0, headY + 0.32, 0.16));
    }
    if (hs === 'beard_long' || hs === 'beard_short' || hs === 'beard_cap') {
      var bl = hs === 'beard_short' ? 0.22 : 0.38;
      headGroup.add(box(0.30, bl, 0.16, M(0xe2e2ea), 0, headY - 0.18 - bl / 2 + 0.22, 0.18));
      if (hs === 'beard_cap') headGroup.add(box(0.30, 0.14, 0.30, M(0x543a66), 0, headY + 0.28, 0));
    }
    if (hs === 'bald_big') {
      // no hair, just a bit of stubble
      headGroup.add(box(0.30, 0.04, 0.02, M(0x2a2a30), 0, headY - 0.14, 0.22));
    }
    if (hs === 'ponytail') {
      addHairBox(0.42, 0.16, 0.42, 0, headY + 0.24, 0);
      addHairBox(0.42, 0.26, 0.12, 0, headY + 0.02, -0.18);
      addHairBox(0.16, 0.9, 0.16, 0, headY - 0.32, -0.26);
      headGroup.add(box(0.20, 0.06, 0.20, M(cfg.accent), 0, headY + 0.18, -0.26));
      addHairBox(0.40, 0.09, 0.08, 0, headY + 0.17, 0.20);
    }
    if (hs === 'side') {
      addHairBox(0.43, 0.14, 0.43, 0, headY + 0.24, 0);
      addHairBox(0.16, 0.62, 0.14, 0.22, headY - 0.16, 0.10);
      addHairBox(0.40, 0.09, 0.08, 0, headY + 0.16, 0.20);
    }
    if (hs === 'ahoge') {
      addHairBox(0.44, 0.13, 0.44, 0, headY + 0.24, 0);
      addHairBox(0.40, 0.10, 0.10, 0, headY + 0.14, 0.20);
      var ah = box(0.05, 0.28, 0.05, hair, 0.02, headY + 0.46, 0.02); ah.rotation.z = 0.5; headGroup.add(ah);
    }
    if (hs === 'braids') {
      addHairBox(0.46, 0.14, 0.46, 0, headY + 0.24, 0);
      addHairBox(0.46, 0.32, 0.12, 0, headY + 0.02, -0.18);
      addHairBox(0.09, 0.62, 0.09, -0.22, headY - 0.27, 0.16);
      addHairBox(0.09, 0.62, 0.09, 0.22, headY - 0.27, 0.16);
      headGroup.add(box(0.10, 0.05, 0.10, M(cfg.accent), -0.22, headY - 0.56, 0.16));
      headGroup.add(box(0.10, 0.05, 0.10, M(cfg.accent), 0.22, headY - 0.56, 0.16));
    }
    if (hs === 'wolf') {
      addHairBox(0.46, 0.16, 0.46, 0, headY + 0.25, 0);
      for (var w = 0; w < 7; w++) {
        var sp = box(0.10, 0.22, 0.10, hair, -0.21 + (w % 4) * 0.14, headY + 0.30 + (w > 3 ? 0.05 : 0), -0.04);
        sp.rotation.z = (w % 2 ? 0.35 : -0.35);
        headGroup.add(sp);
      }
      addHairBox(0.44, 0.60, 0.14, 0, headY - 0.18, -0.20);
    }
    if (hs === 'none') {
      // faceless handled above; nothing
    }
  }

  // ---- 帽子 / 头饰：让每个角色的剪影一眼能分辨 ----
  function buildHat(rig, P, cfg) {
    var hs = cfg.hat; if (!hs) return;
    var hg = P.head || rig;
    var hy = 2.32;
    if (hs === 'straw' || hs === 'bamboo') {
      var r = hs === 'bamboo' ? 0.42 : 0.36;
      hg.add(cyl(r, r + 0.06, 0.06, 10, M(0xc8b070), 0, hy + 0.30, 0));
      hg.add(cyl(0.10, 0.20, 0.18, 8, M(0xb09a5e), 0, hy + 0.42, 0));
      hg.add(box(0.05, 0.05, 0.05, M(cfg.accent), 0, hy + 0.30, 0.36));
    } else if (hs === 'chef') {
      hg.add(cyl(0.18, 0.20, 0.16, 8, M(0xf0f0f4), 0, hy + 0.34, 0));
      hg.add(sph(0.20, M(0xf8f8fc), 0, hy + 0.48, 0, 7));
    } else if (hs === 'cap') {
      hg.add(box(0.44, 0.14, 0.44, M(cfg.accent), 0, hy + 0.30, 0));
      hg.add(box(0.40, 0.05, 0.20, M(shade(cfg.accent, -0.2)), 0, hy + 0.25, 0.26));
    } else if (hs === 'miner') {
      hg.add(box(0.46, 0.18, 0.46, M(0xd8b44a), 0, hy + 0.30, 0));
      hg.add(box(0.12, 0.10, 0.06, M(0xfff0a0, { emissive: 0xa08020 }), 0, hy + 0.30, 0.24));
    } else if (hs === 'tophat') {
      hg.add(box(0.50, 0.06, 0.50, M(0x14141a), 0, hy + 0.28, 0));
      hg.add(box(0.32, 0.30, 0.32, M(0x1a1a22), 0, hy + 0.46, 0));
      hg.add(box(0.32, 0.05, 0.06, M(cfg.accent), 0, hy + 0.36, 0.17));
    } else if (hs === 'veil') {
      hg.add(box(0.48, 0.20, 0.48, M(0xf0f0f4), 0, hy + 0.28, 0));
      hg.add(box(0.50, 0.60, 0.10, M(0xe8e8ee, { transparent: true, opacity: 0.5 }), 0, hy - 0.02, -0.24));
    } else if (hs === 'helmet') {
      hg.add(box(0.48, 0.22, 0.48, M(0x8a8e96), 0, hy + 0.28, 0));
      hg.add(box(0.06, 0.16, 0.30, M(0xb0b4bc), 0, hy + 0.28, 0.26));
    } else if (hs === 'flowercrown') {
      for (var fi = 0; fi < 7; fi++) {
        var fa = fi / 7 * Math.PI * 2;
        var fx1 = Math.cos(fa) * 0.22, fz1 = Math.sin(fa) * 0.22;
        hg.add(box(0.08, 0.08, 0.08, M(0xf0f4ee), fx1, hy + 0.24, fz1));
        hg.add(box(0.04, 0.04, 0.04, M(cfg.accent), fx1, hy + 0.27, fz1));
      }
      hg.add(box(0.42, 0.03, 0.03, M(0x4a9460), 0, hy + 0.26, 0.22));
    } else if (hs === 'kanzashi') {
      hg.add(box(0.10, 0.10, 0.06, M(0xf0e0f4), 0.26, hy + 0.16, 0.10));
      hg.add(box(0.06, 0.06, 0.04, M(cfg.accent), 0.26, hy + 0.18, 0.13));
      hg.add(box(0.02, 0.30, 0.02, M(cfg.accent), 0.30, hy - 0.02, 0.10));
      hg.add(box(0.05, 0.05, 0.05, M(0xffe27a), 0.30, hy - 0.18, 0.10));
    } else if (hs === 'goldpin') {
      hg.add(box(0.34, 0.04, 0.04, M(0xd8b45a), 0, hy + 0.26, 0.06));
      hg.add(box(0.08, 0.08, 0.04, M(0xffe27a, { emissive: 0x6a5010 }), 0.15, hy + 0.24, 0.12));
      hg.add(box(0.03, 0.16, 0.03, M(0xc02a3a), -0.14, hy + 0.18, 0.10));
    }
  }

  // ---- 手持物（目前用于新年的糖葫芦）----
  function buildHeld(P, cfg) {
    if (cfg.hold !== 'tanghulu' || !P.armR) return;
    var g = new THREE.Group();
    g.position.set(0.06, -0.9, 0.12);
    g.add(box(0.035, 1.0, 0.035, M(0xd8c8a0), 0, 0.35, 0)); // 竹签
    var red = M(0xd8202a, { emissive: 0x3a0508 });
    for (var i = 0; i < 4; i++) g.add(sph(0.085, red, 0, 0.28 + i * 0.17, 0, 8));
    P.armR.add(g);
  }

  // ---- body builder -----------------------------------------------------
  var AURAS = {}; // slug -> 锚定足印 id
  function setFootprints(map) { AURAS = map || {}; }

  var FOOT_KINDS = {
    ring: 0x4fb9cc, seal: 0x7a52c8, trail: 0x6aa8cc,
    halo: 0xc9a860, rift: 0x5a2a9c, scar: 0xcc6a44
  };
  function auraMat(hex, op) {
    return new THREE.MeshBasicMaterial({
      color: hex, transparent: true, opacity: op != null ? op : .26,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
  }
  // 用 canvas 画出带柔光/渐变的贴图，替代硬边低模几何，观感接近素材 html 里的光效
  var _texCache = {};
  function rgba(hex, a) {
    return 'rgba(' + ((hex >> 16) & 255) + ',' + ((hex >> 8) & 255) + ',' + (hex & 255) + ',' + a + ')';
  }
  function makeTex(key, draw) {
    if (_texCache[key]) return _texCache[key];
    var cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    var x = cv.getContext('2d');
    x.clearRect(0, 0, 256, 256);
    x.globalCompositeOperation = 'lighter';
    draw(x);
    var t = new THREE.CanvasTexture(cv);
    t.needsUpdate = true;
    _texCache[key] = t;
    return t;
  }
  function glowPlane(tex, size, op) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({
      map: tex, transparent: true, opacity: op != null ? op : .8,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    }));
    m.renderOrder = 5;
    return m;
  }
  function footTex(id) {
    var c = FOOT_KINDS[id];
    return makeTex('foot_' + id, function (x) {
      x.strokeStyle = rgba(c, .8); x.fillStyle = rgba(c, .8);
      x.shadowBlur = 16; x.shadowColor = rgba(c, .9);
      x.lineWidth = 3.5;
      var i, a;
      if (id === 'ring') {
        [96, 62].forEach(function (r, k) { x.globalAlpha = k ? .55 : .95; x.beginPath(); x.arc(128, 128, r, 0, Math.PI * 2); x.stroke(); });
        x.globalAlpha = .8;
        for (i = 0; i < 8; i++) { a = i / 8 * Math.PI * 2; x.beginPath(); x.arc(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116, 4.5, 0, Math.PI * 2); x.fill(); }
      } else if (id === 'seal') {
        x.globalAlpha = .85; x.beginPath();
        for (i = 0; i < 6; i++) { a = i / 6 * Math.PI * 2 - Math.PI / 2; var px = 128 + Math.cos(a) * 96, py = 128 + Math.sin(a) * 96; i ? x.lineTo(px, py) : x.moveTo(px, py); }
        x.closePath(); x.stroke();
        x.globalAlpha = .5; x.beginPath(); x.arc(128, 128, 52, 0, Math.PI * 2); x.stroke();
        x.globalAlpha = .7;
        for (i = 0; i < 6; i++) { a = i / 6 * Math.PI * 2; x.beginPath(); x.moveTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104); x.lineTo(128 + Math.cos(a) * 122, 128 + Math.sin(a) * 122); x.stroke(); }
      } else if (id === 'trail') {
        for (i = 0; i < 18; i++) { a = i / 18 * Math.PI * 2; x.globalAlpha = .35 + (i % 3) * .22; x.beginPath(); x.arc(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96, 3.5 + (i % 3) * 1.6, 0, Math.PI * 2); x.fill(); }
      } else if (id === 'halo') {
        x.globalAlpha = .9; x.beginPath(); x.arc(128, 128, 78, 0, Math.PI * 2); x.stroke();
        for (i = 0; i < 4; i++) { a = i / 4 * Math.PI * 2; x.save(); x.translate(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); x.rotate(a); x.globalAlpha = .5; x.beginPath(); x.ellipse(0, 0, 30, 11, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
      } else if (id === 'rift') {
        var g0 = x.createRadialGradient(128, 128, 4, 128, 128, 60);
        g0.addColorStop(0, 'rgba(30,6,48,.95)'); g0.addColorStop(1, 'rgba(30,6,48,0)');
        x.globalAlpha = 1; x.fillStyle = g0; x.beginPath(); x.arc(128, 128, 62, 0, Math.PI * 2); x.fill();
        x.strokeStyle = rgba(c, .85);
        for (i = 0; i < 3; i++) { x.globalAlpha = .75 - i * .16; x.lineWidth = 4 - i; x.beginPath(); x.arc(128, 128, 74 + i * 18, i * 1.9, i * 1.9 + Math.PI * 1.3); x.stroke(); }
      } else if (id === 'scar') {
        for (i = 0; i < 3; i++) {
          x.globalAlpha = .8 - i * .18; x.lineWidth = 4 - i;
          x.beginPath();
          for (var k = 0; k <= 12; k++) {
            var ang = 2.1 * i + k / 12 * Math.PI * 1.0;
            var rr = 66 + i * 22 + (k % 2 ? 5 : -5);
            var px2 = 128 + Math.cos(ang) * rr, py2 = 128 + Math.sin(ang) * rr;
            k ? x.lineTo(px2, py2) : x.moveTo(px2, py2);
          }
          x.stroke();
        }
      }
      x.globalAlpha = .18; x.beginPath(); x.arc(128, 128, 132, 0, Math.PI * 2); x.stroke();
      // 非对称的亮弧：让环形贴图旋转时能被看出来
      x.globalAlpha = .85; x.lineWidth = 3;
      x.beginPath(); x.arc(128, 128, 106, .22, 1.2); x.stroke();
      x.globalAlpha = .45; x.lineWidth = 2;
      x.beginPath(); x.arc(128, 128, 118, 2.05, 2.95); x.stroke();
    });
  }
  // 脚下光环：柔和渐变贴图 + 双层反向旋转，观感更接近素材 html
  function buildFootprint(id) {
    var c = FOOT_KINDS[id];
    if (c == null) return null;
    var g = new THREE.Group();
    g.position.y = .045;
    var t = footTex(id);
    var a = glowPlane(t, 1.9, .85); a.rotation.x = -Math.PI / 2; g.add(a);
    var b = glowPlane(t, 1.05, .5); b.rotation.x = -Math.PI / 2; b.position.y = .01; g.add(b);
    g.userData.rings = [a, b];
    g.userData.spin = .45;
    return g;
  }

  var BACKS = {}; // slug -> { id, c }
  function setBacks(map) { BACKS = map || {}; }
  var BACK_COLORS = {
    light: [0x6fc4d8, 0xa8d8e8, 0x8fa8e8, 0xd8e8f0],
    feather: [0xb8b0a0, 0xd8d0c0, 0x8a8a96, 0x6a7a8a],
    energy: [0x6a5ad8, 0x3aa8c8, 0xd05a9a, 0x8a7ae8],
    butterfly: [0xc07ab0, 0x7a8ad8, 0xd8a070, 0x70c0a8],
    stardust: [0xd8b878, 0xc8c8e8, 0xa8d8c8, 0xd8a8a8]
  };
  // 翅膀贴图：贝塞尔轮廓 + 渐变填充 + 羽线，替掉原先的方块/低模片
  function wingTex(id, c) {
    return makeTex('wing_' + id + '_' + c, function (x) {
      var i, a, r;
      if (id === 'butterfly') {
        [[0, -50, 72, 48], [0, 46, 54, 36]].forEach(function (q) {
          x.globalAlpha = .45; x.fillStyle = rgba(c, .5);
          x.beginPath(); x.ellipse(q[0], q[1], q[2], q[3], 0, 0, Math.PI * 2); x.fill();
          x.globalAlpha = .8; x.strokeStyle = rgba(c, .8); x.lineWidth = 2.2; x.stroke();
        });
      } else if (id === 'stardust') {
        for (i = 0; i < 52; i++) {
          a = Math.random() * Math.PI * 2; r = Math.random() * 104;
          x.globalAlpha = .25 + Math.random() * .6; x.fillStyle = rgba(c, 1);
          x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r * .85 - 6, 1.3 + Math.random() * 2.6, 0, Math.PI * 2); x.fill();
        }
      } else {
        x.beginPath();
        x.moveTo(-8, 98);
        x.bezierCurveTo(62, 82, 110, 10, 118, -98);
        x.bezierCurveTo(52, -66, 4, -6, -8, 98);
        x.closePath();
        if (id === 'energy') {
          x.globalAlpha = .38; x.fillStyle = rgba(c, .5); x.fill();
          x.globalAlpha = .9; x.strokeStyle = rgba(c, .85); x.lineWidth = 2.6; x.stroke();
          for (var k = 1; k < 4; k++) {
            x.globalAlpha = .55; x.beginPath(); x.moveTo(-4, 82); x.lineTo(-4 + k * 34, -8 - k * 18); x.stroke();
          }
        } else {
          var g1 = x.createLinearGradient(0, -98, 0, 98);
          g1.addColorStop(0, rgba(c, 0)); g1.addColorStop(.45, rgba(c, .55)); g1.addColorStop(1, rgba(c, .18));
          x.globalAlpha = 1; x.fillStyle = g1; x.fill();
          x.globalAlpha = .75; x.strokeStyle = rgba(c, .75); x.lineWidth = 2; x.stroke();
          for (var f = 0; f < 6; f++) {
            x.globalAlpha = .32; x.beginPath();
            x.moveTo(-2, 88 - f * 10);
            x.quadraticCurveTo(48, 18 - f * 16, 108 - f * 10, -88 + f * 16);
            x.stroke();
          }
        }
      }
      x.globalAlpha = .14; x.shadowBlur = 26; x.shadowColor = rgba(c, .9);
      x.strokeStyle = rgba(c, .7); x.lineWidth = 2;
      x.beginPath(); x.arc(128, 128, 118, 0, Math.PI * 2); x.stroke();
    });
  }
  // 回响背载：柔和渐变贴图翅膀（不再是低模片）
  function buildBack(spec) {
    var pal = BACK_COLORS[spec.id];
    if (!pal) return null;
    var c;
    if (typeof spec.c === 'string' && spec.c.charAt(0) === '#') {
      c = parseInt(spec.c.slice(1), 16);
      if (isNaN(c)) c = pal[0];
    } else {
      c = pal[(spec.c || 0) % pal.length];
    }
    var g = new THREE.Group();
    g.position.set(0, 1.22, -.34); // 模型正面为 +Z，背部在 -Z
    g.scale.set(1.5, 1.5, 1.5);
    var wings = [];
    function wingPivot(side) {
      var p = new THREE.Group();
      p.position.x = side * .12;
      g.add(p); wings.push(p); return p;
    }
    var pivots = { '-1': wingPivot(-1), '1': wingPivot(1) };
    function plane(parent, w, h, x, y, z, ry, rz, op) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), auraMat(c, op));
      m.position.set(x, y, z); m.rotation.y = ry || 0; m.rotation.z = rz || 0;
      m.renderOrder = 6; parent.add(m); return m;
    }
    var i, s, p;
    if (spec.id === 'light') {
      for (i = 0; i < 2; i++) {
        s = i ? 1 : -1; p = pivots[s];
        plane(p, .50, 1.15, s * .30, .28, 0, s * .45, s * .26, .24);
        plane(p, .34, .86, s * .46, .06, .02, s * .62, s * .18, .14);
      }
    } else if (spec.id === 'feather') {
      for (i = 0; i < 2; i++) {
        s = i ? 1 : -1; p = pivots[s];
        for (var j = 0; j < 3; j++) {
          plane(p, .20, .92 - j * .14, s * (.20 + j * .12), .10 + j * .05, j * .02, s * (.34 + j * .18), s * (.26 + j * .08), .28 - j * .06);
        }
      }
    } else if (spec.id === 'energy') {
      for (i = 0; i < 2; i++) {
        s = i ? 1 : -1; p = pivots[s];
        for (var k = 0; k < 3; k++) {
          var m = new THREE.Mesh(new THREE.ConeGeometry(.15 - k * .03, .92 - k * .16, 3), auraMat(c, .28));
          m.position.set(s * (.18 + k * .13), .12, k * .02);
          m.rotation.z = s * -1.32; m.rotation.y = s * .22; m.renderOrder = 6;
          p.add(m);
        }
      }
    } else if (spec.id === 'butterfly') {
      for (i = 0; i < 2; i++) {
        s = i ? 1 : -1; p = pivots[s];
        var up = new THREE.Mesh(new THREE.CircleGeometry(.34, 16), auraMat(c, .24));
        up.scale.set(1, .82, 1); up.position.set(s * .38, .28, 0); up.rotation.z = s * .5; up.rotation.y = s * .3;
        p.add(up);
        var lo = new THREE.Mesh(new THREE.CircleGeometry(.22, 16), auraMat(c, .18));
        lo.scale.set(1, .72, 1); lo.position.set(s * .30, -.16, 0); lo.rotation.z = s * -.42;
        p.add(lo);
      }
    } else if (spec.id === 'stardust') {
      for (i = 0; i < 26; i++) {
        var tt = i / 25, sd = i % 2 ? 1 : -1;
        var dot = new THREE.Mesh(new THREE.PlaneGeometry(.05, .05), auraMat(c, .18 + (i % 3) * .05));
        dot.position.set(sd * (.12 + Math.sin(tt * Math.PI) * .52), .52 - tt * 1.05, .02 + Math.sin(i) * .03);
        dot.renderOrder = 6; g.add(dot);
      }
    }
    g.userData.wings = wings;
    return g;
  }

  // ---- 洛奇/枫之谷式圆润小人（V 键第三档）--------------------------------
  var STYLE = 'voxel';
  function setStyle(s) { STYLE = s === 'smooth' ? 'smooth' : 'voxel'; }
  function smoothMat(hex) { return new THREE.MeshLambertMaterial({ color: hex }); }
  function buildSmooth(char) {
    var cfg = cfgFor(char);
    var root = new THREE.Group();
    var rig = new THREE.Group(); root.add(rig);
    var P = rig.userData.parts = {};
    var outfit = smoothMat(cfg.outfit), outfit2 = smoothMat(cfg.outfit2);
    var accent = smoothMat(cfg.accent), skin = smoothMat(cfg.skin);
    var hairM = smoothMat(cfg.hair), bootM = smoothMat(0x25252e);
    var w = (cfg.body === 'big' || cfg.build === 'big') ? 1.12 : 1.0;

    function leg(side) {
      var g = new THREE.Group(); g.position.set(side * .15 * w, .84, 0);
      g.add(mk(new THREE.CylinderGeometry(.105 * w, .125 * w, .52, 12), outfit2, 0, -.26, 0));
      g.add(mk(new THREE.BoxGeometry(.23 * w, .17, .34), bootM, 0, -.60, .05));
      var toe = mk(new THREE.SphereGeometry(.12 * w, 10, 8), bootM, 0, -.655, .17);
      toe.scale.set(1, .6, 1.1); g.add(toe);
      rig.add(g); return g;
    }
    P.legL = leg(-1); P.legR = leg(1);

    rig.add(mk(new THREE.CylinderGeometry(.21 * w, .25 * w, .62, 14), outfit, 0, 1.16, 0));
    rig.add(mk(new THREE.SphereGeometry(.23 * w, 14, 10), outfit, 0, 1.46, 0));
    rig.add(mk(new THREE.CylinderGeometry(.255 * w, .255 * w, .10, 14), accent, 0, .88, 0));

    function arm(side) {
      var g = new THREE.Group(); g.position.set(side * .27 * w, 1.42, 0);
      g.add(mk(new THREE.CylinderGeometry(.075, .085, .44, 10), outfit2, 0, -.22, 0));
      g.add(mk(new THREE.SphereGeometry(.085, 10, 8), skin, 0, -.47, 0));
      rig.add(g); return g;
    }
    P.armL = arm(-1); P.armR = arm(1);

    rig.add(mk(new THREE.CylinderGeometry(.08, .08, .10, 10), skin, 0, 1.56, 0));
    var headG = new THREE.Group(); headG.position.set(0, 1.98, 0); rig.add(headG); P.head = headG;
    var head = mk(new THREE.SphereGeometry(.40, 20, 16), skin, 0, 0, 0);
    head.scale.set(1, 1.04, .96); headG.add(head);

    var eyeM = smoothMat(0x2a2230);
    [-.14, .14].forEach(function (ex) {
      var e = mk(new THREE.SphereGeometry(.055, 10, 8), eyeM, ex, .02, .37);
      e.scale.set(1, 1.35, .5); headG.add(e);
    });

    headG.add(mk(new THREE.SphereGeometry(.425, 20, 16, 0, Math.PI * 2, 0, Math.PI * .58), hairM, 0, .03, 0));
    if (cfg.hairStyle === 'long') {
      headG.add(mk(new THREE.CylinderGeometry(.26, .17, .85, 12), hairM, 0, -.55, -.16));
    } else if (cfg.hairStyle === 'twin' || cfg.hairStyle === 'twintail') {
      [-1, 1].forEach(function (s) {
        var tw = mk(new THREE.SphereGeometry(.15, 10, 8), hairM, s * .40, -.05, -.08);
        tw.scale.set(.8, 1.4, .8); headG.add(tw);
      });
    } else if (cfg.hairStyle === 'spiky' || cfg.hairStyle === 'messy') {
      for (var i = 0; i < 5; i++) {
        var sp = mk(new THREE.ConeGeometry(.07, .18, 6), hairM, (i - 2) * .12, .40, -.02);
        sp.rotation.z = (i - 2) * .35; headG.add(sp);
      }
    }
    if (cfg.hat) {
      headG.add(mk(new THREE.CylinderGeometry(.46, .50, .07, 16), accent, 0, .24, 0));
      headG.add(mk(new THREE.CylinderGeometry(.26, .28, .20, 14), outfit2, 0, .33, 0));
    }
    // 背载与足印同样挂到圆润模型上
    var slug = slugOf(char);
    var auraId = AURAS[slug];
    if (auraId) { var ag = buildFootprint(auraId); if (ag) { root.add(ag); root.userData.aura = ag; } }
    var bs = BACKS[slug];
    if (bs) { var bg = buildBack(bs); if (bg) { root.add(bg); root.userData.back = bg; } }
    root.userData.rig = rig;
    root.userData.parts = P;
    root.userData.cfg = cfg;
    root.userData.height = 2.42;
    return root;
  }

  function buildModel(char) {
    return STYLE === 'smooth' ? buildSmooth(char) : buildVoxel(char);
  }

  function buildVoxel(char) {
    var cfg = cfgFor(char);
    var root = new THREE.Group();
    var rig = new THREE.Group();
    root.add(rig);
    rig.userData.parts = {};
    var P = rig.userData.parts;

    var outfit = M(cfg.outfit);
    var outfit2 = M(cfg.outfit2);
    var accent = M(cfg.accent);
    var skin = M(cfg.skin);
    // 体型：每个角色可以不同，避免所有人一个模子
    var BD = { slim: [0.62, 1.0], normal: [0.74, 1.0], wide: [0.86, 1.02], big: [0.94, 1.15] };
    var bd = BD[cfg.build || (cfg.body === 'big' ? 'big' : 'normal')] || BD.normal;
    var bodyW = bd[0], bodyH = bd[1];
    // 躯干厚度跟宽度走，保证从侧面看也是一个接近方形的块，而不是被压扁的长方体
    var bodyD = bodyW * 0.8;

    // torso
    var torso = box(bodyW, bodyH, bodyD, outfit, 0, 1.5, 0);
    rig.add(torso);
    var torsoEdge = addOutline(rig, new THREE.BoxGeometry(bodyW, bodyH, bodyD), 0x14141a, 0.04);
    torsoEdge.position.set(0, 1.5, 0); // 描边壳必须跟着躯干中心，否则会掉到脚下变成黑块
    // chest accent trim
    rig.add(box(bodyW + 0.02, 0.06, bodyD + 0.02, accent, 0, 1.92, 0));
    // 衣领 V 字（用两条斜放的窄块拼出来）
    var col1 = box(0.06, 0.34, 0.02, accent, -0.11, 1.78, bodyD / 2 + 0.01); col1.rotation.z = 0.5; rig.add(col1);
    var col2 = box(0.06, 0.34, 0.02, accent, 0.11, 1.78, bodyD / 2 + 0.01); col2.rotation.z = -0.5; rig.add(col2);
    // 下摆描边
    rig.add(box(bodyW + 0.02, 0.05, bodyD + 0.02, accent, 0, 1.06, 0));
    // belt / lower outfit
    rig.add(box(bodyW + 0.04, 0.22, bodyD + 0.02, cfg.belt != null ? M(cfg.belt) : outfit2, 0, 0.98, 0));

    // skirt/coat tail：只罩到大腿中段，膝盖以下必须露出两条分开的腿
    if (cfg.hairStyle === 'long' || cfg.robe || cfg.body === 'faceless') {
      rig.add(box(bodyW + 0.08, 0.30, bodyD + 0.02, outfit2, 0, 0.80, 0));   // 短下摆
    }

    // shoulders
    rig.add(box(bodyW + 0.18, 0.16, bodyD - 0.04, outfit2, 0, 2.0, 0));
    if (cfg.pads) {
      rig.add(box(0.26, 0.20, 0.34, M(cfg.pads), -(bodyW / 2 + 0.10), 2.02, 0));
      rig.add(box(0.26, 0.20, 0.34, M(cfg.pads), (bodyW / 2 + 0.10), 2.02, 0));
    }

    // arms (pivot groups at shoulder)
    function arm(side) {
      var g = new THREE.Group();
      g.position.set(side * (bodyW / 2 + 0.06), 1.94, 0);
      var upper = box(0.20, 0.5, 0.22, outfit2, 0, -0.25, 0);
      g.add(upper);
      var fore = box(0.18, 0.42, 0.20, outfit, 0, -0.68, 0);
      g.add(fore);
      g.add(box(0.20, 0.08, 0.22, accent, 0, -0.85, 0)); // 袖口
      var hand = box(0.18, 0.16, 0.18, skin, 0, -0.94, 0);
      g.add(hand);
      rig.add(g);
      return g;
    }
    P.armL = arm(-1);
    P.armR = arm(1);

    // legs (pivot groups at hip)
    // 双腿：必须是两个独立长方体，且中间留出明显缝隙，走路时能看出迈步
    function leg(side) {
      var g = new THREE.Group();
      g.position.set(side * 0.21, 0.92, 0);
      g.add(box(0.24, 0.62, 0.28, outfit2, 0, -0.31, 0));
      // 靴筒与裤子同色，只留一条薄鞋底，避免脚下出现醒目的黑色方块
      g.add(box(0.25, 0.30, 0.29, outfit2, 0, -0.74, 0));
      g.add(box(0.26, 0.05, 0.31, M(shade(cfg.outfit2, -0.12)), 0, -0.90, 0.01));
      rig.add(g);
      return g;
    }
    P.legL = leg(-1);
    P.legR = leg(1);

    // neck
    rig.add(box(0.18, 0.14, 0.18, skin, 0, 2.08, 0));

    // head + hair
    buildHead(rig, cfg);

    // 皮肤专属头部/背部装饰
    if (cfg.horns) {
      var hornM = M(0x1a1622);
      [-1, 1].forEach(function (sd) {
        var h = cone(0.09, 0.36, 5, hornM, sd * 0.19, 2.58, -0.02);
        h.rotation.z = -sd * 0.55; h.rotation.x = -0.25;
        P.head.add(h);
      });
    }
    if (cfg.antlers) {
      var antM = M(0x7a5a3a);
      [-1, 1].forEach(function (sd) {
        P.head.add(box(0.06, 0.24, 0.06, antM, sd * 0.17, 2.66, -0.02));
        var a1 = box(0.05, 0.18, 0.05, antM, sd * 0.22, 2.80, -0.02); a1.rotation.z = -sd * 0.7; P.head.add(a1);
        var a2 = box(0.05, 0.14, 0.05, antM, sd * 0.32, 2.84, 0.02); a2.rotation.z = -sd * 1.1; P.head.add(a2);
      });
    }
    if (cfg.hood) {
      rig.add(box(0.56, 0.52, 0.50, M(shade(cfg.outfit, 0.06)), 0, 2.30, -0.12));
      rig.add(box(0.50, 0.30, 0.16, M(cfg.outfit2), 0, 1.98, -0.30));
    }
    if (cfg.cape) {
      rig.add(box(bodyW + 0.22, 0.62, 0.16, M(cfg.cape), 0, 1.62, -bodyD / 2 - 0.05));
    }
    // 和服背后的大蝴蝶结（夏日祭）
    if (cfg.back === 'ribbon') {
      var rb = M(cfg.belt != null ? cfg.belt : cfg.accent);
      var bzp = -bodyD / 2 - 0.05;
      var bl = box(0.34, 0.22, 0.06, rb, -0.20, 1.02, bzp); bl.rotation.z = 0.5; rig.add(bl);
      var br = box(0.34, 0.22, 0.06, rb, 0.20, 1.02, bzp); br.rotation.z = -0.5; rig.add(br);
      rig.add(box(0.12, 0.12, 0.08, rb, 0, 1.02, bzp));
      rig.add(box(0.08, 0.30, 0.05, rb, 0, 0.86, bzp - 0.02));
    }
    // 白毛领（新年）
    if (cfg.fur) {
      rig.add(box(bodyW + 0.24, 0.12, bodyD + 0.08, M(cfg.fur), 0, 2.04, 0));
    }
    buildHat(rig, P, cfg);

    // signature prop
    var pb = PROPS[cfg.prop] || PROPS.none;
    pb(rig, P, cfg);
    buildHeld(P, cfg);

    root.userData.cfg = cfg;
    root.userData.parts = P;
    var auraId = AURAS[slugOf(char)];
    if (auraId) {
      var auraGroup = buildFootprint(auraId);
      if (auraGroup) { root.add(auraGroup); root.userData.aura = auraGroup; }
    }
    var backSpec = BACKS[slugOf(char)];
    if (backSpec) {
      var backGroup = buildBack(backSpec);
      if (backGroup) { root.add(backGroup); root.userData.back = backGroup; }
    }
    root.userData.height = 2.6;
    return root;
  }

  // ---- prop builders ----------------------------------------------------
  var PROPS = {};
  PROPS.none = function () {};

  // 皮肤专属道具
  PROPS.vines = function (rig, P, cfg) { // 春分：藤蔓 + 小白花
    var v = M(0x4a9460), fl = M(0xf0f4ee);
    for (var i = 0; i < 5; i++) {
      rig.add(box(0.05, 0.24, 0.05, v, -0.33 + (i % 2 ? 0.04 : 0), 1.15 + i * 0.24, 0.22));
    }
    [[-0.30, 2.52, 0.10], [0.28, 2.44, 0.12], [-0.10, 2.70, 0.04]].forEach(function (p) {
      rig.add(box(0.07, 0.07, 0.07, fl, p[0], p[1], p[2]));
    });
    P.armR.add(box(0.05, 0.32, 0.05, v, 0.10, -0.42, 0.06));
    P.armR.add(box(0.06, 0.06, 0.06, fl, 0.10, -0.58, 0.07));
  };
  PROPS.lanterns = function (rig, P, cfg) { // 夏日祭：腰间小灯笼
    [-1, 1].forEach(function (sd) {
      rig.add(box(0.02, 0.16, 0.02, M(0x2a2030), sd * 0.34, 1.18, 0.16));
      rig.add(box(0.13, 0.17, 0.13, M(0xf0c060, { emissive: 0x6a4a10 }), sd * 0.34, 1.04, 0.16));
    });
  };
  PROPS.bells = function (rig, P, cfg) { // 圣诞：金色铃铛 + 白毛边
    var gold = M(0xd8b45a, { emissive: 0x4a3410 });
    rig.add(box(bodyWRef(cfg) + 0.26, 0.10, 0.52, M(0xf0f0f4), 0, 2.06, 0)); // 毛领
    for (var i = -1; i <= 1; i++) {
      rig.add(box(0.04, 0.10, 0.04, gold, i * 0.14, 0.86, 0.25));
      rig.add(cone(0.07, 0.11, 5, gold, i * 0.14, 0.79, 0.25));
    }
  };
  PROPS.scythe = function (rig, P, cfg) { // 蚀月祭（男）：镰刀
    var g = new THREE.Group();
    g.position.set(0.44, 1.06, 0.14);
    g.rotation.z = -0.12;
    g.add(box(0.05, 1.9, 0.05, M(0x1a1a22), 0, 0.30, 0));
    var blade = box(0.62, 0.07, 0.05, M(0xb8bcc8), 0.30, 1.22, 0);
    blade.rotation.z = 0.2; g.add(blade);
    g.add(cone(0.05, 0.22, 4, M(cfg.accent, { emissive: shade(cfg.accent, -0.4) }), -0.32, 1.18, 0));
    rig.add(g);
  };
  PROPS.tassel = function (rig, P, cfg) { // 新年：腰间金饰与流苏
    var gold = M(0xd8b45a, { emissive: 0x4a3410 });
    rig.add(box(0.10, 0.10, 0.06, gold, 0.17, 0.92, 0.24));
    rig.add(box(0.03, 0.24, 0.03, M(cfg.belt != null ? cfg.belt : cfg.outfit2), 0.17, 0.78, 0.24));
    rig.add(box(0.06, 0.06, 0.05, gold, 0.17, 0.65, 0.24));
  };
  PROPS.wings = function (rig, P, cfg) { // 蚀月祭（女）：暗紫双翼
    var dark = M(0x1a1222), mid = M(0x2a1a3a), tip = M(cfg.accent, { emissive: shade(cfg.accent, -0.45) });
    [-1, 1].forEach(function (sd) {
      var w = new THREE.Group();
      w.position.set(sd * 0.34, 1.92, -0.26);
      w.rotation.z = sd * 0.5; w.rotation.y = -sd * 0.45;
      w.add(box(0.10, 0.92, 0.50, dark, sd * 0.10, -0.12, 0));
      w.add(box(0.08, 0.70, 0.42, mid, sd * 0.24, -0.46, -0.02));
      w.add(box(0.06, 0.48, 0.30, dark, sd * 0.36, -0.76, -0.04));
      w.add(cone(0.06, 0.30, 4, tip, sd * 0.30, 0.28, 0));
      rig.add(w);
    });
  };
  function bodyWRef(cfg) { return cfg.body === 'big' ? 0.92 : 0.74; }

  PROPS.crystal = function (rig, P, cfg) {
    var col = cfg.accent;
    // left forearm crystal growth
    var g = P.armL;
    g.add(box(0.22, 0.18, 0.22, M(col, { emissive: shade(col, -0.4) }), 0, -0.55, 0));
    g.add(cone(0.10, 0.22, 5, M(col, { emissive: shade(col, -0.3) }), 0.05, -0.66, 0.02));
    // floating shards near right hand
    rig.add(cone(0.08, 0.26, 4, M(col, { emissive: shade(col, -0.35) }), 0.62, 1.05, 0.1));
    rig.add(cone(0.06, 0.18, 4, M(col, { emissive: shade(col, -0.3) }), 0.74, 1.25, -0.05));
  };
  PROPS.crystal_hand = function (rig, P, cfg) {
    var g = P.armR;
    g.add(sph(0.13, M(0x6ab8ff, { emissive: 0x2a5a8a }), 0, -0.92, 0));
    g.add(cone(0.05, 0.16, 4, M(0x6ab8ff, { emissive: 0x2a5a8a }), 0, -0.78, 0.05));
  };
  PROPS.potions = function (rig, P, cfg) {
    // belt of tiny potions
    var cols = [0xff5a5a, 0x5ad0ff, 0x9bff6a, 0xffd24a, 0xc08aff];
    for (var i = 0; i < 5; i++) {
      var b = new THREE.Group();
      b.add(cyl(0.05, 0.06, 0.14, 6, M(cols[i], { emissive: shade(cols[i], -0.5) }), 0, 0, 0));
      b.add(cyl(0.03, 0.03, 0.04, 6, M(0x3a2a1a), 0, 0.09, 0));
      b.position.set(-0.4 + i * 0.2, 1.0, 0.26);
      b.rotation.x = 0.2;
      rig.add(b);
    }
    // held tool in right hand
    P.armR.add(box(0.04, 0.30, 0.04, M(0x6a4a30), 0, -0.9, 0));
    P.armR.add(cyl(0.05, 0.03, 0.06, 6, M(0x5ad0ff), 0, -1.08, 0));
  };
  PROPS.bottles = function (rig, P, cfg) {
    // cloak covered in tiny glowing bottles
    for (var i = 0; i < 8; i++) {
      var r = i % 2;
      rig.add(box(0.08, 0.12, 0.05, M(0x9be0c0, { emissive: 0x2a6a5a }), -0.3 + (i % 4) * 0.16, 1.2 + Math.floor(i / 4) * 0.22, 0.24 + r * 0.02));
    }
    P.armR.add(cyl(0.05, 0.06, 0.16, 6, M(0x9be0c0, { emissive: 0x3a8a6a }), 0, -0.9, 0));
  };
  PROPS.mirror = function (rig, P, cfg) {
    // hand mirror
    var g = new THREE.Group();
    g.add(cyl(0.16, 0.16, 0.05, 8, M(0x1a1a22), 0, 0, 0));
    g.add(cyl(0.13, 0.13, 0.02, 8, M(0xb0e0ff), 0, 0.03, 0));
    g.add(box(0.04, 0.22, 0.04, M(0x1a1a22), 0, -0.16, 0));
    g.position.set(0.5, 1.1, 0.3);
    g.rotation.z = -0.5;
    rig.add(g);
    // floating shards
    rig.add(cone(0.05, 0.18, 4, M(0xb070ff, { emissive: 0x4a2a7a }), 0.6, 1.6, 0.2));
  };
  PROPS.scale = function (rig, P, cfg) {
    // balance scale
    var pole = box(0.04, 0.04, 0.7, M(0xc9a24a), 0, 1.95, 0);
    rig.add(pole);
    rig.add(box(0.04, 1.2, 0.04, M(0x8a6a30), 0, 1.35, 0));
    rig.add(box(0.20, 0.04, 0.10, M(0xc9a24a), 0, 0.78, 0));
    // pans
    var panL = cyl(0.14, 0.10, 0.06, 8, M(0xc9a24a), -0.34, 1.86, 0);
    var panR = cyl(0.14, 0.10, 0.06, 8, M(0xc9a24a), 0.34, 1.86, 0);
    rig.add(panL); rig.add(panR);
    rig.add(box(0.02, 0.12, 0.02, M(0xc9a24a), -0.34, 1.93, 0));
    rig.add(box(0.02, 0.12, 0.02, M(0xc9a24a), 0.34, 1.93, 0));
  };
  PROPS.shard = function (rig, P, cfg) {
    rig.add(cone(0.06, 0.22, 4, M(0xffd24a, { emissive: 0x8a6a10 }), 0.6, 1.3, 0.2));
    rig.add(cone(0.05, 0.16, 4, M(0x9b6bff, { emissive: 0x4a2a7a }), -0.6, 1.5, 0.15));
  };
  PROPS.book = function (rig, P, cfg) {
    var g = new THREE.Group();
    g.add(box(0.26, 0.06, 0.18, M(0x6a4a2a), 0, 0, 0));
    g.add(box(0.24, 0.02, 0.16, M(0xe0d8c0), 0, 0.04, 0));
    g.add(box(0.02, 0.08, 0.20, M(0x8a6a30), 0, 0.06, 0));
    g.position.set(0.4, 1.05, 0.3);
    g.rotation.x = -0.4;
    rig.add(g);
    // floating scrolls
    for (var i = 0; i < 3; i++) {
      rig.add(box(0.04, 0.22, 0.12, M(0xd8c89a), 0.4 + i * 0.12, 1.7 + (i % 2) * 0.1, 0.25));
    }
  };
  PROPS.book_float = function (rig, P, cfg) {
    for (var i = 0; i < 2; i++) {
      var g = new THREE.Group();
      g.add(box(0.28, 0.04, 0.20, M(0xe0d8c0), 0, 0, 0));
      g.add(box(0.02, 0.06, 0.22, M(0x6a4a2a), 0, 0.03, 0));
      g.position.set(0.5 + i * 0.3, 1.6 + i * 0.15, 0.25 - i * 0.05);
      g.rotation.z = -0.3 + i * 0.2;
      rig.add(g);
    }
    // crystal arm
    P.armL.add(box(0.22, 0.2, 0.22, M(0x9b6bff, { emissive: 0x4a2a7a }), 0, -0.6, 0));
  };
  PROPS.tablet = function (rig, P, cfg) {
    var g = new THREE.Group();
    g.add(box(0.18, 0.24, 0.03, M(0x6a4a2a), 0, 0, 0));
    for (var i = 0; i < 3; i++) g.add(box(0.08, 0.10, 0.01, M(0xe0d8c0), 0, -0.18 - i * 0.12, 0.02));
    g.position.set(0.42, 1.1, 0.3);
    rig.add(g);
  };
  PROPS.crown = function (rig, P, cfg) {
    // ribbons
    P.armR.add(box(0.06, 0.5, 0.02, M(0x9b6bff, { emissive: 0x3a1a5a }), 0, -0.8, 0.05));
    rig.add(box(0.04, 0.30, 0.04, M(0xb8945a), 0.2, 1.5, 0.25));
  };
  PROPS.bell = function (rig, P, cfg) {
    var g = new THREE.Group();
    g.add(cyl(0.22, 0.16, 0.30, 8, M(0x6a5a3a), 0, 0, 0));
    g.add(cyl(0.14, 0.14, 0.05, 8, M(0x4a3a2a), 0, 0.18, 0));
    // clock face
    var face = cyl(0.18, 0.18, 0.02, 12, M(0xd8c89a), 0, 0.02, 0.22);
    face.rotation.x = Math.PI / 2;
    g.add(face);
    g.add(box(0.02, 0.12, 0.02, M(0x1a1a22), 0, 0.02, 0.24));
    g.position.set(0.55, 1.0, 0.25);
    rig.add(g);
    // small clocks on body
    rig.add(cyl(0.07, 0.07, 0.03, 8, M(0xd8c89a), -0.2, 1.7, 0.24));
  };
  PROPS.pocketwatch = function (rig, P, cfg) {
    var g = new THREE.Group();
    g.add(cyl(0.12, 0.12, 0.05, 10, M(0xc9a24a), 0, 0, 0));
    g.add(cyl(0.10, 0.10, 0.02, 10, M(0xf0e6c8), 0, 0.03, 0));
    g.add(box(0.02, 0.08, 0.02, M(0x1a1a22), 0, 0.04, 0.04));
    g.position.set(0.45, 1.15, 0.28);
    rig.add(g);
    // gears on body
    for (var i = 0; i < 3; i++) {
      var gear = cyl(0.08, 0.08, 0.03, 8, M(0x8a6a30), -0.25 + i * 0.22, 1.35 + (i % 2) * 0.15, 0.24);
      gear.rotation.x = Math.PI / 2;
      rig.add(gear);
    }
  };
  PROPS.bowl = function (rig, P, cfg) {
    var g = new THREE.Group();
    g.add(cyl(0.18, 0.12, 0.14, 8, M(0x9a93a6), 0, 0, 0));
    g.add(cyl(0.14, 0.14, 0.02, 8, M(0xf0f4ff), 0, 0.07, 0));
    g.position.set(0.4, 1.0, 0.3);
    rig.add(g);
    // salt crystals at feet
    rig.add(cone(0.08, 0.18, 4, M(0xcfe6ff, { emissive: 0x3a5a7a }), 0.3, 0.1, 0.2));
    rig.add(cone(0.06, 0.14, 4, M(0xcfe6ff, { emissive: 0x3a5a7a }), -0.25, 0.08, 0.15));
  };
  PROPS.crate = function (rig, P, cfg) {
    var g = new THREE.Group();
    g.add(box(0.7, 0.6, 0.5, M(0x2a1a2a), 0, 0, 0));
    g.add(box(0.5, 0.06, 0.46, M(0x5a3a3a), 0, 0.2, 0));
    g.add(box(0.5, 0.06, 0.46, M(0x5a3a3a), 0, -0.2, 0));
    g.add(box(0.06, 0.5, 0.46, M(0x5a3a3a), 0.2, 0, 0));
    g.add(box(0.06, 0.5, 0.46, M(0x5a3a3a), -0.2, 0, 0));
    // glowing purple seam
    g.add(box(0.6, 0.04, 0.04, M(0x9b6bff, { emissive: 0x4a2a7a }), 0, 0, 0.26));
    g.position.set(0, 1.5, -0.45);
    rig.add(g);
  };
  PROPS.urn = function (rig, P, cfg) {
    var g = new THREE.Group();
    g.add(cyl(0.22, 0.26, 0.6, 8, M(0x4a3a3a), 0, 0, 0));
    g.add(cyl(0.14, 0.14, 0.08, 8, M(0x2a1a1a), 0, 0.32, 0));
    g.add(box(0.4, 0.06, 0.3, M(0x2a1a1a), 0, -0.3, 0));
    g.add(cyl(0.18, 0.18, 0.3, 8, M(0x6ab8ff, { emissive: 0x2a5a8a }), 0, 0.1, 0.12));
    g.position.set(0, 1.6, -0.42);
    rig.add(g);
  };
  PROPS.kite = function (rig, P, cfg) {
    var g = new THREE.Group();
    var dia = new THREE.Shape();
    // kite plane via 2 triangles
    g.add(new THREE.Mesh(new THREE.CircleGeometry(0.34, 4), M(0x7a5a9a)));
    g.add(new THREE.Mesh(new THREE.CircleGeometry(0.30, 4), M(0x9ab0d8)));
    g.position.set(0.7, 1.9, 0.2);
    g.rotation.z = 0.3;
    rig.add(g);
    // spool in hand
    P.armR.add(cyl(0.06, 0.06, 0.10, 8, M(0x6a4a2a), 0, -0.9, 0));
    // string
    rig.add(cyl(0.01, 0.01, 0.6, 4, M(0xc8b890), 0.45, 1.4, 0.2));
  };
  PROPS.needle = function (rig, P, cfg) {
    P.armR.add(box(0.015, 0.28, 0.015, M(0xc8c8d4), 0, -0.95, 0));
    P.armR.add(box(0.06, 0.02, 0.02, M(0xc8c8d4), 0, -1.1, 0));
    // thread
    var t = cyl(0.005, 0.005, 0.4, 3, M(0xe0d0a0), 0.1, 1.0, 0.3);
    t.rotation.z = 0.8;
    rig.add(t);
  };
  PROPS.cook = function (rig, P, cfg) {
    P.armR.add(box(0.04, 0.34, 0.04, M(0x6a4a2a), 0, -0.9, 0.1));
    P.armR.add(box(0.04, 0.34, 0.04, M(0x6a4a2a), 0, -0.9, -0.1));
    // crystal pouch at belt
    var p = new THREE.Group();
    p.add(box(0.18, 0.18, 0.08, M(0x8a5a3a), 0, 0, 0));
    p.add(cone(0.05, 0.12, 4, M(0x9b6bff, { emissive: 0x4a2a7a }), 0, 0.05, 0.05));
    p.position.set(-0.25, 0.85, 0.28);
    rig.add(p);
  };
  PROPS.lantern = function (rig, P, cfg) {
    var g = new THREE.Group();
    g.add(cyl(0.10, 0.10, 0.04, 6, M(0xc9a24a), 0, 0.16, 0));
    g.add(cyl(0.12, 0.12, 0.04, 6, M(0xc9a24a), 0, -0.16, 0));
    g.add(box(0.10, 0.20, 0.10, M(0xffe27a, { emissive: 0xa07020 }), 0, 0, 0));
    g.add(box(0.02, 0.06, 0.02, M(0x1a1a22), 0, 0.22, 0));
    g.position.set(0.4, 1.1, 0.3);
    rig.add(g);
  };
  PROPS.ice = function (rig, P, cfg) {
    // ice shard fan on back
    for (var i = -2; i <= 2; i++) {
      var s = cone(0.08, 0.6 + Math.abs(i) * 0.1, 4, M(0x8ec8e8, { emissive: 0x2a5a7a }), 0, 0, 0);
      s.position.set(i * 0.14, 1.5, -0.28);
      s.rotation.z = -i * 0.18;
      s.rotation.x = 0.3;
      rig.add(s);
    }
    rig.add(box(0.16, 0.16, 0.04, M(0x2a4a6a), 0, 1.45, -0.22));
  };
  PROPS.compass = function (rig, P, cfg) {
    var g = new THREE.Group();
    g.add(box(0.02, 0.20, 0.02, M(0x5a5a60), 0, 0, 0));
    g.add(box(0.02, 0.02, 0.20, M(0x5a5a60), 0, 0, 0));
    g.add(cyl(0.04, 0.04, 0.04, 6, M(0x2a2a30), 0, 0, 0));
    g.position.set(0.42, 1.1, 0.3);
    g.rotation.z = 0.3;
    rig.add(g);
  };
  PROPS.pickaxe = function (rig, P, cfg) {
    var g = new THREE.Group();
    g.add(cyl(0.025, 0.025, 0.9, 6, M(0x5a3a1a), 0, 0, 0));
    g.add(box(0.34, 0.06, 0.06, M(0x6a6a72), 0, 0.4, 0));
    g.add(box(0.08, 0.18, 0.06, M(0x6a6a72), -0.13, 0.34, 0));
    g.add(box(0.08, 0.18, 0.06, M(0x6a6a72), 0.13, 0.34, 0));
    g.position.set(0.45, 0.7, 0.25);
    g.rotation.z = -0.4;
    rig.add(g);
  };
  PROPS.banner = function (rig, P, cfg) {
    // pole
    rig.add(cyl(0.025, 0.025, 2.2, 5, M(0x2a2a30), 0.55, 1.1, 0));
    rig.add(cyl(0.05, 0.05, 0.08, 5, M(0x1a1a22), 0.55, 2.2, 0));
    // banner cloth
    var cloth = new THREE.Group();
    cloth.add(box(0.02, 0.9, 0.5, M(0x3a3a44), 0, 0, 0));
    cloth.add(box(0.04, 0.10, 0.52, M(0x1a1a22), 0, 0.45, 0));
    cloth.add(box(0.04, 0.10, 0.52, M(0x1a1a22), 0, -0.45, 0));
    // skull
    cloth.add(box(0.14, 0.12, 0.03, M(0xe0e0e8), 0, 0.1, 0.02));
    cloth.add(box(0.03, 0.04, 0.03, M(0x1a1a22), -0.04, 0.1, 0.04));
    cloth.add(box(0.03, 0.04, 0.03, M(0x1a1a22), 0.04, 0.1, 0.04));
    cloth.position.set(0.55, 1.75, 0.28);
    cloth.rotation.y = -0.3;
    rig.add(cloth);
  };

  // ---- registry + animation --------------------------------------------
  var models = new Map(); // anchor Object3D -> model record
  var enabled = true; // 3D map characters on by default; press V to toggle 2D/3D

  function hideAnchor(anchor) {
    if (!anchor || !anchor.material) return;
    anchor.material.map = getBlank();
    anchor.material.opacity = 0;
    anchor.material.transparent = true;
    anchor.material.depthWrite = false;
    anchor.material.needsUpdate = true;
  }
  function showAnchor(anchor, char) {
    // restore flat portrait (when 3D disabled)
    if (!anchor || !anchor.material) return;
    anchor.material.map = null;
    anchor.material.opacity = 1;
    anchor.material.needsUpdate = true;
    // the game will call its own refresh to restore the real portrait; we just make it visible
  }

  function attach(anchor, char, opts) {
    opts = opts || {};
    if (!anchor) return null;
    // remove any existing model
    dispose(anchor);
    var model = buildModel(char);
    var cfg = model.userData.cfg;
    var baseH = model.userData.height || 2.6;
    var worldH = opts.height != null ? opts.height : (opts.scale != null ? opts.scale * baseH : baseH);
    var t = (worldH / baseH) * (cfg.scale || 1);
    // 关键：模型不能挂在 Sprite 内部。Sprite 的 (2,3,1) 是非等比缩放，
    // 子物体一旦绕 Y 旋转就会被剪切、侧面被拉成长方体。改为挂到 world 上，
    // 每帧同步 Sprite 的位置，这样任意朝向都是等比的正方体。
    model.scale.setScalar(t);
    var cy = opts.centerY != null ? opts.centerY : 1.5;
    var offX = opts.offsetX || 0, offZ = opts.offsetZ || 0;
    model.position.set(anchor.position.x + offX, anchor.position.y - cy, anchor.position.z + offZ);
    model.userData._baseY = model.position.y;
    var parent = anchor.parent;
    if (parent) parent.add(model); else anchor.add(model);

    var homeYaw = opts.yaw != null ? opts.yaw : Math.PI;
    var rec = {
      anchor: anchor, model: model, cfg: cfg, char: char,
      state: 'idle', phase: Math.random() * 6.28, t: 0, attackT: 0,
      lastX: anchor.position.x, lastZ: anchor.position.z,
      centerY: cy, offX: offX, offZ: offZ,
      rotY: opts.rotY != null ? opts.rotY : homeYaw, homeYaw: homeYaw, speed: 0
    };
    model.userData.rec = rec;
    models.set(anchor, rec);
    hideAnchor(anchor);
    // disposal hook for clearWorld (it calls o.userData.dispose)
    var prev = anchor.userData.dispose;
    anchor.userData.dispose = function () {
      try { if (prev) prev(); } catch (e) {}
      dispose(anchor);
    };
    model.userData.dispose = function () { dispose(anchor); };
    return model;
  }

  function refresh(anchor, char) {
    if (!models.has(anchor)) { attach(anchor, char); return; }
    attach(anchor, char); // rebuild
  }

  function dispose(anchor) {
    var rec = models.get(anchor);
    if (!rec) return;
    if (rec.model.parent) rec.model.parent.remove(rec.model);
    else if (rec.anchor) rec.anchor.remove(rec.model);
    models.delete(anchor);
    // dispose geometries (materials are shared/cached, keep them)
    rec.model.traverse(function (o) {
      if (o.geometry) { try { o.geometry.dispose(); } catch (e) {} }
    });
    showAnchor(anchor);
  }

  function playAttack(anchor) {
    var rec = models.get(anchor);
    if (!rec) return;
    rec.state = 'attack';
    rec.attackT = 0;
  }

  function setState(anchor, st) {
    var rec = models.get(anchor);
    if (!rec) return;
    rec.state = st;
  }

  // 坐骑姿势：sit 坐船 / swing 坐秋千 / lotus 盘坐浮空；空串恢复
  function setPose(anchor, pose) {
    var rec = models.get(anchor);
    if (rec) rec.pose = pose || '';
  }

  // animation curves
  function lerpAngle(a, b, t) {
    // 归一化到 [-PI, PI]，否则 JS 的 % 对负数会算出错误的最短转向
    var d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    return a + d * t;
  }

  function update(dt) {
    if (!enabled) return;
    models.forEach(function (rec) {
      var a = rec.anchor;
      // 跟随 Sprite：位置/可见性每帧同步到独立挂载的模型
      rec.model.position.x = a.position.x + rec.offX;
      rec.model.position.z = a.position.z + rec.offZ;
      rec.model.position.y = a.position.y - rec.centerY;
      rec.model.userData._baseY = rec.model.position.y;
      rec.model.visible = a.visible !== false;
      // derive movement
      var dx = a.position.x - rec.lastX;
      var dz = a.position.z - rec.lastZ;
      rec.lastX = a.position.x; rec.lastZ = a.position.z;
      var spd = Math.sqrt(dx * dx + dz * dz) / Math.max(dt, 0.001);
      rec.speed = rec.speed * 0.7 + spd * 0.3;
      var moved = (Math.abs(dx) + Math.abs(dz)) > 1e-4;

      // facing：只有真的在位移时才转向，避免速度为 0 时 atan2(0,0) 把角色甩向正南
      if (moved) {
        var target = Math.atan2(dx, dz);
        rec.rotY = lerpAngle(rec.rotY, target, Math.min(1, dt * 12));
      }
      rec.model.rotation.y = rec.rotY;

      // state logic
      if (rec.state === 'attack') {
        rec.attackT += dt;
        if (rec.attackT >= 0.5) rec.state = moved ? 'walk' : 'idle';
      } else if (moved) {
        rec.state = 'walk';
      } else {
        rec.state = 'idle';
      }

      animateRec(rec, dt);
    });
  }

  function animateRec(rec, dt) {
    var P = rec.model.userData.parts;
    if (!P) return;
    rec.t += dt;
    var t = rec.t;
    var p = rec.phase;
    // reset each frame
    P.armL.rotation.set(0, 0, 0);
    P.armR.rotation.set(0, 0, 0);
    P.legL.rotation.set(0, 0, 0);
    P.legR.rotation.set(0, 0, 0);
    P.head.rotation.set(0, 0, 0);
    var baseY = rec.model.userData._baseY != null ? rec.model.userData._baseY : rec.model.position.y;
    rec.model.position.y = baseY;
    rec.model.rotation.x = 0; rec.model.rotation.z = 0;

    if (rec.state === 'idle') {
      // 静止不上下浮动，只有极轻微的手臂呼吸
      P.armL.rotation.x = Math.sin(t * 1.5 + p) * 0.03;
      P.armR.rotation.x = Math.sin(t * 1.5 + p + 1) * 0.03;
    } else if (rec.state === 'walk') {
      var s = Math.min(1, rec.speed / 4);
      var f = 8 + s * 6;
      var sw = 0.6 * s;
      var ph = Math.sin(t * f + p);
      P.legL.rotation.x = ph * sw;
      P.legR.rotation.x = -ph * sw;
      P.armL.rotation.x = -ph * sw * 0.8;
      P.armR.rotation.x = ph * sw * 0.8;
      rec.model.position.y = baseY + Math.abs(Math.sin(t * f + p)) * 0.05 * s;
    } else if (rec.state === 'attack') {
      var k = rec.attackT / 0.5; // 0..1
      var lift, chop, lean;
      if (k < 0.3) { lift = k / 0.3; chop = 0; lean = k / 0.3 * 0.2; }
      else if (k < 0.6) { var kk = (k - 0.3) / 0.3; lift = 1 - kk; chop = kk; lean = 0.2 - kk * 0.5; }
      else { var kk2 = (k - 0.6) / 0.4; lift = 0; chop = 1 - kk2; lean = -0.3 + kk2 * 0.3; }
      P.armR.rotation.x = -1.4 * lift - 1.6 * chop; // raise then chop down
      P.armL.rotation.x = 0.4 * lift;
      P.legL.rotation.x = -0.15 * lean;
      P.legR.rotation.x = 0.15 * lean;
      rec.model.rotation.z = lean * 0.25;
      rec.model.rotation.x = -chop * 0.2;
      P.head.rotation.x = -chop * 0.15;
    }
    // 回响背载：缓慢扇动
    var bk = rec.model.userData.back;
    if (bk && bk.userData.wings) {
      var flap = .06 + Math.sin(t * 2.4) * .06;
      for (var wi = 0; wi < bk.userData.wings.length; wi++) {
        bk.userData.wings[wi].rotation.z = (wi === 0 ? -1 : 1) * flap;
      }
    }
    // 锚定足印：缓慢自转 + 呼吸缩放
    var au = rec.model.userData.aura;
    if (au && au.userData.spin) {
      au.rotation.y += dt * au.userData.spin;
      var pl = 1 + Math.sin(t * 2.0) * .035;
      au.scale.set(pl, 1, pl);
      var rr = au.userData.rings || [];
      for (var ri = 0; ri < rr.length; ri++) {
        rr[ri].rotation.z += dt * (ri % 2 ? -.3 : .42) * (1 + ri * .35);
      }
    }
    // 坐骑姿势覆盖（下坐骑后 pose 清空，自动恢复）
    var rigG = rec.model.userData.rig || rec.model.children[0];
    if (rec.pose && P) {
      if (rec.pose === 'sit') {
        P.legL.rotation.x = -1.35; P.legR.rotation.x = -1.35;
        P.armL.rotation.x = -.55; P.armR.rotation.x = -.55;
        if (rigG) rigG.position.y = -.42;
      } else if (rec.pose === 'swing') {
        P.legL.rotation.x = -.85; P.legR.rotation.x = -.85;
        P.armL.rotation.x = -2.15; P.armR.rotation.x = -2.15;
        if (rigG) rigG.position.y = -.35;
      } else if (rec.pose === 'lotus') {
        P.legL.rotation.x = -1.25; P.legR.rotation.x = -1.25;
        P.legL.rotation.z = .75; P.legR.rotation.z = -.75;
        P.armL.rotation.x = -.35; P.armR.rotation.x = -.35;
        if (rigG) rigG.position.y = -.30;
      }
    } else {
      if (rigG && rigG.position.y) rigG.position.y = 0;
      if (P) { P.legL.rotation.z = 0; P.legR.rotation.z = 0; }
    }
  }

  // expose
  function countMeshes(o) { var n = 0; o.traverse(function (c) { if (c.isMesh) n++; }); return n; }
  window.Char3D = {
    get enabled() { return enabled; },
    set enabled(v) {
      enabled = !!v;
      if (!enabled) {
        // restore all anchors visible + drop models
        models.forEach(function (rec, anchor) { showAnchor(anchor, rec.char); });
      }
    },
    attach: attach,
    build: buildModel,
    refresh: refresh,
    dispose: dispose,
    update: update,
    playAttack: playAttack,
    setState: setState,
    setSkin: function (id) { skinId = id || ''; },
    setFootprints: setFootprints,
    setBacks: setBacks,
    setStyle: setStyle,
    setPose: setPose,
    getSkin: function () { return skinId; },
    is3D: function (char) { return !!CFG[slugOf(char)]; },
    slugOf: slugOf,
    has: function (slug) { return !!CFG[slug]; },
    list: function () {
      var out = [];
      models.forEach(function (rec, anchor) {
        var ms = rec.model.scale, meshes = 0;
        rec.model.traverse(function (o) { if (o.isMesh) meshes++; });
        out.push({
          slug: rec.cfg && rec.cfg.slug, state: rec.state,
          speed: +rec.speed.toFixed(2),
          rotY: +rec.rotY.toFixed(3), homeYaw: +rec.homeYaw.toFixed(3),
          outfit: rec.cfg && rec.cfg.outfit != null ? '#' + rec.cfg.outfit.toString(16) : null,
          legMeshes: rec.model.userData.parts && rec.model.userData.parts.legL ? countMeshes(rec.model.userData.parts.legL) + countMeshes(rec.model.userData.parts.legR) : 0,
          anchorScale: [+anchor.scale.x.toFixed(3), +anchor.scale.y.toFixed(3), +anchor.scale.z.toFixed(3)],
          modelScale: [+ms.x.toFixed(3), +ms.y.toFixed(3), +ms.z.toFixed(3)],
          worldScale: [+(anchor.scale.x * ms.x).toFixed(3), +(anchor.scale.y * ms.y).toFixed(3), +(anchor.scale.z * ms.z).toFixed(3)],
          meshes: meshes,
          pos: [+rec.model.position.x.toFixed(2), +rec.model.position.y.toFixed(2), +rec.model.position.z.toFixed(2)]
        });
      });
      return out;
    }
  };
})();
