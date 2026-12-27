// climb.js - لما يزهق: يتسلق زي القرود، أو يعمل رجل تلج
(() => {
  const st = window.AgamoState;
  let run = 0;
  const stop = () => { run++; if (st.mode === 'climb') { st.mode = 'idle'; st.climb = null; st.vy = 0; } };
  async function bored(kind) {
    if (['climb', 'sleep', 'focus'].includes(st.mode) || st.dragging) return;
    const id = ++run;
    st.mode = 'climb'; st.cphase = 0;
    // حركة ببطء، وكل شوية يقف ياخد نفسه
    const move = (kind, tx, ty, speed) => new Promise((ok, no) => {
      st.climb = kind;
      let last = performance.now(), t = 0;
      (function step(ts) {
        if (id !== run || st.mode !== 'climb') return no();
        const dt = Math.max(0, Math.min(50, ts - last)); last = ts; t += dt;
        const resting = kind !== 'go' && t % 4500 > 3600;
        const dx = tx - st.x, dy = ty - st.y, d = Math.hypot(dx, dy);
        st.tired = resting && d >= 2;
        if (d < 2) return ok();
        if (!resting) {
          const m = Math.min(d, speed * dt);
          st.x += dx / d * m; st.y += dy / d * m; st.cphase += m * 0.09;
          if (dx) st.facing = dx > 0 ? 1 : -1;
        }
        requestAnimationFrame(step);
      })(last);
    });
    const wait = ms => new Promise((ok, no) => setTimeout(() => (id === run ? ok() : no()), ms));
    // مكان الإيد بالنسبة للشخصية (بمقاس الصورة)
    const reachTo = (x, y, dir) => { st.hand = [32.5 + (x - st.x - 36) * dir * 1.92, 151 - (innerHeight - y) * 1.92].map(Math.round); };
    // حركة على مدة معينة: p من 0 لـ 1
    const frames = (ms, draw) => new Promise((ok, no) => {
      let t0 = performance.now();
      (function step(ts) {
        if (id !== run || st.mode !== 'climb') return no();
        const p = Math.min(1, Math.max(0, ts - t0) / ms);
        draw(p);
        p < 1 ? requestAnimationFrame(step) : ok();
      })(t0);
    });
    try {
      const snowy = st.activeScene === 'snow' && window.AgamoNewBall;
      if (snowy && (kind === 'snow' || (kind !== 'climb' && Math.random() < 0.5))) {
        const dir = st.x < innerWidth / 2 ? 1 : -1;
        const front = r => st.x + 36 + dir * (32 + r);
        // يزق الكورة قدامه وهي بتلف وبتكبر
        const push = async (ball, dist, max) => {
          const from = st.x, start = ball.r;
          let last = st.x;
          st.facing = dir; st.climb = 'push';
          await frames(dist / 0.035, p => {
            st.x = from + dir * dist * p; st.cphase += Math.abs(st.x - last) * 0.14;
            ball.r = start + (max - start) * p; ball.x = front(ball.r); ball.y = innerHeight; ball.v = 0;
            ball.a += (st.x - last) / ball.r; last = st.x;
            reachTo(ball.x - dir * ball.r * 0.85, innerHeight - ball.r * 1.3, dir);
          });
          st.climb = 'build'; await wait(700); // ياخد نفسه
        };
        window.AgamoSay('هعمل رجل تلج ⛄');
        const base = window.AgamoNewBall(front(5), innerHeight, 5);
        await push(base, 220, 20);
        await move('go', st.x - dir * 190, 0, 0.09);
        const head = window.AgamoNewBall(front(4), innerHeight, 4);
        await push(head, base.x > head.x ? (base.x - head.x) - 45 : (head.x - base.x) - 45, 13);
        // يشيل الراس ويحطها فوق
        st.climb = 'lift';
        const x0 = head.x, y0 = head.y;
        await frames(900, p => {
          head.x = x0 + (base.x - x0) * p; head.v = 0;
          head.y = y0 + (base.y - base.r - head.r - y0) * p - Math.sin(p * Math.PI) * 45;
          reachTo(head.x, head.y + head.r * 0.6, dir);
        });
        window.AgamoSay('خلصته! إيه رأيك؟ ⛄');
        await wait(1200);
      } else {
        const left = st.x < innerWidth / 2, wall = left ? 0 : innerWidth - 72, top = innerHeight - 81;
        await move('go', wall, 0, 0.09);
        window.AgamoSay('زهقت.. هطلع الحيطة 🐒');
        await move('wall', wall, top, 0.05);
        window.AgamoSay('أوووف.. إيدي وجعتني 😮‍💨');
        await move('ceil', left ? innerWidth - 72 : 0, top, 0.05);
      }
      stop();
    } catch (e) {}
  }
  window.AgamoBored = bored;
  document.getElementById('agamo-wrap').addEventListener('mousedown', stop);
  // عشوائي في أي وقت، مش لازم تسيب الماوس
  setInterval(() => {
    if (st.mode === 'idle' && !st.pendingAction && !st.panelOpen && Math.random() < 0.35) bored();
  }, 45000);
  const btn = document.createElement('button');
  btn.className = 'px-btn'; btn.textContent = '🐒 زهقان';
  btn.onclick = () => bored('climb');
  const grid = document.querySelector('#tab-actions .btn-grid');
  grid.appendChild(btn);
  const snowBtn = document.createElement('button');
  snowBtn.className = 'px-btn'; snowBtn.textContent = '⛄ ابني';
  snowBtn.onclick = () => bored('snow');
  grid.appendChild(snowBtn);
})();
