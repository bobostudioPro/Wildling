'use strict';
/* ================================================================
 * 《小荒野》—— 手绘卡通生存小游戏
 * 原生微信小游戏 Canvas 2D，无第三方依赖。
 * 画风：粗黑描边 / 歪斜手绘 / 纸质肌理（致敬蒂姆·伯顿式卡通）
 * 玩法：采集 -> 制作 -> 生火 -> 熬过黑夜，看你能活几天。
 * ================================================================ */

/* ------------------------- 1. 画布与平台 ------------------------- */
var canvas = wx.createCanvas();
var ctx = canvas.getContext('2d');
var W = 375, H = 667, DPR = 1;
var L = {};

function resize() {
  var info = {};
  try { info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync(); } catch (e) {}
  W = info.windowWidth || 375;
  H = info.windowHeight || 667;
  DPR = info.pixelRatio || 1;
  canvas.width = Math.floor(W * DPR);
  canvas.height = Math.floor(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  computeLayout();
}
resize();
try { wx.onResize(function () { resize(); }); } catch (e) {}

/* --------------------------- 2. 工具函数 -------------------------- */
function rnd(a, b) { return a + Math.random() * (b - a); }
function rndi(a, b) { return Math.floor(rnd(a, b + 1)); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function len(x, y) { return Math.sqrt(x * x + y * y); }
function d2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
function ease(t) { return t * t * (3 - 2 * t); }

/* 手绘多边形：每个顶点轻微抖动，用二次曲线连接，形成"铅笔稿"质感 */
function polyPath(pts, close, wob) {
  wob = wob || 0;
  var n = pts.length;
  if (n < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0] + rnd(-wob, wob), pts[0][1] + rnd(-wob, wob));
  for (var i = 0; i < n; i++) {
    var p = pts[i], q = pts[(i + 1) % n];
    var mx = (p[0] + q[0]) / 2 + rnd(-wob, wob);
    var my = (p[1] + q[1]) / 2 + rnd(-wob, wob);
    ctx.quadraticCurveTo(p[0] + rnd(-wob, wob), p[1] + rnd(-wob, wob), mx, my);
  }
  if (close !== false) ctx.closePath();
}
function shape(pts, fill, lw, close, wob) {
  polyPath(pts, close, wob);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw !== 0) { ctx.lineWidth = lw || 3; ctx.strokeStyle = C.ink; ctx.stroke(); }
}
function oval(cx, cy, rx, ry, fill, lw, wob) {
  var pts = [];
  for (var i = 0; i < 12; i++) {
    var a = i / 12 * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  shape(pts, fill, lw, true, wob || 0);
}
function line(x1, y1, x2, y2, lw, color) {
  ctx.beginPath();
  ctx.moveTo(x1 + rnd(-0.8, 0.8), y1 + rnd(-0.8, 0.8));
  ctx.quadraticCurveTo((x1 + x2) / 2 + rnd(-1.5, 1.5), (y1 + y2) / 2 + rnd(-1.5, 1.5), x2 + rnd(-0.8, 0.8), y2 + rnd(-0.8, 0.8));
  ctx.strokeStyle = color || C.ink;
  ctx.lineWidth = lw || 2.5;
  ctx.stroke();
}
function roundRect(x, y, w, h, r, fill, lw) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.stroke(); }
}
function text(str, x, y, size, color, align, weight) {
  ctx.font = (weight || 'bold') + ' ' + size + 'px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = color || C.ink;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/* --------------------------- 3. 调色板 --------------------------- */
var C = {
  ink: '#26221d',
  paper: '#efe3c6',
  paperDark: '#d9c9a4',
  ground: '#a9bd70',
  groundDark: '#8fa459',
  stain: '#c3cf8d',
  blade: '#6f8f45',
  flower: '#f3e7b0',
  leaf: '#4a6b3f',
  leafDark: '#34502f',
  leafLight: '#6f9457',
  trunk: '#8a5c37',
  trunkDark: '#5d3c24',
  grass: '#b6ad59',
  grassDark: '#7e8c3c',
  twig: '#9b6b40',
  berry: '#d64b3f',
  berryDark: '#a02e28',
  rock: '#9c9c94',
  rockDark: '#6d6d68',
  fire: '#ff9a35',
  fireMid: '#ffcd5c',
  fireLight: '#fff1a8',
  night: '#0e1630',
  eye: '#ff5a4d',
  skin: '#f3c99b',
  skinShade: '#dca97c',
  hat: '#d6a13e',
  shirt: '#7d9b6b',
  white: '#fffaf0'
};

/* --------------------------- 4. 游戏状态 -------------------------- */
var WORLD_W = 2600, WORLD_H = 2000;
var DAY_LEN = 105;                 // 一天时长（秒）
var SAVE_KEY = 'little_wild_best_v1';

var G = {
  phase: 'start',                  // start | play | over
  paused: false,
  time: 22,                        // 当前时刻 0~DAY_LEN
  day: 1,
  totalTime: 0,
  player: null,
  inv: { berry: 0, grass: 0, twig: 0, wood: 0, rock: 0 },
  hasAxe: false,
  resources: [],
  fires: [],
  foes: [],
  particles: [],
  floats: [],
  decor: [],
  gathered: 0,
  killed: 0,
  best: 1,
  spawnTimer: 0,
  shake: 0,
  toast: '',
  toastT: 0,
  hint: ''
};

try { G.best = wx.getStorageSync(SAVE_KEY) || 1; } catch (e) {}

function newPlayer() {
  return {
    x: WORLD_W / 2, y: WORLD_H / 2,
    hp: 100, hunger: 100,
    face: 1, moving: false,
    anim: 0, action: 0, actionType: '',
    invuln: 0, atkCd: 0, target: null,
    walkT: 0
  };
}

/* --------------------------- 5. 世界生成 -------------------------- */
function genWorld() {
  G.resources = []; G.fires = []; G.foes = []; G.particles = []; G.floats = [];
  G.decor = [];
  var cx = WORLD_W / 2, cy = WORLD_H / 2;

  // 纸质斑点与小装饰
  for (var i = 0; i < 620; i++) {
    G.decor.push({
      x: rnd(0, WORLD_W), y: rnd(0, WORLD_H),
      s: rnd(0.6, 1.6), a: rnd(0.25, 0.7),
      kind: pick(['blade', 'blade', 'blade', 'flower', 'pebble', 'stain', 'stain']),
      rot: rnd(-0.7, 0.7)
    });
  }

  // 资源分布：出生点附近留一圈空地
  var plan = [
    ['tree', 30], ['grass', 22], ['sapling', 18], ['berry', 20], ['rock', 15]
  ];
  for (var p = 0; p < plan.length; p++) {
    var type = plan[p][0], count = plan[p][1];
    for (var k = 0; k < count; k++) {
      var x, y, tries = 0;
      do {
        x = rnd(90, WORLD_W - 90); y = rnd(90, WORLD_H - 90);
        tries++;
      } while (d2(x, y, cx, cy) < 150 * 150 && tries < 30);
      G.resources.push(makeResource(type, x, y));
    }
  }

  // 出生点周围放一组"开局礼包"，保证开局就能采集，不至于空手饿死
  var starter = [
    ['berry', 66, -46], ['grass', -70, 40], ['sapling', 55, 62],
    ['rock', -62, -52], ['grass', 78, 12], ['berry', -60, 60]
  ];
  for (var s = 0; s < starter.length; s++) {
    G.resources.push(makeResource(starter[s][0], cx + starter[s][1], cy + starter[s][2]));
  }
}
function makeResource(type, x, y) {
  return {
    type: type, x: x, y: y,
    amount: type === 'tree' ? 4 : (type === 'rock' ? 3 : 2),
    hp: type === 'tree' ? 3 : (type === 'rock' ? 3 : 1),
    maxHp: type === 'tree' ? 3 : (type === 'rock' ? 3 : 1),
    regrow: 0, shake: 0, seed: rnd(0, 100), dead: false
  };
}

function resetGame() {
  genWorld();
  G.player = newPlayer();
  G.inv = { berry: 0, grass: 0, twig: 0, wood: 0, rock: 0 };
  G.hasAxe = false; G.day = 1; G.time = 22; G.totalTime = 0;
  G.gathered = 0; G.killed = 0; G.spawnTimer = 8;
  G.shake = 0; G.toast = ''; G.toastT = 0;
  G.paused = false; G.phase = 'play';
  say('天亮了。先去采点草和树枝吧！', 3.5);
}

/* --------------------------- 6. 输入系统 -------------------------- */
function computeLayout() {
  var slot = clamp(W / 8.4, 38, 54);
  var n = 6;
  var barW = slot * n + 10;
  L.slot = slot;
  L.barX = (W - barW) / 2;
  L.barY = H - slot - 12;
  L.actR = clamp(H * 0.072, 33, 46);
  L.actX = W - L.actR - 16;
  L.actY = L.barY - L.actR - 16;
  L.joyR = clamp(H * 0.09, 42, 60);
  L.joyX = L.joyR + 18;
  L.joyY = L.actY;
  L.pauseX = W - 30; L.pauseY = 30;
  L.btnW = clamp(W * 0.55, 190, 280);
  L.btnX = (W - L.btnW) / 2;
  L.btnH = 48;
  L.btnStartY = H * 0.72;
  L.btnSecondY = L.btnStartY + L.btnH + 16;
}
computeLayout();

var joyId = null, joyBaseX = 0, joyBaseY = 0, joyDX = 0, joyDY = 0;
var moveX = 0, moveY = 0;

function inCircle(x, y, cx, cy, r) { return d2(x, y, cx, cy) <= r * r; }
function inRect(x, y, rx, ry, rw, rh) { return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh; }

function handleTap(x, y) {
  if (G.phase === 'start') {
    if (inRect(x, y, L.btnX, L.btnStartY, L.btnW, L.btnH)) resetGame();
    return;
  }
  if (G.phase === 'over') {
    if (inRect(x, y, L.btnX, L.btnStartY, L.btnW, L.btnH)) resetGame();
    return;
  }
  if (G.paused) {
    if (inRect(x, y, L.btnX, L.btnStartY, L.btnW, L.btnH)) { G.paused = false; return; }
    if (inRect(x, y, L.btnX, L.btnSecondY, L.btnW, L.btnH)) { resetGame(); return; }
    return;
  }

  if (inCircle(x, y, L.pauseX, L.pauseY, 22)) { G.paused = true; return; }
  if (inCircle(x, y, L.actX, L.actY, L.actR + 6)) { doAction(); return; }

  // 物品栏
  for (var i = 0; i < 6; i++) {
    var sx = L.barX + i * L.slot;
    if (inRect(x, y, sx, L.barY, L.slot, L.slot)) { useSlot(i); return; }
  }

  // 点击场景中的资源：够得着就采集，够不着就提示
  var cam = camera();
  var wx = x + cam.x, wy = y + cam.y;
  var r = nearestResource(46);
  if (r && d2(wx, wy, r.x, r.y) < 80 * 80) {
    if (d2(G.player.x, G.player.y, r.x, r.y) < 92 * 92) harvest(r);
    else say('走近一点才能采集', 1.2);
  }
}

function touchList(e) {
  return (e.changedTouches && e.changedTouches.length) ? e.changedTouches : (e.touches || []);
}
function onTouchStart(e) {
  var list = touchList(e);
  for (var i = 0; i < list.length; i++) {
    var t = list[i];
    if (G.phase === 'play' && !G.paused && joyId === null &&
        t.clientX < W * 0.52 && t.clientY > H * 0.34 && t.clientY < L.barY - 6 &&
        !inCircle(t.clientX, t.clientY, L.actX, L.actY, L.actR + 12)) {
      joyId = t.identifier;
      joyBaseX = t.clientX; joyBaseY = t.clientY;
      joyDX = 0; joyDY = 0;
    } else {
      handleTap(t.clientX, t.clientY);
    }
  }
}
function onTouchMove(e) {
  var list = touchList(e);
  for (var i = 0; i < list.length; i++) {
    var t = list[i];
    if (t.identifier === joyId || (joyId !== null && list.length === 1)) {
      var dx = t.clientX - joyBaseX, dy = t.clientY - joyBaseY;
      var d = len(dx, dy), max = L.joyR;
      if (d > max) { dx = dx / d * max; dy = dy / d * max; }
      joyDX = dx; joyDY = dy;
    }
  }
}
function onTouchEnd(e) {
  var list = touchList(e);
  for (var i = 0; i < list.length; i++) {
    if (list[i].identifier === joyId) {
      joyId = null; joyDX = 0; joyDY = 0;
    }
  }
}
try {
  wx.onTouchStart(onTouchStart); wx.onTouchMove(onTouchMove);
  wx.onTouchEnd(onTouchEnd); wx.onTouchCancel(onTouchEnd);
} catch (e) {}

// 浏览器预览时支持鼠标操作
try {
  if (typeof document !== 'undefined') {
    var cv = canvas;
    cv.addEventListener('mousedown', function (e) {
      var r = cv.getBoundingClientRect();
      var x = (e.clientX - r.left) * (W / r.width), y = (e.clientY - r.top) * (H / r.height);
      if (G.phase === 'play' && !G.paused && x < W * 0.52 && y > H * 0.34 && y < L.barY - 6 &&
          !inCircle(x, y, L.actX, L.actY, L.actR + 12)) {
        joyId = -1; joyBaseX = x; joyBaseY = y;
      } else handleTap(x, y);
    });
    cv.addEventListener('mousemove', function (e) {
      if (joyId === null) return;
      var r = cv.getBoundingClientRect();
      var x = (e.clientX - r.left) * (W / r.width), y = (e.clientY - r.top) * (H / r.height);
      var dx = x - joyBaseX, dy = y - joyBaseY, d = len(dx, dy);
      if (d > L.joyR) { dx = dx / d * L.joyR; dy = dy / d * L.joyR; }
      joyDX = dx; joyDY = dy;
    });
    window.addEventListener('mouseup', function () { joyId = null; joyDX = 0; joyDY = 0; });
  }
} catch (e) {}

/* --------------------------- 7. 玩法逻辑 -------------------------- */
function camera() {
  var x = G.player.x - W / 2, y = G.player.y - H / 2;
  return {
    x: clamp(x, 0, Math.max(0, WORLD_W - W)),
    y: clamp(y, 0, Math.max(0, WORLD_H - H))
  };
}
function say(msg, t) { G.toast = msg; G.toastT = t || 2; }
function burst(x, y, color, count, type) {
  for (var i = 0; i < count; i++) {
    G.particles.push({
      x: x, y: y, vx: rnd(-60, 60), vy: rnd(-110, -30),
      life: rnd(0.5, 1.1), max: 1.1, color: color, size: rnd(2, 5),
      type: type || 'dot', rot: rnd(0, 6.28)
    });
  }
}
function floatText(x, y, str, color) {
  G.floats.push({ x: x, y: y, str: str, color: color || C.ink, life: 1.2 });
}

function nearestResource(maxD) {
  var best = null, bd = maxD * maxD;
  for (var i = 0; i < G.resources.length; i++) {
    var r = G.resources[i];
    if (r.dead || r.amount <= 0) continue;
    var d = d2(G.player.x, G.player.y, r.x, r.y);
    if (d < bd) { bd = d; best = r; }
  }
  return best;
}
function nearestFoe(maxD) {
  var best = null, bd = maxD * maxD;
  for (var i = 0; i < G.foes.length; i++) {
    var f = G.foes[i];
    if (f.dead) continue;
    var d = d2(G.player.x, G.player.y, f.x, f.y);
    if (d < bd) { bd = d; best = f; }
  }
  return best;
}

var RES_NAME = { berry: '浆果', grass: '草', sapling: '树枝', twig: '树枝', wood: '木头', rock: '石头' };

function harvest(r) {
  if (!r || r.dead) return;
  var p = G.player;
  p.action = 0.45; p.actionType = 'harvest'; p.target = r;
  r.shake = 0.45;
  if (r.type === 'tree' || r.type === 'rock') {
    if (r.type === 'tree' && !G.hasAxe) { say('需要一把斧头！用 2 树枝 + 1 石头制作', 2); return; }
    r.hp -= (r.type === 'tree' || G.hasAxe) ? 2 : 1;
    burst(r.x, r.y - 12, r.type === 'tree' ? C.leaf : C.rock, 6);
    if (r.hp <= 0) {
      var amount = r.amount;
      addItem(r.type === 'tree' ? 'wood' : 'rock', amount);
      floatText(r.x, r.y - 35, '+' + amount + ' ' + RES_NAME[r.type === 'tree' ? 'wood' : 'rock']);
      r.dead = true;
      G.gathered += amount;
    } else {
      floatText(r.x, r.y - 35, '咔！' + r.hp + '/3');
    }
  } else {
    var amt = r.amount;
    var itemKey = r.type === 'sapling' ? 'twig' : r.type;
    r.amount = 0;
    r.regrow = r.type === 'berry' ? 38 : 26;
    addItem(itemKey, amt);
    floatText(r.x, r.y - 30, '+' + amt + ' ' + RES_NAME[r.type]);
    burst(r.x, r.y - 10, r.type === 'berry' ? C.berry : C.grass, 7);
    G.gathered += amt;
  }
}
function addItem(k, n) { G.inv[k] = (G.inv[k] || 0) + n; }

function useSlot(i) {
  var p = G.player;
  if (i === 0) { // 吃浆果
    if (G.inv.berry <= 0) { say('没有浆果了', 1.4); return; }
    G.inv.berry--;
    p.hunger = clamp(p.hunger + 22, 0, 100);
    p.hp = clamp(p.hp + 5, 0, 100);
    burst(p.x, p.y - 28, C.berry, 6);
    floatText(p.x, p.y - 48, '好吃！+22 饱食', C.berry);
  } else if (i === 1) { // 放置营火
    if (G.inv.grass < 3 || G.inv.twig < 2) { say('营火需要 3 草 + 2 树枝', 1.8); return; }
    G.inv.grass -= 3; G.inv.twig -= 2;
    G.fires.push({ x: p.x + p.face * 34, y: p.y + 26, t: 0, life: 100, fuel: 100 });
    floatText(p.x, p.y - 46, '篝火点燃了！', C.fire);
    burst(p.x + p.face * 34, p.y + 20, C.fireMid, 10, 'spark');
  } else if (i === 2) { // 制作斧头
    if (G.hasAxe) { say('斧头已经装备了', 1.4); return; }
    if (G.inv.twig < 2 || G.inv.rock < 1) { say('斧头需要 2 树枝 + 1 石头', 1.8); return; }
    G.inv.twig -= 2; G.inv.rock -= 1;
    G.hasAxe = true;
    floatText(p.x, p.y - 46, '做出斧头了！', C.twig);
    burst(p.x, p.y - 20, C.twig, 8);
  } else {
    var names = ['浆果', '营火', '斧头', '草', '树枝', '木头', '石头'];
    var keys = ['berry', null, null, 'grass', 'twig', 'wood', 'rock'];
    var k = keys[i];
    say(k ? names[i] + ' × ' + G.inv[k] : names[i], 1.4);
  }
}

function doAction() {
  if (G.phase !== 'play' || G.paused) return;
  var p = G.player;
  if (p.atkCd > 0) return;
  var foe = nearestFoe(64);
  if (foe) {
    p.atkCd = 0.55; p.action = 0.3; p.actionType = 'attack';
    foe.hp -= G.hasAxe ? 2 : 1;
    foe.flash = 0.25;
    G.shake = 5;
    burst(foe.x, foe.y, C.eye, 8, 'spark');
    if (foe.hp <= 0) {
      foe.dead = true; G.killed++;
      floatText(foe.x, foe.y - 20, '击退！', C.fireMid);
    }
    return;
  }
  var r = nearestResource(92);
  if (r) harvest(r);
  else say('附近没有可采集的东西', 1.2);
}

function phaseOf(t) {
  if (t < 58) return 'day';
  if (t < 73) return 'dusk';
  return 'night';
}

function spawnFoe() {
  var p = G.player, a = rnd(0, 6.28), d = rnd(240, 330);
  G.foes.push({
    x: clamp(p.x + Math.cos(a) * d, 40, WORLD_W - 40),
    y: clamp(p.y + Math.sin(a) * d, 40, WORLD_H - 40),
    hp: 3, t: rnd(0, 6), atkCd: 1, alpha: 0, flash: 0, dead: false
  });
}

function update(dt) {
  if (G.toastT > 0) G.toastT -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 18);
  if (G.phase !== 'play' || G.paused) return;

  var p = G.player;
  G.totalTime += dt;
  G.time += dt;
  if (G.time >= DAY_LEN) {
    G.time -= DAY_LEN; G.day++;
    G.foes = [];
    say('第 ' + G.day + ' 天，你活下来了！', 3);
    if (G.day > G.best) {
      G.best = G.day;
      try { wx.setStorageSync(SAVE_KEY, G.best); } catch (e) {}
    }
  }
  var phase = phaseOf(G.time);

  // 摇杆移动
  var ml = len(joyDX, joyDY);
  moveX = ml > 4 ? joyDX / ml : 0;
  moveY = ml > 4 ? joyDY / ml : 0;
  var speed = p.hunger <= 0 ? 78 : 142;
  if (ml > 4) {
    p.x += moveX * speed * dt;
    p.y += moveY * speed * dt;
    if (Math.abs(moveX) > 0.25) p.face = moveX > 0 ? 1 : -1;
    p.moving = true; p.walkT += dt * 11;
  } else p.moving = false;

  // 与树/石头碰撞（简单推开）
  for (var i = 0; i < G.resources.length; i++) {
    var r = G.resources[i];
    if (r.dead || (r.type !== 'tree' && r.type !== 'rock')) continue;
    var dx = p.x - r.x, dy = p.y - r.y, dd = len(dx, dy), min = r.type === 'tree' ? 30 : 24;
    if (dd < min && dd > 0.1) { p.x = r.x + dx / dd * min; p.y = r.y + dy / dd * min; }
  }
  p.x = clamp(p.x, 26, WORLD_W - 26);
  p.y = clamp(p.y, 26, WORLD_H - 26);

  if (p.action > 0) p.action -= dt;
  if (p.atkCd > 0) p.atkCd -= dt;
  if (p.invuln > 0) p.invuln -= dt;

  // 饥饿
  p.hunger -= dt * (phase === 'night' ? 0.85 : 0.62);
  if (p.hunger <= 0) { p.hunger = 0; p.hp -= dt * 4; }
  if (p.hp <= 0) {
    p.hp = 0; G.phase = 'over'; G.paused = false;
    if (G.day > G.best) { G.best = G.day; try { wx.setStorageSync(SAVE_KEY, G.best); } catch (e) {} }
    return;
  }

  // 资源再生
  for (var i2 = 0; i2 < G.resources.length; i2++) {
    var r2 = G.resources[i2];
    if (r2.dead) continue;
    if (r2.shake > 0) r2.shake -= dt;
    if (r2.amount <= 0 && r2.regrow > 0) {
      r2.regrow -= dt;
      if (r2.regrow <= 0) {
        r2.amount = 2;
        burst(r2.x, r2.y - 12, C.leafLight, 5);
      }
    }
  }

  // 营火燃烧
  for (var fi = G.fires.length - 1; fi >= 0; fi--) {
    var f = G.fires[fi];
    f.t += dt; f.life -= dt;
    if (f.life <= 0) G.fires.splice(fi, 1);
    else if (Math.random() < dt * 4) burst(f.x + rnd(-6, 6), f.y - 10, C.fireMid, 1, 'spark');
  }

  // 黑夜影怪
  if (phase === 'night') {
    G.spawnTimer -= dt;
    if (G.spawnTimer <= 0 && G.foes.length < 4) {
      spawnFoe(); G.spawnTimer = rnd(9, 14);
    }
  } else {
    G.spawnTimer = Math.min(G.spawnTimer, 6);
  }

  for (var k = G.foes.length - 1; k >= 0; k--) {
    var foe = G.foes[k];
    foe.t += dt; foe.alpha = Math.min(1, foe.alpha + dt * 1.6);
    if (foe.flash > 0) foe.flash -= dt;
    if (foe.dead) { G.foes.splice(k, 1); continue; }
    if (phase !== 'night') { foe.alpha -= dt * 2; if (foe.alpha <= 0) { G.foes.splice(k, 1); continue; } }

    var dxp = p.x - foe.x, dyp = p.y - foe.y, dl = len(dxp, dyp) || 1;
    var vx = dxp / dl, vy = dyp / dl;
    // 火光驱散
    for (var fj = 0; fj < G.fires.length; fj++) {
      var ff = G.fires[fj];
      var fd = len(foe.x - ff.x, foe.y - ff.y);
      if (fd < 115 && fd > 0.1) { vx -= (ff.x - foe.x) / fd * 2.2; vy -= (ff.y - foe.y) / fd * 2.2; }
    }
    var vl = len(vx, vy) || 1;
    foe.x = clamp(foe.x + vx / vl * 62 * dt, 20, WORLD_W - 20);
    foe.y = clamp(foe.y + vy / vl * 62 * dt, 20, WORLD_H - 20);
    if (dl < 30 && foe.atkCd <= 0 && p.invuln <= 0) {
      foe.atkCd = 1.4; p.invuln = 1; p.hp -= 9; G.shake = 8;
      floatText(p.x, p.y - 45, '-9', C.eye);
      burst(p.x, p.y - 20, C.eye, 7);
    }
    if (foe.atkCd > 0) foe.atkCd -= dt;
  }

  // 粒子
  for (var pi = G.particles.length - 1; pi >= 0; pi--) {
    var pt = G.particles[pi];
    pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += 150 * dt; pt.rot += dt * 4;
    if (pt.life <= 0) G.particles.splice(pi, 1);
  }
  for (var gi = G.floats.length - 1; gi >= 0; gi--) {
    var fl = G.floats[gi];
    fl.life -= dt; fl.y -= 32 * dt;
    if (fl.life <= 0) G.floats.splice(gi, 1);
  }

  // 交互提示
  var near = nearestResource(92);
  if (near) {
    if (near.type === 'tree') G.hint = G.hasAxe ? '点击砍树' : '需要斧头';
    else if (near.type === 'rock') G.hint = G.hasAxe ? '点击敲石头' : '徒手敲石头';
    else G.hint = '采摘' + RES_NAME[near.type];
  } else G.hint = '';
}

