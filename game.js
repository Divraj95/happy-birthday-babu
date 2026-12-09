(() => {
"use strict";
const CFG = window.BIRTHDAY || {};
const $ = (id) => document.getElementById(id);
const cvs = $("c"), ctx = cvs.getContext("2d");

// ---------- assets ----------
const NAMES = ["girl_walk", "girl_idle", "guy_walk", "guy_idle", "cottage", "grass", "bush_blue", "bush_purple",
  "bush_pink", "bush_yellow", "bush_green", "tree_s", "tree_m", "heart", "bubble"];
const IMG = {};
const loadAll = Promise.all(NAMES.map((n) => new Promise((res) => {
  const im = new Image(); im.onload = () => res(); im.onerror = () => res();
  im.src = `assets/${n}.png`; IMG[n] = im;
})));

// ---------- seeded random so the garden layout is stable ----------
let seed = 7;
const srand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];

// ---------- screen / world scaling ----------
let S = 1, W = 100, H = 200;
let bg = null; // pre-rendered garden ground
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  cvs.width = Math.round(innerWidth * dpr);
  cvs.height = Math.round(innerHeight * dpr);
  cvs.style.width = innerWidth + "px";
  cvs.style.height = innerHeight + "px";
  S = Math.max(1, Math.min(Math.floor(cvs.width / 104), Math.floor(cvs.height / 190)));
  W = cvs.width / S; H = cvs.height / S;
  layout();
}

// ---------- garden layout ----------
const G = { cx: 0, cy: 0, deco: [], door: null };
function layout() {
  G.cx = Math.round(W / 2 - 35);
  G.cy = Math.round(Math.max(10, H * 0.08));
  G.door = { x0: G.cx + 31, x1: G.cx + 40, y: G.cy + 89, mid: G.cx + 35.5 };
  // decorations: deterministic scatter avoiding the path and the cottage
  seed = 7; G.deco = [];
  const bushes = ["bush_pink", "bush_purple", "bush_yellow", "bush_blue", "bush_green", "bush_pink"];
  const tries = Math.round(W * H / 2000);
  for (let i = 0; i < tries * 4 && G.deco.length < tries; i++) {
    const tree = srand() < 0.3;
    const name = tree ? (srand() < 0.5 ? "tree_s" : "tree_m") : bushes[(srand() * bushes.length) | 0];
    const x = Math.round(srand() * W), y = Math.round(G.cy + 40 + srand() * (H - G.cy - 40));
    const w = tree ? (name === "tree_m" ? 54 : 34) : 26;
    if (Math.abs(x - pathX(y)) < w / 2 + 12) continue;                 // keep the path clear
    if (x > G.cx - w / 2 - 4 && x < G.cx + 74 + w / 2 && y < G.cy + 100) continue; // not on the cottage
    if (y > H - 30 && Math.abs(x - W / 2) < 30) continue;              // not on the start spot
    if (G.deco.some((d) => Math.abs(d.x - x) < (w + d.w) / 2 - 4 && Math.abs(d.y - y) < 12)) continue;
    G.deco.push({ name, x, y, w });
  }
  buildGround();
  if (player && !player.placed) placePlayer();
  else if (player) { player.x = Math.min(Math.max(player.x, 4), W - 4); player.y = Math.min(player.y, H - 3); }
}
const pathX = (y) => W / 2 + Math.sin((y - G.cy) * 0.045) * Math.min(10, W * 0.08);

