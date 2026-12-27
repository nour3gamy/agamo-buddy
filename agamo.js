// agamo.js - State machine, Aura, Weather (Alexandria), Speech Bubbles, Mini-game
(() => {
  const wrap = document.getElementById('agamo-wrap');
  const canvas = document.getElementById('agamo-canvas');
  const ctx = canvas.getContext('2d');
  const houseWrap = document.getElementById('house-wrap');
  const houseCanvas = document.getElementById('house-canvas');
  const hctx = houseCanvas.getContext('2d');
  const portraitCanvas = document.getElementById('portrait-canvas');
  const pctx = portraitCanvas.getContext('2d');
  const bubble = document.getElementById('bubble');
  const bubbleText = document.getElementById('bubble-text');
  const bubbleActions = document.getElementById('bubble-actions');
  const foodTray = document.getElementById('food-tray');
  const toast = document.getElementById('toast');

  const LEVELS = ['NPC','Side quest','Rookie','Locked in','Main character','Aura farmer','Him','Lowkey legend','Final boss','Agamo certified'];
  const state = {
    x: 260, y: 0, vx: 0, vy: 0,
    facing: 1, targetX: 400,
    mode: 'idle', // idle, walk, sleep, dance, pushups, game, focus
    outfit: 'default',
    forcedOutfit: 'auto',
    scene: 'auto',
    activeScene: 'none',
    blink: false,
    talk: false,
    dragging: false,
    dragOffX: 0, dragOffY: 0,
    walkFrame: 0,
    walkTimer: 0,
    stateTimer: 0,
    auraToday: Number(localStorage.getItem('agamo_aura_today') || 0),
    auraTotal: Number(localStorage.getItem('agamo_aura_total') || 0),
    voice: true,
    chatty: 'normal',
    showHouse: true,
    houseLights: true,
    startAtLogin: false,
    weatherTemp: null,
    weatherRain: false,
    pendingAction: null,
    lastDrawKey: '',
    coffeeDrops: [],
    gameTimer: 0,
    gameScore: 0,
    focusLeft: 0,
    panelOpen: false
  };

  window.AgamoState = state;

  // Shuffled no-repeat deck helper
  function drawFromDeck(key, items) {
    let deck = JSON.parse(localStorage.getItem('deck_' + key) || '[]');
    if (!deck.length) {
      deck = items.map((_, i) => i).sort(() => Math.random() - 0.5);
    }
    const idx = deck.pop();
    localStorage.setItem('deck_' + key, JSON.stringify(deck));
    return items[idx];
  }

  // Soft 8-bit speech blip
  let audioCtx = null;
  function blip() {
    if (!state.voice) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'square';
      o.frequency.value = 380 + Math.random() * 140;
      g.gain.value = 0.025;
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + 0.035);
    } catch (e) {}
  }

  let typeTimer = null;
  function say(text, duration = 4200, withYesNo = null) {
    clearTimeout(typeTimer);
    window.AgamoBubbleAnchor = null; // الكلام العادي بتاع Agamo
    bubble.style.display = 'block';
    bubbleText.textContent = '';
    bubbleActions.style.display = withYesNo ? 'flex' : 'none';
    state.pendingAction = withYesNo;
    state.talk = true;
    let i = 0;
    function step() {
      if (i < text.length) {
        bubbleText.textContent += text[i++];
        if (i % 2 === 0) blip();
        typeTimer = setTimeout(step, 26);
      } else {
        state.talk = false;
        if (!withYesNo) {
          typeTimer = setTimeout(() => { bubble.style.display = 'none'; }, duration);
        }
      }
    }
    step();
    positionBubble();
  }
  window.AgamoSay = say;

  function showToast(msg) {
    toast.textContent = msg;
    toast.style.display = 'block';
    setTimeout(() => { toast.style.display = 'none'; }, 3500);
  }

  function addAura(pts) {
    const oldLvl = getLevel();
    state.auraToday += pts;
    state.auraTotal += pts;
    localStorage.setItem('agamo_aura_today', state.auraToday);
    localStorage.setItem('agamo_aura_total', state.auraTotal);
    const newLvl = getLevel();
    if (newLvl > oldLvl) {
      showToast(`LEVEL UP! ${LEVELS[Math.min(newLvl - 1, LEVELS.length - 1)]}`);
      setMode('dance');
    }
    if (window.updatePanelStats) window.updatePanelStats();
  }

  function getLevel() {
    let n = 1;
    while (200 * (n + 1) * n <= state.auraTotal && n < LEVELS.length) n++;
    return n;
  }
  window.getAgamoLevel = () => ({ num: getLevel(), title: LEVELS[getLevel() - 1] });

  function positionBubble() {
    const guest = window.AgamoBubbleAnchor?.isConnected ? window.AgamoBubbleAnchor : null;
    const rect = (guest || wrap).getBoundingClientRect();
    // في نص الشخصية بالظبط، ومن غير ما تطلع برا الشاشة (4px من الحرف)
    const w = bubble.offsetWidth;
    bubble.style.left = Math.max(4, Math.min(window.innerWidth - w - 8, rect.left + rect.width / 2 - w / 2)) + 'px';
    bubble.style.bottom = Math.min(window.innerHeight - 90, guest ? window.innerHeight - rect.top + 8 : Math.max(0, state.y) + 88) + 'px';
  }

  function resolveOutfit() {
    if (state.forcedOutfit !== 'auto') return state.forcedOutfit;
    if (state.mode === 'pushups') return 'gym';
    const h = new Date().getHours();
    if (h >= 23 || h < 6) return 'pajamas';
    if (state.activeScene === 'rain' || state.activeScene === 'storm') return 'raincoat';
    if (state.activeScene === 'beach') return 'beach';
    return 'default';
  }

  function setMode(m) {
    state.mode = m;
    state.stateTimer = m === 'focus' ? 25 * 60 * 1000 : m === 'dance' ? 3500 : m === 'pushups' ? 4000 : 0;
    if (m === 'dance') say('Aura +1000 🕺');
    if (m === 'pushups') say('1... 2... 3... 4... 5! 💪');
    if (m === 'sleep') say('Zzz...');
    if (m === 'focus') {
      state.focusLeft = 25 * 60;
      say('Focus mode: 25 minutes. Locked in!');
    }
  }
  window.AgamoSetMode = setMode;

  function applyScene(sceneName) {
    state.scene = sceneName;
    const bg = document.getElementById('scene-bg');
    bg.innerHTML = '';
    const month = new Date().getMonth(); // 0=Jan
    let resolved = sceneName;
    if (sceneName === 'auto') {
      if (state.weatherStorm) resolved = 'storm';
      else if (state.weatherRain) resolved = 'rain';
      else if (month === 11 || month === 0 || month === 1) resolved = 'snow';
      else if ((month === 6 || month === 7) && state.weatherTemp >= 36) resolved = 'beach';
      else resolved = 'none';
    }
    state.activeScene = resolved;
    if (resolved === 'snow') {
      // التلج بيترسم في window-fx.js
    } else if (resolved === 'rain' || resolved === 'storm') {
      bg.innerHTML = '<div class="rain-layer"></div>';
    }
    drawHouse();
  }
  window.AgamoApplyScene = applyScene;

  function drawHouse() {
    houseWrap.style.display = state.showHouse ? 'block' : 'none';
    if (!state.showHouse) return;
    window.AgamoArt.drawHouse(hctx, {
      lightsOn: new Date().getHours() >= 18 || new Date().getHours() < 6,
      houseLights: state.houseLights,
      housePlant: true,
      snowy: state.activeScene === 'snow'
    });
  }
  window.AgamoDrawHouse = drawHouse;

  // Fetch Alexandria weather (Open-Meteo, no key)
  async function fetchWeather() {
    try {
      const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=31.2001&longitude=29.9187&current=temperature_2m,precipitation,weather_code');
      const d = await r.json();
      if (d && d.current) {
        state.weatherTemp = d.current.temperature_2m;
        state.weatherRain = d.current.precipitation > 0;
        state.weatherStorm = d.current.weather_code >= 95;
        const wi = document.getElementById('weather-info');
        if (wi) wi.textContent = `Alexandria: ${state.weatherTemp}°C ${state.weatherRain ? '🌧️ Raining' : '☀️ Clear'}`;
        if (state.scene === 'auto') applyScene('auto');
      }
    } catch (e) {}
  }
  fetchWeather();
  setInterval(fetchWeather, 30 * 60 * 1000);

  // Interactions
  wrap.addEventListener('mousedown', (e) => {
    state.dragging = true;
    state.dragOffX = e.clientX - state.x;
    state.dragOffY = (window.innerHeight - e.clientY) - state.y;
    say('Put me down!');
  });
  window.addEventListener('mousemove', (e) => {
    if (!state.dragging) return;
    state.x = Math.max(0, Math.min(window.innerWidth - 72, e.clientX - state.dragOffX));
    state.y = Math.max(0, (window.innerHeight - e.clientY) - state.dragOffY);
  });
  window.addEventListener('mouseup', () => {
    state.dragging = false;
  });

  wrap.addEventListener('dblclick', () => {
    addAura(10);
    if (state.mode === 'sleep') {
      state.mode = 'idle';
      say('يا عم كنت نايم! 😤');
      return;
    }
    const q = drawFromDeck('questions', window.AgamoLines.questions);
    say(q.q, 8000, q);
  });

  document.getElementById('btn-yes').onclick = () => {
    if (state.pendingAction) {
      const a = state.pendingAction;
      if (a.onYes) { state.pendingAction = null; a.onYes(); return; }
      say(a.yes);
      addAura(20);
      if (a.action === 'dance') setMode('dance');
      if (a.action === 'pushups') setMode('pushups');
      if (a.action === 'sleep') setMode('sleep');
      if (a.action === 'game') startCoffeeGame();
      if (a.action === 'jersey') { state.forcedOutfit = 'jersey'; say('Fit check! رقم 10 🔥'); }
      state.pendingAction = null;
      bubbleActions.style.display = 'none';
    }
  };
  document.getElementById('btn-no').onclick = () => {
    if (state.pendingAction) {
      const a = state.pendingAction;
      if (a.onNo) { state.pendingAction = null; a.onNo(); return; }
      say(a.no);
      state.pendingAction = null;
      bubbleActions.style.display = 'none';
    }
  };

  houseWrap.onclick = () => {
    say('Coming out! إزيك؟');
    state.mode = 'walk';
    state.targetX = 160;
  };

  // Feeding
  document.querySelectorAll('.food-item').forEach(el => {
    el.onclick = () => {
      const emoji = el.dataset.food;
      say(window.AgamoLines.foodReactions[emoji] || 'Yum!');
      addAura(15);
      foodTray.style.display = 'none';
    };
  });

  // Coffee mini-game
  function startCoffeeGame() {
    state.mode = 'game';
    state.gameTimer = 30;
    state.gameScore = 0;
    say('Catch the coffee! 30s! Move your mouse!');
  }
  window.startCoffeeGame = startCoffeeGame;

  // Click-through handling with Electron main process
  let hoverLock = false;
  function updateIgnoreMouse(x, y) {
    if (state.panelOpen || state.dragging) {
      if (hoverLock !== false) { hoverLock = false; window.agamoAPI && window.agamoAPI.send('set-ignore-mouse', false); }
      return;
    }
    const el = document.elementFromPoint(x, y);
    const interactive = el && el.closest('#agamo-wrap, #house-wrap, #bubble, #panel-tab, #panel, #food-tray, #chat, .visitor');
    const ignore = !interactive && !(window.AgamoSnowHit && window.AgamoSnowHit(x, y));
    if (ignore !== hoverLock) {
      hoverLock = ignore;
      window.agamoAPI && window.agamoAPI.send('set-ignore-mouse', ignore);
    }
  }

  window.addEventListener('mousemove', (e) => updateIgnoreMouse(e.clientX, e.clientY));
  window.addEventListener('contextmenu', (e) => e.preventDefault());

  if (window.agamoAPI) {
    window.agamoAPI.on('cursor-pos', ({ x, y }) => {
      updateIgnoreMouse(x, y);
      if (state.mode === 'game') {
        state.targetX = Math.max(0, Math.min(window.innerWidth - 72, x - 36));
      }
    });
    window.agamoAPI.on('settings-loaded', (s) => {
      Object.assign(state, s);
      if (s.outfit) state.forcedOutfit = s.outfit;
      applyScene(s.scene || 'auto');
      drawHouse();
    });
    window.agamoAPI.on('active-app', (appName) => {
      if (/code|cursor|visual/i.test(appName)) {
        if (Math.random() < 0.2) say('Locked in in VS Code! 💻');
      } else if (/spotify/i.test(appName)) {
        if (Math.random() < 0.2) say('What we vibing to? 🎵');
      }
    });
  }

  // Random chat timer
  setInterval(() => {
    if (state.mode === 'sleep' || state.mode === 'focus' || state.pendingAction) return;
    if (Math.random() < 0.45) {
      say(drawFromDeck('slang', window.AgamoLines.slang));
    }
  }, 55000);

  // Blinking
  setInterval(() => {
    state.blink = true;
    setTimeout(() => { state.blink = false; }, 160);
  }, 3800);

  // Main animation loop (time-based)
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(50, ts - lastTs);
    lastTs = ts;
    const f = dt / 16.67;

    // Gravity
    if (!state.dragging && state.mode !== 'climb' && state.y > 0) {
      state.vy -= 0.7 * f;
      state.y = Math.max(0, state.y + state.vy * f);
      if (state.y === 0) state.vy = 0;
    }

    // Autonomous walk
    if (state.mode === 'idle' && Math.random() < 0.004 * f) {
      state.mode = 'walk';
      state.targetX = 140 + Math.random() * Math.max(100, window.innerWidth - 260);
    }

    if (state.mode === 'walk' || state.mode === 'game') {
      const dx = state.targetX - state.x;
      const spd = state.mode === 'game' ? 6.5 : 1.8;
      if (Math.abs(dx) > 4) {
        state.facing = dx > 0 ? 1 : -1;
        state.x += Math.sign(dx) * Math.min(Math.abs(dx), spd * f);
        state.walkTimer += dt;
        if (state.walkTimer > 190) {
          state.walkTimer = 0;
          state.walkFrame = state.walkFrame === 0 ? 1 : 0;
        }
      } else if (state.mode === 'walk') {
        state.mode = 'idle';
      }
    }

    if (state.stateTimer > 0) {
      state.stateTimer -= dt;
      if (state.stateTimer <= 0) state.mode = 'idle';
    }

    wrap.style.left = state.x + 'px';
    wrap.style.bottom = state.y + 'px';
    positionBubble();

    state.outfit = resolveOutfit();
    const pose = {
      facing: state.facing,
      walk: state.mode === 'walk' || state.mode === 'game',
      walkFrame: state.walkFrame,
      phase: (state.mode === 'walk' || state.mode === 'game') ? Math.round(state.x * 0.32) / 4 : state.mode === 'dance' ? Math.round(ts / 25) / 4 : 0,
      blink: state.blink,
      talk: state.talk,
      sleep: state.mode === 'sleep',
      armsUp: state.mode === 'dance',
      jump: state.mode === 'dance' && Math.floor(ts / 250) % 2 === 0,
      prop: state.mode === 'focus' ? 'laptop' : (state.activeScene === 'rain' || state.activeScene === 'storm' ? 'umbrella' : null)
    };

    if (state.mode === 'climb') Object.assign(pose, { climb: state.climb, walk: state.climb === 'go', phase: Math.round(state.cphase * 20) / 20, hand: state.hand, sweat: state.tired || state.climb === 'build' ? Math.floor(ts / 60) % 16 : null, prop: null });
    const drawKey = JSON.stringify([state.outfit, state.mode, pose]);
    if (drawKey !== state.lastDrawKey) {
      state.lastDrawKey = drawKey;
      window.AgamoArt.drawPerson(ctx, state.outfit, pose, 48, 54);
      window.AgamoArt.drawPerson(pctx, state.outfit, { blink: state.blink }, 48, 48);
    }

    requestAnimationFrame(loop);
  }
  drawHouse();
  say('أهلاً يا نور! Agamo ready. 🚀', 4000);
  requestAnimationFrame(loop);
})();
