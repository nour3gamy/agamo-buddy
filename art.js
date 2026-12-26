// art.js - Agamo 8-bit procedural character art (32x44 body on 48x54 canvas)
window.AgamoArt = (() => {
  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  const SKIN = '#d69e76';
  const SKIN_DARK = '#b87d56';
  const HAIR = '#181616';
  const HAIR_HI = '#302c2c';
  const GLASSES = '#d2d8e0';
  const BEARD = '#1c1a1a';

  function drawHead(ctx, ox, oy, pose = {}) {
    const r = (x, y, w, h, c) => px(ctx, ox + x, oy + y, w, h, c);
    r(7, 11, 2, 4, SKIN_DARK); r(23, 11, 2, 4, SKIN_DARK);
    r(9, 7, 14, 13, SKIN);
    // flat-top hair
    r(9, 1, 14, 8, HAIR); r(8, 3, 16, 5, HAIR);
    r(11, 2, 1, 1, HAIR_HI); r(15, 3, 1, 1, HAIR_HI); r(19, 2, 1, 1, HAIR_HI);
    r(9, 8, 1, 4, HAIR); r(22, 8, 1, 4, HAIR);
    r(10, 10, 4, 1, HAIR); r(18, 10, 4, 1, HAIR);
    // big beard
    r(8, 14, 2, 7, BEARD); r(22, 14, 2, 7, BEARD);
    r(9, 17, 14, 5, BEARD); r(11, 22, 10, 2, BEARD);
    r(15, 14, 2, 3, SKIN_DARK);
    if (pose.sunglasses) {
      r(9, 11, 6, 4, '#111827'); r(17, 11, 6, 4, '#111827'); r(15, 12, 2, 1, '#111827');
    } else {
      for (const x of [9, 17]) { r(x, 11, 6, 5, GLASSES); r(x + 1, 12, 4, 3, '#ffffff'); }
      r(15, 12, 2, 1, GLASSES);
      for (const x of [11, 19]) pose.blink ? r(x - 1, 13, 4, 1, HAIR) : r(x, 12, 2, 2, '#141414');
    }
    if (pose.talk) { r(13, 18, 6, 3, '#5a1e1e'); r(13, 18, 6, 1, '#ffffff'); }
    else { r(12, 18, 8, 1, '#ffffff'); r(13, 19, 6, 1, '#ffffff'); }
    // Hats
    if (pose.outfit === 'pajamas') {
      px(ctx, ox + 9, oy + 4, 14, 4, '#60a5fa');
      px(ctx, ox + 8, oy + 7, 16, 2, '#e0f2fe');
      px(ctx, ox + 21, oy + 2, 3, 3, '#e0f2fe');
    } else if (pose.outfit === 'winter') {
      px(ctx, ox + 9, oy + 3, 14, 5, '#475569');
      px(ctx, ox + 9, oy + 7, 14, 2, '#64748b');
      px(ctx, ox + 14, oy + 1, 4, 2, '#94a3b8');
    } else if (pose.outfit === 'raincoat') {
      px(ctx, ox + 8, oy + 2, 16, 7, '#eab308');
      px(ctx, ox + 9, oy + 7, 14, 2, '#ca8a04');
    } else if (pose.outfit === 'gym') {
      px(ctx, ox + 10, oy + 8, 12, 2, '#f8fafc');
    }
  }

  function getOutfitColors(outfit) {
    switch (outfit) {
      case 'hoodie': return { top: '#4b5563', accent: '#9ca3af', pants: '#1f2937', shoes: '#111827' };
      case 'suit': return { top: '#1e293b', accent: '#dc2626', pants: '#0f172a', shoes: '#020617' };
      case 'gym': return { top: '#334155', accent: '#f97316', pants: '#0f172a', shoes: '#e2e8f0' };
      case 'pajamas': return { top: '#93c5fd', accent: '#f0f9ff', pants: '#60a5fa', shoes: '#bfdbfe' };
      case 'galabeya': return { top: '#e7dcc6', accent: '#c7b292', pants: '#e7dcc6', shoes: '#7c4a21' };
      case 'jersey': return { top: '#ffffff', accent: '#1d4ed8', pants: '#1d4ed8', shoes: '#f8fafc' };
      case 'winter': return { top: '#334155', accent: '#b91c1c', pants: '#1e293b', shoes: '#451a03' };
      case 'raincoat': return { top: '#eab308', accent: '#166534', pants: '#334155', shoes: '#15803d' };
      case 'beach': return { top: '#2dd4bf', accent: '#fb7185', pants: '#f97316', shoes: '#78350f' };
      default: return { top: '#23262d', accent: '#3f4552', pants: '#334155', shoes: '#111827' }; // black knit sweater
    }
  }

  function drawPerson(ctx, outfit, pose = {}, frameWidth = 48, frameHeight = 54) {
    ctx.clearRect(0, 0, frameWidth, frameHeight);
    ctx.save();
    if (pose.facing === -1) {
      ctx.translate(frameWidth, 0);
      ctx.scale(-1, 1);
    }

    const bob = pose.walk ? (pose.walkFrame === 1 ? -1 : 0) : (pose.jump ? -4 : 0);
    const ox = 8;
    const oy = 8 + bob;
    const c = getOutfitColors(outfit);

    if (pose.sleep) {
      ctx.translate(frameWidth / 2, frameHeight - 10);
      ctx.rotate(-Math.PI / 2);
      ctx.translate(-frameWidth / 2 + 12, -frameHeight / 2 - 4);
      // Pillow
      px(ctx, ox + 7, oy + 4, 18, 12, '#f8fafc');
    }

    // Neck
    px(ctx, ox + 14, oy + 20, 4, 3, SKIN_DARK);

    // Torso
    if (outfit === 'galabeya') {
      px(ctx, ox + 9, oy + 22, 14, 18, c.top);
      px(ctx, ox + 15, oy + 22, 2, 6, c.accent);
    } else {
      px(ctx, ox + 9, oy + 22, 14, 11, c.top);
      if (outfit === 'suit') {
        px(ctx, ox + 14, oy + 22, 4, 5, '#ffffff');
        px(ctx, ox + 15, oy + 23, 2, 6, c.accent);
      } else if (outfit === 'jersey') {
        px(ctx, ox + 13, oy + 24, 6, 6, '#1e40af');
        px(ctx, ox + 14, oy + 25, 4, 4, '#ffffff');
      } else if (outfit === 'winter') {
        px(ctx, ox + 10, oy + 21, 12, 3, '#b91c1c');
        px(ctx, ox + 18, oy + 24, 3, 6, '#b91c1c');
      } else if (outfit === 'beach') {
        px(ctx, ox + 13, oy + 22, 6, 9, SKIN);
      } else if (outfit === 'hoodie') {
        px(ctx, ox + 13, oy + 22, 1, 4, '#e5e7eb');
        px(ctx, ox + 18, oy + 22, 1, 4, '#e5e7eb');
        px(ctx, ox + 11, oy + 28, 10, 4, '#374151');
      }
    }

    // Arms
    if (pose.armsUp) {
      px(ctx, ox + 6, oy + 14, 3, 9, c.top);
      px(ctx, ox + 23, oy + 14, 3, 9, c.top);
      px(ctx, ox + 6, oy + 12, 3, 2, SKIN);
      px(ctx, ox + 23, oy + 12, 3, 2, SKIN);
    } else if (pose.wave) {
      px(ctx, ox + 6, oy + 22, 3, 9, c.top);
      px(ctx, ox + 6, oy + 31, 3, 2, SKIN);
      px(ctx, ox + 23, oy + 13, 3, 10, c.top);
      px(ctx, ox + 23, oy + 11, 3, 2, SKIN);
    } else {
      const aSwing = pose.walk ? (pose.walkFrame === 1 ? -1 : 1) : 0;
      px(ctx, ox + 6, oy + 22 + aSwing, 3, 9, c.top);
      px(ctx, ox + 23, oy + 22 - aSwing, 3, 9, c.top);
      px(ctx, ox + 6, oy + 31 + aSwing, 3, 2, SKIN);
      px(ctx, ox + 23, oy + 31 - aSwing, 3, 2, SKIN);
    }

    // Legs (if not galabeya)
    if (outfit !== 'galabeya') {
      const lStep = pose.walk ? (pose.walkFrame === 1 ? -2 : 2) : 0;
      px(ctx, ox + 10, oy + 33, 5, 8 + Math.max(0, lStep), c.pants);
      px(ctx, ox + 17, oy + 33, 5, 8 + Math.max(0, -lStep), c.pants);
      px(ctx, ox + 9, oy + 41 + Math.max(0, lStep), 6, 3, c.shoes);
      px(ctx, ox + 17, oy + 41 + Math.max(0, -lStep), 6, 3, c.shoes);
    } else {
      px(ctx, ox + 10, oy + 40, 5, 3, c.shoes);
      px(ctx, ox + 17, oy + 40, 5, 3, c.shoes);
    }

    // Props
    if (pose.prop === 'coffee') {
      px(ctx, ox + 24, oy + 26, 4, 4, '#f8fafc');
      px(ctx, ox + 25, oy + 27, 2, 1, '#78350f');
      px(ctx, ox + 25, oy + 23, 1, 2, 'rgba(255,255,255,0.7)');
    } else if (pose.prop === 'phone') {
      px(ctx, ox + 24, oy + 25, 3, 5, '#0f172a');
      px(ctx, ox + 25, oy + 26, 1, 3, '#38bdf8');
    } else if (pose.prop === 'laptop') {
      px(ctx, ox + 10, oy + 27, 14, 7, '#64748b');
      px(ctx, ox + 11, oy + 28, 12, 5, '#38bdf8');
    } else if (pose.prop === 'umbrella') {
      px(ctx, ox + 24, oy + 12, 1, 18, '#78350f');
      px(ctx, ox + 12, oy + 1, 22, 4, '#2563eb');
      px(ctx, ox + 16, oy - 1, 14, 2, '#3b82f6');
    }

    drawHead(ctx, ox, oy, { ...pose, outfit, sunglasses: outfit === 'beach' || pose.sunglasses });

    if (pose.sleep) {
      // Blanket
      px(ctx, ox + 6, oy + 22, 20, 20, '#16a34a');
      px(ctx, ox + 6, oy + 22, 20, 3, '#86efac');
    }

    ctx.restore();
  }

  function drawHouse(ctx, opts = {}) {
    const roof = opts.roofColor || '#b9483b';
    const wall = opts.wallColor || '#ead9b7';
    ctx.clearRect(0, 0, 60, 56);
    // Chimney
    px(ctx, 40, 6, 8, 16, '#7c2d12');
    // Roof
    for (let i = 0; i < 16; i++) {
      px(ctx, 2 + (15 - i) * 1.6, 8 + i, 56 - (15 - i) * 3.2, 1, i % 3 === 0 ? '#8c3127' : roof);
    }
    // Snow on roof
    if (opts.snowy) {
      px(ctx, 4, 20, 52, 3, '#f1f5f9');
    }
    // Wall
    px(ctx, 8, 24, 44, 30, wall);
    px(ctx, 8, 52, 44, 2, '#8b7355');
    // Door
    px(ctx, 16, 36, 10, 18, opts.doorOpen ? '#1e1b18' : '#7c4a21');
    if (!opts.doorOpen) px(ctx, 23, 45, 2, 2, '#eab308');
    // Window
    px(ctx, 33, 34, 12, 12, opts.lightsOn ? '#fde047' : '#334155');
    px(ctx, 38, 34, 2, 12, '#7c4a21');
    px(ctx, 33, 39, 12, 2, '#7c4a21');
    // String lights
    if (opts.houseLights) {
      const colors = ['#ef4444','#facc15','#22c55e','#38bdf8'];
      for (let i = 0; i < 7; i++) {
        px(ctx, 10 + i * 6, 25, 2, 2, colors[i % colors.length]);
      }
    }
    // Plant
    if (opts.housePlant) {
      px(ctx, 4, 46, 5, 8, '#b45309');
      px(ctx, 3, 42, 7, 5, '#16a34a');
    }
  }

  return { drawPerson, drawHouse };
})();
