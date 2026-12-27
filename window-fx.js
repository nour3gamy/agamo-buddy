// window-fx.js - تلج بيتراكم وتقدر تمسحه بالماوس، ومعاه مطر ورعد
(() => {
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:25';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const W = 4, MAX = 18;
  let balls = [], held = null;
  let rect = null, ground = [], ledge = [], flakes = [], puffs = [], mouse = null, bolt = null, nextBolt = 0;
  const size = () => { cv.width = innerWidth; cv.height = innerHeight; ground = new Array(Math.ceil(innerWidth / W)).fill(0); };
  size(); addEventListener('resize', size);

  if (window.agamoAPI) {
    window.agamoAPI.on('window-rect', r => {
      if (JSON.stringify(r) === JSON.stringify(rect)) return;
      // النافذة اتحركت: التلج اللي عليها بيقع
      ledge.forEach((h, i) => { if (h > 3 && i % 2 === 0) puffs.push({ x: rect.x + i * W, y: rect.y - h, vx: 0, vy: 1 }); });
      rect = r;
      ledge = r ? new Array(Math.ceil(r.width / W)).fill(0) : [];
    });
    window.agamoAPI.on('cursor-pos', p => { mouse = p; });
  }

  // سطح التلج تحت نقطة معينة: فوق النافذة أو تحت على الشاشة
  function surface(x, y) {
    const on = rect && x >= rect.x && x < rect.x + rect.width && y <= rect.y + 4;
    const pile = on ? ledge : ground, x0 = on ? rect.x : 0, base = on ? rect.y : cv.height;
    const i = Math.max(0, Math.min(pile.length - 1, Math.floor((x - x0) / W)));
    return { pile, i, base, y: base - (pile[i] || 0) };
  }
  window.AgamoNewBall = (x, y, r) => { const b = { x, y, r, v: 0, a: 0 }; balls.push(b); if (balls.length > 30) balls.shift(); return b; };
  const ballAt = (x, y) => [...balls].reverse().find(b => Math.hypot(x - b.x, y - b.y) <= b.r + 3);
  function onSnow(x, y) {
    const f = surface(x, y);
    return (f.pile[f.i] || 0) > 3 && y >= f.y - 8 && y <= f.base;
  }
  window.AgamoSnowHit = (x, y) => window.AgamoState.activeScene === 'snow' && !!(held || ballAt(x, y) || onSnow(x, y));

  // دوس على التلج واسحب: كورة بتكبر وانت بتدحرجها. سيبها فوق كورة تانية تركب عليها
  addEventListener('mousedown', e => {
    if (window.AgamoState.activeScene !== 'snow') return;
    if (e.target.closest('#agamo-wrap, #panel, #panel-tab, #chat, #bubble, #food-tray, .visitor')) return;
    const x = e.clientX, y = e.clientY;
    const b = ballAt(x, y);
    if (e.button === 2) { balls = balls.filter(o => o !== b); return; }
    if (b) held = b;
    else if (onSnow(x, y) && balls.length < 30) balls.push(held = { x, y, r: 6, v: 0, a: 0 });
  });
  addEventListener('mousemove', e => {
    mouse = { x: e.clientX, y: e.clientY };
    if (!held) return;
    const moved = mouse.x - held.x, f = surface(mouse.x, mouse.y);
    held.x = mouse.x; held.y = Math.min(mouse.y, f.y - held.r * 0.7); held.a += moved / held.r; held.v = 0;
    if (mouse.y > f.y - held.r * 2 && f.pile[f.i] > 2 && held.r < 22) { // بتلم تلج
      held.r = Math.min(22, held.r + Math.abs(moved) * 0.04);
      f.pile[f.i] = Math.max(2, f.pile[f.i] - Math.abs(moved) * 0.15);
    }
  });
  addEventListener('mouseup', () => { held = null; });

  // كومة ناعمة: كل نقطة بتوزع على اللي جنبها
  function deposit(pile, i) {
    for (let d = -2; d <= 2; d++) {
      const j = i + d;
      if (j >= 0 && j < pile.length) pile[j] = Math.min(MAX, pile[j] + 0.9 - Math.abs(d) * 0.3);
    }
  }
  function drawPile(pile, x0, base) {
    if (!pile.some(h => h > 1)) return;
    const n = pile.length, end = x0 + n * W;
    ctx.beginPath(); ctx.moveTo(x0, base + 3);
    ctx.quadraticCurveTo(x0 - 7, base - pile[0], x0 + W * 2, base - pile[Math.min(2, n - 1)] - 2);
    for (let i = 3; i < n - 3; i++) ctx.lineTo(x0 + i * W, base - pile[i] - Math.sin(i / 9) * Math.min(1.5, pile[i]));
    ctx.quadraticCurveTo(end + 7, base - pile[n - 1], end, base + 3);
    ctx.closePath(); ctx.fill();
  }
  // راسه وعيونه ومناخيره بيتابعوا سهم الماوس
  function drawBalls() {
    // الجاذبية والتركيب
    [...balls].sort((a, b) => b.y - a.y).forEach(b => {
      if (b === held) return;
      let floor = surface(b.x, b.y).y - b.r * 0.8, under = null;
      for (const o of balls) {
        if (o === b || o === held || o.y <= b.y || Math.abs(o.x - b.x) > o.r * 0.8) continue;
        const top = o.y - o.r - b.r * 0.65;
        if (top < floor) { floor = top; under = o; }
      }
      b.under = under;
      b.v += 0.6; b.y += b.v;
      if (b.y >= floor) { b.y = floor; b.v = 0; if (under) b.x += (under.x - b.x) * 0.15; }
    });
    balls.forEach(b => {
      const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.4, 1, b.x, b.y, b.r);
      g.addColorStop(0, '#fff'); g.addColorStop(1, '#cfd8e6'); ctx.fillStyle = g; dot(b.x, b.y, b.r);
      ctx.fillStyle = '#d5d9df';
      for (let n = 0; n < 3; n++) dot(b.x + Math.cos(b.a + n * 2) * b.r * 0.55, b.y + Math.sin(b.a + n * 2) * b.r * 0.55, 1.2);
    });
    // أعلى كورة في الكومة بيطلعلها وش، وعيونها على الماوس
    balls.filter(b => b.under && b !== held && !balls.some(o => o.under === b)).forEach(h => {
      const b = h.under, d = Math.hypot((mouse?.x ?? h.x) - h.x, (mouse?.y ?? h.y) - h.y) || 1;
      const lx = ((mouse?.x ?? h.x) - h.x) / d, ly = ((mouse?.y ?? h.y) - h.y) / d, k = h.r / 10;
      ctx.strokeStyle = '#4a3b2f'; ctx.lineWidth = 2; ctx.beginPath();
      for (const side of [-1, 1]) { ctx.moveTo(b.x + side * b.r * 0.8, b.y); ctx.lineTo(b.x + side * (b.r + 12), b.y - 9); }
      ctx.stroke();
      ctx.fillStyle = '#d9653b';
      ctx.fillRect(h.x - h.r * 0.8, h.y + h.r * 0.65, h.r * 1.6, 3 * k); ctx.fillRect(h.x + 2, h.y + h.r * 0.7, 3 * k, 9 * k);
      ctx.fillStyle = '#222';
      for (const e of [-3.5, 3.5]) dot(h.x + (e + lx * 2.5) * k, h.y + (-2 + ly * 2) * k, 1.5 * k);
      ctx.strokeStyle = '#f28a2e'; ctx.lineWidth = 2.5 * k; ctx.beginPath();
      ctx.moveTo(h.x + lx * 2 * k, h.y + 2 * k); ctx.lineTo(h.x + lx * 11 * k, h.y + (2 + ly * 6) * k); ctx.stroke();
    });
  }
  const dot = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };

  setInterval(() => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const scene = window.AgamoState.activeScene;
    const snow = scene === 'snow', rain = scene === 'rain' || scene === 'storm';
    if (!snow) { ground.fill(0); ledge.fill(0); puffs = []; balls = []; held = null; }
    if (!snow && !rain) { flakes = []; return; }

    const want = rain ? 160 : 70;
    for (let n = 0; n < 3 && flakes.length < want; n++)
      flakes.push({ x: Math.random() * cv.width, y: -8, v: rain ? 15 : 0.8 + Math.random() * 1.4, r: 0.7 + Math.random() * 1.4, t: Math.random() * 7 });

    ctx.fillStyle = snow ? 'rgba(255,255,255,.95)' : 'rgba(160,210,255,.7)';
    ctx.shadowColor = 'rgba(40,70,120,.45)'; ctx.shadowBlur = snow ? 3 : 0; // يبان على الخلفية البيضا
    flakes = flakes.filter(f => {
      const before = f.y;
      f.y += f.v;
      if (snow) f.x += Math.sin(f.t += 0.04) * 0.6;
      if (rect && f.x >= rect.x && f.x < rect.x + rect.width) {
        const i = Math.floor((f.x - rect.x) / W), top = rect.y - (ledge[i] || 0);
        if (before < top && f.y >= top) { if (!snow) dot(f.x, rect.y, 2); return false; }
      }
      const i = Math.floor(f.x / W);
      if (f.y >= cv.height - (ground[i] || 0)) return false;
      if (snow) dot(f.x, f.y, f.r); else ctx.fillRect(f.x, f.y, 2, 11);
      return true;
    });
    if (snow) {
      for (const pile of [ground, ledge]) if (pile.length) deposit(pile, Math.floor(Math.random() * pile.length));
      drawPile(ground, 0, cv.height);
      if (rect) drawPile(ledge, rect.x, rect.y);
      drawBalls();
      ctx.fillStyle = '#f4f4f2';
      puffs = puffs.filter(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.25; dot(p.x, p.y, 2); return p.y < cv.height; });
    }
    ctx.shadowBlur = 0;

    if (scene !== 'storm') return;
    const now = Date.now();
    if (now > nextBolt) {
      nextBolt = now + 10000 + Math.random() * 15000;
      let x = rect ? rect.x + Math.random() * rect.width : Math.random() * cv.width;
      const end = rect ? rect.y : cv.height * 0.4;
      bolt = { until: now + 180, pts: [[x, 0]] };
      for (let y = 30; y < end; y += 30) bolt.pts.push([x += Math.random() * 40 - 20, y]);
      bolt.pts.push([x, end]);
    }
    if (bolt && now < bolt.until) {
      ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3; ctx.beginPath();
      bolt.pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
    }
  }, 33);
})();
