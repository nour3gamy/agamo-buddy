// phone.js - في وضع Focus بس: الكاميرا بتدور على موبايل، والكشف كله على جهازك
(() => {
  const st = window.AgamoState;
  const LINES = [
    'ماسك الموبايل ليه؟ 😠 سيبه وارجع للمذاكرة.',
    'تاني؟! إحنا قولنا Focus. الموبايل يتقلب على وشه حالاً.',
    'أنا زعلان منك 😤 كده مش هتخلص حاجة. حط الموبايل بعيد عنك.',
    'تالت مرة يا نور! حط الموبايل في أوضة تانية.',
    'هو الموبايل هيمتحن مكانك؟ 😒',
    'الإشعار يستنى، المذاكرة مبتستناش.',
    'إيدك لوحدها راحت للموبايل؟ رجّعها على الكيبورد.',
    'أنا شايفك على فكرة 👀 سيبه.',
    'خمس دقايق بس؟ إحنا عارفين الخمس دقايق دي.',
    'إنت اللي شغلت Focus بنفسك، خليك قد كلامك.',
    'ريلز تاني؟ لأ. اقفل وارجع.',
    'الموبايل على وشه. دلوقتي. مش بعدين.',
    'فاكر مهامك ولا أقراهالك؟ 😠',
    'مش هكلمك بالراحة المرة دي. سيب الموبايل.',
    'كل مرة تمسكه بتاخد وقت على ما تركز تاني.',
    'لو ضروري رد وارجع، غير كده سيبه.',
    'Put the phone down. Now. 😤',
    'Locked in؟ فين دي؟ الموبايل في إيدك!',
    'خلص الجلسة وبعدين امسكه براحتك.',
    'أنا مقموص منك. مش هرضى غير لما تسيبه.',
    'الموبايل ده واخدك مني ومن المذاكرة.',
    'بص في عيني وقولي إن ده كان ضروري.',
    'لو المذاكرة بتتكلم كانت زعلت منك.',
    'هعد لتلاتة والموبايل يختفي: 1.. 2..',
    'أنت بتذاكر الموبايل ولا إيه؟',
    'مستقبلك مش على الإنستجرام يا هندسة.',
    'سيبه وأنا أوعدك بنكتة بعد الجلسة.',
    'كنت ماشي كويس! متبوظهاش دلوقتي.',
    'الشغل اللي عايزه مش هييجي وانت بتقلّب.',
    'إيه المهم أوي كده؟ يستنى.',
    'حطه في الشنطة واقفلها.',
    'يا نور.. أنا مش بهزر المرة دي. 😑'
  ];
  const style = document.createElement('style');
  style.textContent = '.angry{animation:angry .15s linear 14;filter:drop-shadow(0 0 6px red)}@keyframes angry{50%{transform:translateX(6px)}}';
  document.head.appendChild(style);
  let video = null, model = null, busy = false, hits = 0, last = 0, view = null, strikes = 0, deck = [];

  const load = src => new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
  });
  function off() {
    if (video) video.srcObject.getTracks().forEach(t => t.stop()); // الكاميرا بتتقفل
    video = null; view = null; hits = 0; strikes = 0;
  }
  async function on() {
    if (!model) {
      await load('node_modules/@tensorflow/tfjs/dist/tf.min.js');
      await load('node_modules/@tensorflow-models/coco-ssd/dist/coco-ssd.min.js');
      model = await window.cocoSsd.load();
    }
    const v = document.createElement('video');
    v.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
    await v.play();
    video = v;
    window.AgamoSay('شغلت الكاميرا 👀 لو مسكت الموبايل هعرف.');
  }
  function scold() {
    if (strikes >= 3 && !deck.length) deck = LINES.slice(3).sort(() => Math.random() - 0.5);
    const text = strikes < 3 ? LINES[strikes++] : deck.pop();
    st.pendingAction = null;
    window.AgamoSay(text, 9000);
    window.AgamoNotify && window.AgamoNotify(text);
    const el = document.getElementById('agamo-wrap');
    el.classList.add('angry');
    setTimeout(() => el.classList.remove('angry'), 2200);
  }
  let failed = false;
  window.AgamoSee = () => {
    if (!video || !view) return 'لأ، الكاميرا مقفولة. بتشتغل في وضع Focus بس.';
    if (view.me) return view.phone ? 'أه، وشايف التليفون كمان 😠 سيبه!' : 'أه شايفك 👀 ومفيش موبايل، برافو.';
    return view.phone ? 'شايف التليفون، بس إنت مش باين كويس 🤨' : 'لأ، مش شايفك. اظبط الكاميرا.';
  };
  setInterval(async () => {
    if (busy) return;
    if (st.mode !== 'focus') { failed = false; return off(); }
    if (failed) return;
    busy = true;
    try {
      if (!video) await on();
      else {
        const seen = await model.detect(video);
        const found = seen.some(o => o.class === 'cell phone' && o.score > 0.5);
        view = { me: seen.some(o => o.class === 'person' && o.score > 0.5), phone: found };
        hits = found ? hits + 1 : 0; // مرتين ورا بعض علشان مايظلمكش
        if (hits >= 2 && st.mode === 'focus' && Date.now() - last > 60000) { last = Date.now(); scold(); }
      }
    } catch (e) {
      failed = true; off();
      console.error(e);
      window.AgamoSay('مش قادر أشغل الكاميرا أو أحمل الكشف. راجع إذن الكاميرا والنت.', 8000);
    }
    busy = false;
  }, 1500);
})();