/* --------------------------- 8. 绘制世界 -------------------------- */
function drawGround(cam) {
  ctx.fillStyle = C.ground;
  ctx.fillRect(0, 0, W, H);
  // 大块草地色斑
  ctx.save();
  ctx.globalAlpha = 0.42;
  for (var i = 0; i < 46; i++) {
    var x = ((i * 577) % WORLD_W) - cam.x;
    var y = ((i * 911) % WORLD_H) - cam.y;
    if (x < -180 || x > W + 180 || y < -180 || y > H + 180) continue;
    ctx.fillStyle = i % 3 === 0 ? C.stain : C.groundDark;
    ctx.beginPath();
    ctx.ellipse(x, y, 60 + (i % 5) * 22, 34 + (i % 4) * 14, 0.3, 0, 6.28);
    ctx.fill();
  }
  ctx.restore();
  // 纸质斑点与小草
  for (var j = 0; j < G.decor.length; j++) {
    var d = G.decor[j];
    var sx = d.x - cam.x, sy = d.y - cam.y;
    if (sx < -12 || sx > W + 12 || sy < -12 || sy > H + 12) continue;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(d.rot); ctx.globalAlpha = d.a;
    var s = d.s;
    if (d.kind === 'stain') {
      ctx.fillStyle = C.paperDark;
      ctx.beginPath(); ctx.ellipse(0, 0, 3 * s, 1.6 * s, 0, 0, 6.28); ctx.fill();
    } else if (d.kind === 'blade') {
      line(-2 * s, 2 * s, -3 * s, -5 * s, 1.2 * s, C.blade);
      line(0, 3 * s, 2 * s, -6 * s, 1.3 * s, C.blade);
      line(3 * s, 2 * s, 6 * s, -3 * s, 1.1 * s, C.blade);
    } else if (d.kind === 'flower') {
      line(0, 3 * s, 0, -4 * s, 1.1 * s, C.blade);
      ctx.fillStyle = C.flower;
      ctx.beginPath(); ctx.arc(0, -6 * s, 2.3 * s, 0, 6.28); ctx.fill();
    } else {
      ctx.fillStyle = C.rockDark;
      ctx.beginPath(); ctx.ellipse(0, 0, 2.6 * s, 1.8 * s, 0, 0, 6.28); ctx.fill();
    }
    ctx.restore();
  }
}

