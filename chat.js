// chat.js - الشات ومتابعة المهام (ردود محلية من غير إنترنت)
(() => {
  const css = document.createElement('style');
  css.textContent = `
  #chat{position:fixed;right:16px;bottom:16px;width:320px;height:420px;display:none;flex-direction:column;z-index:65;background:#23262d;border:3px solid #000;box-shadow:5px 5px 0 #000;color:#fff;font:13px Tahoma,sans-serif}
  #chat.open{display:flex}
  #chat header{display:flex;justify-content:space-between;background:#f28a2e;color:#000;font-weight:bold;padding:7px 10px}
  #chat header button{background:none;border:0;cursor:pointer;font-weight:bold}
  #chat-log{flex:1;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:6px}
  .msg{max-width:85%;padding:6px 9px;white-space:pre-wrap;background:#fffbeb;color:#111;align-self:flex-start;user-select:text}
  .msg.me{background:#f28a2e;align-self:flex-end}
  #chat-input{border:0;border-top:3px solid #000;padding:10px;font:inherit;user-select:text}`;
  document.head.appendChild(css);

  const box = document.createElement('div');
  box.id = 'chat'; box.dir = 'rtl';
  box.innerHTML = '<header><span>كلّم Agamo</span><button aria-label="اقفل">✕</button></header><div id="chat-log"></div><input id="chat-input" dir="auto" placeholder="اكتب... مثلاً: مهمة أذاكر React">';
  document.body.appendChild(box);
  const log = box.querySelector('#chat-log');
  const input = box.querySelector('input');

  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  let tasks = load('agamo_tasks', []);
  let every = load('agamo_every', 30); // دقايق
  let lastAsk = Date.now(), turn = 0, asked = null;
  const save = () => localStorage.setItem('agamo_tasks', JSON.stringify(tasks));

  function add(text, me) {
    const m = document.createElement('div');
    m.className = 'msg' + (me ? ' me' : ''); m.dir = 'auto'; m.textContent = text;
    log.appendChild(m); log.scrollTop = log.scrollHeight;
  }
  function toggle(open) {
    box.classList.toggle('open', open);
    window.agamoAPI && window.agamoAPI.send('chat-focus', open);
    if (open) setTimeout(() => input.focus(), 150);
  }
  box.querySelector('button').onclick = () => toggle(false);
  document.getElementById('agamo-wrap').addEventListener('contextmenu', e => { e.preventDefault(); toggle(true); });

  const open = () => tasks.filter(t => !t.done);
  const list = () => open().length ? 'اللي لسه عليك:\n' + open().map((t, i) => `${i + 1}. ${t.text}${t.at ? ' (' + clock(t.at) + ')' : ''}`).join('\n') : 'مفيش مهام عليك دلوقتي 🎉';
  function finish(t) {
    t.done = true; asked = null; save();
    return `عاش! خلصت "${t.text}" 🔥 ${open().length ? 'فاضل ' + open().length : 'خلصت كله!'}`;
  }

  // بيقرا الميعاد من الكلام: "الساعه 8:00 م" أو "20:30" أو "بكرة الساعة ٩ ص"
  function parseTime(text, now = new Date()) {
    const d = text.replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
    const m = d.match(/\s*(?:(?:ال)?ساع[ةه]\s*(\d{1,2})(?::(\d{2}))?|(\d{1,2}):(\d{2}))\s*(صباحا?ً?|الصبح|مساءً?ا?ً?|بالليل|العصر|المغرب|الظهر|am|pm|ص|م)?(?=\s|$|[.،])/i);
    if (!m) return null;
    let h = +(m[1] ?? m[3]);
    const min = +(m[2] ?? m[4] ?? 0), suf = (m[5] || '').toLowerCase();
    if (h > 23 || min > 59) return null;
    const am = /^(ص|الصبح|am)/.test(suf), pm = suf && !am;
    if (am && h === 12) h = 0;
    if (pm && h < 12) h += 12;
    if (suf === 'بالليل' && h === 12) h = 0;
    const tomorrow = /بكر[ةه]/.test(d);
    const at = new Date(now); at.setHours(h, min, 0, 0);
    if (tomorrow) at.setDate(at.getDate() + 1);
    // من غير ص/م: أقرب ميعاد جاي
    else while (at <= now) at.setHours(at.getHours() + (!suf && h <= 12 ? 12 : 24));
    const title = d.replace(m[0], ' ').replace(/بكر[ةه]/, '').trim();
    return { at: at.getTime(), title: title || text };
  }
  const clock = at => new Date(at).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' });

  // صوت المنبه (شغال حتى لو صوت الكلام مقفول)
  let audio = null;
  function ring() {
    try {
      audio = audio || new AudioContext();
      audio.resume();
      for (let i = 0; i < 12; i++) {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.25 + Math.floor(i / 4) * 0.5;
        o.type = 'square'; o.frequency.value = 880; g.gain.value = 0.08;
        o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + 0.15);
      }
    } catch (e) {}
  }
  function alarm(txt) {
    ring(); add(txt);
    window.AgamoState.pendingAction = null;
    document.getElementById('bubble-text').style.whiteSpace = 'pre-wrap';
    window.AgamoSay(txt, 30000);
    try { new Notification('Agamo ⏰', { body: txt }); } catch (e) {}
  }
  setInterval(() => {
    const now = Date.now();
    tasks.filter(t => !t.done && t.at && !t.rang).forEach(t => {
      if (now >= t.at) { t.rang = t.warned = true; save(); alarm(`⏰ ميعاد "${t.text}" دلوقتي (${clock(t.at)})`); }
      else if (!t.warned && now >= t.at - 600000) { t.warned = true; save(); alarm(`🔔 فاضل ${Math.ceil((t.at - now) / 60000)} دقايق على "${t.text}"`); }
    });
  }, 5000);

  const norm = s => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim().toLowerCase();

  const whatsapp = text => { // بيبعت على التليجرام لو متظبط، وإلا الواتساب
    const tg = load('agamo_tg', null);
    if (tg && window.agamoAPI) { window.agamoAPI.send('tg-send', { ...tg, text }); return true; }
    const w = load('agamo_wa', null);
    if (w && window.agamoAPI) window.agamoAPI.send('wa-send', { ...w, text });
    return !!w;
  };
  async function setupTelegram(token) {
    const r = window.agamoAPI ? await window.agamoAPI.invoke('tg-setup', token) : { error: 'net' };
    if (r && r.chat) {
      localStorage.setItem('agamo_tg', JSON.stringify({ token, chat: r.chat }));
      add('تمام ✅ بعتلك رسالة تجربة على تليجرام.');
    } else {
      add({ token: 'التوكن مش صح، انسخه تاني من BotFather.', start: 'افتح البوت بتاعك في تليجرام ودوس Start، وبعدين ابعت التوكن تاني.' }[r?.error] || 'مقدرتش أوصل لتليجرام، راجع النت وجرّب تاني.');
    }
  }

  window.AgamoNotify = whatsapp;

  // الرسايل اللي بتبعتها للبوت من موبايلك: نفس أوامر الشات
  let polling = false;
  setInterval(async () => {
    const tg = load('agamo_tg', null);
    if (!tg || !window.agamoAPI || polling) return;
    polling = true;
    try {
      const updates = await window.agamoAPI.invoke('tg-poll', { token: tg.token, offset: load('agamo_tg_offset', 0) });
      for (const u of updates || []) {
        localStorage.setItem('agamo_tg_offset', u.update_id + 1);
        const m = u.message;
        // رسايلك إنت بس، والقديمة (أكتر من 10 دقايق) بتتساب
        if (!m || !m.text || m.chat.id !== tg.chat || Date.now() / 1000 - m.date > 600) continue;
        const text = m.text === '/start' ? 'مهامي' : m.text;
        add('📱 ' + text, true);
        const r = reply(text);
        add(r);
        window.agamoAPI.send('tg-send', { ...tg, text: r });
      }
    } finally {
      polling = false;
    }
  }, 5000);

  function reply(raw) {
    if (/شايف|شايفني|see me/i.test(raw) && window.AgamoSee) return window.AgamoSee();
    const tg = raw.match(/(\d{6,}:[\w-]{30,})/);
    if (tg) { setupTelegram(tg[1]); return 'ثانية واحدة، بوصّل التليجرام...'; }
    raw = raw.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    const wa = raw.match(/^\s*واتساب\s+(\+?\d{8,15})\s+(\d+)/);
    if (wa) {
      localStorage.setItem('agamo_wa', JSON.stringify({ phone: wa[1], key: wa[2] }));
      whatsapp('Agamo اتوصل بالواتساب ✅');
      return 'حفظت رقمك وبعتلك رسالة تجربة. لو موصلتش راجع الرقم والمفتاح.';
    }
    const s = norm(raw);
    let m;
    const addM = raw.match(/^\s*(?:عندي مهم[ةه]|مهم[ةه]|ضيف|فكرني|task|add)(?=[\s:\-])[\s:\-]*(.+)/i);
    if (addM) {
      const time = parseTime(addM[1].trim());
      tasks.push({ text: time ? time.title : addM[1].trim(), at: time?.at, warned: !!time && time.at - Date.now() <= 600000, done: false }); save(); lastAsk = Date.now();
      if (time) {
        const day = new Date(time.at).toDateString() === new Date().toDateString() ? 'النهارده' : 'بكرة';
        const early = time.at - Date.now() > 600000 ? 'قبلها بـ10 دقايق وفي ميعادها' : 'في ميعادها';
        return `سجلتها ✅ "${time.title}" ${day} ${clock(time.at)}، وهنبهك ${early}.`;
      }
      return `سجلتها ✅ وهسألك عليها كل ${every} دقيقة.`;
    }
    if ((m = s.match(/كل (\d+) ?(دقيقه|دقايق|min)/))) {
      every = Math.max(1, +m[1]); localStorage.setItem('agamo_every', every); lastAsk = Date.now();
      return `تمام، هسألك كل ${every} دقيقة.`;
    }
    if (/^(مهامي|المهام|tasks)|عليا ايه/.test(s)) return list();
    if ((m = s.match(/^(امسح|شيل)\s*(\d+)/))) {
      const t = open()[m[2] - 1];
      if (!t) return list();
      tasks.splice(tasks.indexOf(t), 1); save();
      return `مسحت "${t.text}".`;
    }
    if ((m = s.match(/^(خلصت|done)\s*(\d+)?/))) {
      const t = m[2] ? open()[m[2] - 1] : asked || (open().length === 1 ? open()[0] : null);
      return t ? finish(t) : 'خلصت أنهي واحدة؟ اكتب "خلصت" ورقمها.\n' + list();
    }
    if (asked && /^(اه|ايوه|ايوا|yes)/.test(s)) return finish(asked);
    if (asked && /^(لا|لسه|no)/.test(s)) { asked = null; return 'ولا يهمك، ابدأ بأصغر خطوة فيها 💪'; }
    if (/^(ازيك|اهلا|هاي|سلام|صباح|مساء|hi|hello)/.test(s)) return 'أهلاً يا نور! 😄 عندك إيه النهارده؟';
    if (/عامل ايه|اخبارك/.test(s)) return 'تمام طول ما الكود شغال. وإنت؟';
    if (/تعبان|زهقان|مخنوق/.test(s)) return 'خد بريك 5 دقايق واشرب مية، وارجع على أصغر مهمة.';
    if (/نكت|joke/.test(s)) { const j = window.AgamoLines.jokes; return j[Math.floor(Math.random() * j.length)].join('\n'); }
    if (/شكرا|thanks/.test(s)) return 'على إيه يا معلم 🤝';
    return 'أنا لسه بفهم أوامر بسيطة بس:\nمهمة <اسمها>\nمهامي\nخلصت 1\nامسح 1\nكل 20 دقيقة';
  }

  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') return toggle(false);
    if (e.key !== 'Enter' || !input.value.trim()) return;
    const text = input.value.trim(); input.value = '';
    add(text.replace(/\d{6,}:[\w-]{30,}/, '••••••'), true); // التوكن ميظهرش
    const r = reply(text);
    add(r); const joke = window.AgamoLines.jokes.find(j => j.join('\n') === r);
    joke ? window.AgamoJoke(joke) : window.AgamoSay(r.split('\n')[0]);
  });

  setInterval(() => {
    const st = window.AgamoState, todo = open();
    if (!todo.length || st.pendingAction || st.dragging || st.mode === 'focus' || st.mode === 'sleep') return;
    if (Date.now() - lastAsk < every * 60000) return;
    lastAsk = Date.now();
    const t = todo[turn++ % todo.length];
    asked = t;
    const q = `خلصت "${t.text}"؟`;
    const answer = txt => { add(txt); window.AgamoSay(txt); };
    const question = {
      onYes: () => answer(finish(t)),
      onNo: () => { asked = null; answer('ماشي، هسألك تاني بعدين 👀'); }
    };
    add(q); window.AgamoSay(q, 0, question);
    setTimeout(() => {
      if (st.pendingAction === question) { st.pendingAction = null; document.getElementById('bubble').style.display = 'none'; }
    }, 60000);
  }, 15000);

  // تذكير: لو الجهاز متساب 10 دقايق، وقايمة المهام كل ساعة
  let lastNag = 0, nags = 0, lastList = Date.now();
  const tell = txt => {
    add(txt);
    document.getElementById('bubble-text').style.whiteSpace = 'pre-wrap';
    window.AgamoSay(txt, 15000);
  };
  window.agamoAPI && window.agamoAPI.on('idle-time', sec => {
    const st = window.AgamoState;
    if (sec < 600) nags = 0;
    if (sec < 600 || st.mode === 'sleep' || Date.now() - lastNag < 600000) return;
    lastNag = Date.now(); st.pendingAction = null;
    if (++nags === 2 && open().length) whatsapp(`إنت فين؟ مخلصتش اللي عليك ليه؟\n${list()}`);
    tell(open().length ? `سايب اللاب ومش بتعمل حاجة؟ 👀 ركز على مهامك، أولها "${open()[0].text}"` : 'سايب اللاب ومش بتعمل حاجة؟ 👀 ركز، وقولّي مهامك');
  });
  setInterval(() => {
    const st = window.AgamoState;
    if (Date.now() - lastList < 3600000 || !open().length || st.pendingAction || st.mode === 'sleep') return;
    lastList = Date.now();
    tell('⏰ فاكر مهامك؟\n' + list());
  }, 30000);

  add('أهلاً! قولّي مهامك كده: مهمة أذاكر React');
  const btn = document.createElement('button');
  btn.className = 'px-btn'; btn.textContent = '🗨️ شات ومهام';
  btn.onclick = () => { document.getElementById('panel-tab').click(); toggle(true); };
  document.querySelector('#tab-actions .btn-grid').appendChild(btn);
})();
