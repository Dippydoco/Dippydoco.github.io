/* ============ world.js — the hub world ============
 * A small place to walk around, with a portal for each game in games.js. Walk into a portal and press
 * Enter / E / Space (or tap it) to play. Games marked 'soon' have a closed portal.
 *
 * Controls: WASD / arrow keys, or tap / click somewhere to walk there (tap a portal to walk in).
 * Drawn on a W x H pixel canvas, scaled up by whole steps. Everything is drawn in code (no image files).
 */
(() => {
  const W = 480, H = 270, SPEED = 95;
  const canvas = document.getElementById('world');
  const ctx = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  ctx.imageSmoothingEnabled = false;
  const FONT = '"m6x11", "Segoe UI", sans-serif';

  // ---------------- the place ----------------
  // A seeded random, so the trees and flowers are the same on every visit.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const games = window.GAMES || [];
  const portals = games.map((g, i) => {
    const x = Math.round(W * (i + 1) / (games.length + 1)), y = 92;
    return { g, x, y, live: g.status === 'live',
             door: { x: x - 14, y: y - 6, w: 28, h: 26 },             // stand here to enter
             hit: { x: x - 26, y: y - 52, w: 52, h: 76 } };          // tap here to walk in
  });
  // Solid things: the portal pillars, and trees (circles).
  const pillars = portals.flatMap(p => [{ x: p.x - 26, y: p.y - 10, w: 10, h: 12 }, { x: p.x + 16, y: p.y - 10, w: 10, h: 12 }]);
  const trees = [];
  for (let i = 0; i < 34; i++) {
    const side = i % 4;
    let x, y;
    if (side === 0) { x = rnd() * 44 + 6; y = rnd() * (H - 20) + 14; }           // left edge
    else if (side === 1) { x = W - 6 - rnd() * 44; y = rnd() * (H - 20) + 14; }  // right edge
    else if (side === 2) { x = rnd() * W; y = rnd() * 24 + 8; }                  // top edge
    else { x = rnd() < 0.5 ? rnd() * 150 + 10 : W - 10 - rnd() * 150; y = H - 8 - rnd() * 34; }  // bottom corners
    if (portals.some(p => Math.abs(p.x - x) < 46 && y < 130)) continue;          // keep the portals clear
    trees.push({ x, y, r: 7 + rnd() * 4, shade: rnd() });
  }
  trees.sort((a, b) => a.y - b.y);
  const flowers = Array.from({ length: 60 }, () => ({ x: rnd() * W, y: 40 + rnd() * (H - 50), c: ['#ffd23f', '#ff8fb0', '#ffffff', '#9fc4ff'][Math.floor(rnd() * 4)] }));

  // ---------------- you ----------------
  const you = { x: W / 2, y: H - 46, r: 5, face: 0, walkT: 0, moving: false };   // face: 0 down 1 up 2 left 3 right
  let target = null, goInto = null, near = null, leaving = null, name = null, t = 0;

  function blocked(x, y) {
    if (x < 8 || x > W - 8 || y < 30 || y > H - 6) return true;
    for (const r of pillars) if (x > r.x - you.r && x < r.x + r.w + you.r && y > r.y - 2 && y < r.y + r.h + 2) return true;
    for (const tr of trees) if ((x - tr.x) ** 2 + (y - tr.y - 4) ** 2 < (tr.r * 0.6 + you.r) ** 2) return true;
    return false;
  }
  const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

  // ---------------- input ----------------
  const keys = new Set();
  addEventListener('keydown', e => {
    if (document.getElementById('list').hidden === false) return;
    keys.add(e.code);
    if (['Enter', 'KeyE', 'Space'].includes(e.code) && near) enter(near);
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  let scale = 1;
  canvas.addEventListener('pointerdown', e => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / scale, y = (e.clientY - r.top) / scale;
    const p = portals.find(p => inRect(p.hit, x, y));
    if (p) {
      if (near === p) { enter(p); return; }
      target = { x: p.x, y: p.door.y + p.door.h - 6 }; goInto = p;          // walk to its door, then go in
    } else { target = { x, y }; goInto = null; }
  });

  function enter(p) {
    if (leaving) return;
    if (!p.live) { p.shake = 0.35; return; }
    leaving = { p, t: 0 };
  }

  // ---------------- update ----------------
  function update(dt) {
    t += dt;
    if (leaving) {
      leaving.t += dt;
      you.x += (leaving.p.x - you.x) * Math.min(1, dt * 6);
      you.y += (leaving.p.y - 2 - you.y) * Math.min(1, dt * 6);
      if (leaving.t > 0.7 && !leaving.gone) { leaving.gone = true; location.href = leaving.p.g.url; }
      return;
    }
    let ax = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    let ay = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
    if (ax || ay) { target = null; goInto = null; }
    else if (target) {
      const dx = target.x - you.x, dy = target.y - you.y, d = Math.hypot(dx, dy);
      if (d < 2) { target = null; }
      else { ax = dx / d; ay = dy / d; }
    }
    const len = Math.hypot(ax, ay);
    you.moving = len > 0;
    if (you.moving) {
      ax /= len; ay /= len;
      const nx = you.x + ax * SPEED * dt, ny = you.y + ay * SPEED * dt;
      let moved = false;
      if (!blocked(nx, you.y)) { you.x = nx; moved = true; }
      if (!blocked(you.x, ny)) { you.y = ny; moved = true; }
      if (!moved && target) target = null;                                  // walked into something: stop
      you.face = Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 3 : 2) : (ay > 0 ? 0 : 1);
      you.walkT += dt;
    } else you.walkT = 0;

    near = portals.find(p => inRect(p.door, you.x, you.y)) || null;
    if (goInto && near === goInto && !target) { const p = goInto; goInto = null; enter(p); }
    for (const p of portals) if (p.shake > 0) p.shake -= dt;
  }

  // ---------------- drawing ----------------
  function label(s, x, y, size, colour, weight = 700) {
    ctx.font = weight + ' ' + size + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillText(s, x, y + 1);
    ctx.fillStyle = colour; ctx.fillText(s, x, y);
  }

  function drawGround() {
    ctx.fillStyle = '#3f8a3a'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#46953f';
    for (let y = 0; y < H; y += 16) for (let x = (y / 16) % 2 * 16; x < W; x += 32) ctx.fillRect(x, y, 16, 16);
    // Paths: from the bottom to the plaza, and from the plaza to each portal.
    ctx.fillStyle = '#c9b27a';
    ctx.fillRect(W / 2 - 10, 150, 20, H - 150);
    for (const p of portals) {
      const x0 = Math.min(p.x, W / 2) - 8, x1 = Math.max(p.x, W / 2) + 8;
      ctx.fillRect(x0, 140, x1 - x0, 16);
      ctx.fillRect(p.x - 8, p.y + 8, 16, 140 - p.y - 8);
    }
    // The plaza.
    ctx.fillStyle = '#b39c66'; ctx.beginPath(); ctx.ellipse(W / 2, 160, 46, 24, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#d8c48f'; ctx.beginPath(); ctx.ellipse(W / 2, 159, 40, 20, 0, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = '#b39c66'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(W / 2, 159, 22, 11, 0, 0, 6.2832); ctx.stroke();
    for (const f of flowers) { ctx.fillStyle = f.c; ctx.fillRect(Math.round(f.x), Math.round(f.y), 2, 2); }
  }

  function drawPortal(p) {
    const x = p.x + (p.shake > 0 ? Math.sin(p.shake * 60) * 2 : 0), y = p.y, col = p.live ? p.g.colour : '#8a93a8';
    // The swirl inside the arch.
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y - 22, 16, 26, 0, 0, 6.2832); ctx.clip();
    ctx.fillStyle = p.live ? '#0d1a3a' : '#2a2f3d'; ctx.fillRect(x - 18, y - 50, 36, 56);
    if (p.live) {
      for (let i = 0; i < 5; i++) {
        const k = ((t * 0.6 + i / 5) % 1);
        ctx.globalAlpha = 0.7 * (1 - k);
        ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, y - 22, 16 * (1 - k) + 1, 26 * (1 - k) + 1, 0, 0, 6.2832); ctx.stroke();
      }
      ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 3); ctx.fillStyle = col; ctx.fillRect(x - 18, y - 50, 36, 56);
    }
    ctx.restore();
    // The stone arch.
    ctx.fillStyle = '#6d6a80';
    ctx.fillRect(x - 26, y - 48, 10, 58); ctx.fillRect(x + 16, y - 48, 10, 58);
    ctx.beginPath(); ctx.ellipse(x, y - 46, 26, 14, 0, Math.PI, 0); ctx.lineTo(x + 16, y - 46);
    ctx.ellipse(x, y - 46, 16, 8, 0, 0, Math.PI, true); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8f8ca6';
    ctx.fillRect(x - 26, y - 48, 3, 58); ctx.fillRect(x + 16, y - 48, 3, 58);
    ctx.fillStyle = col; ctx.fillRect(x - 3, y - 62, 6, 5);                     // keystone gem
    if (!p.live) {                                                               // closed: a padlock
      ctx.fillStyle = '#d9b84a'; ctx.fillRect(x - 5, y - 22, 10, 8);
      ctx.strokeStyle = '#d9b84a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y - 22, 4, Math.PI, 0); ctx.stroke();
    }
    // Its sign.
    ctx.fillStyle = '#7a5332'; ctx.fillRect(x - 1, y + 14, 2, 10);
    ctx.font = '700 10px ' + FONT;
    const w = Math.max(44, ctx.measureText(p.g.name).width + 12);
    ctx.fillStyle = '#9b6b43'; ctx.fillRect(x - w / 2, y + 12, w, 13);
    ctx.fillStyle = '#7a5332'; ctx.fillRect(x - w / 2, y + 24, w, 1);
    label(p.g.name, x, y + 18, 10, p.live ? '#fff3c4' : '#d6cdb8');
    if (!p.live) label('Coming soon', x, y + 32, 8, '#e8e8f0', 400);
  }

  function drawTree(tr) {
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(tr.x, tr.y + 6, tr.r, tr.r * 0.4, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(Math.round(tr.x) - 2, Math.round(tr.y), 4, 7);
    ctx.fillStyle = tr.shade < 0.5 ? '#2b6a33' : '#26602e';
    ctx.beginPath(); ctx.arc(tr.x, tr.y - tr.r * 0.4, tr.r, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.08)';
    ctx.beginPath(); ctx.arc(tr.x - tr.r * 0.3, tr.y - tr.r * 0.7, tr.r * 0.45, 0, 6.2832); ctx.fill();
  }

  function drawYou() {
    const x = Math.round(you.x), step = you.moving ? Math.floor(you.walkT * 8) % 2 : 0;
    let y = Math.round(you.y) - (you.moving && step ? 1 : 0);
    let alpha = 1;
    if (leaving) alpha = Math.max(0, 1 - leaving.t / 0.5);
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, Math.round(you.y) + 1, 5, 2, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#2b3550';                                                   // legs
    ctx.fillRect(x - 3, y - 4, 2, 4 - (step && you.face < 2 ? 1 : 0));
    ctx.fillRect(x + 1, y - 4, 2, 4 - (!step && you.moving && you.face < 2 ? 1 : 0));
    ctx.fillStyle = '#e8eef8'; ctx.fillRect(x - 4, y - 10, 8, 6);                // shirt
    ctx.fillStyle = '#3a6fd8'; ctx.fillRect(x - 4, y - 7, 8, 1);
    ctx.fillStyle = '#f2c79b'; ctx.fillRect(x - 3, y - 16, 6, 6);                // head
    ctx.fillStyle = '#d83a3a'; ctx.fillRect(x - 4, y - 18, 8, 3);                // cap
    if (you.face === 0) ctx.fillRect(x - 3, y - 15, 6, 1);
    else if (you.face === 2) ctx.fillRect(x - 6, y - 16, 3, 1);
    else if (you.face === 3) ctx.fillRect(x + 3, y - 16, 3, 1);
    ctx.fillStyle = '#1a1a2a';                                                   // eyes
    if (you.face === 0) { ctx.fillRect(x - 2, y - 13, 1, 2); ctx.fillRect(x + 1, y - 13, 1, 2); }
    else if (you.face === 2) ctx.fillRect(x - 3, y - 13, 1, 2);
    else if (you.face === 3) ctx.fillRect(x + 2, y - 13, 1, 2);
    ctx.restore();
    if (name && !leaving) label(name, x, y - 25, 8, '#ffffff', 700);
  }

  function draw() {
    drawGround();
    // Things further down are drawn later (in front).
    const items = [...trees.map(tr => ({ y: tr.y + 4, f: () => drawTree(tr) })),
                   ...portals.map(p => ({ y: p.y + 10, f: () => drawPortal(p) })),
                   { y: you.y, f: drawYou }];
    items.sort((a, b) => a.y - b.y).forEach(i => i.f());
    if (near && !leaving) {
      const msg = near.live ? 'Enter: ' + near.g.name : near.g.name + ' is coming soon';
      ctx.font = '700 9px ' + FONT;
      const w = ctx.measureText(msg).width + 14, x = W / 2, y = H - 16;
      ctx.fillStyle = 'rgba(10,20,48,.85)'; ctx.fillRect(x - w / 2, y - 8, w, 16);
      ctx.strokeStyle = near.live ? near.g.colour : '#8a93a8'; ctx.lineWidth = 1; ctx.strokeRect(x - w / 2 + 0.5, y - 7.5, w - 1, 15);
      label(msg, x, y, 9, '#ffffff');
    }
    if (leaving) { ctx.fillStyle = 'rgba(5,10,25,' + Math.min(1, leaving.t / 0.7) + ')'; ctx.fillRect(0, 0, W, H); }
  }

  // ---------------- loop ----------------
  function fit() {
    const k = Math.min(innerWidth / W, (innerHeight - 8) / H);
    scale = k >= 1 ? Math.floor(k) : k;
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
  }
  addEventListener('resize', fit); fit();

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw();
    requestAnimationFrame(frame);
  }
  // Coming back with the browser's Back button: the page may be restored as it was, mid-fade.
  addEventListener('pageshow', e => { if (e.persisted && leaving) { leaving = null; you.y += 30; } });

  window.addEventListener('hubuser', e => { name = e.detail; });
  Promise.all([document.fonts.load('400 10px m6x11'), document.fonts.load('700 10px m6x11')])
    .catch(() => {}).then(() => requestAnimationFrame(frame));
})();