function drawShadow(x, y, rx, ry) {
  ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = C.ink;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.28); ctx.fill(); ctx.restore();
}

function drawBerryBush(r, x, y) {
  var shake = r.shake > 0 ? Math.sin(r.shake * 60) * 3 : 0;
  x += shake;
  drawShadow(x, y + 8, 22, 6);
  oval(x - 11, y - 2, 11, 12, C.leafDark, 2.6, 1.2);
  oval(x + 10, y - 4, 12, 13, C.leaf, 2.6, 1.2);
  oval(x, y - 12, 13, 12, C.leafLight, 2.6, 1.2);
  line(x - 6, y + 4, x - 5, y - 14, 2, C.leafDark);
  line(x + 5, y + 5, x + 6, y - 15, 2, C.leafDark);
  if (r.amount > 0) {
    oval(x - 10, y - 10, 4.6, 5, C.berry, 2, 0.7);
    oval(x + 9, y - 14, 5, 5.4, C.berryDark, 2, 0.7);
    oval(x + 2, y - 3, 4.2, 4.6, C.berry, 1.8, 0.7);
    ctx.fillStyle = C.white; ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.arc(x - 11.5, y - 12, 1.2, 0, 6.28); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawGrass(r, x, y) {
  drawShadow(x, y + 6, 16, 4);
  var n = 7;
  for (var i = 0; i < n; i++) {
    var bx = x - 13 + i * 4.3;
    var h = 14 + (i % 3) * 6;
    line(bx, y + 5, bx - 4 + i, y - h, 2.2, i % 2 ? C.grass : C.grassDark);
  }
}

function drawSapling(r, x, y) {
  drawShadow(x, y + 6, 13, 4);
  line(x, y + 5, x - 2, y - 20, 3.2, C.twig);
  line(x - 2, y - 12, x - 13, y - 22, 2.4, C.twig);
  line(x - 1, y - 15, x + 11, y - 26, 2.4, C.twig);
  oval(x - 14, y - 23, 5, 4, C.leafLight, 1.8, 0.7);
  oval(x - 7, y - 28, 5, 4, C.leaf, 1.8, 0.7);
  oval(x + 12, y - 27, 5, 4, C.leaf, 1.8, 0.7);
  oval(x + 4, y - 33, 4.5, 4, C.leafDark, 1.8, 0.7);
}

function drawTree(r, x, y) {
  var sh = r.shake > 0 ? Math.sin(r.shake * 70) * 5 : 0;
  drawShadow(x, y + 12, 30, 8);
  shape([[x - 11 + sh, y + 10], [x + 11 + sh, y + 10], [x + 7 + sh, y - 28], [x - 6 + sh, y - 28]], C.trunk, 3, true, 1.2);
  line(x + 1 + sh, y - 8, x + 15 + sh, y - 34, 4, C.trunkDark);
  line(x - 2 + sh, y - 20, x - 18 + sh, y - 42, 3.5, C.trunkDark);
  oval(x - 18 + sh, y - 40, 19, 17, C.leafDark, 3, 1.6);
  oval(x + 16 + sh, y - 45, 21, 18, C.leaf, 3, 1.6);
  oval(x - 2 + sh, y - 62, 25, 22, C.leafLight, 3, 1.8);
  oval(x + 6 + sh, y - 74, 15, 13, C.leaf, 2.6, 1.4);
  // 叶脉涂鸦
  line(x - 8 + sh, y - 66, x - 14 + sh, y - 72, 1.6, C.leafDark);
  line(x + 8 + sh, y - 58, x + 16 + sh, y - 64, 1.6, C.leafDark);
  // 树皮裂纹
  line(x - 4 + sh, y - 4, x + 2 + sh, y + 4, 1.6, C.trunkDark);
}

function drawRock(r, x, y) {
  var sh = r.shake > 0 ? Math.sin(r.shake * 70) * 3 : 0;
  drawShadow(x, y + 7, 20, 5);
  shape([[x - 17 + sh, y + 5], [x - 14 + sh, y - 10], [x - 1 + sh, y - 17], [x + 14 + sh, y - 9], [x + 18 + sh, y + 4], [x + 4 + sh, y + 8]], C.rock, 3, true, 1.2);
  shape([[x - 1 + sh, y - 17], [x + 14 + sh, y - 9], [x + 7 + sh, y - 4], [x - 8 + sh, y - 7]], C.rockDark, 0, true, 1);
  line(x - 8 + sh, y + 1, x - 3 + sh, y + 5, 1.5, C.rockDark);
}

function drawResource(r, cam) {
  var x = r.x - cam.x, y = r.y - cam.y;
  if (r.dead || x < -90 || x > W + 90 || y < -110 || y > H + 90) return;
  if (r.type === 'berry') drawBerryBush(r, x, y);
  else if (r.type === 'grass') drawGrass(r, x, y);
  else if (r.type === 'sapling') drawSapling(r, x, y);
  else if (r.type === 'tree') drawTree(r, x, y);
  else drawRock(r, x, y);
}

function drawFire(f, cam) {
  var x = f.x - cam.x, y = f.y - cam.y;
  if (x < -90 || x > W + 90 || y < -100 || y > H + 90) return;
  var glow = 1 + Math.sin(f.t * 9) * 0.06;
  ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = C.fire;
  ctx.beginPath(); ctx.ellipse(x, y + 2, 34 * glow, 12 * glow, 0, 0, 6.28); ctx.fill(); ctx.restore();
  drawShadow(x, y + 8, 22, 6);
  line(x - 16, y + 7, x + 14, y - 3, 5, C.trunk);
  line(x - 14, y - 4, x + 16, y + 6, 5, C.trunkDark);
  var flick = Math.sin(f.t * 13) * 3 + Math.sin(f.t * 7) * 2;
  shape([[x - 11, y - 2], [x - 8, y - 17 - flick], [x - 1, y - 12], [x + 1, y - 31 - flick * 1.5], [x + 9, y - 13], [x + 11, y - 2]], C.fire, 2.6, true, 1.2);
  shape([[x - 6, y - 3], [x - 3, y - 14], [x + 1, y - 9], [x + 3, y - 21 - flick], [x + 7, y - 3]], C.fireMid, 0, true, 1);
  shape([[x - 2, y - 3], [x, y - 10], [x + 3, y - 4]], C.fireLight, 0, true, 0.8);
}

function drawFoe(f, cam) {
  var x = f.x - cam.x, y = f.y - cam.y;
  if (x < -60 || x > W + 60 || y < -80 || y > H + 60) return;
  ctx.save();
  ctx.globalAlpha = clamp(f.alpha, 0, 1) * 0.9;
  var wob = Math.sin(f.t * 4) * 4;
  drawShadow(x, y + 8, 16, 5);
  var body = C.shadow;
  if (f.flash > 0) body = C.white;
  shape([
    [x - 14, y + 7], [x - 12 + wob, y - 12], [x - 4, y - 24 - wob],
    [x + 3, y - 30], [x + 10, y - 18 + wob], [x + 15, y + 6]
  ], body, 3, true, 1.8);
  // 飘动的触角
  line(x - 6, y - 22, x - 12 + wob * 1.5, y - 38, 2.4, body);
  line(x + 5, y - 24, x + 12 - wob, y - 36, 2.4, body);
  if (f.flash <= 0) {
    oval(x - 5, y - 10, 3, 3.6, C.eye, 0, 0);
    oval(x + 6, y - 11, 3, 3.6, C.eye, 0, 0);
    ctx.fillStyle = C.white; ctx.globalAlpha *= 0.9;
    ctx.beginPath(); ctx.arc(x - 4, y - 11, 0.9, 0, 6.28); ctx.fill();
  } else {
    line(x - 8, y - 12, x - 3, y - 8, 2, C.ink);
    line(x + 2, y - 8, x + 8, y - 12, 2, C.ink);
  }
  ctx.restore();
}

function drawPlayer(p, cam) {
  var x = p.x - cam.x, y = p.y - cam.y;
  if (p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  var walking = p.moving;
  var step = walking ? Math.sin(p.walkT) : 0;
  var bob = walking ? Math.abs(Math.sin(p.walkT)) * 2.5 : Math.sin(G.totalTime * 2) * 1;
  var swing = p.action > 0 ? Math.sin((0.45 - p.action) / 0.45 * Math.PI) : 0;
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(p.face, 1);

  drawShadow(0, 22, 20, 6);
  // 腿
  line(-5, 10 + step * 3, -7, 22, 4.5, C.ink);
  line(6, 10 - step * 3, 8, 22, 4.5, C.ink);
  line(-7, 22, -12, 23, 3.5, C.trunkDark);
  line(8, 22, 13, 23, 3.5, C.trunkDark);
  // 身体
  shape([[-12, 11], [12, 11], [10, -11], [-10, -11]], C.shirt, 3, true, 1);
  line(-9, -3, 9, -3, 2.2, C.paperDark);
  // 手臂 / 工具
  if (G.hasAxe) {
    line(9, -4, 15 + swing * 12, -16 - swing * 10, 3, C.skin);
    line(14 + swing * 12, -16 - swing * 10, 20 + swing * 14, -30 - swing * 12, 3, C.twig);
    shape([[16 + swing * 14, -28 - swing * 12], [25 + swing * 14, -33 - swing * 12], [23 + swing * 14, -24 - swing * 12]], C.rock, 2.2, true, 0.8);
  } else {
    line(9, -4, 15 + swing * 10, 6 - swing * 8, 3, C.skin);
  }
  // 头
  oval(0, -23, 17, 15, C.skin, 3.2, 1.1);
  oval(-8, -18, 3.5, 2.4, C.skinShade, 0, 0);
  // 帽子（歪斜的小圆帽）
  shape([[-19, -30], [18, -32], [15, -39], [-13, -38]], C.hat, 3, true, 1.4);
  shape([[-12, -38], [13, -39], [9, -49], [-6, -46]], C.hat, 3, true, 1.5);
  line(-4, -47, 2, -51, 1.8, C.trunkDark);
  // 眼睛
  oval(5, -25, 2.6, 3.2, C.ink, 0, 0);
  oval(-5, -25, 2.6, 3.2, C.ink, 0, 0);
  ctx.fillStyle = C.white;
  ctx.beginPath(); ctx.arc(6, -26, 0.9, 0, 6.28); ctx.fill();
  ctx.beginPath(); ctx.arc(-4, -26, 0.9, 0, 6.28); ctx.fill();
  // 腮红与嘴
  ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = C.berry;
  ctx.beginPath(); ctx.ellipse(10, -19, 3, 2, 0, 0, 6.28); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-10, -19, 3, 2, 0, 0, 6.28); ctx.fill(); ctx.restore();
  line(-2, -17, 3, -17, 1.6, C.ink);
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawParticles(cam) {
  for (var i = 0; i < G.particles.length; i++) {
    var p = G.particles[i], x = p.x - cam.x, y = p.y - cam.y;
    ctx.save(); ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
    ctx.translate(x, y);
    if (p.type === 'spark') {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.moveTo(0, -p.size * 2); ctx.lineTo(p.size, 0); ctx.lineTo(0, p.size * 2); ctx.lineTo(-p.size, 0); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(0, 0, p.size, 0, 6.28); ctx.fill();
    }
    ctx.restore();
  }
  for (var j = 0; j < G.floats.length; j++) {
    var f = G.floats[j];
    ctx.save(); ctx.globalAlpha = clamp(f.life / 1.2, 0, 1);
    text(f.str, f.x - cam.x, f.y - cam.y, 15, f.color, 'center');
    ctx.restore();
  }
}

function darkness(cam) {
  var t = G.time, phase = phaseOf(t), alpha = 0;
  if (phase === 'dusk') alpha = ease((t - 58) / 15) * 0.24;
  else if (phase === 'night') alpha = 0.24 + ease((t - 73) / 12) * 0.42;
  else alpha = Math.max(0, 0.24 * (1 - t / 6));
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.fillStyle = phase === 'night' ? C.night : '#8a4b32';
  ctx.globalAlpha = alpha;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  var lights = [];
  lights.push({ x: G.player.x - cam.x, y: G.player.y - cam.y, r: 78, a: 0.36 });
  for (var i = 0; i < G.fires.length; i++) {
    var f = G.fires[i];
    lights.push({ x: f.x - cam.x, y: f.y - cam.y, r: 150 + Math.sin(f.t * 8) * 6, a: 0.68 });
  }
  for (var k = 0; k < lights.length; k++) {
    var l = lights[k];
    var g = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, l.r);
    g.addColorStop(0, 'rgba(255,205,110,' + (l.a * 1.5) + ')');
    g.addColorStop(0.45, 'rgba(255,160,60,' + l.a + ')');
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(l.x, l.y, l.r, 0, 6.28); ctx.fill();
  }
  ctx.restore();
}

/* --------------------------- 9. 界面绘制 -------------------------- */
function drawBar(x, y, w, h, ratio, fill, label) {
  roundRect(x, y, w, h, h / 2, C.paper, 2.6);
  var iw = Math.max(0, (w - 5) * clamp(ratio, 0, 1));
  if (iw > 2) {
    ctx.save();
    roundRect(x + 2.5, y + 2.5, iw, h - 5, (h - 5) / 2, fill, 0);
    ctx.restore();
  }
  text(label, x + 7, y + h / 2 + 0.5, 10, C.ink, 'left');
  text(Math.ceil(ratio * 100) + '', x + w - 7, y + h / 2 + 0.5, 10, C.white, 'right');
}

function drawHUD() {
  var pad = 10;
  // 顶部纸张面板
  roundRect(pad, pad, W - pad * 2, 76, 12, C.paper, 3);
  var phase = phaseOf(G.time);
  var phaseName = phase === 'day' ? '白天' : (phase === 'dusk' ? '黄昏' : '黑夜');
  text('第 ' + G.day + ' 天', pad + 14, pad + 18, 16, C.ink, 'left');
  text(phaseName, pad + 14, pad + 39, 13, phase === 'night' ? '#3b3a6b' : C.trunk, 'left');
  text('最佳 ' + G.best + ' 天', pad + 14, pad + 58, 11, '#7b6b55', 'left');

  // 昼夜进度条
  var px = pad + 88, pw = W - pad * 2 - 108;
  roundRect(px, pad + 13, pw, 11, 5, C.paperDark, 2);
  ctx.fillStyle = phase === 'night' ? '#3c3f70' : (phase === 'dusk' ? '#c76b3e' : '#e9b947');
  var segW = pw * 0.58;
  ctx.fillRect(px + 1, pad + 14, Math.min(segW, pw * G.time / 58), 9);
  if (pw > 100) {
    ctx.fillStyle = '#b65b36'; ctx.fillRect(px + segW, pad + 14, pw * 0.15, 9);
    ctx.fillStyle = '#2e335c'; ctx.fillRect(px + segW * 1.15 + pw * 0.01, pad + 14, pw * 0.27, 9);
  }
  var cursor = px + pw * clamp(G.time / DAY_LEN, 0, 1);
  oval(cursor, pad + 18.5, 4, 4, C.white, 1.5, 0);

  drawBar(px, pad + 33, pw, 15, G.player.hunger / 100, '#d9913f', '饱食');
  drawBar(px, pad + 54, pw, 15, G.player.hp / 100, '#d4493d', '生命');

  // 暂停按钮
  ctx.save(); ctx.globalAlpha = 0.92;
  oval(L.pauseX, L.pauseY, 19, 19, C.paper, 3, 1);
  ctx.fillStyle = C.ink;
  ctx.fillRect(L.pauseX - 6, L.pauseY - 6, 4, 12);
  ctx.fillRect(L.pauseX + 2, L.pauseY - 6, 4, 12);
  ctx.restore();

  drawInventory();
  drawControls();

  // 头顶提示
  if (G.hint && G.phase === 'play' && !G.paused) {
    var p = G.player, cam = camera();
    var hx = clamp(p.x - cam.x, 60, W - 60), hy = p.y - cam.y - 76;
    roundRect(hx - 52, hy - 13, 104, 25, 8, C.paper, 2.4);
    text(G.hint, hx, hy, 12, C.ink, 'center');
  }

  // Toast
  if (G.toastT > 0) {
    ctx.save(); ctx.globalAlpha = clamp(G.toastT * 2, 0, 1);
    var tw = Math.min(W - 40, 20 + G.toast.length * 14);
    roundRect((W - tw) / 2, H * 0.22, tw, 34, 10, C.paper, 3);
    text(G.toast, W / 2, H * 0.22 + 17, 13, C.ink, 'center');
    ctx.restore();
  }
}

function drawMiniBerry() { oval(0, 2, 8, 8, C.berry, 2, 0.6); line(0, -6, 3, -12, 2, C.leaf); oval(6, -11, 5, 3, C.leafLight, 1.5, 0.5); }
function drawMiniFire() {
  shape([[-9, 7], [-6, -8], [0, -2], [2, -15], [8, -4], [9, 7]], C.fire, 2, true, 0.8);
  shape([[-4, 6], [0, -6], [4, 6]], C.fireMid, 0, true, 0.5);
  line(-10, 9, 10, 9, 3, C.trunk);
}
function drawMiniAxe() {
  line(-6, 11, 6, -10, 3.2, C.twig);
  shape([[2, -8], [10, -14], [12, -5], [5, -2]], C.rock, 2, true, 0.6);
}
function drawMiniGrass() {
  line(-6, 9, -9, -8, 2, C.grassDark); line(0, 9, 1, -10, 2, C.grass); line(6, 9, 10, -7, 2, C.grassDark);
}
function drawMiniTwig() {
  line(-8, 9, 7, -9, 3, C.twig); line(0, -1, -8, -7, 2, C.twig); line(3, -5, 10, -6, 2, C.twig);
}
function drawMiniWood() {
  shape([[-10, -6], [7, -9], [11, 5], [-6, 8]], C.trunk, 2, true, 0.6);
  oval(-8, 1, 3, 6, C.paperDark, 1.4, 0);
}
function drawMiniRock() {
  shape([[-10, 6], [-7, -6], [3, -10], [11, -2], [8, 7]], C.rock, 2, true, 0.6);
  line(-3, -5, 3, 2, 1.3, C.rockDark);
}

var SLOTS = [
  { icon: drawMiniBerry, count: 'berry', label: '浆果' },
  { icon: drawMiniFire, count: null, label: '营火' },
  { icon: drawMiniAxe, count: null, label: '斧头' },
  { icon: drawMiniGrass, count: 'grass', label: '草' },
  { icon: drawMiniTwig, count: 'twig', label: '树枝' },
  { icon: drawMiniWood, count: 'wood', label: '木头' }
];

function drawInventory() {
  for (var i = 0; i < SLOTS.length; i++) {
    var s = SLOTS[i], x = L.barX + i * L.slot, y = L.barY, sz = L.slot;
    var active = (i === 0 && G.inv.berry > 0) || (i === 1 && G.inv.grass >= 3 && G.inv.twig >= 2) ||
                 (i === 2 && !G.hasAxe && G.inv.twig >= 2 && G.inv.rock >= 1) || (i >= 3 && G.inv[s.count] > 0);
    roundRect(x + 1, y + 1, sz - 2, sz - 2, 7, active ? C.paper : '#cfc5ad', 2.4);
    ctx.save(); ctx.translate(x + sz / 2, y + sz * 0.42);
    var sc = sz / 52; ctx.scale(sc, sc);
    ctx.globalAlpha = active ? 1 : 0.45;
    s.icon(); ctx.restore();
    ctx.globalAlpha = 1;
    // 数量角标
    var num = '';
    if (i === 0) num = G.inv.berry;
    else if (i === 1) num = '';
    else if (i === 2) num = G.hasAxe ? '✓' : '';
    else num = G.inv[s.count];
    if (num !== '') text(String(num), x + sz - 8, y + sz - 9, 11, C.ink, 'center');
    text(s.label, x + sz / 2, y + sz - 8, 9, '#5f5342', 'center');
  }
  // 石头单独显示
  text('石 ' + G.inv.rock, L.barX + 6 * L.slot + 4, L.barY + L.slot / 2, 11, C.ink, 'left');
}

function drawControls() {
  // 摇杆
  ctx.save(); ctx.globalAlpha = 0.34;
  oval(L.joyX, L.joyY, L.joyR, L.joyR, C.paper, 2.6, 1);
  ctx.restore();
  var kx = L.joyX + joyDX, ky = L.joyY + joyDY;
  ctx.save(); ctx.globalAlpha = joyId !== null ? 0.9 : 0.55;
  oval(kx, ky, L.joyR * 0.42, L.joyR * 0.42, C.paperDark, 2.4, 1);
  line(kx - 8, ky, kx + 8, ky, 1.6, '#8a7c63'); line(kx, ky - 8, kx, ky + 8, 1.6, '#8a7c63');
  ctx.restore();

  // 动作按钮
  var pulse = Math.sin(G.totalTime * 4) * 1.5;
  oval(L.actX, L.actY, L.actR + pulse, L.actR + pulse, C.paper, 3.2, 1.2);
  ctx.save(); ctx.translate(L.actX, L.actY - 2);
  var foe = nearestFoe(64), res = nearestResource(92);
  var actLabel = foe ? '打' : (res ? (res.type === 'tree' ? '砍' : (res.type === 'rock' ? '敲' : '采')) : '·');
  text(actLabel, 0, 0, 22, foe ? C.berry : C.ink, 'center');
  ctx.restore();
}

function drawStart() {
  ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
  // 背景装饰
  ctx.save(); ctx.globalAlpha = 0.35;
  for (var i = 0; i < 12; i++) {
    var x = (i * 137) % W, y = 80 + (i * 233) % (H - 160);
    ctx.fillStyle = i % 2 ? C.groundDark : C.stain;
    ctx.beginPath(); ctx.ellipse(x, y, 40, 16, 0.4, 0, 6.28); ctx.fill();
  }
  ctx.restore();

  var cx = W / 2;
  // 大标题
  ctx.save(); ctx.translate(cx, H * 0.15); ctx.rotate(-0.04);
  text('小 荒 野', 0, 0, clamp(W * 0.13, 40, 62), C.ink, 'center');
  ctx.restore();
  text('—— 活过第一个夜晚 ——', cx, H * 0.15 + 42, 14, C.trunk, 'center');

  // 主角与树的插画
  var fakeCam = { x: 0, y: 0 };
  var fakePlayer = { x: cx - 42, y: H * 0.35, face: 1, moving: false, invuln: 0, walkT: 0 };
  drawTree({ shake: 0 }, cx + 62, H * 0.35 + 12);
  drawBerryBush({ shake: 0, amount: 2 }, cx + 112, H * 0.355);
  drawPlayer(fakePlayer, fakeCam);
  ctx.save(); ctx.translate(cx - 92, H * 0.35 + 4); ctx.scale(1.3, 1.3); drawMiniFire(); ctx.restore();

  // 玩法说明
  var infoY = H * 0.47;
  var lines = [
    '① 左下摇杆走动，右下按钮采集 / 砍树',
    '② 3草 + 2树枝 生火，夜里靠火光活命',
    '③ 石头徒手敲 3 下，2树枝+1石头做斧头',
    '④ 砍树要斧头 · 浆果回血饱腹 · 当心影怪'
  ];
  for (var l = 0; l < lines.length; l++) text(lines[l], cx, infoY + l * 22, clamp(W * 0.037, 12, 14), '#5c5142', 'center');

  drawButton('开 始 生 存', L.btnX, L.btnStartY, L.btnW, L.btnH, true);
  text('最高纪录：存活 ' + G.best + ' 天', cx, L.btnStartY + L.btnH + 30, 12, '#7b6b55', 'center');
}

function drawButton(label, x, y, w, h, primary) {
  roundRect(x + 2, y + 4, w, h, 12, 'rgba(38,34,29,0.22)', 0);
  roundRect(x, y, w, h, 12, primary ? C.hat : C.paper, 3.2);
  text(label, x + w / 2, y + h / 2 + 1, 17, C.ink, 'center');
}

function drawOver() {
  ctx.save(); ctx.globalAlpha = 0.72; ctx.fillStyle = C.night; ctx.fillRect(0, 0, W, H); ctx.restore();
  var cx = W / 2;
  roundRect(24, H * 0.2, W - 48, H * 0.52, 18, C.paper, 3.5);
  text('你倒在了荒野里', cx, H * 0.2 + 52, clamp(W * 0.06, 21, 28), C.ink, 'center');
  text('存活 ' + G.day + ' 天', cx, H * 0.2 + 104, 34, C.berryDark, 'center');
  text('采集 ' + G.gathered + ' 份资源  ·  击退 ' + G.killed + ' 只影怪', cx, H * 0.2 + 148, 13, '#5c5142', 'center');
  text(G.day >= G.best ? '新纪录！' : '最佳纪录 ' + G.best + ' 天', cx, H * 0.2 + 178, 13, C.trunk, 'center');
  drawButton('再 来 一 局', L.btnX, L.btnStartY + 20, L.btnW, L.btnH, true);
}

function drawPause() {
  ctx.save(); ctx.globalAlpha = 0.68; ctx.fillStyle = C.night; ctx.fillRect(0, 0, W, H); ctx.restore();
  var cx = W / 2;
  roundRect(30, H * 0.3, W - 60, 210, 18, C.paper, 3.5);
  text('暂停中', cx, H * 0.3 + 46, 26, C.ink, 'center');
  text('喝口水，马上回来', cx, H * 0.3 + 80, 13, '#6a5d4c', 'center');
  drawButton('继 续 生 存', L.btnX, H * 0.3 + 108, L.btnW, 44, true);
  drawButton('重 新 开 始', L.btnX, H * 0.3 + 160, L.btnW, 44, false);
}

/* --------------------------- 10. 主循环 --------------------------- */
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  var cam = camera();
  ctx.save();
  if (G.shake > 0) ctx.translate(rnd(-G.shake, G.shake), rnd(-G.shake, G.shake));

  drawGround(cam);

  // 按 y 坐标排序，形成前后遮挡
  var items = [];
  for (var i = 0; i < G.resources.length; i++) {
    var r = G.resources[i];
    if (!r.dead) items.push({ y: r.y, kind: 'res', obj: r });
  }
  for (var j = 0; j < G.fires.length; j++) items.push({ y: G.fires[j].y, kind: 'fire', obj: G.fires[j] });
  if (G.player) items.push({ y: G.player.y, kind: 'player', obj: G.player });
  for (var k = 0; k < G.foes.length; k++) items.push({ y: G.foes[k].y, kind: 'foe', obj: G.foes[k] });
  items.sort(function (a, b) { return a.y - b.y; });
  for (var m = 0; m < items.length; m++) {
    var it = items[m];
    if (it.kind === 'res') drawResource(it.obj, cam);
    else if (it.kind === 'fire') drawFire(it.obj, cam);
    else if (it.kind === 'player') drawPlayer(it.obj, cam);
    else drawFoe(it.obj, cam);
  }
  drawParticles(cam);
  if (G.phase === 'play' || G.phase === 'over') darkness(cam);
  ctx.restore();

  if (G.phase === 'start') drawStart();
  else {
    drawHUD();
    if (G.paused) drawPause();
    if (G.phase === 'over') drawOver();
  }
}

var last = 0;
function loop(ts) {
  if (!last) last = ts;
  var dt = Math.min(0.05, (ts - last) / 1000);
  last = ts;
  update(dt);
  render();
  requestAnimationFrame(loop);
}
if (!G.player) { genWorld(); G.player = newPlayer(); }
requestAnimationFrame(loop);
