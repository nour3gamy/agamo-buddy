// lines.js - Edit Agamo's dialogue freely here! (Egyptian Arabic + English)
window.AgamoLines = {
  slang: [
    "Gng we cooked fr",
    "Aura +1000 يا معلم",
    "We're so back!",
    "Ts so tuff",
    "Unc behavior detected",
    "قشطة عليك، كمّل كود",
    "ماشي الحال يا هندسة",
    "Focus mode unlocked",
    "Locked in ولا لسه؟",
    "يا عم إحنا جامدين أوي",
    "Drink water, king!",
    "Ctrl+S before it's too late!",
    "Coffee break soon?",
    "إسكندرية منورة النهارده",
    "بلاش نوم في الكود ها",
    "Caught in 4K 👀",
    "Zero bugs today? Doubt it.",
    "Respect the grind 💪"
  ],
  jokes: [
    ["Why do programmers prefer dark mode?", "Because light attracts bugs! Ba dum tss."],
    ["Why did the JS developer wear glasses?", "Because they couldn't C#."],
    ["مرة مبرمج دخل مطعم...", "طلب Byte وشوربة!" ],
    ["How many programmers does it take to change a light bulb?", "None. It's a hardware problem."],
    ["ليه الكود زعلان النهارده؟", "عشان عنده Undefined feelings."],
    ["What's a skeleton's least favorite room?", "The living room!"]
  ],
  questions: [
    { q: "Wanna dance real quick?", yes: "Let's gooo! 🕺", no: "Aight, staying locked in.", action: "dance" },
    { q: "Time for 5 push-ups?", yes: "Gym fit ON! 1... 2... 3...", no: "Next hour then.", action: "pushups" },
    { q: "Coffee game (30s)?", yes: "Catch 'em all! ☕", no: "Maybe later bro.", action: "game" },
    { q: "Quick nap?", yes: "Zzz... don't wake me.", no: "Stay awake king!", action: "sleep" },
    { q: "تلبسني تيشيرت الكورة؟", yes: "Fit check! رقم 10 في الملعب.", no: "تمام، خلينا كده.", action: "jersey" }
  ],
  foodReactions: {
    "🍕": "Pizza time! Aura +50",
    "🌯": "أحلى شاورما في إسكندرية!",
    "🥣": "كشري؟ يا سلام على الدلع!",
    "🍩": "Donut fuel!",
    "☕": "Caffeine loaded. Let's code!",
    "🍉": "بطيخ ساقع، قشطة!",
    "🧆": "فلافل سخنة! Best breakfast."
  }
};

// نكت زيادة
window.AgamoLines.jokes.push(
  ["مبرمج مراته قالتله: هات عيش، ولو لقيت بيض هات 10", "رجع بـ 10 أرغفة. ما هو لقى بيض 😅"],
  ["ليه المبرمج بيتلخبط بين الهالوين والكريسماس؟", "عشان Oct 31 = Dec 25"],
  ["واحد سأل مبرمج: الكود شغال؟", "قاله: على جهازي آه. قاله: خلاص هنشحن للعميل جهازك"],
  ["ليه الـ Frontend developer قاعد لوحده؟", "عشان مش عارف يعمل center لحياته"],
  ["مرة div حاول يتسنتر", "لسه بيحاول لحد النهارده"],
  ["بتصلح bug واحد...", "يطلعلك 3 قرايبه جايين يعزوا"],
  ["ليه React راح للدكتور؟", "عشان عنده too many re-renders"],
  ["مبرمج دخل ينام وحط جنبه كوبايتين، واحدة مليانة وواحدة فاضية", "المليانة لو عطش، والفاضية لو معطشش"],
  ["إيه أكتر كدبة المبرمج بيقولها؟", "دي تعديلة صغيرة، خمس دقايق"],
  ["ليه المذاكرة زي الـ npm install؟", "بتاخد وقت طويل وفي الآخر فيها warnings"],
  ["قال لأمه: أنا شغال على الـ cloud", "قالتله: انزل يابني لحسن تقع"],
  ["واحد بخيل اشترى لابتوب", "مبيضغطش على Space عشان ميخسرش مساحة"],
  ["مرة طماطماية اتأخرت على أصحابها", "قالولها: ما تخلصي يا صلصة"],
  ["ليه النملة مبتدخلش الجامعة؟", "عشان مفيش نملة بتجيب مجموع فيل"],
  ["واحد راح للدكتور قاله: أنا بنسى كتير", "الدكتور قاله: من إمتى؟ قاله: هو إيه اللي من إمتى؟"],
  ["ليه السمكة مش بتذاكر؟", "عشان الكتب بتتبل"],
  ["How do you comfort a JavaScript bug?", "You console it."],
  ["Why did the function break up with the loop?", "It felt like they were going in circles."],
  ["There are 10 types of people:", "those who understand binary and those who don't."],
  ["Why was the computer cold?", "It left its Windows open. 🥶"],
  ["I told my code a joke.", "It didn't get it. No reference."],
  ["Why don't keyboards sleep?", "They have two shifts."],
  ["A SQL query walks into a bar, sees two tables...", "and asks: can I JOIN you?"],
  ["Why did the git commit go to therapy?", "Too many unresolved conflicts."]
);
