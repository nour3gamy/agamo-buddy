// panel.js - Controls for the drop-down pixel panel
(() => {
  const tab = document.getElementById('panel-tab');
  const panel = document.getElementById('panel');

  function togglePanel() {
    const open = panel.classList.toggle('open');
    window.AgamoState.panelOpen = open;
    if (window.agamoAPI) window.agamoAPI.send('set-ignore-mouse', !open);
    updateStats();
  }
  tab.onclick = togglePanel;
  if (window.agamoAPI) window.agamoAPI.on('toggle-panel', togglePanel);

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.style.display = 'none');
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).style.display = 'block';
    };
  });

  function updateStats() {
    const lvl = window.getAgamoLevel();
    document.getElementById('lvl-badge').textContent = `LVL ${lvl.num} • ${lvl.title}`;
    document.getElementById('aura-today').textContent = window.AgamoState.auraToday;
    document.getElementById('aura-total').textContent = window.AgamoState.auraTotal;
    document.getElementById('chip-outfit').textContent = window.AgamoState.outfit;
  }
  window.updatePanelStats = updateStats;

  document.getElementById('btn-talk').onclick = () => {
    const list = window.AgamoLines.slang;
    window.AgamoSay(list[Math.floor(Math.random() * list.length)]);
  };
  // السؤال، وبعد ما تلحق تقراه الإجابة، وتفضل 12 ثانية
  let jokeTimer, deck = [];
  window.AgamoJoke = (j) => {
    if (!j) { // من غير تكرار لحد ما النكت كلها تخلص
      if (!deck.length) deck = [...window.AgamoLines.jokes].sort(() => Math.random() - 0.5);
      j = deck.pop();
    }
    clearTimeout(jokeTimer);
    window.AgamoSay(j[0], 8000);
    jokeTimer = setTimeout(() => window.AgamoSay(j[1], 12000), j[0].length * 26 + 3500);
  };
  document.getElementById('btn-joke').onclick = () => window.AgamoJoke();
  document.getElementById('btn-dance').onclick = () => window.AgamoSetMode('dance');
  document.getElementById('btn-pushups').onclick = () => window.AgamoSetMode('pushups');
  document.getElementById('btn-sleep').onclick = () => window.AgamoSetMode('sleep');
  document.getElementById('btn-focus').onclick = () => window.AgamoSetMode('focus');
  document.getElementById('btn-game').onclick = () => window.startCoffeeGame();
  document.getElementById('btn-feed').onclick = () => {
    const ft = document.getElementById('food-tray');
    ft.style.display = ft.style.display === 'flex' ? 'none' : 'flex';
  };

  // Outfits
  const outfits = ['auto','default','hoodie','suit','gym','pajamas','galabeya','jersey','winter','raincoat','beach'];
  const og = document.getElementById('outfit-grid');
  outfits.forEach(o => {
    const b = document.createElement('button');
    b.className = 'px-btn';
    b.textContent = o.toUpperCase();
    b.onclick = () => {
      window.AgamoState.forcedOutfit = o;
      window.AgamoSay('Fit check! ✨');
      updateStats();
    };
    og.appendChild(b);
  });

  document.getElementById('btn-toggle-house').onclick = () => {
    window.AgamoState.showHouse = !window.AgamoState.showHouse;
    window.AgamoDrawHouse();
  };
  document.getElementById('btn-toggle-lights').onclick = () => {
    window.AgamoState.houseLights = !window.AgamoState.houseLights;
    window.AgamoDrawHouse();
  };

  document.querySelectorAll('.scene-btn').forEach(b => {
    b.onclick = () => window.AgamoApplyScene(b.dataset.scene);
  });

  document.getElementById('btn-voice').onclick = (e) => {
    window.AgamoState.voice = !window.AgamoState.voice;
    e.target.textContent = `🔊 Voice: ${window.AgamoState.voice ? 'ON' : 'OFF'}`;
  };
  document.getElementById('btn-login').onclick = (e) => {
    window.AgamoState.startAtLogin = !window.AgamoState.startAtLogin;
    e.target.textContent = `Start at Login: ${window.AgamoState.startAtLogin ? 'ON' : 'OFF'}`;
    if (window.agamoAPI) window.agamoAPI.send('save-settings', { startAtLogin: window.AgamoState.startAtLogin });
  };
  document.getElementById('btn-quit').onclick = () => {
    if (window.agamoAPI) window.agamoAPI.send('quit-app');
  };
})();