function buildGround() {
  const bw = Math.ceil(W), bh = Math.ceil(H);
  bg = document.createElement("canvas"); bg.width = bw; bg.height = bh;
  const g = bg.getContext("2d");
  g.fillStyle = "#6aa53a"; g.fillRect(0, 0, bw, bh);
  if (IMG.grass.width) for (let y = 0; y < bh; y += 24) for (let x = 0; x < bw; x += 24) g.drawImage(IMG.grass, x, y);
  // a little dirt path from the bottom to the door
  for (let y = G.door.y - 2; y < bh; y++) {
    const cx = y < G.door.y + 6 ? G.door.mid : pathX(y);
    const half = y < G.door.y + 6 ? 5 : 6;
    const l = Math.round(cx - half), r = Math.round(cx + half);
    g.fillStyle = "#4c7a2a"; g.fillRect(l - 1, y, r - l + 2, 1);
    g.fillStyle = "#d8b67a"; g.fillRect(l, y, r - l, 1);
    g.fillStyle = "#c49a5c";
    if ((y * 7) % 11 === 0) g.fillRect(l + ((y * 13) % (r - l)), y, 1, 1);
  }
  // scattered tiny flowers
  seed = 99;
  const cols = ["#ff8fc1", "#fff", "#ffd23f", "#b48cff"];
  for (let i = 0; i < W * H / 180; i++) {
    const x = Math.round(srand() * bw), y = Math.round(srand() * bh);
    if (Math.abs(x - pathX(y)) < 9) continue;
    g.fillStyle = cols[(srand() * cols.length) | 0]; g.fillRect(x, y, 1, 1);
  }
}

// ---------- player ----------
let player = null;
function placePlayer() {
  player = { x: pathX(H - 24), y: H - 24, row: 3, t: 0, moving: false, alpha: 1, placed: false };
}
const keys = {};
let target = null, pointerDown = false;

function toWorld(e) {
  const r = cvs.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
cvs.addEventListener("pointerdown", (e) => {
  audio.unlock();
  pointerDown = true; const p = toWorld(e);
  if (state === "garden") target = p;
  else if (state === "party") partyTap(p);
});
cvs.addEventListener("pointermove", (e) => { if (pointerDown && state === "garden") target = toWorld(e); });
addEventListener("pointerup", () => { pointerDown = false; });
addEventListener("pointercancel", () => { pointerDown = false; });
addEventListener("keydown", (e) => { keys[e.key] = true; if (state === "party" && (e.key === " " || e.key === "Enter")) partyTap(null); });
addEventListener("keyup", (e) => { keys[e.key] = false; });

const blocked = (x, y) =>
  (y < G.cy + 89 && x > G.cx + 2 && x < G.cx + 68 && !(x >= G.door.x0 + 1 && x <= G.door.x1 - 1)) ||
  x < 4 || x > W - 4 || y > H - 3 || y < 16;

function updatePlayer(dt) {
  const p = player;
  if (state === "entering") {
    p.moving = true; p.row = p.x < G.door.mid ? 3 : 2;
    p.x += (G.door.mid - p.x) * Math.min(1, dt * 6);
    p.y -= 16 * dt; p.alpha = Math.max(0, p.alpha - dt * 1.3);
    p.t += dt; return;
  }
  let dx = 0, dy = 0;
  if (keys.ArrowLeft || keys.a) dx -= 1;
  if (keys.ArrowRight || keys.d) dx += 1;
  if (keys.ArrowUp || keys.w) dy -= 1;
  if (keys.ArrowDown || keys.s) dy += 1;
  if (dx || dy) target = null;
  else if (target) {
    dx = target.x - p.x; dy = target.y - p.y;
    if (Math.hypot(dx, dy) < 1.5) { target = null; dx = dy = 0; }
  }
  const len = Math.hypot(dx, dy);
  p.moving = len > 0;
  if (p.moving) {
    const sp = 44 * dt; const nx = p.x + dx / len * sp, ny = p.y + dy / len * sp;
    if (!blocked(nx, ny)) { p.x = nx; p.y = ny; }
    else if (!blocked(nx, p.y)) p.x = nx;
    else if (!blocked(p.x, ny)) p.y = ny;
    else target = null;
    // rows: 0 down-left, 1 down-right, 2 up-left, 3 up-right
    const right = dx > 0.01 ? true : dx < -0.01 ? false : (p.row % 2 === 1);
    const up = dy < -0.01 ? true : dy > 0.01 ? false : p.row >= 2;
    p.row = (up ? 2 : 0) + (right ? 1 : 0);
    p.t += dt;
    if (Math.floor(p.t * 8) !== p.lastStep) { p.lastStep = Math.floor(p.t * 8); if (p.lastStep % 2 === 0) audio.step(); }
    p.placed = true;
  }
  // reached the door?
  if (p.y < G.door.y + 1.5 && p.x >= G.door.x0 && p.x <= G.door.x1) enterDoor();
}

function drawChar(x, y, row, t, moving, alpha = 1, k = 1, who = "girl") {
  const img = IMG[who + (moving ? "_walk" : "_idle")];
  const frames = moving ? 4 : 16, fps = moving ? 8 : 8;
  const f = Math.floor(t * fps) % frames;
  ctx.globalAlpha = 0.25 * alpha; ctx.fillStyle = "#000";
  ctx.fillRect(Math.round(x) - 3 * k, Math.round(y) - k, 7 * k, 2 * k);
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, f * 32, row * 32, 32, 32, Math.round(x) - 16 * k, Math.round(y) - 19 * k, 32 * k, 32 * k);
  ctx.globalAlpha = 1;
}

