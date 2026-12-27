// puppet.js - جسم بمفاصل (كوع وركبة) للتسلق والزق، والراس من صورتك
(() => {
  const base = window.AgamoArt.drawPerson;
  const LOOK = { default: ['#2b2c31', '#46688a'], hoodie: ['#4a4d55', '#23252c'], suit: ['#222a3d', '#1b2030'], gym: ['#26272b', '#1c1d22'],
    pajamas: ['#a9c8ea', '#a9c8ea'], galabeya: ['#e6d9bd', '#e6d9bd'], jersey: ['#f4f4f4', '#2a4a9a'], winter: ['#454a55', '#2c2f38'],
    raincoat: ['#e8b41e', '#3c4a5c'], beach: ['#3f9c8f', '#e8773a'] };
  const SKIN = '#b57e58', LINE = '#17151a';

  // طرف من قطعتين: بيحسب مكان الكوع/الركبة علشان الإيد توصل للهدف
  function limb(c, a, b, len, bend, color, width, end) {
    let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    const reach = Math.min(d, len * 2 - 0.1);
    dx /= d; dy /= d;
    const tip = [a[0] + dx * reach, a[1] + dy * reach];
    const h = Math.sqrt(Math.max(0, len * len - reach * reach / 4)) * bend;
    const mid = [a[0] + dx * reach / 2 - dy * h, a[1] + dy * reach / 2 + dx * h];
    for (const [col, w] of [[LINE, width + 4], [color, width]]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...a); c.lineTo(...mid); c.lineTo(...tip); c.stroke();
    }
    c.fillStyle = end === 'hand' ? SKIN : '#f1f1ee'; c.strokeStyle = LINE; c.lineWidth = 2; c.beginPath();
    c.ellipse(tip[0] + (end === 'foot' ? 4 : 0), tip[1], end === 'hand' ? 6 : 9, end === 'hand' ? 6 : 5, 0, 0, 7); c.fill(); c.stroke();
  }

  window.AgamoArt.drawPerson = (ctx, outfit, pose = {}, fw, fh) => {
    const img = (window.AgamoImages || {})[outfit === 'default' ? 'idle' : outfit];
    if (!['wall', 'ceil', 'push', 'lift', 'build'].includes(pose.climb) || ctx.canvas.id === 'portrait-canvas' || !img || !img.width)
      return base(ctx, outfit, pose, fw, fh);
    const [top, pants] = LOOK[outfit] || LOOK.default;
    const w = ctx.canvas.width, h = ctx.canvas.height, s = h / 156, t = pose.phase || 0, a = Math.sin(t), kind = pose.climb;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (pose.facing === -1) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.translate((w - 65 * s) / 2, h - 151 * s); ctx.scale(s, s);
    ctx.lineCap = ctx.lineJoin = 'round';
    let hip, neck, hands, feet, elbow = [1, 1], knee = [-1, -1];
    if (kind === 'wall') { // الحيطة على يمينه
      hip = [62, 106 + a * 3]; neck = [68, 66 + a * 3];
      hands = [[98, 38 - a * 24], [98, 38 + a * 24]];
      feet = [[94, 130 + a * 18], [94, 130 - a * 18]];
    } else if (kind === 'ceil') { // متعلق بإيديه ورجليه مدلدلة
      const sw = a * 7;
      neck = [32 + sw * 0.4, 62]; hip = [32 + sw, 103];
      hands = [[-6 + a * 9, 1 + Math.max(0, a) * 13], [71 + a * 9, 1 + Math.max(0, -a) * 13]];
      feet = [[22 + sw * 2, 144], [44 + sw * 2, 140]];
      elbow = [1, -1]; knee = [-0.6, -0.6];
    } else {
      const [hx, hy] = pose.hand || [80, 100];
      const lean = kind === 'push' ? Math.min(1.15, Math.max(0.45, (hy - 75) / 50)) : 0;
      hip = [30, 108 + lean * 10];
      neck = [hip[0] + Math.sin(lean) * 42, hip[1] - Math.cos(lean) * 42];
      if (kind === 'push') {
        hands = [[hx - 4, hy - 4], [hx, hy + 3]];
        feet = [0, Math.PI].map(o => [28 + Math.sin(t + o) * 20, 148 - Math.max(0, Math.cos(t + o)) * 12]);
      } else {
        feet = [[20, 148], [44, 148]];
        hands = kind === 'lift' ? [[hx - 9, hy + 4], [hx + 9, hy + 4]] : [[12, 108], [46 + a * 2, 36]]; // build: بيمسح عرقه
        if (kind === 'lift') elbow = [1, -1];
      }
    }
    const shoulder = side => [neck[0] + (kind === 'push' || kind === 'wall' ? 0 : side * 14), neck[1] + 6];
    const hipAt = side => [hip[0] + (kind === 'push' || kind === 'wall' ? 0 : side * 8), hip[1]];
    // الطرف البعيد ورا الجسم والقريب قدامه
    limb(ctx, hipAt(-1), feet[0], 24, knee[0], pants, 13, 'foot');
    limb(ctx, shoulder(-1), hands[0], 30, elbow[0], top, 11, 'hand');
    limb(ctx, hipAt(1), feet[1], 24, knee[1], pants, 13, 'foot');
    for (const [col, wd] of [[LINE, 34], [top, 30]]) {
      ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(neck[0], neck[1] + 10); ctx.lineTo(hip[0], hip[1] - 4); ctx.stroke();
    }
    ctx.drawImage(img, 0, 0, img.width, img.height * 57 / 151, neck[0] - 32.5, neck[1] - 52, 65, 57);
    limb(ctx, shoulder(1), hands[1], 30, elbow[1], top, 11, 'hand');
    if (pose.sweat != null) { // نقط العرق وهو واقف ياخد نفسه
      for (const [ox, oy, shift] of [[-30, -34, 0], [28, -30, 6], [-24, -16, 11]]) {
        const fall = (pose.sweat + shift) % 16, x = neck[0] + ox, y = neck[1] + oy + fall * 1.8;
        ctx.fillStyle = '#7dd3fc'; ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.quadraticCurveTo(x + 7, y + 3, x, y + 4); ctx.quadraticCurveTo(x - 7, y + 3, x, y - 8);
        ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  };
})();
