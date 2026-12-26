// window-fx.js - تلج ومطر ورعد على النافذة اللي قدامك
(() => {
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
  size(); addEventListener('resize', size);

  const W = 6;
  let rect = null, pile = [], drops = [], splashes = [], nextBolt = 0, bolt = null;
  window.agamoAPI && window.agamoAPI.on('window-rect', r => {
    if (JSON.stringify(r) === JSON.stringify(rect)) return;
    rect = r; drops = []; splashes = [];
    pile = r ? new Array(Math.max(1, Math.floor(r.width / W))).fill(0) : [];
  });

  setInterval(() => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const scene = window.AgamoState.activeScene;
    const snow = scene === 'snow', rain = scene === 'rain' || scene === 'storm';
    if (!snow) pile.fill(0);
    if (!snow && !rain) { drops = []; return; }
    const top = rect ? rect.y : cv.height;
    const left = rect ? rect.x : 0, width = rect ? rect.width : cv.width;

    if (rect) for (let i = 0; i < (rain ? 4 : 2); i++)
      drops.push({ x: left + Math.random() * width, y: Math.max(0, top - 180), v: rain ? 14 : 2 + Math.random() });
    ctx.fillStyle = snow ? '#fff' : '#a0d2ff';
    drops = drops.filter(d => {
      d.y += d.v;
      const i = Math.min(pile.length - 1, Math.floor((d.x - left) / W));
      if (d.y >= top - (snow ? pile[i] || 0 : 0)) {
        if (snow && pile.length) pile[i] = Math.min(14, pile[i] + 1);
        else splashes.push({ x: d.x, y: top, life: 6 });
        return false;
      }
      ctx.fillRect(d.x, d.y, snow ? 3 : 2, snow ? 3 : 10);
      return true;
    });
    if (snow && rect) pile.forEach((h, i) => h && ctx.fillRect(left + i * W, top - h, W, h));
    splashes = splashes.filter(s => {
      const spread = 7 - s.life;
      ctx.fillRect(s.x - spread, s.y - spread, 2, 2);
      ctx.fillRect(s.x + spread, s.y - spread, 2, 2);
      return --s.life > 0;
    });

    // رعد: ومضة خفيفة كل 10-25 ثانية
    if (scene !== 'storm') return;
    const now = Date.now();
    if (now > nextBolt) {
      nextBolt = now + 10000 + Math.random() * 15000;
      let x = left + Math.random() * width;
      const end = rect ? top : cv.height * 0.4;
      bolt = { until: now + 180, pts: [[x, 0]] };
      for (let y = 30; y < end; y += 30) bolt.pts.push([x += Math.random() * 40 - 20, y]);
      bolt.pts.push([x, end]);
    }
    if (bolt && now < bolt.until) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3; ctx.beginPath();
      bolt.pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
    }
  }, 33);
})();