// ---------- states ----------
let state = "start"; // start -> garden -> entering -> party
let time = 0, stateT = 0;

$("startName").textContent = CFG.name || "you";
$("startBtn").addEventListener("click", () => {
  audio.unlock(); audio.chime();
  $("start").classList.add("hidden");
  $("hud").classList.remove("hidden");
  state = "garden"; stateT = 0;
});

function enterDoor() {
  if (state !== "garden") return;
  state = "entering"; stateT = 0; target = null;
  $("hud").classList.add("hidden");
  audio.door();
  setTimeout(() => { $("flash").style.opacity = 1; }, 900);
  setTimeout(startParty, 1600);
}

// ---------- garden drawing ----------
function drawGarden() {
  ctx.drawImage(bg, 0, 0);
  const items = G.deco.map((d) => ({ y: d.y, draw: () => {
    const im = IMG[d.name]; ctx.drawImage(im, Math.round(d.x - im.width / 2), Math.round(d.y - im.height));
  } }));
  items.push({ y: G.cy + 89, draw: drawCottage });
  if (player) items.push({ y: player.y - (state === "entering" ? 20 : 0), draw: () =>
    drawChar(player.x, player.y, player.row, player.t, player.moving, player.alpha) });
  items.sort((a, b) => a.y - b.y).forEach((i) => i.draw());
  // bouncing arrow over the door
  if (state === "garden") {
    const b = Math.round(Math.abs(Math.sin(time * 4)) * 3);
    const ax = Math.round(G.door.mid), ay = G.cy + 62 + b;
    ctx.fillStyle = "#5b1f4a";
    ctx.fillRect(ax - 4, ay - 1, 8, 5); ctx.fillRect(ax - 2, ay - 6, 4, 6); ctx.fillRect(ax - 1, ay + 4, 2, 2);
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(ax - 3, ay, 6, 3); ctx.fillRect(ax - 1, ay - 5, 2, 5); ctx.fillRect(ax - 1, ay + 3, 2, 1);
    ctx.fillRect(ax - 2, ay + 3, 4, 1);
  }
}
function drawCottage() {
  ctx.drawImage(IMG.cottage, G.cx, G.cy);
  if (state === "entering") {
    // open doorway glowing warm
    const k = Math.min(1, stateT * 2);
    ctx.fillStyle = "#2b1408"; ctx.fillRect(G.cx + 31, G.cy + 75, 9, 10);
    ctx.globalAlpha = k; ctx.fillStyle = "#ffe08a"; ctx.fillRect(G.cx + 32, G.cy + 76, 7, 9);
    ctx.globalAlpha = 1;
  }
}

// ---------- party ----------
const party = { blown: false, blownT: 0, balloons: [], confetti: [], sparks: [], hearts: [], stars: [], smoke: [], nextFw: 1 };
const COLS = ["#ff5fa2", "#ffd23f", "#6fd3ff", "#b48cff", "#7cf29a", "#ff8a4c", "#ffffff"];

