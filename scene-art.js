/* 3D 低模场景：五个区块分别按原画重建
   - 缄默地：残楼 + 红石路 + 半空低模人像
   - 回声带：橄榄色地表 + 巨大日晷 + 断墙（无高楼）
   - 残响回廊：石厅 + 成排拱门 + 横跨主拱门（无高楼）
   - 溺域深层：悬空列车 + 断裂浮空平台 + 无边的巨塔 + 深渊（无近处高楼）
   - 静默田垄：河流 + 田地 + 小房子 + 远处城墙（无高楼）                                          */
(function () {
  var THREE = null;

  // 每区：地表色板 / 路面 / 建筑取色 / 可行走路线 / 装饰数量
  var CFG = {
    surface: {
      ground: [0x2f3b36, 0x27322d, 0x36443d, 0x222c27],
      road: '#8f5f52', roadEdge: 0xb08a78,
      towerA: '#8a968f', towerB: '#6b7871',
      accent: 0x4fd1c5, leafA: 0x2b4935, leafB: 0x37593f,
      route: [[-30, 22], [-18, 14], [-7, 8], [3, 2], [13, -4], [23, -10], [32, -17]],
      roadHalf: 4.2, towers: 13, trees: 24, rocks: 40
    },
    echo: {
      ground: [0x3a3a2c, 0x31312a, 0x44442f, 0x2a2a24],
      road: '#7d7048', roadEdge: 0xa89c72,
      towerA: '#8f8f7a', towerB: '#6f7060',
      accent: 0x7f9cf5, leafA: 0x40452c, leafB: 0x4c5236,
      // 红线：横贯前景、中间下凹的弧带
      route: [[-33, 8], [-17, 14], [0, 17], [17, 14], [33, 8]],
      roadHalf: 7, towers: 0, trees: 18, rocks: 44
    },
    abyss: {
      ground: [0x2a2331, 0x231d29, 0x322a3a, 0x1e1925],
      road: '#5f4a66', roadEdge: 0x8a7294,
      towerA: '#6f6478', towerB: '#54495e',
      accent: 0xb794f4, leafA: 0x3a2b46, leafB: 0x453553,
      // 红线：横贯中段、中央平台的直带
      route: [[-34, -3], [-17, 1], [0, 4], [17, 1], [34, -3]],
      roadHalf: 6.5, towers: 0, trees: 0, rocks: 16
    },
    corridor: {
      ground: [0x3a3f45, 0x33383e, 0x44494f, 0x2e3237],
      road: '#6d5b40', roadEdge: 0x9a845e,
      towerA: '#8e8878', towerB: '#6c6759',
      accent: 0xf6c177, leafA: 0x2d3330, leafB: 0x3a403c,
      // 红线：整条大厅地面，宽而直
      route: [[-34, 7], [-20, 5], [-6, 3], [8, 1], [22, -1], [34, -3]],
      roadHalf: 8.5, towers: 0, trees: 5, rocks: 24
    },
    farm: {
      ground: [0x3c4a2c, 0x334022, 0x475632, 0x2b361c],
      road: '#6b5a3c', roadEdge: 0x93815c,
      towerA: '#7d8770', towerB: '#616b57',
      accent: 0x9fd88a, leafA: 0x3b5a2f, leafB: 0x4a6a3a,
      // 红线：从田垄左下穿到右上的土路
      route: [[-30, 17], [-17, 11], [-4, 6], [9, 1], [22, -4], [33, -8]],
      roadHalf: 5.5, towers: 0, trees: 22, rocks: 16
    }
  };

  var SPOTS = {
    surface: [[4.6, -3.4], [7.8, 3.6], [-6.4, 5.2], [-5.2, -6.2], [1.8, 8.6]],
    echo: [[5.8, -5.2], [8.2, 3.2], [-6.6, 5.6], [-7.2, -4.4], [1.6, 9.2]],
    abyss: [[-6.6, 5.6], [6.2, 4.8], [-7.0, -5.2], [7.4, -4.6], [0.8, 9.0]],
    corridor: [[-2.0, 8.6], [6.2, 4.0], [-6.8, 3.0], [5.2, -5.4], [-5.0, -6.0]],
    // 农场没有 artSpots，给慈姑一个不被新房子/田垄压住的站位
    farm: [[5.4, 1.2], [2.6, 6.2], [-9.0, 11.5]]
  };

  function init(T) { if (!THREE) THREE = T; }
  function ready() { return true; }

  var RND = {};
  function seeded(id) {
    if (RND[id]) return RND[id];
    var a = 0;
    for (var i = 0; i < id.length; i++) a = (a * 131 + id.charCodeAt(i)) | 0;
    RND[id] = function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    return RND[id];
  }

  function srgb(t) { if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding; return t; }

  // 共享贴图缓存：跨区块复用，disposeGroup 不回收
  var TC = {};
  function tex(key, w, h, draw) {
    if (TC[key]) return TC[key];
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    var t = srgb(new THREE.CanvasTexture(cv));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.__shared = true;
    TC[key] = t;
    return t;
  }

  // 地表贴图：大块柔和的色斑 + 碎石噪点，避免出现棋盘格
  function groundTex(cfg, id) {
    return tex('gnd_' + id, 512, 512, function (g, w, h) {
      var pal = cfg.ground, r = seeded('gnd_' + id);
      g.fillStyle = '#' + ('000000' + pal[0].toString(16)).slice(-6);
      g.fillRect(0, 0, w, h);
      for (var i = 0; i < 150; i++) {
        var c = pal[Math.floor(r() * pal.length)];
        var cr = (c >> 16) & 255, cg = (c >> 8) & 255, cb = c & 255;
        var rad = 24 + r() * 84, x = r() * w, y = r() * h;
        var grd = g.createRadialGradient(x, y, 0, x, y, rad);
        grd.addColorStop(0, 'rgba(' + cr + ',' + cg + ',' + cb + ',' + (.3 + r() * .38) + ')');
        grd.addColorStop(1, 'rgba(' + cr + ',' + cg + ',' + cb + ',0)');
        g.fillStyle = grd;
        g.beginPath(); g.arc(x, y, rad, 0, 6.2832); g.fill();
      }
      for (var k = 0; k < 2400; k++) {
        var c2 = pal[Math.floor(r() * pal.length)];
        g.fillStyle = 'rgba(' + ((c2 >> 16) & 255) + ',' + ((c2 >> 8) & 255) + ',' + (c2 & 255) + ',' + (.05 + r() * .13) + ')';
        g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
      }
    });
  }

  // 回廊石厅地面：大块石板 + 裂缝
  function floorTex() {
    return tex('floor_corridor', 512, 512, function (g, w, h) {
      var r = seeded('floor_c');
      g.fillStyle = '#4b4f52'; g.fillRect(0, 0, w, h);
      var n = 4, cw = w / n, ch = h / n;
      for (var y = 0; y < n; y++) {
        for (var x = 0; x < n; x++) {
          var v = .78 + r() * .34;
          g.fillStyle = 'rgb(' + (76 * v | 0) + ',' + (80 * v | 0) + ',' + (82 * v | 0) + ')';
          g.fillRect(x * cw + 5, y * ch + 5, cw - 10, ch - 10);
        }
      }
      g.strokeStyle = 'rgba(18,20,22,.6)'; g.lineWidth = 4;
      for (var i = 0; i <= n; i++) {
        g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, h); g.stroke();
        g.beginPath(); g.moveTo(0, i * ch); g.lineTo(w, i * ch); g.stroke();
      }
      g.strokeStyle = 'rgba(15,16,18,.5)'; g.lineWidth = 2;
      for (var c = 0; c < 26; c++) {
        g.beginPath();
        var px = r() * w, py = r() * h;
        g.moveTo(px, py);
        for (var s = 0; s < 4; s++) { px += (r() - .5) * 46; py += (r() - .5) * 46; g.lineTo(px, py); }
        g.stroke();
      }
      for (var k = 0; k < 900; k++) {
        g.fillStyle = 'rgba(20,22,22,' + (.04 + r() * .1) + ')';
        g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
      }
    });
  }

  // 本区石板路贴图
  function roadTex(cfg, id) {
    return tex('road_' + id, 256, 256, function (g, w, h) {
      var r = seeded('road_' + id);
      var base = cfg.road;
      var br = parseInt(base.substr(1, 2), 16), bg = parseInt(base.substr(3, 2), 16), bb = parseInt(base.substr(5, 2), 16);
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      var rows = 5, ch = h / rows;
      for (var y = 0; y < rows; y++) {
        var cols = 3 + (y % 2), cw = w / cols;
        for (var x = -1; x <= cols; x++) {
          var px = x * cw + (r() - .5) * 9, py = y * ch + (r() - .5) * 7;
          var v = .78 + r() * .42;
          g.fillStyle = 'rgb(' + Math.min(255, br * v | 0) + ',' + Math.min(255, bg * v | 0) + ',' + Math.min(255, bb * v | 0) + ')';
          g.fillRect(px + 3, py + 3, cw - 6, ch - 6);
        }
      }
      g.strokeStyle = 'rgba(20,16,14,.42)'; g.lineWidth = 2;
      for (var yy = 0; yy <= rows; yy++) { g.beginPath(); g.moveTo(0, yy * ch); g.lineTo(w, yy * ch); g.stroke(); }
      for (var i = 0; i < 220; i++) {
        g.fillStyle = 'rgba(18,14,12,' + (.05 + r() * .12) + ')';
        g.fillRect(r() * w, r() * h, 2 + r() * 6, 2 + r() * 5);
      }
    });
  }

  // 残楼外墙贴图（窗洞 + 层线 + 污渍）
  function towerTex(hex, id) {
    return tex('tw_' + id + hex, 128, 256, function (g, w, h) {
      var r = seeded('tw_' + hex);
      g.fillStyle = hex; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 40; i++) {
        g.fillStyle = 'rgba(' + (r() > .5 ? '255,255,255' : '10,14,12') + ',' + (.03 + r() * .07) + ')';
        g.fillRect(r() * w, r() * h, 8 + r() * 34, 6 + r() * 26);
      }
      var cols = 2, rows = 6, cw = w / cols, ch = h / rows;
      g.fillStyle = 'rgba(12,18,16,.88)';
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          if (r() < .32) continue;
          var ww = cw * (.3 + r() * .2), hh = ch * (.3 + r() * .2);
          g.fillRect(x * cw + cw * .5 - ww / 2, y * ch + ch * .5 - hh / 2, ww, hh);
        }
      }
      g.fillStyle = 'rgba(255,226,170,.4)';
      for (var j = 0; j < 3; j++) g.fillRect(Math.floor(r() * cols) * cw + cw * .28, Math.floor(r() * rows) * ch + ch * .3, cw * .4, ch * .34);
      g.strokeStyle = 'rgba(16,22,20,.2)'; g.lineWidth = 2;
      for (var fy = 0; fy <= rows; fy++) { g.beginPath(); g.moveTo(0, fy * ch); g.lineTo(w, fy * ch); g.stroke(); }
    });
  }

  // 日晷面：同心圆 + 十二刻度 + 裂纹
  function sundialTex() {
    return tex('sundial_face', 512, 512, function (g, w, h) {
      var r = seeded('sundial'), cx = w / 2, cy = h / 2, R = w / 2 - 6;
      g.fillStyle = '#9b9a80'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 60; i++) {
        var v = .82 + r() * .3;
        g.fillStyle = 'rgba(' + (150 * v | 0) + ',' + (148 * v | 0) + ',' + (120 * v | 0) + ',' + (.12 + r() * .3) + ')';
        g.beginPath(); g.arc(r() * w, r() * h, 6 + r() * 40, 0, 6.2832); g.fill();
      }
      g.strokeStyle = 'rgba(52,54,42,.8)'; g.lineWidth = 6;
      g.beginPath(); g.arc(cx, cy, R - 8, 0, 6.2832); g.stroke();
      g.lineWidth = 3;
      g.beginPath(); g.arc(cx, cy, R * .72, 0, 6.2832); g.stroke();
      g.beginPath(); g.arc(cx, cy, R * .3, 0, 6.2832); g.stroke();
      for (var k = 0; k < 12; k++) {
        var a = k * Math.PI / 6 - Math.PI / 2;
        var l = (k % 3 === 0) ? .46 : .28;
        g.strokeStyle = 'rgba(40,42,32,.9)'; g.lineWidth = k % 3 === 0 ? 6 : 3;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * R * .72, cy + Math.sin(a) * R * .72);
        g.lineTo(cx + Math.cos(a) * R * (.72 - l), cy + Math.sin(a) * R * (.72 - l));
        g.stroke();
        if (k % 3 === 0) {
          g.fillStyle = 'rgba(44,46,34,.85)';
          g.beginPath();
          g.arc(cx + Math.cos(a) * R * .86, cy + Math.sin(a) * R * .86, 9, 0, 6.2832);
          g.fill();
        }
      }
      // 中央阴影槽
      g.fillStyle = 'rgba(46,48,36,.55)';
      g.beginPath(); g.arc(cx, cy, 22, 0, 6.2832); g.fill();
      // 晷针投下的阴影（让俯视也能一眼认出是日晷）
      g.save();
      g.translate(cx, cy);
      g.rotate(-.55);
      var grad = g.createLinearGradient(0, 0, 0, R * .82);
      grad.addColorStop(0, 'rgba(34,36,28,.5)');
      grad.addColorStop(1, 'rgba(34,36,28,.05)');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(-14, 0);
      g.lineTo(14, 0);
      g.lineTo(70, R * .8);
      g.lineTo(-40, R * .8);
      g.closePath();
      g.fill();
      g.restore();
      // 裂纹
      g.strokeStyle = 'rgba(30,32,24,.55)'; g.lineWidth = 2;
      for (var c = 0; c < 7; c++) {
        var ang = r() * 6.2832, px = cx, py = cy;
        g.beginPath(); g.moveTo(px, py);
        for (var s = 0; s < 7; s++) {
          ang += (r() - .5) * .7;
          px += Math.cos(ang) * (10 + r() * 26);
          py += Math.sin(ang) * (10 + r() * 26);
          g.lineTo(px, py);
        }
        g.stroke();
      }
    });
  }

  // 浮空列车车窗：深色车体上的一排冷光窗
  function trainWinTex() {
    return tex('train_win', 512, 64, function (g, w, h) {
      var r = seeded('trainwin');
      g.clearRect(0, 0, w, h);
      for (var i = 0; i < 13; i++) {
        var x = 16 + i * 37, lit = r() > .18;
        g.fillStyle = lit ? 'rgba(190,170,245,.92)' : 'rgba(40,34,52,.9)';
        g.fillRect(x, 14, 24, 34);
        if (lit) {
          g.fillStyle = 'rgba(255,255,255,.35)';
          g.fillRect(x + 3, 17, 8, 12);
        }
      }
    });
  }

  // 河水：沿路径滚动的浅色波纹
  function waterTex() {
    return tex('water_river', 256, 256, function (g, w, h) {
      var r = seeded('water');
      g.fillStyle = '#2c5a60'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 90; i++) {
        g.strokeStyle = 'rgba(' + (150 + r() * 80 | 0) + ',' + (210 + r() * 40 | 0) + ',' + (210 + r() * 40 | 0) + ',' + (.06 + r() * .16) + ')';
        g.lineWidth = 1 + r() * 3;
        var x = r() * w, y = r() * h, len = 18 + r() * 70;
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + len * .3, y - 8, x + len * .6, y + 8, x + len, y);
        g.stroke();
      }
      for (var k = 0; k < 300; k++) {
        g.fillStyle = 'rgba(230,255,250,' + (.03 + r() * .1) + ')';
        g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
    });
  }

  function disposeGroup(g) {
    g.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        var mats = Array.isArray(o.material) ? o.material : [o.material];
        for (var i = 0; i < mats.length; i++) {
          if (mats[i].map && mats[i].map.__shared !== true) mats[i].map.dispose();
          mats[i].dispose();
        }
      }
    });
    if (g.parent) g.parent.remove(g);
  }

  function distToRoad(x, z, pts) {
    var best = 1e9;
    for (var i = 0; i < pts.length; i++) {
      var dx = x - pts[i].x, dz = z - pts[i].z, d = dx * dx + dz * dz;
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  }

  function segDist(x, z, pts) {
    return distToRoad(x, z, pts);
  }

  var ANIM = { floaters: [], scrolls: [] };
  var clockT = 0;

  // 当前区块的可行走信息：给 game.js 过滤小怪 / NPC 的出生点
  var WALK = null;
  function clearWalk() { WALK = null; }
  function canStand(x, z, r) {
    if (!WALK) return true;
    var walkHalf = WALK.id === 'farm' ? 84.5 : 33;
    if (Math.abs(x) > walkHalf || Math.abs(z) > walkHalf) return false;
    if (WALK.id === 'abyss' && z < abyssEdgeZ(x) + 1.8) return false; // 断崖之外是深渊
    r = (r == null) ? .7 : r;
    var cs = WALK.colliders;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      if (x > c.x - c.hx - r && x < c.x + c.hx + r &&
          z > c.z - c.hz - r && z < c.z + c.hz + r) return false;
    }
    return true;
  }
  // 在给定点附近找一个可站立点（找不到就返回原点）
  function standPoint(x, z, r) {
    if (canStand(x, z, r)) return { x: x, z: z };
    for (var rad = 1; rad <= 9; rad += .8) {
      for (var i = 0; i < 16; i++) {
        var a = i * Math.PI / 8 + (rad % 2 ? .22 : 0);
        var px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad;
        if (canStand(px, pz, r)) return { x: px, z: pz };
      }
    }
    return { x: x, z: z };
  }

  /* ============================================================
     共享：地表
     ============================================================ */
  function plainGround(c) {
    var groundSize = c.id === 'farm' ? 171 : 170;
    var gm = new THREE.PlaneGeometry(groundSize, groundSize, 50, 50);
    gm.rotateX(-Math.PI / 2);
    var gp = gm.attributes.position;
    var relax = c.id === 'corridor' ? .35 : 1;
    for (var i = 0; i < gp.count; i++) {
      var vx = gp.getX(i), vz = gp.getZ(i);
      var amp = Math.min(1, Math.max(0, (segDist(vx, vz, c.pts) - 5) / 16)) * relax;
      gp.setY(i, -.05 + (Math.sin(vx * .13 + vz * .07) + Math.sin(vz * .19 - vx * .08) * .7) * .07 * amp);
    }
    gm.computeVertexNormals();
    var map = c.id === 'corridor' ? floorTex() : groundTex(c.cfg, c.id);
    if (c.id === 'corridor') { map.repeat.set(10, 10); }
    var ground = new THREE.Mesh(gm, new THREE.MeshLambertMaterial({ map: map, flatShading: true }));
    c.G.add(ground);
  }

  /* ============================================================
     共享：路
     ============================================================ */
  function makeRoad(c) {
    var HALF = c.cfg.roadHalf, N = 150, pos = [], uv = [], idx = [];
    for (var i = 0; i <= N; i++) {
      var t = i / N, p = c.curve.getPointAt(t), tan = c.curve.getTangentAt(t);
      var nx = -tan.z, nz = tan.x, l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      pos.push(p.x + nx * HALF, .012, p.z + nz * HALF);
      pos.push(p.x - nx * HALF, .012, p.z - nz * HALF);
      uv.push(0, t * 14); uv.push(2, t * 14);
      if (i < N) { var a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    var rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    rg.setIndex(idx); rg.computeVertexNormals();
    c.G.add(new THREE.Mesh(rg, new THREE.MeshLambertMaterial({
      map: roadTex(c.cfg, c.id), color: 0xffffff, flatShading: true
    })));
    // 路缘
    [-1, 1].forEach(function (sd) {
      var p2 = [], uv2 = [], ix2 = [];
      for (var j = 0; j <= N; j++) {
        var tt = j / N, pp = c.curve.getPointAt(tt), tg = c.curve.getTangentAt(tt);
        var nx2 = -tg.z, nz2 = tg.x, l2 = Math.hypot(nx2, nz2) || 1; nx2 /= l2; nz2 /= l2;
        for (var e = 0; e < 2; e++) {
          var o2 = (HALF - .14 + (sd > 0 ? e : 1 - e) * .3) * sd;
          p2.push(pp.x + nx2 * o2, .03, pp.z + nz2 * o2);
        }
        uv2.push(0, tt * 20); uv2.push(1, tt * 20);
        if (j < N) { var b2 = j * 2; ix2.push(b2, b2 + 2, b2 + 1, b2 + 1, b2 + 2, b2 + 3); }
      }
      var eg = new THREE.BufferGeometry();
      eg.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3));
      eg.setAttribute('uv', new THREE.Float32BufferAttribute(uv2, 2));
      eg.setIndex(ix2); eg.computeVertexNormals();
      c.G.add(new THREE.Mesh(eg, new THREE.MeshLambertMaterial({ color: c.cfg.roadEdge, flatShading: true })));
    });
    // 路边断续矮墙（只给缄默地，给残城一点结构）
    if (c.id === 'surface') {
      var wallMat = new THREE.MeshLambertMaterial({ color: c.cfg.towerB, flatShading: true });
      for (var wi = 0; wi < 12; wi++) {
        var wt = .08 + wi * .075, wp = c.curve.getPointAt(wt), wtg = c.curve.getTangentAt(wt);
        var wnx = -wtg.z, wnz = wtg.x, wl = Math.hypot(wnx, wnz) || 1; wnx /= wl; wnz /= wl;
        var wsd = wi % 2 ? 1 : -1;
        var wo = HALF + .9 + c.rnd() * .8;
        var wx = wp.x + wnx * wo * wsd, wz = wp.z + wnz * wo * wsd;
        if (c.blocked(wx, wz, 1.4)) continue;
        var ww = 2.2 + c.rnd() * 2.4, wh = .7 + c.rnd() * .9;
        var wall = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, .55), wallMat);
        wall.position.set(wx, wh / 2 - .04, wz);
        wall.rotation.y = Math.atan2(wtg.x, wtg.z) + (c.rnd() - .5) * .2;
        c.shell(wall, 1.03);
        c.G.add(wall);
      }
    }
  }

  /* ============================================================
     共享：植被 / 岩石 / 结晶
     ============================================================ */
  function vegetation(c) {
    var rnd = c.rnd, treeN = c.cfg.trees | 0;
    var dummy = new THREE.Object3D();
    if (treeN > 0) {
      var trunkGeo = new THREE.CylinderGeometry(.12, .2, 1.5, 5);
      var leafGeo = new THREE.ConeGeometry(1, 2.2, 6);
      var trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x4a3a2a, flatShading: true }), treeN);
      var leaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshLambertMaterial({ color: c.cfg.leafA, flatShading: true }), treeN);
      var tn = 0, guard = 0;
      while (tn < treeN && guard++ < 600) {
        var a2 = rnd() * Math.PI * 2, rad2 = 8 + rnd() * 44;
        var tx = Math.cos(a2) * rad2, tz = Math.sin(a2) * rad2;
        if (segDist(tx, tz, c.pts) < (c.cfg.roadHalf || 4.2) + 1.8) continue;
        if (c.blocked(tx, tz, 3)) continue;
        if (c.avoidNear(tx, tz)) continue;
        var sc = .7 + rnd() * 1;
        dummy.position.set(tx, .7 * sc, tz); dummy.rotation.set(0, rnd() * 3, 0); dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix(); trunks.setMatrixAt(tn, dummy.matrix);
        dummy.position.set(tx, 1.65 * sc, tz); dummy.scale.set(sc, sc * (1 + rnd() * .3), sc);
        dummy.updateMatrix(); leaves.setMatrixAt(tn, dummy.matrix);
        tn++;
      }
      trunks.count = tn; leaves.count = tn;
      trunks.instanceMatrix.needsUpdate = true; leaves.instanceMatrix.needsUpdate = true;
      c.G.add(trunks); c.G.add(leaves);
    }

    var rockN = c.cfg.rocks | 0;
    if (rockN > 0) {
      var rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.7, 0),
        new THREE.MeshLambertMaterial({ color: c.cfg.towerB, flatShading: true }), rockN);
      var rn = 0, g2 = 0;
      while (rn < rockN && g2++ < 800) {
        var a3 = rnd() * Math.PI * 2, rad3 = 6 + rnd() * 50;
        var rx = Math.cos(a3) * rad3, rz = Math.sin(a3) * rad3;
        if (segDist(rx, rz, c.pts) < (c.cfg.roadHalf || 4.2) + 1.4) continue;
        if (c.blocked(rx, rz, 2.6)) continue;
        if (c.avoidNear(rx, rz)) continue;
        var rs = .35 + rnd() * 1.1;
        dummy.position.set(rx, -.06 + rs * .35, rz);
        dummy.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
        dummy.scale.set(rs, rs * .8, rs);
        dummy.updateMatrix(); rocks.setMatrixAt(rn, dummy.matrix);
        rn++;
      }
      rocks.count = rn; rocks.instanceMatrix.needsUpdate = true;
      c.G.add(rocks);
    }

    if (c.id !== 'farm') {
      var crysMat = new THREE.MeshLambertMaterial({ color: c.cfg.accent, emissive: c.cfg.accent, emissiveIntensity: .55, flatShading: true });
      for (var ci = 0; ci < 8; ci++) {
        var ct = .08 + rnd() * .84, cp = c.curve.getPointAt(ct), ctg = c.curve.getTangentAt(ct);
        var cnx = -ctg.z, cnz = ctg.x, cl = Math.hypot(cnx, cnz) || 1; cnx /= cl; cnz /= cl;
        var csd = rnd() > .5 ? 1 : -1, coff = (c.cfg.roadHalf || 4.2) + 1.2 + rnd() * 1.6;
        var cx = cp.x + cnx * coff * csd, cz = cp.z + cnz * coff * csd;
        if (c.blocked(cx, cz, 1.6)) continue;
        var cr2 = new THREE.Mesh(new THREE.IcosahedronGeometry(.3 + rnd() * .35, 0), crysMat);
        cr2.position.set(cx, .35, cz);
        cr2.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
        c.G.add(cr2);
      }
    }
  }

  /* ============================================================
     缄默地：残楼 + 悬空低模人像
     ============================================================ */
  function surfaceTowers(c) {
    var matA = new THREE.MeshLambertMaterial({ map: towerTex(c.cfg.towerA, c.id), flatShading: true });
    var matB = new THREE.MeshLambertMaterial({ map: towerTex(c.cfg.towerB, c.id), flatShading: true });
    var roofA = new THREE.MeshLambertMaterial({ color: 0x303834, flatShading: true });
    var roofB = new THREE.MeshLambertMaterial({ color: 0x232a27, flatShading: true });
    var rnd = c.rnd;

    function tower(x, z, w, h, d, ry, useA, lean) {
      var mat = useA ? matA : matB, roof = useA ? roofA : roofB;
      var body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mat, mat, roof, roof, mat, mat]);
      body.position.y = h / 2 - .8;
      body.rotation.z = lean;
      body.rotation.x = lean * .4;
      c.shell(body, 1.02);
      var grp = new THREE.Group();
      grp.add(body);
      var cap = new THREE.Mesh(new THREE.BoxGeometry(w * (.4 + rnd() * .5), 1.1 + rnd() * 2, d * (.4 + rnd() * .5)), mat);
      cap.position.set((rnd() - .5) * w * .35, h - .8 - h * .1, (rnd() - .5) * d * .35);
      cap.rotation.z = (rnd() - .5) * .9;
      cap.rotation.y = rnd() * 3;
      c.shell(cap, 1.03);
      grp.add(cap);
      if (rnd() > .5) {
        var chip = new THREE.Mesh(new THREE.BoxGeometry(w * .45, 1, 1.4), matB);
        chip.position.set((rnd() > .5 ? 1 : -1) * w * .56, h * (.3 + rnd() * .45), (rnd() - .5) * d);
        chip.rotation.z = (rnd() - .5) * .7;
        c.shell(chip, 1.04);
        grp.add(chip);
      }
      grp.position.set(x, -.02, z);
      grp.rotation.y = ry;
      c.G.add(grp);
      c.addCol(x, z, w * .55, d * .55);
    }

    var along = Math.max(6, c.cfg.towers - 6);
    for (var ti = 0; ti < along; ti++) {
      var tt = .07 + ti / Math.max(1, along - 1) * .86;
      var pp = c.curve.getPointAt(tt), tg = c.curve.getTangentAt(tt);
      var nx = -tg.z, nz = tg.x, nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      var sd = ti % 2 ? 1 : -1;
      var off = 8 + rnd() * 7;
      var x = pp.x + nx * off * sd, z = pp.z + nz * off * sd;
      if (c.blocked(x, z, 4.2)) { off += 7; x = pp.x + nx * off * sd; z = pp.z + nz * off * sd; if (c.blocked(x, z, 4.2)) continue; }
      var w = 2.4 + rnd() * 2.6, d = 2.2 + rnd() * 2.4;
      var h = 4.4 + rnd() * 6.6 + (off > 12 ? 3 : 0);
      tower(x, z, w, h, d, rnd() * 3, rnd() > .5, (rnd() - .5) * .26);
    }
    var extra = Math.max(2, c.cfg.towers - along);
    for (var ei = 0; ei < extra; ei++) {
      var ok = false, ex = 0, ez = 0, tries = 0;
      while (!ok && tries++ < 50) {
        var ang = rnd() * Math.PI * 2, rad = 20 + rnd() * 26;
        ex = Math.cos(ang) * rad; ez = Math.sin(ang) * rad;
        ok = segDist(ex, ez, c.pts) > 8 && !c.blocked(ex, ez, 4);
      }
      if (!ok) continue;
      tower(ex, ez, 2.6 + rnd() * 3.4, 6 + rnd() * 9, 2.4 + rnd() * 3, rnd() * 3, rnd() > .5, (rnd() - .5) * .3);
    }
  }

  // 半空中的低模人像：盒身 + 球头 + 细四肢，缓慢漂浮旋转
  function hoverFigure(c, x, z, baseY, sc) {
    var mat = new THREE.MeshLambertMaterial({
      color: 0xaecac2, emissive: 0x32564f, emissiveIntensity: .9,
      flatShading: true, transparent: true, opacity: .82
    });
    var g = new THREE.Group();
    function part(w, h, d, px, py, pz) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(px, py, pz); g.add(m); return m;
    }
    part(.16, .62, .18, -.14, .31, 0);
    part(.16, .62, .18, .14, .31, 0);
    part(.5, .62, .3, 0, .92, 0);
    var armL = part(.12, .58, .14, -.32, .96, 0); armL.rotation.z = .22;
    var armR = part(.12, .58, .14, .32, .96, 0); armR.rotation.z = -.22;
    var head = new THREE.Mesh(new THREE.IcosahedronGeometry(.23, 0), mat);
    head.position.set(0, 1.38, 0); g.add(head);
    g.position.set(x, baseY, z);
    g.scale.setScalar(sc || 1);
    g.rotation.y = c.rnd() * 6.28;
    c.G.add(g);
    // 地面淡影 + 悬浮光环：让人像明确"浮在半空"
    var shadow = new THREE.Mesh(new THREE.CircleGeometry(.62, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .26, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, .045, z);
    shadow.scale.setScalar((sc || 1) * (1.2 + baseY * .05));
    c.G.add(shadow);
    var halo = new THREE.Mesh(new THREE.RingGeometry(.34, .5, 20),
      new THREE.MeshBasicMaterial({ color: 0x7fe3d8, transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false }));
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -.35;
    halo.scale.setScalar(sc || 1);
    g.add(halo);
    ANIM.floaters.push({ g: g, y: baseY, ph: c.rnd() * 6.28, amp: .3 + c.rnd() * .25, sp: .7 + c.rnd() * .5, rot: .1 + c.rnd() * .14 });
  }

  function surfaceFigures(c) {
    var spots = [[-15, -4], [11, -11], [-5, -13], [17, 2], [-18, -12], [3, -7], [20, -5], [-9, 5]];
    for (var i = 0; i < spots.length; i++) {
      hoverFigure(c, spots[i][0], spots[i][1], 5.4 + c.rnd() * 3.6, .85 + c.rnd() * .5);
    }
    // 远处再补几个，形成层次
    for (var j = 0; j < 4; j++) {
      var a = c.rnd() * Math.PI * 2, rad = 16 + c.rnd() * 12;
      var x = Math.cos(a) * rad, z = Math.sin(a) * rad - 4;
      if (segDist(x, z, c.pts) < 3) continue;
      hoverFigure(c, x, z, 6.5 + c.rnd() * 3, .7 + c.rnd() * .3);
    }
  }

  /* ============================================================
     回声带：日晷 + 断墙（无高楼）
     ============================================================ */
  function gnomonGeo() {
    var t = .26;
    var pos = [
      -2.8, 0, t, 2.8, 0, t, .9, 4.8, t,
      -2.8, 0, -t, .9, 4.8, -t, 2.8, 0, -t
    ];
    var idx = [0, 1, 2, 3, 4, 5, 0, 3, 5, 0, 5, 1, 1, 5, 4, 1, 4, 2, 2, 4, 3, 2, 3, 0];
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  function sundial(c, cx, cz) {
    var K = .82; // 整体半径缩放，避免晷面被画面上沿裁掉
    var stone = new THREE.MeshLambertMaterial({ color: 0x8b8b74, flatShading: true });
    var dark = new THREE.MeshLambertMaterial({ color: 0x5c5f4c, flatShading: true });
    var face = new THREE.MeshLambertMaterial({ map: sundialTex(), flatShading: true });
    // 石基座
    var base = new THREE.Mesh(new THREE.CylinderGeometry(7.7 * K, 8.4 * K, .9, 28), stone);
    base.position.set(cx, .45, cz); c.shell(base, 1.015); c.G.add(base);
    // 晷面
    var dial = new THREE.Mesh(new THREE.CylinderGeometry(6.5 * K, 6.7 * K, .5, 32), [dark, face, dark]);
    dial.position.set(cx, 1.02, cz); c.G.add(dial);
    // 外圈刻度环
    var rim = new THREE.Mesh(new THREE.TorusGeometry(6.4 * K, .2, 4, 40), dark);
    rim.rotation.x = -Math.PI / 2; rim.position.set(cx, 1.28, cz); c.G.add(rim);
    // 晷针
    var gn = new THREE.Mesh(gnomonGeo(), new THREE.MeshLambertMaterial({ color: 0x9a9a80, flatShading: true, side: THREE.DoubleSide }));
    gn.position.set(cx, 1.24, cz); gn.scale.setScalar(K); gn.rotation.y = .45; c.shell(gn, 1.03); c.G.add(gn);
    // 中央晷心
    var hub = new THREE.Mesh(new THREE.CylinderGeometry(.5, .7, 1.5, 8), dark);
    hub.position.set(cx, 1.6, cz); c.G.add(hub);
    // 环绕断碑
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4 + .3;
      var rad = 9.2 * K + c.rnd() * 1.6;
      var sx = cx + Math.cos(a) * rad, sz = cz + Math.sin(a) * rad;
      if (c.blocked(sx, sz, 1.8)) continue;
      var h = 1.4 + c.rnd() * 2.6;
      var st = new THREE.Mesh(new THREE.BoxGeometry(.85, h, .7), stone);
      st.position.set(sx, h / 2 - .05, sz);
      st.rotation.set(0, a, (c.rnd() - .5) * .16);
      c.shell(st, 1.03);
      c.G.add(st);
      c.addCol(sx, sz, .5, .45);
    }
    c.avoid.push({ x: cx, z: cz, r: 8.6 });
  }

  function echoDecor(c) {
    sundial(c, -10, -9.5);
    // 残墙：把回声带拉成"还有人住过"的地表，而不是高楼
    var wallMat = new THREE.MeshLambertMaterial({ color: 0x70735e, flatShading: true });
    var capMat = new THREE.MeshLambertMaterial({ color: 0x575b48, flatShading: true });
    for (var i = 0; i < 8; i++) {
      var a = .25 + i * .66 + (c.rnd() - .5) * .2;
      var rad = 13 + c.rnd() * 9;
      var x = Math.cos(a) * rad, z = Math.sin(a) * rad - 2;
      if (z > 0) continue;
      if (c.blocked(x, z, 3.2)) continue;
      if (segDist(x, z, c.pts) < c.cfg.roadHalf + 3.5) continue;
      var w = 3.6 + c.rnd() * 2.6, h = 1.4 + c.rnd() * 1.4;
      var grp = new THREE.Group();
      var body = new THREE.Mesh(new THREE.BoxGeometry(w, h, .7), wallMat);
      body.position.y = h / 2 - .06; c.shell(body, 1.03); grp.add(body);
      var cap = new THREE.Mesh(new THREE.BoxGeometry(w * .45, .45, .9), capMat);
      cap.position.set((c.rnd() - .5) * w * .4, h + .1, 0);
      cap.rotation.z = (c.rnd() - .5) * .5;
      c.shell(cap, 1.03); grp.add(cap);
      grp.position.set(x, 0, z);
      grp.rotation.y = -a + (c.rnd() - .5) * .4;
      c.G.add(grp);
      c.addCol(x, z, w * .5, .55);
      c.avoid.push({ x: x, z: z, r: 4.5 });
    }
    // 散落的石梁
    var stone = new THREE.MeshLambertMaterial({ color: c.cfg.towerB, flatShading: true });
    for (var k = 0; k < 7; k++) {
      var bx = (c.rnd() - .5) * 44, bz = (c.rnd() - .5) * 28 - 2;
      if (segDist(bx, bz, c.pts) < c.cfg.roadHalf + 2 || c.blocked(bx, bz, 2.4)) continue;
      var bl = 2.5 + c.rnd() * 3.5;
      var beam = new THREE.Mesh(new THREE.BoxGeometry(bl, .5, .65), stone);
      beam.position.set(bx, .25, bz);
      beam.rotation.y = c.rnd() * 3;
      beam.rotation.z = (c.rnd() - .5) * .12;
      c.shell(beam, 1.03);
      c.G.add(beam);
    }
  }

  /* ============================================================
     残响回廊：石厅 + 成排拱门
     ============================================================ */
  function corridorDecor(c) {
    var stone = new THREE.MeshLambertMaterial({ color: c.cfg.towerA, flatShading: true });
    var stone2 = new THREE.MeshLambertMaterial({ color: c.cfg.towerB, flatShading: true });

    function arch(cx, cz, ry, span, ph) {
      var cos = Math.cos(ry), sin = Math.sin(ry);
      var lx = span / 2;
      if (c.blocked(cx + lx * cos, cz - lx * sin, 1.5)) return;
      if (c.blocked(cx - lx * cos, cz + lx * sin, 1.5)) return;
      var grp = new THREE.Group();
      [-1, 1].forEach(function (sd) {
        var px = sd * span / 2;
        var post = new THREE.Mesh(new THREE.BoxGeometry(1.2, ph, 1.2), stone);
        post.position.set(px, ph / 2, 0); c.shell(post, 1.03); grp.add(post);
        var base = new THREE.Mesh(new THREE.BoxGeometry(1.7, .5, 1.7), stone2);
        base.position.set(px, .25, 0); c.shell(base, 1.03); grp.add(base);
        var cap = new THREE.Mesh(new THREE.BoxGeometry(1.6, .42, 1.6), stone2);
        cap.position.set(px, ph + .21, 0); c.shell(cap, 1.03); grp.add(cap);
      });
      var arc = new THREE.Mesh(new THREE.TorusGeometry(span / 2, .34, 4, 16, Math.PI), stone);
      arc.position.set(0, ph, 0); c.shell(arc, 1.04); grp.add(arc);
      var key = new THREE.Mesh(new THREE.BoxGeometry(.8, .95, .9), stone2);
      key.position.set(0, ph + span / 2 + .08, 0); c.shell(key, 1.04); grp.add(key);
      grp.position.set(cx, 0, cz);
      grp.rotation.y = ry;
      c.G.add(grp);
      c.addCol(cx + lx * cos, cz - lx * sin, .8, .8);
      c.addCol(cx - lx * cos, cz + lx * sin, .8, .8);
    }

    // 两侧连续拱廊（拱面沿路，柱子立在路缘外）
    for (var st = .05; st <= .97; st += .085) {
      var p = c.curve.getPointAt(st), tg = c.curve.getTangentAt(st);
      var base = Math.atan2(tg.x, tg.z);
      var nx = -tg.z, nz = tg.x, l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      var off = c.cfg.roadHalf + 1.9;
      [-1, 1].forEach(function (sd) {
        var ax = p.x + nx * off * sd, az = p.z + nz * off * sd;
        if (c.blocked(ax, az, 2.6)) return;
        arch(ax, az, base + Math.PI / 2, 5.2, 4.2);
      });
    }

    // 横跨大厅的主拱门
    [[.24, 20.6, 5.2], [.52, 22.6, 5.9], [.8, 20.6, 5.2]].forEach(function (a) {
      var p = c.curve.getPointAt(a[0]), tg = c.curve.getTangentAt(a[0]);
      arch(p.x, p.z, Math.atan2(tg.x, tg.z), a[1], a[2]);
    });

    // 火盆
    var iron = new THREE.MeshLambertMaterial({ color: 0x3a3330, flatShading: true });
    var fireMat = new THREE.MeshBasicMaterial({ color: 0xffb45e });
    for (var i = 0; i < 4; i++) {
      var t = .18 + i * .22;
      var pp = c.curve.getPointAt(t), tg2 = c.curve.getTangentAt(t);
      var nx2 = -tg2.z, nz2 = tg2.x, l2 = Math.hypot(nx2, nz2) || 1; nx2 /= l2; nz2 /= l2;
      var sd2 = i % 2 ? 1 : -1, bo = c.cfg.roadHalf + 3.6;
      var bx = pp.x + nx2 * bo * sd2, bz = pp.z + nz2 * bo * sd2;
      if (c.blocked(bx, bz, 1.6)) continue;
      var leg = new THREE.Mesh(new THREE.CylinderGeometry(.13, .2, 1.0, 6), iron);
      leg.position.set(bx, .5, bz); c.G.add(leg);
      var bowl = new THREE.Mesh(new THREE.CylinderGeometry(.62, .34, .5, 8), iron);
      bowl.position.set(bx, 1.12, bz); c.shell(bowl, 1.04); c.G.add(bowl);
      var fire = new THREE.Mesh(new THREE.ConeGeometry(.36, .9, 5), fireMat);
      fire.position.set(bx, 1.75, bz); c.G.add(fire);
      ANIM.floaters.push({ g: fire, y: 1.75, ph: c.rnd() * 6, amp: .07, sp: 3.2, rot: 0, sway: .06, rz: 0 });
    }

    // 倒塌的柱段与碎石
    for (var k = 0; k < 12; k++) {
      var kt = .06 + c.rnd() * .88;
      var kp = c.curve.getPointAt(kt), ktg = c.curve.getTangentAt(kt);
      var knx = -ktg.z, knz = ktg.x, kl = Math.hypot(knx, knz) || 1; knx /= kl; knz /= kl;
      var ksd = c.rnd() > .5 ? 1 : -1, ko = c.cfg.roadHalf + 2.6 + c.rnd() * 2.4;
      var kx = kp.x + knx * ko * ksd, kz = kp.z + knz * ko * ksd;
      if (c.blocked(kx, kz, 1.8)) continue;
      var drum = new THREE.Mesh(new THREE.CylinderGeometry(.42, .46, 1.5 + c.rnd() * 1.4, 7), stone2);
      drum.position.set(kx, .48, kz);
      drum.rotation.set(Math.PI / 2, c.rnd() * 3, 0);
      c.shell(drum, 1.03);
      c.G.add(drum);
    }
  }

  /* ============================================================
     溺域深层：深渊 / 浮空列车 / 断裂平台 / 巨塔
     ============================================================ */
  function abyssEdgeZ(x) {
    return -13 + Math.sin(x * .31 + 1.2) * 1.5 + Math.sin(x * .13) * 2.0;
  }

  function abyssGround(c) {
    var N = 30, x0 = -90, x1 = 90, nearZ = 96;
    var pos = [], uv = [], idx = [];
    for (var i = 0; i <= N; i++) {
      var x = x0 + (x1 - x0) * i / N, z = abyssEdgeZ(x);
      pos.push(x, 0, z); uv.push((x + 90) / 22, (z + 90) / 22);
      pos.push(x, 0, nearZ); uv.push((x + 90) / 22, (nearZ + 90) / 22);
    }
    for (i = 0; i < N; i++) {
      var a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    var tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    tg.setIndex(idx); tg.computeVertexNormals();
    c.G.add(new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ map: groundTex(c.cfg, c.id), flatShading: true })));

    // 断崖立面
    var cp = [], cu = [], ci = [];
    for (i = 0; i <= N; i++) {
      var x2 = x0 + (x1 - x0) * i / N, z2 = abyssEdgeZ(x2);
      cp.push(x2, 0, z2); cu.push(x2 / 12, 0);
      cp.push(x2, -36, z2 - 3); cu.push(x2 / 12, 3);
      if (i < N) {
        var b = i * 2;
        ci.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    var cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
    cg.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2));
    cg.setIndex(ci); cg.computeVertexNormals();
    c.G.add(new THREE.Mesh(cg, new THREE.MeshLambertMaterial({ color: 0x1b1524, flatShading: true })));

    // 深不见底的底下
    var bottom = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), new THREE.MeshBasicMaterial({ color: 0x090610 }));
    bottom.rotation.x = -Math.PI / 2;
    bottom.position.set(0, -36, 0);
    c.G.add(bottom);

    // 平台边缘的残垣：既是视觉边界，也挡住玩家走到空中
    var stone = new THREE.MeshLambertMaterial({ color: c.cfg.towerB, flatShading: true });
    for (var wx = -56; wx <= 56; wx += 4.2) {
      var wz = abyssEdgeZ(wx);
      var ww = 3.6 + c.rnd() * 2.6, wh = 1.1 + c.rnd() * 1.5;
      var wall = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, 1.2), stone);
      wall.position.set(wx, wh / 2 - .1, wz);
      wall.rotation.set((c.rnd() - .5) * .08, (c.rnd() - .5) * .2, (c.rnd() - .5) * .1);
      c.shell(wall, 1.03);
      c.G.add(wall);
      c.addCol(wx, wz, ww * .5, .9);
    }
  }

  function trainWinMat() {
    return new THREE.MeshBasicMaterial({ map: trainWinTex(), transparent: true, depthWrite: false });
  }

  function abyssTrain(c, cx, cz, cy, ry, sc) {
    var grp = new THREE.Group();
    var bodyMat = new THREE.MeshLambertMaterial({ color: 0x353046, flatShading: true });
    var darkMat = new THREE.MeshLambertMaterial({ color: 0x1d1828, flatShading: true });
    var roofMat = new THREE.MeshLambertMaterial({ color: 0x453d5a, flatShading: true });
    var winMat = trainWinMat();
    var stripMat = new THREE.MeshBasicMaterial({ color: c.cfg.accent, transparent: true, opacity: .75, depthWrite: false });
    var headMat = new THREE.MeshBasicMaterial({ color: 0xf4e6ff });

    function wagon(off) {
      var len = 6.6;
      var b = new THREE.Mesh(new THREE.BoxGeometry(len, 2.7, 2.9), bodyMat);
      b.position.set(off, 0, 0); c.shell(b, 1.02); grp.add(b);
      // 侧面车窗
      [1, -1].forEach(function (sd) {
        var w = new THREE.Mesh(new THREE.PlaneGeometry(len * .9, .7), winMat);
        w.position.set(off, .3, 1.47 * sd);
        if (sd < 0) w.rotation.y = Math.PI;
        grp.add(w);
      });
      // 车顶：暗色顶盖 + 两条发光轨 + 通风脊
      var roof = new THREE.Mesh(new THREE.BoxGeometry(len * .94, .26, 2.5), roofMat);
      roof.position.set(off, 1.44, 0); grp.add(roof);
      [-.85, .85].forEach(function (sz) {
        var strip = new THREE.Mesh(new THREE.PlaneGeometry(len * .86, .28), stripMat);
        strip.rotation.x = -Math.PI / 2;
        strip.position.set(off, 1.585, sz);
        grp.add(strip);
      });
      var vent = new THREE.Mesh(new THREE.BoxGeometry(len * .34, .3, 1.0), darkMat);
      vent.position.set(off, 1.68, 0); grp.add(vent);
      // 底盘
      var under = new THREE.Mesh(new THREE.BoxGeometry(len * .8, .55, 2.2), darkMat);
      under.position.set(off, -1.6, 0); grp.add(under);
      [-2.1, 2.1].forEach(function (bx) {
        var bogie = new THREE.Mesh(new THREE.BoxGeometry(1.4, .55, 2.5), darkMat);
        bogie.position.set(off + bx, -1.9, 0); grp.add(bogie);
      });
    }
    // 三节车厢，段间用连接器连起来，俯视也能看出"列车"
    wagon(-7.6); wagon(0); wagon(7.6);
    [-3.8, 3.8].forEach(function (gx) {
      var link = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 2.35), darkMat);
      link.position.set(gx, 0, 0); grp.add(link);
    });
    // 贯通底盘 + 腰线灯带，避免三节车厢看成三块独立的建筑
    var chassis = new THREE.Mesh(new THREE.BoxGeometry(21.8, .4, 2.1), darkMat);
    chassis.position.set(0, -1.82, 0); grp.add(chassis);
    [1, -1].forEach(function (sd) {
      var line = new THREE.Mesh(new THREE.BoxGeometry(21.4, .14, .08), stripMat);
      line.position.set(0, -.55, 1.48 * sd);
      grp.add(line);
    });
    // 受电弓
    var mast = new THREE.Mesh(new THREE.BoxGeometry(.16, 1.1, .16), darkMat);
    mast.position.set(0, 2.1, 0); grp.add(mast);
    var bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, .12, .3), darkMat);
    bar.position.set(0, 2.65, 0); grp.add(bar);
    // 车头灯
    [1, -1].forEach(function (sd) {
      var head = new THREE.Mesh(new THREE.CircleGeometry(.26, 12), headMat);
      head.position.set(sd * 11.1, -.1, 0);
      head.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2;
      grp.add(head);
    });

    grp.position.set(cx, cy, cz);
    grp.rotation.set(0, ry, .07);
    grp.scale.setScalar(sc || 1);
    c.G.add(grp);

    var glow = new THREE.Mesh(new THREE.PlaneGeometry(30, 3.8),
      new THREE.MeshBasicMaterial({ color: c.cfg.accent, transparent: true, opacity: .14, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(cx, cy - 2.5, cz);
    c.G.add(glow);
    ANIM.floaters.push({ g: grp, y: cy, ph: c.rnd() * 6.28, amp: .2, sp: .5, rot: 0 });
  }

  function abyssDecor(c) {
    var rnd = c.rnd;
    // 两列浮空列车：一列横穿场地中部，一列贴着右侧低空滑过
    abyssTrain(c, -7, -3, 3.2, .25, .62);
    abyssTrain(c, 14, -7, 2.4, -.2, .48);

    // 断裂浮空平台
    var rock = new THREE.MeshLambertMaterial({ color: 0x3f354c, flatShading: true });
    var rock2 = new THREE.MeshLambertMaterial({ color: 0x2f2739, flatShading: true });
    for (var i = 0; i < 9; i++) {
      var x = (rnd() - .5) * 66;
      var z = -11.5 - rnd() * 6;
      var y = .8 + rnd() * 2.8;
      var w = 3 + rnd() * 5.5, d = 2.6 + rnd() * 4.5;
      var grp = new THREE.Group();
      var slab = new THREE.Mesh(new THREE.BoxGeometry(w, .8 + rnd() * .5, d), i % 2 ? rock : rock2);
      slab.position.y = 0; c.shell(slab, 1.03); grp.add(slab);
      var hang = new THREE.Mesh(new THREE.ConeGeometry(w * .34, 1.8 + rnd() * 2.4, 5), rock2);
      hang.position.y = -1.4; hang.rotation.z = Math.PI; grp.add(hang);
      grp.position.set(x, y, z);
      grp.rotation.set((rnd() - .5) * .18, rnd() * 3, (rnd() - .5) * .18);
      c.G.add(grp);
      ANIM.floaters.push({ g: grp, y: y, ph: rnd() * 6.28, amp: .14, sp: .45, rot: 0 });
    }

    // 断裂处坠落的碎块
    for (var k = 0; k < 16; k++) {
      var kx = (rnd() - .5) * 90;
      var kz = abyssEdgeZ(kx) - .8 - rnd() * 4.5;
      var ky = .5 + rnd() * 2.8;
      var s = .4 + rnd() * 1.3;
      var chunk = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), rock2);
      chunk.position.set(kx, ky, kz);
      chunk.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      c.shell(chunk, 1.04);
      c.G.add(chunk);
      ANIM.floaters.push({ g: chunk, y: ky, ph: rnd() * 6.28, amp: .18, sp: .6, rot: .1 });
    }

    // 深渊里的巨塔：逼近断崖、被画面上沿切掉，形成"看不到边"的高楼
    var farA = new THREE.MeshLambertMaterial({ map: towerTex('#3b3149', 'abyss_far'), flatShading: true });
    var farB = new THREE.MeshLambertMaterial({ map: towerTex('#2d2539', 'abyss_far'), flatShading: true });
    for (var ti = 0; ti < 18; ti++) {
      var side = rnd() > .5 ? 1 : -1;
      var tx = side * (12 + rnd() * 58);
      var tz = -14.2 - rnd() * 3.4;
      var tw = 5 + rnd() * 7, td = 5 + rnd() * 6, th = 42 + rnd() * 28;
      var t = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), rnd() > .5 ? farA : farB);
      t.position.set(tx, -36 + th / 2, tz);
      t.rotation.set(0, rnd() * 3, (rnd() - .5) * .1);
      c.shell(t, 1.02);
      c.G.add(t);
    }
    // 更远的一层塔，沉在深渊底部形成纵深
    for (var di = 0; di < 10; di++) {
      var dx = (rnd() - .5) * 150;
      var dz = -19 - rnd() * 30;
      var dw = 6 + rnd() * 9, dh = 40 + rnd() * 30;
      var dt = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, dw * .9), rnd() > .5 ? farA : farB);
      dt.position.set(dx, -36 + dh / 2, dz);
      dt.rotation.set(0, rnd() * 3, (rnd() - .5) * .08);
      c.G.add(dt);
    }
    // 近处几根断柱式残楼，压在崖边
    for (var mi = 0; mi < 5; mi++) {
      var mx = (rnd() - .5) * 80;
      if (Math.abs(mx) < 14) mx = (mx < 0 ? -1 : 1) * (14 + rnd() * 20);
      var mz = -12.6 - rnd() * 2.5;
      var mw = 2.2 + rnd() * 2.4, mh = 7 + rnd() * 9;
      var mt = new THREE.Mesh(new THREE.BoxGeometry(mw, mh, mw * .9), rnd() > .5 ? farA : farB);
      mt.position.set(mx, -2 + mh / 2, mz);
      mt.rotation.set(0, rnd() * 3, (rnd() - .5) * .12);
      c.shell(mt, 1.02);
      c.G.add(mt);
    }
    // 场内的擎天残楼：贴着画面两侧拔高，顶部被画面上沿切掉
    [[-19, -4, 5.6, 24], [17, -12, 6, 22]].forEach(function (b) {
      if (c.blocked(b[0], b[1], 6)) return;
      var bt = new THREE.Mesh(new THREE.BoxGeometry(b[2], b[3], b[2] * .85), b[3] > 28 ? farB : farA);
      bt.position.set(b[0], b[3] / 2 - .2, b[1]);
      bt.rotation.y = rnd() * 3;
      bt.rotation.z = (rnd() - .5) * .04;
      c.shell(bt, 1.02);
      c.G.add(bt);
      c.addCol(b[0], b[1], b[2] * .55, b[2] * .48);
    });

    // 地面上的仪式环，标记"祭祀 / 裂隙"
    var ring = new THREE.Mesh(new THREE.RingGeometry(4.4, 5.4, 40),
      new THREE.MeshBasicMaterial({ color: c.cfg.accent, transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, .06, 4);
    c.G.add(ring);
  }

  /* ============================================================
     静默田垄：河流 / 田地 / 小房子 / 远处城墙
     ============================================================ */
  var RIVER_PATH = [[15, -34], [18, -20], [18.5, -9], [14.5, -1], [10.5, 6], [10, 15], [12, 30], [14, 42]];

  function riverCurve() {
    return new THREE.CatmullRomCurve3(RIVER_PATH.map(function (p) {
      return new THREE.Vector3(p[0], 0, p[1]);
    }));
  }

  function river(c) {
    var curve = riverCurve();
    var HALF = 3.7, N = 110, pos = [], uv = [], idx = [];
    for (var i = 0; i <= N; i++) {
      var t = i / N, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
      var nx = -tan.z, nz = tan.x, l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      pos.push(p.x + nx * HALF, .006, p.z + nz * HALF);
      pos.push(p.x - nx * HALF, .006, p.z - nz * HALF);
      uv.push(0, t * 18); uv.push(1, t * 18);
      if (i < N) { var a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    var rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    rg.setIndex(idx); rg.computeVertexNormals();
    var wt = waterTex();
    var wm = new THREE.MeshLambertMaterial({
      map: wt, color: 0xffffff, transparent: true, opacity: .88,
      emissive: 0x0e2a30, emissiveIntensity: .55, flatShading: true
    });
    var mesh = new THREE.Mesh(rg, wm);
    c.G.add(mesh);
    ANIM.scrolls.push({ tex: wt, off: 0, spd: .03 });

    // 河岸：泥色窄带
    [-1, 1].forEach(function (sd) {
      var bp = [], bu = [], bi = [];
      for (var j = 0; j <= N; j++) {
        var tt = j / N, pp = curve.getPointAt(tt), tg = curve.getTangentAt(tt);
        var nx2 = -tg.z, nz2 = tg.x, l2 = Math.hypot(nx2, nz2) || 1; nx2 /= l2; nz2 /= l2;
        bp.push(pp.x + nx2 * HALF * sd, .011, pp.z + nz2 * HALF * sd);
        bp.push(pp.x + nx2 * (HALF + 1.1) * sd, .011, pp.z + nz2 * (HALF + 1.1) * sd);
        bu.push(0, tt * 20); bu.push(1, tt * 20);
        if (j < N) { var b2 = j * 2; bi.push(b2, b2 + 2, b2 + 1, b2 + 1, b2 + 2, b2 + 3); }
      }
      var bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
      bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2));
      bg.setIndex(bi); bg.computeVertexNormals();
      c.G.add(new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ color: 0x59503a, flatShading: true })));
    });
  }

  function farmBridge(c) {
    var rc = riverCurve();
    var best = 1e9, bx = 0, bz = 0;
    for (var i = 0; i <= 80; i++) {
      var p = rc.getPointAt(i / 80);
      var d = (p.x - 11) * (p.x - 11) + p.z * p.z;
      if (d < best) { best = d; bx = p.x; bz = p.z; }
    }
    var rp = new THREE.Vector3(bx, 0, bz);
    var bt = 0, bd = 1e9;
    for (var j = 0; j <= 100; j++) {
      var q = c.curve.getPointAt(j / 100);
      var dd = (q.x - rp.x) * (q.x - rp.x) + (q.z - rp.z) * (q.z - rp.z);
      if (dd < bd) { bd = dd; bt = j / 100; }
    }
    var bp = c.curve.getPointAt(bt), tg = c.curve.getTangentAt(bt);
    var ry = Math.atan2(tg.x, tg.z);
    var wood = new THREE.MeshLambertMaterial({ color: 0x3e2e20, flatShading: true });
    var plank = new THREE.MeshLambertMaterial({ color: 0x6e5438, flatShading: true });
    var grp = new THREE.Group();
    var deck = new THREE.Mesh(new THREE.BoxGeometry(11, .28, 10), plank);
    deck.position.y = .04; c.shell(deck, 1.02); grp.add(deck);
    [-1, 1].forEach(function (sd) {
      var rail = new THREE.Mesh(new THREE.BoxGeometry(.34, .95, 10), wood);
      rail.position.set(sd * 5.25, .68, 0); c.shell(rail, 1.03); grp.add(rail);
      for (var k = -2; k <= 2; k++) {
        var post = new THREE.Mesh(new THREE.BoxGeometry(.32, 1.15, .32), wood);
        post.position.set(sd * 5.25, .57, k * 2.4);
        grp.add(post);
      }
    });
    grp.position.set(bp.x, 0, bp.z);
    grp.rotation.y = ry;
    c.G.add(grp);
  }

  function farmHouse(c, x, z, ry) {
    var W = 5, D = 4, H = 3;
    var wall = new THREE.MeshLambertMaterial({ color: 0xb9a98a, flatShading: true });
    var beam = new THREE.MeshLambertMaterial({ color: 0x4d3b2a, flatShading: true });
    var roofMat = new THREE.MeshLambertMaterial({ color: 0x6e3f34, flatShading: true });
    var grp = new THREE.Group();
    var body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), wall);
    body.position.y = H / 2; c.shell(body, 1.02); grp.add(body);
    // 四角木骨
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) {
      var b = new THREE.Mesh(new THREE.BoxGeometry(.22, H, .22), beam);
      b.position.set(q[0] * W * .5, H / 2, q[1] * D * .5);
      grp.add(b);
    });
    var roof = new THREE.Mesh(new THREE.CylinderGeometry(.05, Math.max(W, D) * .76, 2.3, 4), roofMat);
    roof.position.y = H + 1.1; roof.rotation.y = Math.PI / 4;
    c.shell(roof, 1.03); grp.add(roof);
    var door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.9, .14), beam);
    door.position.set(0, .95, D / 2 + .02); grp.add(door);
    var winMat = new THREE.MeshBasicMaterial({ color: 0xffcf82 });
    [-1.6, 1.6].forEach(function (wx) {
      var win = new THREE.Mesh(new THREE.PlaneGeometry(.7, .6), winMat);
      win.position.set(wx, 1.75, D / 2 + .03); grp.add(win);
    });
    var chim = new THREE.Mesh(new THREE.BoxGeometry(.55, 1.3, .55), beam);
    chim.position.set(W * .28, H + 1.5, -D * .2); grp.add(chim);
    grp.position.set(x, 0, z);
    grp.rotation.y = ry;
    c.G.add(grp);
    c.addCol(x, z, W * .56, D * .56);
    c.avoid.push({ x: x, z: z, r: 6 });
  }

  function farmField(c, cx, cz, w, d, color) {
    // 土底
    var soil = new THREE.Mesh(new THREE.BoxGeometry(w + .8, .1, d + .8),
      new THREE.MeshLambertMaterial({ color: 0x4a3b28, flatShading: true }));
    soil.position.set(cx, .03, cz);
    c.G.add(soil);

    var rows = Math.max(3, Math.round(d / 1.5));
    var cols = Math.max(6, Math.round(w / 1.15));
    var geo = new THREE.ConeGeometry(.24, .9, 4);
    var mat = new THREE.MeshLambertMaterial({ color: color, flatShading: true });
    var inst = new THREE.InstancedMesh(geo, mat, rows * cols);
    var dm = new THREE.Object3D(), n = 0;
    for (var r = 0; r < rows; r++) {
      for (var col = 0; col < cols; col++) {
        var px = cx - w / 2 + (col + .5) * (w / cols) + (c.rnd() - .5) * .2;
        var pz = cz - d / 2 + (r + .5) * (d / rows) + (c.rnd() - .5) * .2;
        var sc = .8 + c.rnd() * .5;
        dm.position.set(px, .45 * sc, pz);
        dm.rotation.set(0, c.rnd() * 3, 0);
        dm.scale.set(sc, sc * (1 + c.rnd() * .25), sc);
        dm.updateMatrix();
        inst.setMatrixAt(n++, dm.matrix);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    c.G.add(inst);

    // 简易木栅栏
    var wood = new THREE.MeshLambertMaterial({ color: 0x5b4630, flatShading: true });
    var hx = w / 2 + .5, hz = d / 2 + .5;
    for (var i = 0; i <= 4; i++) {
      [-1, 1].forEach(function (sd) {
        var post = new THREE.Mesh(new THREE.BoxGeometry(.16, 1.05, .16), wood);
        post.position.set(cx - hx + i * (w + 1) / 4, .52, cz + hz * sd);
        c.G.add(post);
      });
    }
    [-1, 1].forEach(function (sd) {
      var rail = new THREE.Mesh(new THREE.BoxGeometry(w + 1, .12, .12), wood);
      rail.position.set(cx, .62, cz + hz * sd);
      c.G.add(rail);
    });
    c.avoid.push({ x: cx, z: cz, r: Math.max(w, d) * .62 });
  }

  function farmWall(c) {
    var zc = -9.5;
    var stone = new THREE.MeshLambertMaterial({ color: 0x7c7563, flatShading: true });
    var stone2 = new THREE.MeshLambertMaterial({ color: 0x655f4f, flatShading: true });
    // 主墙：中间留出河口（水门），让河流穿墙而过
    for (var x = -58; x <= 62; x += 8) {
      if (x > 12 && x < 24) continue;
      var seg = new THREE.Mesh(new THREE.BoxGeometry(7.6, 8, 2.6), stone);
      seg.position.set(x, 4, zc);
      seg.rotation.y = (c.rnd() - .5) * .03;
      c.shell(seg, 1.02);
      c.G.add(seg);
      for (var k = -1; k <= 1; k++) {
        var mer = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 2.6), stone2);
        mer.position.set(x + k * 2.3, 8.75, zc);
        c.G.add(mer);
      }
    }
    // 墙内走道
    var walkL = new THREE.Mesh(new THREE.BoxGeometry(70, .7, 1.4), stone2);
    walkL.position.set(-23, 8.35, zc + 1.9); c.G.add(walkL);
    var walkR = new THREE.Mesh(new THREE.BoxGeometry(38, .7, 1.4), stone2);
    walkR.position.set(43, 8.35, zc + 1.9); c.G.add(walkR);
    // 塔楼
    [-46, -30, -10, 6, 30, 46].forEach(function (tx) {
      var t = new THREE.Mesh(new THREE.BoxGeometry(6.4, 11, 6.4), stone);
      t.position.set(tx, 5.5, zc + 1.2);
      c.shell(t, 1.02);
      c.G.add(t);
      var cap = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.6, 1.2, 4), stone2);
      cap.position.set(tx, 11.6, zc + 1.2);
      cap.rotation.y = Math.PI / 4;
      c.shell(cap, 1.03);
      c.G.add(cap);
      var flag = new THREE.Mesh(new THREE.BoxGeometry(.18, 3.2, .18), stone2);
      flag.position.set(tx, 13.7, zc + 1.2);
      c.G.add(flag);
    });
    // 城墙碰撞体（河口留空）
    c.addCol(-23, zc, 35, 1.8);
    c.addCol(43, zc, 19, 1.8);
    for (var ax = -54; ax <= 54; ax += 9) {
      if (ax > 10 && ax < 26) continue;
      c.avoid.push({ x: ax, z: zc, r: 6 });
    }
  }

  function farmDecor(c) {
    river(c);
    farmBridge(c);
    farmHouse(c, -14, 0, .18);
    farmHouse(c, -24, -4, .55);
    farmHouse(c, 6, -5, -.22);
    farmField(c, -22, 4, 10, 8, 0xd8df9a);
    farmField(c, -31, -6, 6, 5, 0x9fcf7c);
    farmField(c, -16, -6, 7, 4, 0xbfd98a);
    farmWall(c);
    // 草垛
    var hayM = new THREE.MeshLambertMaterial({ color: 0x8a7238, flatShading: true });
    for (var i = 0; i < 5; i++) {
      var hx = -20 + i * 7 + (c.rnd() - .5) * 3;
      var hz = 12 - c.rnd() * 4;
      if (segDist(hx, hz, c.pts) < c.cfg.roadHalf + 2 || c.blocked(hx, hz, 2)) continue;
      var hay = new THREE.Mesh(new THREE.CylinderGeometry(.78, .78, 1.5, 8), hayM);
      hay.position.set(hx, .7, hz);
      hay.rotation.z = Math.PI / 2;
      hay.rotation.y = c.rnd() * 3;
      c.shell(hay, 1.04);
      c.G.add(hay);
    }
  }

  /* ============================================================
     主构建
     ============================================================ */
  function build(o) {
    var id = o.id, cfg = CFG[id];
    if (!cfg || !THREE) return null;

    var G = new THREE.Group();
    G.userData.dispose = function () { disposeGroup(G); };
    o.root.add(G);

    ANIM.floaters.length = 0;
    ANIM.scrolls.length = 0;
    WALK = { id: id, colliders: o.colliders || [] };

    if (o.scene && o.scene.fog) o.scene.fog.density = id === 'abyss' ? .019 : .013;
    var rnd = seeded('art_' + id);

    var curve = new THREE.CatmullRomCurve3(cfg.route.map(function (p) {
      return new THREE.Vector3(p[0], 0, p[1]);
    }));
    var pts = [];
    for (var s = 0; s <= 200; s++) pts.push(curve.getPointAt(s / 200));

    var OUT = new THREE.MeshBasicMaterial({ color: 0x0a0f0d, side: THREE.BackSide });
    function shell(mesh, k) {
      var sh = new THREE.Mesh(mesh.geometry, OUT);
      sh.scale.setScalar(k || 1.025);
      mesh.add(sh);
    }

    var avoid = [];
    var c = {
      G: G, id: id, cfg: cfg, rnd: rnd, curve: curve, pts: pts, o: o,
      shell: shell,
      blocked: function (x, z, r) {
        r = r || 3.4;
        if (!o.reserved) return false;
        for (var i = 0; i < o.reserved.length; i++) {
          var p = o.reserved[i];
          if (Math.hypot(p.x - x, p.z - z) < r) return true;
        }
        return false;
      },
      addCol: function (x, z, hx, hz) {
        if (o.colliders) o.colliders.push({ x: x, z: z, hx: hx, hz: hz });
      },
      avoid: avoid,
      avoidNear: function (x, z) {
        for (var i = 0; i < avoid.length; i++) {
          if (Math.hypot(avoid[i].x - x, avoid[i].z - z) < avoid[i].r) return true;
        }
        return false;
      }
    };

    if (id === 'abyss') abyssGround(c);
    else plainGround(c);

    makeRoad(c);

    if (id === 'surface') {
      surfaceTowers(c);
      surfaceFigures(c);
    } else if (id === 'echo') {
      echoDecor(c);
    } else if (id === 'corridor') {
      corridorDecor(c);
    } else if (id === 'abyss') {
      abyssDecor(c);
    } else if (id === 'farm') {
      farmDecor(c);
    }

    vegetation(c);

    var lightColor = cfg.accent;
    if (id === 'farm') lightColor = 0xffcf82;
    if (id === 'abyss') lightColor = 0xb794f4;
    var light = new THREE.PointLight(lightColor, id === 'abyss' ? .42 : .5, 36, 2);
    light.position.set(id === 'farm' ? -6 : 2, 7, id === 'farm' ? -4 : -2);
    G.add(light);

    var meshes = 0;
    G.traverse(function (m) { if (m.isMesh) meshes++; });
    window.SceneArt.last = { id: id, meshes: meshes, mode: '3d' };
    return G;
  }

  function tick() {
    clockT += .016;
    var f = ANIM.floaters, i;
    for (i = 0; i < f.length; i++) {
      var it = f[i];
      it.g.position.y = it.y + Math.sin(clockT * it.sp + it.ph) * it.amp;
      if (it.rot) it.g.rotation.y += it.rot * .016;
      if (it.sway) it.g.rotation.z = (it.rz || 0) + Math.sin(clockT * 1.6 + it.ph) * it.sway;
    }
    var sc = ANIM.scrolls;
    for (i = 0; i < sc.length; i++) {
      sc[i].tex.offset.y = (sc[i].off + clockT * sc[i].spd) % 1;
    }
  }

  function npcSpots(id) { return SPOTS[id] || null; }

  window.SceneArt = {
    init: init, build: build, ready: ready, npcSpots: npcSpots, tick: tick,
    clearWalk: clearWalk, canStand: canStand, standPoint: standPoint, last: null
  };
})();
