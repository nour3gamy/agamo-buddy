// art.js - رسم البيت (الشخصية بقت في sprites.js)
window.AgamoArt = (() => {
  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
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

  return { drawPerson: () => {}, drawHouse };
})();