function startParty() {
  state = "party"; stateT = 0; party.startedAt = performance.now();
  $("flash").style.opacity = 0;
  const title = "Happy Birthday";
  $("title").innerHTML = [...title].map((c, i) =>
    c === " " ? '<span class="sp"> </span>' : `<span style="animation-delay:${i * 0.08}s">${c}</span>`).join("");
  $("name").textContent = (CFG.nickname || CFG.name) ? (CFG.nickname || CFG.name) + "!" : "";
  $("party").classList.remove("hidden");
  party.stars = Array.from({ length: Math.round(W * H / 120) }, () => ({ x: rand(0, W), y: rand(0, H * 0.7), p: rand(0, 6) }));
  party.balloons = Array.from({ length: 9 }, () => newBalloon(rand(H * 0.3, H + 40)));
  burstConfetti(120);
  audio.song();
  setTimeout(() => { if (!party.blown) $("hint").classList.remove("hidden"); }, 2500);
}
function newBalloon(y) {
  return { x: rand(6, W - 6), y: y ?? H + rand(10, 60), v: rand(10, 18), c: pick(COLS.slice(0, 6)), p: rand(0, 6) };
}
function burstConfetti(n, x, y) {
  for (let i = 0; i < n; i++) party.confetti.push({
    x: x ?? rand(0, W), y: y ?? rand(-H * 0.6, 0), vx: rand(-8, 8), vy: rand(12, 30),
    c: pick(COLS), p: rand(0, 6), life: 99,
  });
  if (x !== undefined) for (const c of party.confetti.slice(-n)) { c.vx = rand(-50, 50); c.vy = rand(-70, -10); c.life = 4; }
}
function firework(x, y) {
  const c = pick(COLS), n = 36;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, s = rand(26, 44);
    party.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.9, 1.4), c: Math.random() < 0.2 ? "#fff" : c });
  }
  audio.pop();
}
function partyTap(p) {
  if (!party.blown && performance.now() - party.startedAt > 1200) {
    party.blown = true; party.blownT = 0;
    $("hint").classList.add("hidden");
    audio.blow();
    for (const fx of cakeFlames()) for (let i = 0; i < 4; i++) party.smoke.push({ x: fx.x, y: fx.y, vy: rand(-12, -6), vx: rand(-3, 3), life: rand(1, 1.8) });
    setTimeout(() => {
      burstConfetti(80, W / 2, cakeBase() - 30);
      firework(W * 0.25, H * 0.25); setTimeout(() => firework(W * 0.75, H * 0.2), 250);
      audio.cheer();
      showCard();
    }, 700);
  } else if (party.blown && p) {
    firework(p.x, p.y);
  }
}
function showCard() {
  $("card").classList.remove("hidden");
  const full = (CFG.message || "").replace(/\\n/g, "\n");
  const msg = $("msg"); msg.textContent = "";
  let i = 0;
  const tick = () => {
    if (i > full.length) {
      $("from").textContent = CFG.from ? "— " + CFG.from + " ♥" : "";
      $("again").classList.remove("hidden");
      return;
    }
    msg.textContent = full.slice(0, i); i++;
    if (i % 3 === 0) audio.type();
    setTimeout(tick, full[i - 2] === "\n" ? 260 : 38);
  };
  tick();
}
$("again").addEventListener("click", () => location.reload());

