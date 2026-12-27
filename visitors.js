// visitors.js - الزوار: قطة، كلب، روبوت، دليفري
(() => {
  const C = { k:'#141414', o:'#f28a2e', w:'#ffffff', b:'#8b5a2b', t:'#d9a066', g:'#9ca3af', c:'#38bdf8', r:'#dc2626', s:'#d69e76' };
  const V = {
    cat: { icon:'🐱', line:'مياااو! القطة جت تسلم عليك', art:[
      '.........o...o','.........ooooo','o........okoko','o........oowoo','.o..oooooooo..','..ooooooooooo.','...oooooooooo.','...o.o....o.o.'] },
    dog: { icon:'🐶', line:'هو هو! صاحبك الوفي وصل', art:[
      '.........bbb..','........bbttt.','........bbtktk','t.......bttttk','.t..ttttttttr.','..ttttttttttt.','...tttttttttt.','...t.t....t.t.'] },
    robot: { icon:'🤖', line:'بيب بوب. عملت commit النهارده؟', art:[
      '.....r.....','.....g.....','..ggggggg..','..gkkkkkg..','..gkckckg..','..ggggggg..','.g.ccccc.g.','.g.ccccc.g.','...g...g...','..kk...kk..'] },
    delivery: { icon:'🛵', line:'الدليفري وصل يا هندسة! اختار أكلك', art:[
      '.......rrr....','.......sks....','.ooooo.sss....','.owwwo.rrr....','.ooooo.rrrr.g.','..rrrrrrrrrrg.','.rkkrrrrrrkkr.','..kk......kk..'] }
  };
  let busy = false;
  function visit(name) {
    if (busy) return;
    busy = true;
    const v = V[name], el = document.createElement('canvas');
    el.className = 'visitor';
    el.width = v.art[0].length; el.height = v.art.length;
    const ctx = el.getContext('2d');
    v.art.forEach((row, y) => [...row].forEach((ch, x) => { if (C[ch]) { ctx.fillStyle = C[ch]; ctx.fillRect(x, y, 1, 1); } }));
    el.style.cssText = `position:fixed;bottom:0;z-index:22;cursor:pointer;image-rendering:pixelated;width:${el.width * 4}px;height:${el.height * 4}px`;
    document.body.appendChild(el);

    const st = window.AgamoState;
    let x = window.innerWidth, phase = 'in', wait = 0, last = performance.now();
    const stop = Math.min(window.innerWidth - 80, Math.max(160, st.x + 90));
    const speed = name === 'delivery' ? 0.25 : 0.09;
    const speak = () => { window.AgamoSay(v.line); window.AgamoBubbleAnchor = el; };
    el.onclick = speak;
    function step(ts) {
      const dt = Math.min(50, ts - last); last = ts;
      let flip = true, hop = 0;
      if (phase === 'in') {
        x -= speed * dt;
        if (x <= stop) {
          phase = 'stay'; speak();
          if (name === 'delivery') document.getElementById('food-tray').style.display = 'flex';
        }
      } else if (phase === 'stay') {
        wait += dt;
        if (wait > 6000) phase = 'out';
      } else { x += speed * dt; flip = false; }
      if (phase !== 'stay') hop = Math.floor(ts / 160) % 2 * 3;
      el.style.left = x + 'px';
      el.style.transform = `translateY(${-hop}px) scaleX(${flip ? -1 : 1})`;
      if (phase === 'out' && x > window.innerWidth) { el.remove(); busy = false; return; }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  const grid = document.querySelector('#tab-actions .btn-grid');
  Object.keys(V).forEach(n => {
    const b = document.createElement('button');
    b.className = 'px-btn'; b.textContent = `${V[n].icon} زيارة`;
    b.onclick = () => visit(n);
    grid.appendChild(b);
  });
  setInterval(() => {
    const st = window.AgamoState;
    if (st.mode === 'focus' || st.mode === 'sleep' || st.pendingAction) return;
    if (Math.random() < 0.3) { const k = Object.keys(V); visit(k[Math.floor(Math.random() * k.length)]); }
  }, 90000);
})();