const cakeBase = () => Math.round(H * 0.6);
const CANDLES = [[-9, "#ff6fa8"], [-5, "#6fd3ff"], [-1, "#ffd23f"], [3, "#7cf29a"], [7, "#b48cff"]];
function cakeFlames() {
  const x = Math.round(W / 2), top = cakeBase() - 26;
  return CANDLES.map(([dx]) => ({ x: x + dx + 1, y: top - 10 }));
}
function px(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
function drawCake() {
  const x = Math.round(W / 2), base = cakeBase();
  // glow behind the cake
  if (!party.blown || party.blownT < 0.3) {
    const g = ctx.createRadialGradient(x, base - 38, 2, x, base - 38, 40);
    g.addColorStop(0, "rgba(255,210,120,0.35)"); g.addColorStop(1, "rgba(255,210,120,0)");
    ctx.fillStyle = g; ctx.fillRect(x - 40, base - 78, 80, 80);
  }
  // table + plate
  px(x - 30, base, 60, 2, "#8d4b2a"); px(x - 30, base + 2, 60, 1, "#5b2c16");
  px(x - 23, base - 2, 46, 2, "#e8e8f0"); px(x - 24, base - 1, 48, 1, "#b9b9cc");
  // bottom tier
  px(x - 20, base - 15, 40, 13, "#5b1f4a"); px(x - 19, base - 14, 38, 12, "#fbe3ee");
  px(x - 19, base - 5, 38, 3, "#f5c7da");
  // pink icing with drips
  px(x - 19, base - 14, 38, 3, "#ff6fa8");
  for (let i = 0; i < 38; i += 3) px(x - 19 + i, base - 11, 2, 1 + ((i * 7) % 4 === 0 ? 2 : (i % 2)), "#ff6fa8");
  // top tier
  px(x - 13, base - 26, 26, 12, "#5b1f4a"); px(x - 12, base - 25, 24, 11, "#fff6e0");
  px(x - 12, base - 25, 24, 3, "#b48cff");
  for (let i = 0; i < 24; i += 3) px(x - 12 + i, base - 22, 2, 1 + (i % 2) + ((i * 5) % 4 === 0 ? 1 : 0), "#b48cff");
  // sprinkles
  const spr = [[-15, -8, "#ffd23f"], [-8, -6, "#6fd3ff"], [-1, -8, "#7cf29a"], [6, -6, "#ffd23f"], [13, -8, "#6fd3ff"],
    [-9, -18, "#ff5fa2"], [-3, -17, "#ffd23f"], [4, -18, "#6fd3ff"], [9, -17, "#ff5fa2"]];
  for (const [sx, sy, c] of spr) px(x + sx, base + sy, 1, 1, c);
  // striped birthday candles
  const top = base - 26;
  for (const [dx, c] of CANDLES) {
    const cx = x + dx;
    for (let i = 0; i < 8; i++) px(cx, top - 8 + i, 2, 1, (i % 3 === 0) ? "#ffffff" : c);
    px(cx + 1, top - 10, 1, 2, "#333");
  }
  // flames
  if (!party.blown) for (const f of cakeFlames()) {
    const fl = Math.sin(time * 18 + f.x) > 0 ? 1 : 0;
    px(f.x - 1, f.y - 3 - fl, 3, 3 + fl, "#ff8a1f");
    px(f.x, f.y - 4 - fl, 1, 1, "#ffb02e");
    px(f.x, f.y - 2, 1, 2, "#fff3a8");
  }
}
function drawBalloon(b) {
  const x = Math.round(b.x + Math.sin(time * 1.5 + b.p) * 2), y = Math.round(b.y);
  const shape = ["..###..", ".#####.", "#######", "#######", "#######", ".#####.", "..###..", "...#..."];
  shape.forEach((row, ry) => [...row].forEach((v, rx) => { if (v === "#") px(x - 3 + rx, y + ry, 1, 1, b.c); }));
  px(x - 1, y + 1, 1, 1, "rgba(255,255,255,.8)"); px(x - 2, y + 2, 1, 2, "rgba(255,255,255,.5)");
  ctx.fillStyle = "rgba(255,255,255,.6)";
  for (let i = 0; i < 12; i++) ctx.fillRect(Math.round(x + Math.sin(time * 3 + i * 0.6 + b.p) * 1), y + 8 + i, 1, 1);
}
function drawBunting() {
  const n = Math.ceil(W / 9);
  for (let i = 0; i <= W; i++) {
    const y = Math.round(6 + Math.sin((i / W) * Math.PI) * 8);
    px(i, y, 1, 1, "#fff8");
  }
  for (let k = 0; k < n; k++) {
    const cx = k * 9 + 4, y = Math.round(6 + Math.sin((cx / W) * Math.PI) * 8) + 1;
    const c = COLS[k % 6];
    for (let r = 0; r < 6; r++) px(cx - 3 + Math.ceil(r / 2), y + r, 7 - Math.ceil(r / 2) * 2, 1, c);
  }
}
function updateParty(dt) {
  if (party.blown) party.blownT += dt;
  for (const b of party.balloons) { b.y -= b.v * dt; if (b.y < -30) Object.assign(b, newBalloon()); }
  for (const c of party.confetti) {
    c.vy += (c.life < 50 ? 60 : 0) * dt; c.vx *= 1 - dt * (c.life < 50 ? 1.5 : 0);
    if (c.life >= 50) c.vy = Math.min(c.vy, 30);
    c.x += (c.vx + Math.sin(time * 3 + c.p) * 6) * dt; c.y += c.vy * dt; c.life -= dt;
    if (c.life >= 50 && c.y > H + 4) { c.y = rand(-20, -4); c.x = rand(0, W); }
  }
  party.confetti = party.confetti.filter((c) => c.life > 0 && c.y < H + 10);
  while (party.confetti.filter((c) => c.life > 50).length < 60) burstConfetti(1, undefined, undefined), party.confetti[party.confetti.length - 1].y = rand(-30, -4);
  for (const s of party.sparks) { s.vy += 30 * dt; s.vx *= 1 - dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
  party.sparks = party.sparks.filter((s) => s.life > 0);
  for (const s of party.smoke) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
  party.smoke = party.smoke.filter((s) => s.life > 0);
  for (const h of party.hearts) { h.y -= 14 * dt; h.x += Math.sin(time * 2 + h.p) * 6 * dt; h.life -= dt; }
  party.hearts = party.hearts.filter((h) => h.life > 0);
  party.nextFw -= dt;
  if (party.nextFw <= 0) { firework(rand(W * 0.15, W * 0.85), rand(H * 0.12, H * 0.35)); party.nextFw = party.blown ? rand(0.8, 1.6) : rand(2, 3.5); }
  for (const hx of [W / 2 - 39, W / 2 + 33])
    if (Math.random() < dt * (party.blown ? 1.4 : 0.6)) party.hearts.push({ x: hx + rand(-3, 3), y: cakeBase() - 14, p: rand(0, 6), life: 2.2 });
}
function drawParty() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#1b0b33"); g.addColorStop(0.65, "#4a1f5e"); g.addColorStop(1, "#7a2d5f");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const s of party.stars) if (Math.sin(time * 2 + s.p) > -0.3) px(Math.round(s.x), Math.round(s.y), 1, 1, "rgba(255,255,255,.7)");
  // floor
  px(0, cakeBase() + 3, W, H, "#3a1438");
  for (let x = 0; x < W; x += 8) px(x, cakeBase() + 3, 4, 1, "#552050");
  for (const b of party.balloons) drawBalloon(b);
  drawBunting();
  drawCake();
  // the birthday girl, hopping once the candles are out
  const hop = party.blown ? Math.round(Math.abs(Math.sin(party.blownT * 6)) * 4) * (party.blownT < 3 ? 1 : 0.5) : 0;
  const gx = Math.round(W / 2 - 36), gy = cakeBase() + 12 - Math.round(hop);
  drawChar(gx, gy, 1, time, false, 1, 2);
  // Div, on the other side of the cake
  const hop2 = party.blown ? Math.round(Math.abs(Math.sin(party.blownT * 6 + 1.2)) * 4) * (party.blownT < 3 ? 1 : 0.5) : 0;
  const g2x = Math.round(W / 2 + 36), g2y = cakeBase() + 12 - Math.round(hop2);
  drawChar(g2x, g2y, 0, time + 0.5, false, 1, 2, "guy");
  const by2 = g2y - 38 + Math.round(Math.sin(time * 3 + 1.5));
  ctx.drawImage(IMG.bubble, g2x - 6, by2);
  ctx.drawImage(IMG.heart, 5, 5, 7, 6, g2x - 4, by2 + 3, 7, 6);
  // heart bubble
  const by = gy - 38 + Math.round(Math.sin(time * 3));
  ctx.drawImage(IMG.bubble, Math.round(gx - 6), by);
  ctx.drawImage(IMG.heart, 5, 5, 7, 6, Math.round(gx - 4), by + 3, 7, 6);
  for (const h of party.hearts) { ctx.globalAlpha = Math.min(1, h.life); ctx.drawImage(IMG.heart, 5, 5, 7, 6, Math.round(h.x), Math.round(h.y), 7, 6); }
  ctx.globalAlpha = 1;
  for (const s of party.smoke) px(Math.round(s.x), Math.round(s.y), 2, 2, `rgba(220,220,230,${Math.min(0.6, s.life * 0.5)})`);
  for (const s of party.sparks) { ctx.globalAlpha = Math.min(1, s.life * 1.5); px(Math.round(s.x), Math.round(s.y), 1, 1, s.c); }
  ctx.globalAlpha = 1;
  for (const c of party.confetti) {
    const flip = Math.sin(time * 8 + c.p) > 0;
    px(Math.round(c.x), Math.round(c.y), flip ? 2 : 1, flip ? 1 : 2, c.c);
  }
}

// ---------- audio (tiny chiptune synth, no files) ----------
const audio = (() => {
  let ac = null, master = null, muted = false;
  const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function unlock() {
    if (!ac) {
      try {
        if (navigator.audioSession) navigator.audioSession.type = "playback"; // play even with iPhone silent switch
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ac.destination);
      } catch (e) { return; }
    }
    if (ac.state === "suspended") ac.resume();
  }
  function tone(freq, t0, dur, type = "square", vol = 0.12, slide = 0) {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(t0, dur, vol = 0.1, freq = 1200) {
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = "bandpass"; f.frequency.value = freq; g.gain.value = vol;
    s.buffer = buf; s.connect(f); f.connect(g); g.connect(master); s.start(t0);
  }
  const now = () => (ac ? ac.currentTime + 0.02 : 0);
  return {
    unlock,
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; },
    step() { tone(rand(180, 220), now(), 0.04, "triangle", 0.05); },
    chime() { const t = now(); [72, 76, 79, 84].forEach((n, i) => tone(N(n), t + i * 0.08, 0.25, "square", 0.07)); },
    door() { const t = now(); [67, 71, 74, 79, 83, 86].forEach((n, i) => tone(N(n), t + i * 0.1, 0.4, "triangle", 0.15)); },
    pop() { const t = now(); noise(t, 0.35, 0.12, 600); tone(rand(500, 900), t, 0.2, "square", 0.03, 0.3); },
    blow() { noise(now(), 0.7, 0.25, 800); },
    type() { tone(rand(900, 1100), now(), 0.03, "square", 0.025); },
    cheer() { const t = now(); [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => tone(N(n), t + i * 0.09, 0.3, "square", 0.08)); },
    song() {
      if (!ac) return;
      // "Happy Birthday to You" (public domain), key of C, 3/4
      const b = 0.42, t0 = now() + 0.3;
      const mel = [[67, .75], [67, .25], [69, 1], [67, 1], [72, 1], [71, 2],
        [67, .75], [67, .25], [69, 1], [67, 1], [74, 1], [72, 2],
        [67, .75], [67, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 2],
        [77, .75], [77, .25], [76, 1], [72, 1], [74, 1], [72, 3]];
      let t = t0;
      for (const [n, d] of mel) { tone(N(n), t, d * b * 0.95, "square", 0.09); t += d * b; }
      // simple bass, one note per bar (pickup bar first)
      const bass = [48, 43, 43, 48, 48, 53, 48, 43, 48];
      let tb = t0 + b;
      bass.forEach((n) => { tone(N(n), tb, 3 * b * 0.9, "triangle", 0.14); tb += 3 * b; });
    },
  };
})();
$("mute").addEventListener("click", (e) => { audio.unlock(); e.currentTarget.textContent = audio.toggle() ? "🔇" : "🔊"; });

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt; stateT += dt;
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.imageSmoothingEnabled = false;
  if (state === "party") { updateParty(dt); drawParty(); }
  else {
    if (state === "garden" || state === "entering") updatePlayer(dt);
    else if (player) player.t += dt;
    drawGarden();
  }
  requestAnimationFrame(frame);
}

addEventListener("resize", resize);
window.__dbg = () => ({ player, state, S, W, H, G, target, startParty });
loadAll.then(() => {
  resize(); placePlayer();
  // debug/preview helper: index.html#party jumps straight to the celebration
  if (location.hash === "#party") { $("start").classList.add("hidden"); startParty(); }
  requestAnimationFrame(frame);
});
})();
