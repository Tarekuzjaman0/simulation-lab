/* সিমুলেশন ল্যাব — Unified PhET-inspired Interactive Enhancement Engine */
(function () {
  'use strict';

  var BN_D = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  function toBn(v, dec) {
    if (v === null || v === undefined || Number.isNaN(Number(v))) return String(v || '');
    var s = typeof dec === 'number' ? Number(v).toFixed(dec) : String(v);
    return s.replace(/[0-9]/g, function (d) { return BN_D[d]; });
  }
  function fromBn(str) {
    if (typeof str !== 'string') return NaN;
    var en = str.replace(/[০-৯]/g, function (ch) { return String(BN_D.indexOf(ch)); });
    var m = en.match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
  }

  var LS_DONE = 'simlab_done_v1';
  var LS_RECENT = 'simlab_recent_v1';
  var LS_FS = 'simlab_fs_v1';

  function getDoneMap() {
    try { return JSON.parse(localStorage.getItem(LS_DONE) || '{}'); } catch (_) { return {}; }
  }
  function setDone(file, val) {
    var m = getDoneMap();
    if (val) m[file] = Date.now(); else delete m[file];
    try { localStorage.setItem(LS_DONE, JSON.stringify(m)); } catch (_) {}
    try { window.parent.postMessage({ type: 'simlab:progress', file: file, done: !!val }, '*'); } catch (_) {}
  }
  function markRecent(file) {
    try {
      var list = JSON.parse(localStorage.getItem(LS_RECENT) || '[]');
      list = list.filter(function (f) { return f !== file; });
      list.unshift(file);
      localStorage.setItem(LS_RECENT, JSON.stringify(list.slice(0, 8)));
    } catch (_) {}
  }

  function applyFontScale(scale) {
    scale = Math.max(0.88, Math.min(1.22, Math.round(scale * 100) / 100));
    document.documentElement.style.setProperty('--lab-fs', String(scale));
    try { localStorage.setItem(LS_FS, String(scale)); } catch (_) {}
    return scale;
  }

  var pathParts = (window.location.pathname || '').split('/');
  var fileName = decodeURIComponent(pathParts[pathParts.length - 1] || '');

  var data = window.SIM_LAB_DATA || [];
  var extras = (window.SIM_LAB_EXTRAS || {})[fileName] || {};
  var flat = [];
  var curSubject = null, curTopic = null, flatIdx = -1;
  data.forEach(function (subj) {
    subj.topics.forEach(function (t) {
      var item = { subject: subj, topic: t };
      if (t.file === fileName) { curSubject = subj; curTopic = t; flatIdx = flat.length; }
      flat.push(item);
    });
  });

  if (fileName) markRecent(fileName);

  function buildEl(tag, cls, html) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (html !== undefined) el.innerHTML = html;
    return el;
  }

  // Paint slider gradient track cleanly
  function paintSlider(el) {
    var min = parseFloat(el.min || 0), max = parseFloat(el.max || 100), val = parseFloat(el.value || 0);
    var p = max > min ? ((val - min) / (max - min)) * 100 : 0;
    p = Math.max(0, Math.min(100, p));
    el.style.setProperty('--track', 'linear-gradient(to right, #0F766E ' + p + '%, #DCE5E2 ' + p + '%)');
  }

  // Domain-specific rich Bengali live explanation messages
  function getDomainInsight(file, a, b, val, cfg) {
    var slug = file.replace('.html', '');
    if (slug.indexOf('ph-scale') > -1) {
      if (val < 3) return 'তীব্র অম্লীয় দ্রবণ — লেবুর রস বা ভিনেগারের কাছাকাছি। H⁺ আয়নের ঘনমাত্রা অনেক বেশি।';
      if (val < 6) return 'হালকা অম্লীয় দ্রবণ — যেমন লেবুর শরবত বা টমেটোর রস। পানি বাড়ালে pH ৭-এর দিকে উঠবে।';
      if (val < 6.8) return 'খুবই মৃদু অম্লীয় — প্রায় নিরপেক্ষ পানির কাছাকাছি।';
      return 'নিরপেক্ষ অবস্থার কাছাকাছি (pH ≈ ৭)।';
    }
    if (slug.indexOf('soil-ph') > -1) {
      if (val < 5.5) return 'মাটি বেশি অম্লীয় — অনেক ফসলের শিকড় পুষ্টি নিতে কষ্ট পায়; পরিমাণমতো চুন দিলে pH বাড়ে।';
      if (val <= 7.2) return 'আদর্শ উর্বর মাটির pH (৫.৫–৭.২) — ধান, গম ও বেশিরভাগ সবজি এখানে ভালো জন্মে!';
      return 'মাটি ক্ষারীয় হয়ে যাচ্ছে — অতিরিক্ত চুন দিলে আয়রন ও ফসফরাস পাওয়া কমে যেতে পারে।';
    }
    if (slug.indexOf('photosynthesis') > -1) {
      if (a < 5 || b < 5) return 'আলো বা CO₂ প্রায় শূন্য — তাই সালোকসংশ্লেষণ প্রায় বন্ধ হয়ে গেছে!';
      var effA = a / (a + 30), effB = b / (b + 20);
      if (effA < effB - 0.12) return 'এখানে আলোর তীব্রতা (I) হলো সীমাবদ্ধকারী উপাদান — CO₂ বাড়ালেও খুব লাভ হবে না, আগে আলো বাড়াও!';
      if (effB < effA - 0.12) return 'এখানে CO₂-এর পরিমাণ (C) হলো সীমাবদ্ধকারী উপাদান — আলো যথেষ্ট আছে, CO₂ বাড়ালে হার দ্রুত বাড়বে!';
      return 'আলো ও CO₂ দুটোই ভারসাম্যে আছে — গাছ ভালোভাবে খাদ্য (গ্লুকোজ) ও অক্সিজেন তৈরি করছে!';
    }
    if (slug.indexOf('enzyme-activity') > -1) {
      if (a < 20) return 'তাপমাত্রা কম — অণুগুলোর গতি ধীর, তাই এনজাইম-সাবস্ট্রেট সংঘর্ষ কম হচ্ছে।';
      if (a > 50) return 'সতর্কতা! তাপমাত্রা বেশি হওয়ায় এনজাইমের গঠন ভেঙে যাচ্ছে (ডিনাচুরেশন), তাই কার্যকারিতা দ্রুত পড়ে যাবে!';
      if (b < 5 || b > 9) return 'pH উপযুক্ত সীমার বাইরে — এনজাইমের সক্রিয় স্থান (Active Site) ঠিকমতো কাজ করছে না।';
      if (a >= 33 && a <= 41 && b >= 6 && b <= 8) return 'সর্বোত্তম অবস্থা (Optimum)! মানবদেহের তাপমাত্রার কাছাকাছি এনজাইম সবচেয়ে দ্রুত কাজ করে।';
      return 'এনজাইম সক্রিয়ভাবে কাজ করছে। তাপমাত্রা ~৩৭°C ও pH ~৭-এ নিলে হার সর্বোচ্চ হবে।';
    }
    if (slug.indexOf('binary-value') > -1) {
      var hi = Math.round(a), lo = Math.round(b), dec = hi * 16 + lo;
      var binStr = dec.toString(2).padStart(8, '0');
      var hexStr = dec.toString(16).toUpperCase().padStart(2, '0');
      return 'বাইনারি: ' + binStr.slice(0, 4) + ' ' + binStr.slice(4) + '  |  হেক্সাডেসিমাল: ' + hexStr + '₁₆  |  দশমিক: ' + toBn(dec, 0) + '₁₀।';
    }
    if (slug.indexOf('probability') > -1) {
      var prob = val > 1 ? val / 100 : val;
      if (prob >= 0.99) return 'প্রায় নিশ্চিত ঘটনা! ব্যাগের প্রায় সব মার্বেলই লাল (' + toBn(prob * 100, 1) + '%)।';
      if (prob > 0.65) return 'উচ্চ সম্ভাবনা (' + toBn(prob * 100, 1) + '%) — বারবার তুললে বেশিরভাগ সময় লাল মার্বেল উঠবে।';
      if (prob >= 0.4 && prob <= 0.6) return 'প্রায় ৫০-৫০ সম্ভাবনা (' + toBn(prob * 100, 1) + '%) — মুদ্রা টসে হেড বা টেল পড়ার মতো সমান সুযোগ।';
      if (prob > 0) return 'কম সম্ভাবনা (' + toBn(prob * 100, 1) + '%) — লাল মার্বেলের অনুপাত কম বলে এটি ওঠার সুযোগও কম।';
      return 'অসম্ভব ঘটনা (সম্ভাবনা ০%)।';
    }
    if (slug.indexOf('bmi') > -1) {
      if (val < 18.5) return 'BMI ১৮.৫-এর নিচে — স্বাভাবিকের চেয়ে কম ওজন (Underweight)। সুষম পুষ্টি দরকার।';
      if (val < 25) return 'BMI ১৮.৫–২৪.৯ — এটি স্বাস্থ্যকর ও স্বাভাবিক ওজন!';
      if (val < 30) return 'BMI ২৫–২৯.৯ — অতিরিক্ত ওজন (Overweight)। নিয়মিত হাঁটা ও ব্যায়াম উপকারী।';
      return 'BMI ৩০ বা তার বেশি — স্থূলতার ঝুঁকি (Obese)। চিকিৎসকের পরামর্শে খাদ্যাভ্যাস ঠিক করা জরুরি।';
    }
    if (slug === '05_projectile_motion') {
      if (Math.abs(b - 45) <= 1) return '৪৫° কোণে আনুভূমিক পাল্লা (R) সর্বোচ্চ হয়! কারণ sin(২×৪৫°) = sin(৯০°) = ১।';
      if (b < 45) return 'কম কোণ (' + toBn(b, 0) + '°) — বস্তুটি নিচু পথে দ্রুত দূরে যাবে। একই বেগে ' + toBn(90 - b, 0) + '° কোণেও ঠিক সমান পাল্লা পাওয়া যাবে!';
      return 'বেশি কোণ (' + toBn(b, 0) + '°) — বস্তুটি অনেক উঁচুতে উঠবে, কিন্তু কম দূরে পড়বে। এর পূরক কোণ ' + toBn(90 - b, 0) + '°-এও পাল্লা একই!';
    }
    if (slug === '16_ohms_law') {
      var I = a / Math.max(b, 0.001);
      if (I > 8) return 'সতর্কতা! রোধ কম থাকায় তড়িৎ প্রবাহ অনেক বেশি (' + toBn(I, 2) + ' A) — বাস্তবে তার গরম হয়ে ফিউজ কেটে যেতে পারে!';
      if (I < 1) return 'রোধ অনেক বেশি, তাই তড়িৎ প্রবাহ কম (' + toBn(I, 2) + ' A)। বাল্ব মৃদু জ্বলবে।';
      return 'স্বাভাবিক তড়িৎ প্রবাহ (' + toBn(I, 2) + ' A)। ভোল্টেজ দ্বিগুণ করলে প্রবাহও দ্বিগুণ হয়, রোধ দ্বিগুণ করলে প্রবাহ অর্ধেক হয়।';
    }
    if (slug === '01_vernier_calipers') {
      var mm = Math.round(a);
      var M = (Math.floor(mm / 10) / 10);
      var V = mm % 10;
      return 'ভার্নিয়ারের ০ দাগ প্রধান স্কেলের ' + toBn(M, 1) + ' সেমির ঠিক ডানে এবং ' + toBn(V, 0) + ' নম্বর দাগটি মিলে গেছে — তাই মোট দৈর্ঘ্য ' + toBn(mm / 100, 2) + ' সেমি।';
    }
    if (slug === '02_screw_gauge') {
      var v = Math.round(a);
      var L = Math.floor(v / 100);
      var C = v % 100;
      return 'রৈখিক স্কেল পাঠ ' + toBn(L, 0) + ' মিমি এবং বৃত্তাকার স্কেলের ' + toBn(C, 0) + ' নম্বর দাগ মিলেছে — প্রতিটি ঘর ০.০১ মিমি।';
    }
    if (slug.indexOf('titration') > -1) {
      return 'ব্যুরেট থেকে যোগ করা ক্ষারের আয়তন এখন ' + toBn(val, cfg ? cfg.dec : 1) + ' ' + (cfg ? cfg.unit : 'mL') + '। প্রশমন বিন্দুতে দ্রবণের রঙ বদলে যায় (নির্দেশক অনুযায়ী)।';
    }
    if (slug.indexOf('chemical-equilibrium') > -1) {
      return 'সম্মুখ ও পশ্চাৎ বিক্রিয়ার হার সমান হলে সাম্যাবস্থা আসে। সাম্যধ্রুবক (K) বড় হলে উৎপাদ বেশি তৈরি হয়।';
    }
    if (slug.indexOf('line-slope') > -1) {
      return 'ঢাল m = ' + toBn(a, 1) + ' মানে প্রতি ১ কিমি বাড়লে ভাড়া ' + toBn(a, 1) + ' টাকা বাড়ে; আর c = ২০ টাকা স্থির (x = ০ হলেও দিতে হবে)।';
    }
    if (slug.indexOf('quadratic-area') > -1) {
      var maxL = b / 4;
      if (Math.abs(a - maxL) <= 1.2) return 'সর্বোত্তম অবস্থা! দৈর্ঘ্য ও প্রস্থ সমান হলে (অর্থাৎ বর্গক্ষেত্র হলে) একই বেড়ায় সর্বোচ্চ ক্ষেত্রফল পাওয়া যায়!';
      return 'বাগানটির দৈর্ঘ্য প্রায় ' + toBn(maxL, 1) + ' মিটার হলে (বর্গাকার) ক্ষেত্রফল সর্বোচ্চ হবে!';
    }
    if (slug.indexOf('fertilizer') > -1) {
      return 'পরিমিত সার দিলে ফলন ভালো হয় ও খরচ বাঁচে। সুপারিশের বেশি ইউরিয়া দিলে গাছ নরম হয়ে রোগ-পোকার ঝুঁকি বাড়ে।';
    }
    if (slug.indexOf('pond-oxygen') > -1) {
      if (val < 4) return 'সতর্কতা! পুকুরে অক্সিজেন কম — মাছ ভেসে উঠে খাবি খেতে পারে। এরেটর চালানো বা পানি বদলানো দরকার।';
      return 'পুকুরে অক্সিজেনের মাত্রা মাছ চাষের জন্য ভালো আছে।';
    }
    return '';
  }

  // Generate smart conceptual MCQ check from real simulation formula/behavior
  function buildQuizItems(isNonPhys, cfg, calcFn, sliders, file) {
    var items = [];
    if (isNonPhys && cfg && typeof calcFn === 'function') {
      var midA = (cfg.varA.min + cfg.varA.max) / 2;
      var midB = (cfg.varB.min + cfg.varB.max) / 2;
      var hiA = Math.min(cfg.varA.max, midA + (cfg.varA.max - cfg.varA.min) * 0.25);
      var hiB = Math.min(cfg.varB.max, midB + (cfg.varB.max - cfg.varB.min) * 0.25);
      var vMid = calcFn(midA, midB);
      var vHiA = calcFn(hiA, midB);
      var vHiB = calcFn(midA, hiB);

      function dirInfo(d) {
        if (Math.abs(d) < 1e-6) return { ans: 2, txt: 'অপরিবর্তিত থাকবে' };
        return d > 0 ? { ans: 0, txt: 'বৃদ্ধি পাবে' } : { ans: 1, txt: 'হ্রাস পাবে' };
      }

      var dA = dirInfo(vHiA - vMid);
      items.push({
        q: cfg.varB.name + ' (' + cfg.varB.sym + ') স্থির রেখে যদি ' + cfg.varA.name + ' (' + cfg.varA.sym + ') বাড়ানো হয়, তাহলে ' + cfg.resultName + ' কী হবে?',
        opts: ['বৃদ্ধি পাবে (বাড়বে ↑)', 'হ্রাস পাবে (কমবে ↓)', 'কোনো পরিবর্তন হবে না'],
        ans: dA.ans,
        exp: 'গ্রাফে দেখো: ' + cfg.varA.sym + ' = ' + toBn(midA, cfg.varA.dec) + ' থেকে ' + toBn(hiA, cfg.varA.dec) + ' করলে ' + cfg.resultName + ' ' + toBn(vMid, cfg.dec) + ' থেকে ' + toBn(vHiA, cfg.dec) + ' ' + (cfg.unit || '') + ' হয় — অর্থাৎ ' + dA.txt + '।'
      });

      var dB = dirInfo(vHiB - vMid);
      items.push({
        q: cfg.varA.name + ' (' + cfg.varA.sym + ') স্থির রেখে যদি ' + cfg.varB.name + ' (' + cfg.varB.sym + ') বাড়ানো হয়, তাহলে ' + cfg.resultName + ' কী হবে?',
        opts: ['বৃদ্ধি পাবে (বাড়বে ↑)', 'হ্রাস পাবে (কমবে ↓)', 'কোনো পরিবর্তন হবে না'],
        ans: dB.ans,
        exp: 'হিসাব করে দেখলে: ' + cfg.varB.sym + ' = ' + toBn(midB, cfg.varB.dec) + ' থেকে ' + toBn(hiB, cfg.varB.dec) + ' হলে ' + cfg.resultName + ' ' + toBn(vMid, cfg.dec) + ' থেকে ' + toBn(vHiB, cfg.dec) + ' ' + (cfg.unit || '') + ' হয় — অর্থাৎ ' + dB.txt + '।'
      });

      var midCalc = calcFn(midA, midB);
      var wrong1 = midCalc === 0 ? 5 : midCalc * 1.45;
      var wrong2 = midCalc === 0 ? 10 : midCalc * 0.58;
      var rawOpts = [
        { v: toBn(midCalc, cfg.dec) + (cfg.unit ? ' ' + cfg.unit : ''), ok: true },
        { v: toBn(wrong1, cfg.dec) + (cfg.unit ? ' ' + cfg.unit : ''), ok: false },
        { v: toBn(wrong2, cfg.dec) + (cfg.unit ? ' ' + cfg.unit : ''), ok: false }
      ].sort(function () { return 0.5 - Math.random(); });
      items.push({
        q: 'দ্রুত হিসাব: ' + cfg.varA.sym + ' = ' + toBn(midA, cfg.varA.dec) + ' এবং ' + cfg.varB.sym + ' = ' + toBn(midB, cfg.varB.dec) + ' হলে ' + cfg.resultName + ' কত হবে? (স্লাইডার সেট করেও মিলিয়ে নিতে পারো!)',
        opts: rawOpts.map(function (o) { return o.v; }),
        ans: rawOpts.findIndex(function (o) { return o.ok; }),
        exp: 'সঠিক মান ' + toBn(midCalc, cfg.dec) + (cfg.unit ? ' ' + cfg.unit : '') + '। মুক্ত পরীক্ষা ট্যাবে গিয়ে স্লাইডার দুটো এই মানে বসিয়ে সরাসরি যাচাই করে নাও!'
      });
    } else if (sliders.length > 0) {
      // Physics conceptual prompts tailored to detected controls
      var s0 = sliders[0];
      var lbl0 = s0.label || 'প্রথম চলক';
      items.push({
        q: 'মুক্ত পরীক্ষা ট্যাবে গিয়ে "' + lbl0 + '" স্লাইডারটি ধীরে ধীরে বাড়াও — ফলাফল ও লেখচিত্র কীভাবে বদলাচ্ছে?',
        opts: ['একই অনুপাতে (সরলরৈখিকভাবে) বদলায়', 'বক্ররেখার মতো পরিবর্তিত হয়', 'আমি নিজে পরীক্ষা করে দেখেছি!'],
        ans: 2,
        exp: 'চমৎকার! নিচের "সম্পর্ক লেখচিত্র (লাইভ গ্রাফ)" দেখলে সহজেই বুঝতে পারবে এটি সরলরেখা না কি বক্ররেখা এবং কেন এমন হচ্ছে।'
      });
      if (sliders.length >= 2) {
        var s1 = sliders[1];
        items.push({
          q: 'বিজ্ঞানের সঠিক পরীক্ষার নিয়ম (Fair Test) অনুযায়ী "' + (s1.label || 'দ্বিতীয় চলক') + '"-এর প্রভাব বুঝতে কী করা উচিত?',
          opts: ['সবগুলো স্লাইডার একসাথে এলোমেলো বদলানো', 'অন্য সব স্লাইডার স্থির রেখে শুধু এটি বদলানো', 'কোনো স্লাইডার না বদলানো'],
          ans: 1,
          exp: 'একদম ঠিক! এক সময়ে শুধু একটি চলক (Independent Variable) বদলালে তবেই তার প্রকৃত প্রভাব নিখুঁতভাবে বোঝা যায়।'
        });
      }
      if (file === '05_projectile_motion.html') {
        items.unshift({
          q: 'একই বেগে কোন কোণে নিক্ষেপ করলে প্রাসের আনুভূমিক পাল্লা (R) সর্বোচ্চ হয়?',
          opts: ['৩০°', '৪৫°', '৬০°'],
          ans: 1,
          exp: 'পাল্লা R = v₀² sin(2θ)/g। যখন θ = ৪৫°, তখন sin(2×৪৫°) = sin(৯০°) = ১ (সর্বোচ্চ)। তাই ৪৫°-এ পাল্লা সর্বোচ্চ!'
        });
      } else if (file === '16_ohms_law.html') {
        items.unshift({
          q: 'ভোল্টেজ (V) স্থির রেখে বর্তনীর রোধ (R) দ্বিগুণ করলে তড়িৎ প্রবাহ (I) কী হবে?',
          opts: ['দ্বিগুণ হবে', 'অর্ধেক হবে', 'অপরিবর্তিত থাকবে'],
          ans: 1,
          exp: 'ওহমের সূত্র I = V / R অনুযায়ী রোধের সাথে প্রবাহ ব্যস্তানুপাতিক। তাই R দ্বিগুণ হলে I ঠিক অর্ধেক হয়ে যায়!'
        });
      }
    }
    return items;
  }

  // Draw crisp live sensitivity chart (SVG-free HiDPI Canvas)
  function drawSensChart(canvas, xMin, xMax, curX, fn, xLabel, yLabel, unit) {
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.parentElement.clientWidth ? Math.max(240, canvas.parentElement.clientWidth - 32) : 420;
    var h = 185;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var samples = 60;
    var pts = [];
    var yMin = Infinity, yMax = -Infinity;
    for (var i = 0; i <= samples; i++) {
      var x = xMin + (xMax - xMin) * (i / samples);
      var y = fn(x);
      if (!Number.isFinite(y)) y = 0;
      pts.push({ x: x, y: y });
      if (y < yMin) yMin = y;
      if (y > yMax) yMax = y;
    }
    if (Math.abs(yMax - yMin) < 1e-9) { yMin -= 1; yMax += 1; }
    var padY = (yMax - yMin) * 0.12;
    yMin -= padY; yMax += padY;

    var L = 62, R = 16, T = 16, B = 32;
    var pw = w - L - R, ph = h - T - B;
    function sx(x) { return L + ((x - xMin) / Math.max(1e-9, xMax - xMin)) * pw; }
    function sy(y) { return T + ph - ((y - yMin) / Math.max(1e-9, yMax - yMin)) * ph; }

    // Subtle grid
    ctx.strokeStyle = '#E8EEEC';
    ctx.lineWidth = 1;
    for (var g = 0; g <= 4; g++) {
      var gy = T + (ph * g) / 4;
      ctx.beginPath(); ctx.moveTo(L, gy); ctx.lineTo(w - R, gy); ctx.stroke();
      var gVal = yMax - ((yMax - yMin) * g) / 4;
      ctx.fillStyle = '#647470';
      ctx.font = '600 10.5px "Hind Siliguri", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(toBn(gVal, Math.abs(gVal) >= 100 ? 0 : 1), L - 6, gy + 3.5);
    }

    // Axes
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, T + ph); ctx.lineTo(w - R, T + ph); ctx.stroke();

    // Area fill under curve
    var grad = ctx.createLinearGradient(0, T, 0, T + ph);
    grad.addColorStop(0, 'rgba(15, 118, 110, 0.18)');
    grad.addColorStop(1, 'rgba(15, 118, 110, 0.01)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(sx(pts[0].x), T + ph);
    pts.forEach(function (p) { ctx.lineTo(sx(p.x), sy(p.y)); });
    ctx.lineTo(sx(pts[pts.length - 1].x), T + ph);
    ctx.closePath();
    ctx.fill();

    // Curve
    ctx.strokeStyle = '#0F766E';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    pts.forEach(function (p, i) { i === 0 ? ctx.moveTo(sx(p.x), sy(p.y)) : ctx.lineTo(sx(p.x), sy(p.y)); });
    ctx.stroke();

    // Current point guide + glowing dot
    var curY = fn(curX);
    if (Number.isFinite(curY)) {
      var cx = sx(curX), cy = sy(curY);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(cx, T + ph); ctx.lineTo(cx, cy); ctx.lineTo(L, cy); ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(217, 119, 6, 0.22)';
      ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#D97706';
      ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // X axis labels
    ctx.fillStyle = '#647470';
    ctx.font = '600 10.5px "Hind Siliguri", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(toBn(xMin, xMax - xMin < 10 ? 1 : 0), L, h - 14);
    ctx.textAlign = 'right';
    ctx.fillText(toBn(xMax, xMax - xMin < 10 ? 1 : 0), w - R, h - 14);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#334155';
    ctx.font = '700 11px "Hind Siliguri", system-ui, sans-serif';
    ctx.fillText(xLabel + ' →', L + pw / 2, h - 4);
  }

  function init() {
    if (document.body.classList.contains('lab-enhanced')) return;
    document.body.classList.add('lab-enhanced');

    // Restore font scale preference
    try {
      var savedFs = parseFloat(localStorage.getItem(LS_FS));
      if (savedFs) applyFontScale(savedFs);
    } catch (_) {}

    var inIframe = false;
    try { inIframe = window.self !== window.top; } catch (_) { inIframe = true; }

    var isNonPhys = !!(window.CONFIG && typeof window.calc === 'function' && document.getElementById('inA'));
    var cfg = isNonPhys ? window.CONFIG : null;

    // Identify original root wrap & elements
    var oldWrap = document.getElementById('root') || document.querySelector('.wrap');
    if (!oldWrap) return;

    // Create new responsive shell
    var shell = buildEl('div', 'lab-shell');

    // 1. HEADER
    var doneMap = getDoneMap();
    var isDone = !!doneMap[fileName];
    var header = buildEl('div', 'lab-header');
    var hMain = buildEl('div', 'lab-header-main');
    var titleText = curTopic ? curTopic.title : (document.title || 'সিমুলেশন ল্যাব');
    var subjName = curSubject ? curSubject.name : 'বিজ্ঞান';
    var subjColor = curSubject ? curSubject.color : '#0F766E';
    var levelText = curTopic ? curTopic.level : 'SSC ও HSC';
    var chapText = curTopic ? curTopic.chapter : '';

    hMain.innerHTML =
      '<div class="lab-breadcrumb">' +
        '<span class="lab-badge" style="background:' + subjColor + '1A;color:' + subjColor + '">' + subjName + '</span>' +
        '<span class="lab-badge level">' + levelText + '</span>' +
        (chapText ? '<span>' + chapText + '</span>' : '') +
      '</div>' +
      '<h1 class="lab-title">' + titleText + '</h1>';

    var hAct = buildEl('div', 'lab-header-actions');
    if (!inIframe) {
      var homeBtn = buildEl('a', 'lab-action-btn', '← সব টপিক');
      homeBtn.href = '../index.html';
      hAct.appendChild(homeBtn);
    }
    var fsMinus = buildEl('button', 'lab-action-btn icon-only', 'অ−');
    fsMinus.title = 'লেখা ছোট করো';
    var fsPlus = buildEl('button', 'lab-action-btn icon-only', 'অ+');
    fsPlus.title = 'লেখা বড় করো';
    fsMinus.onclick = function () {
      var cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lab-fs')) || 1;
      applyFontScale(cur - 0.08);
    };
    fsPlus.onclick = function () {
      var cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lab-fs')) || 1;
      applyFontScale(cur + 0.08);
    };

    var doneBtn = buildEl('button', 'lab-action-btn' + (isDone ? ' done' : ''), isDone ? '✓ শেখা হয়েছে' : '○ সম্পন্ন চিহ্নিত করো');
    doneBtn.onclick = function () {
      isDone = !isDone;
      setDone(fileName, isDone);
      doneBtn.classList.toggle('done', isDone);
      doneBtn.textContent = isDone ? '✓ শেখা হয়েছে' : '○ সম্পন্ন চিহ্নিত করো';
    };

    hAct.appendChild(fsMinus);
    hAct.appendChild(fsPlus);
    hAct.appendChild(doneBtn);
    header.appendChild(hMain);
    header.appendChild(hAct);
    shell.appendChild(header);

    // 2. MODE TABS
    var tabs = buildEl('div', 'lab-tabs');
    var tExplore = buildEl('button', 'lab-tab active', '🔬 মুক্ত পরীক্ষা');
    var tChallenge = buildEl('button', 'lab-tab', '🎯 লক্ষ্য চ্যালেঞ্জ');
    var tQuiz = buildEl('button', 'lab-tab', '🧠 নিজেকে যাচাই');
    tabs.appendChild(tExplore);
    if (isNonPhys) tabs.appendChild(tChallenge);
    tabs.appendChild(tQuiz);
    shell.appendChild(tabs);

    // 3. TWO-COLUMN WORKSPACE
    var grid = buildEl('div', 'lab-grid');
    var leftCol = buildEl('div', 'lab-col-left');
    var rightCol = buildEl('div', 'lab-col-right');
    grid.appendChild(leftCol);
    grid.appendChild(rightCol);
    shell.appendChild(grid);

    // Mission challenge panel (for non-physics sims using their existing rich missions!)
    var missionPanel = buildEl('div', 'lab-mission-panel');
    if (isNonPhys && cfg.missions && cfg.missions.length) {
      missionPanel.innerHTML =
        '<div class="lab-mission-top">' +
          '<span class="lab-mission-pill" id="lmPill">মিশন ১/৫</span>' +
          '<span style="font-size:0.78rem;color:#92400E;font-weight:700" id="lmScore">মোট সম্পন্ন: ০</span>' +
        '</div>' +
        '<div class="lab-mission-goal" id="lmGoal"></div>' +
        '<div class="lab-mission-progress">' +
          '<div class="lab-mp-box"><span>এখন আছে</span><b id="lmNow">—</b></div>' +
          '<div class="lab-mp-box"><span>লক্ষ্য</span><b id="lmTarget">—</b></div>' +
          '<div class="lab-mp-box"><span>বাকি পার্থক্য</span><b id="lmGap">—</b></div>' +
        '</div>' +
        '<div class="lab-meter"><div class="lab-meter-fill" id="lmFill"></div></div>' +
        '<div class="lab-mission-fb" id="lmFb"></div>' +
        '<div class="lab-mission-hint" id="lmHint"></div>' +
        '<div class="lab-mission-actions">' +
          '<button type="button" class="lab-btn" id="lmPrev">← আগের</button>' +
          '<button type="button" class="lab-btn primary" id="lmNext">পরের মিশন →</button>' +
        '</div>';
      leftCol.appendChild(missionPanel);
    }

    // Quiz card
    var quizCard = buildEl('div', 'lab-card lab-quiz-card');
    leftCol.appendChild(quizCard);

    // Story hook (from topic desc / mission story)
    var storyTxt = (curTopic && curTopic.desc && curTopic.desc.length > 15) ? curTopic.desc : (isNonPhys && cfg.missions && cfg.missions[0] ? cfg.missions[0].story : '');

    // Stage Card
    var stageCard = buildEl('div', 'lab-card lab-stage-card');
    if (storyTxt) {
      stageCard.appendChild(buildEl('div', 'lab-story', '💡 <b>বাস্তব পরিস্থিতি:</b> ' + storyTxt));
    }

    // Live Sensitivity Graph Card
    var graphCard = buildEl('div', 'lab-card');
    graphCard.innerHTML =
      '<div class="lab-card-head">' +
        '<span class="lab-card-title">📈 সম্পর্ক লেখচিত্র (লাইভ গ্রাফ)</span>' +
        '<div class="lab-graph-tabs" id="labGraphTabs"></div>' +
      '</div>' +
      '<canvas id="labSensChart"></canvas>' +
      '<div class="lab-graph-caption" id="labGraphCaption">স্লাইডার ঘোরালে কমলা বিন্দুটি সাথে সাথে নড়বে — এতে সূত্রের আচরণ চোখে দেখা যায়!</div>';

    // Live Explanation Card
    var liveCard = buildEl('div', 'lab-live-explain');
    liveCard.innerHTML =
      '<div class="lab-card-title">✨ এখন কী ঘটছে? (সহজ ব্যাখ্যা)</div>' +
      '<div class="lab-live-text" id="labLiveText">স্লাইডার টেনে মান পরিবর্তন করো এবং দেখো কী পরিবর্তন ঘটে!</div>' +
      '<div class="lab-live-delta" id="labLiveDelta"></div>';

    // Controls Card
    var ctrlCard = buildEl('div', 'lab-card');
    ctrlCard.innerHTML = '<div class="lab-card-head"><span class="lab-card-title">🎛️ চলক নিয়ন্ত্রণ (স্লাইডার)</span><button type="button" class="lab-preset-btn" id="labResetBtn">↺ রিসেট</button></div>';

    // Formula Card
    var formCard = buildEl('div', 'lab-card');
    formCard.innerHTML = '<div class="lab-card-head"><span class="lab-card-title">🧮 সূত্র ও ধাপে ধাপে হিসাব</span></div>';

    // Extract elements cleanly based on sim type
    var sliderInfos = [];
    var initialVals = {};

    if (isNonPhys) {
      var stageEl = document.getElementById('stage');
      if (stageEl) stageCard.appendChild(stageEl);

      var ctrlA = document.getElementById('ctrlA');
      var ctrlB = document.getElementById('ctrlB');
      if (ctrlA) ctrlCard.appendChild(ctrlA);
      if (ctrlB) ctrlCard.appendChild(ctrlB);

      var formulaEl = oldWrap.querySelector('.formula');
      if (formulaEl) formCard.appendChild(formulaEl);

      // Hide legacy cluttered overlays permanently
      ['.hud', '.segments', '.topic', 'h1', '.story', '.target', '.draghint', '.nowtarget', '.meter', '.meter-labels', '.feedback', '.guide', '.hint', '.badge', '.success'].forEach(function (sel) {
        var nodes = oldWrap.querySelectorAll(sel);
        nodes.forEach(function (n) { n.classList.add('lab-hidden-legacy'); });
      });

      var inA = document.getElementById('inA'), inB = document.getElementById('inB');
      if (inA && inB) {
        initialVals.inA = inA.value;
        initialVals.inB = inB.value;
        sliderInfos = [
          { el: inA, id: 'inA', label: cfg.varA.name, sym: cfg.varA.sym, unit: cfg.varA.unit, min: cfg.varA.min, max: cfg.varA.max, dec: cfg.varA.dec },
          { el: inB, id: 'inB', label: cfg.varB.name, sym: cfg.varB.sym, unit: cfg.varB.unit, min: cfg.varB.min, max: cfg.varB.max, dec: cfg.varB.dec }
        ];
        // Add min/max range hints below each slider
        [ctrlA, ctrlB].forEach(function (cEl, i) {
          if (!cEl) return;
          var s = sliderInfos[i];
          var bnd = buildEl('div', 'lab-range-bounds',
            '<span>' + toBn(s.min, s.dec) + (s.unit ? ' ' + s.unit : '') + '</span>' +
            '<span>' + toBn(s.max, s.dec) + (s.unit ? ' ' + s.unit : '') + '</span>');
          cEl.appendChild(bnd);
        });
      }
    } else {
      // PHYSICS SIM (45 clean files!)
      var secs = Array.prototype.slice.call(oldWrap.querySelectorAll(':scope > .sec'));
      var canvasBox = oldWrap.querySelector('.canvas-box');
      if (canvasBox) stageCard.appendChild(canvasBox);

      secs.forEach(function (sec) {
        if (sec === canvasBox) return;
        if (sec.querySelector('input[type="range"]') || sec.querySelector('.btn-row')) {
          ctrlCard.appendChild(sec);
          sec.style.border = 'none';
          sec.style.padding = '0';
        } else if (sec.querySelector('.formula-main') || sec.querySelector('.kv-grid') || sec.querySelector('.calc-res')) {
          var st = sec.querySelector('.sec-title');
          if (st) st.classList.add('lab-hidden-legacy');
          sec.style.border = 'none';
          sec.style.padding = '0';
          formCard.appendChild(sec);
        } else if (sec.querySelector('.steps-list')) {
          // Will move to bottom notes card below
          sec.setAttribute('data-lab-steps', '1');
        }
      });

      // Upgrade every Physics slider with − / + fine-step buttons & bounds!
      var rangeEls = Array.prototype.slice.call(ctrlCard.querySelectorAll('input[type="range"]'));
      rangeEls.forEach(function (sl, i) {
        initialVals[sl.id || ('r' + i)] = sl.value;
        var row = sl.closest('.ctrl-row');
        var lblEl = row ? row.querySelector('.ctrl-label') : null;
        var label = lblEl ? lblEl.textContent.trim() : ('চলক ' + toBn(i + 1, 0));
        var min = parseFloat(sl.min || 0), max = parseFloat(sl.max || 100), step = parseFloat(sl.step || 1);
        var dec = step < 1 ? (String(step).split('.')[1] || '').length : 0;

        sliderInfos.push({ el: sl, id: sl.id, label: label, sym: label, unit: '', min: min, max: max, dec: dec });

        var wrap = buildEl('div', 'lab-slider-wrap');
        var btnM = buildEl('button', 'lab-step-btn', '−');
        btnM.type = 'button'; btnM.setAttribute('aria-label', 'কমাও');
        var btnP = buildEl('button', 'lab-step-btn', '+');
        btnP.type = 'button'; btnP.setAttribute('aria-label', 'বাড়াও');
        sl.parentNode.insertBefore(wrap, sl);
        wrap.appendChild(btnM);
        wrap.appendChild(sl);
        wrap.appendChild(btnP);

        function nudge(dir) {
          var nv = Math.min(max, Math.max(min, Math.round((parseFloat(sl.value) + dir * step) * 10000) / 10000));
          sl.value = nv;
          sl.dispatchEvent(new Event('input', { bubbles: true }));
          sl.dispatchEvent(new Event('change', { bubbles: true }));
        }
        btnM.onclick = function () { nudge(-1); };
        btnP.onclick = function () { nudge(1); };

        if (row) {
          var bnd = buildEl('div', 'lab-range-bounds',
            '<span>' + toBn(min, dec) + '</span><span>' + toBn(max, dec) + '</span>');
          row.appendChild(bnd);
        }
        paintSlider(sl);
        sl.addEventListener('input', function () { paintSlider(sl); });
      });
    }

    // Add One-Click Presets if defined
    if (extras.presets && extras.presets.length) {
      var pLabel = buildEl('div', '', '<div style="font-size:0.76rem;color:#647470;font-weight:700;margin-top:12px">⚡ দ্রুত উদাহরণ চেষ্টা করো:</div>');
      var pRow = buildEl('div', 'lab-presets');
      extras.presets.forEach(function (pr) {
        var b = buildEl('button', 'lab-preset-btn', pr.label);
        b.type = 'button';
        b.onclick = function () {
          Object.keys(pr.vals).forEach(function (id) {
            var el = document.getElementById(id);
            if (el) {
              el.value = pr.vals[id];
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
              paintSlider(el);
            }
          });
        };
        pRow.appendChild(b);
      });
      ctrlCard.appendChild(pLabel);
      ctrlCard.appendChild(pRow);
    }

    // Assemble workspace columns
    leftCol.appendChild(stageCard);
    if (isNonPhys) leftCol.appendChild(graphCard);
    rightCol.appendChild(liveCard);
    rightCol.appendChild(ctrlCard);
    rightCol.appendChild(formCard);

    // For physics sims with >=1 sliders and a primary numeric output, graph card shows live relationship too!
    if (!isNonPhys && sliderInfos.length >= 1) {
      leftCol.appendChild(graphCard);
    }

    // Bottom Full-Width Cards: Symbol Glossary + Notes / Real-Life Application
    if (sliderInfos.length > 0) {
      var glCard = buildEl('div', 'lab-card');
      glCard.style.marginTop = '14px';
      var glGrid = buildEl('div', 'lab-glossary');
      sliderInfos.forEach(function (s) {
        glGrid.appendChild(buildEl('div', 'lab-gl-item',
          '<b>' + s.sym + '</b> ' + (s.label !== s.sym ? s.label : '') +
          '<small>মানসীমা: ' + toBn(s.min, s.dec) + ' – ' + toBn(s.max, s.dec) + (s.unit ? ' ' + s.unit : '') + '</small>'));
      });
      if (isNonPhys && cfg) {
        glGrid.appendChild(buildEl('div', 'lab-gl-item',
          '<b>ফলাফল:</b> ' + cfg.resultName +
          '<small>একক: ' + (cfg.unit || 'মান (এককবিহীন)') + '</small>'));
      }
      glCard.appendChild(buildEl('div', 'lab-card-head', '<span class="lab-card-title">📖 কোন চিহ্নের মানে কী? (সহজ শব্দকোষ)</span>'));
      glCard.appendChild(glGrid);
      shell.appendChild(glCard);
    }

    var notesCard = buildEl('div', 'lab-card');
    notesCard.style.marginTop = '14px';
    notesCard.appendChild(buildEl('div', 'lab-card-head', '<span class="lab-card-title">📌 কীভাবে পরীক্ষা করবে ও পরীক্ষার টিপস</span>'));
    var stepsNode = oldWrap.querySelector('[data-lab-steps="1"] .steps-list');
    if (stepsNode) {
      notesCard.appendChild(stepsNode);
    } else if (isNonPhys && cfg.notes && cfg.notes.length) {
      var ul = buildEl('ul', 'lab-notes-list');
      cfg.notes.forEach(function (n) { ul.appendChild(buildEl('li', '', n)); });
      notesCard.appendChild(ul);
    }
    var realLifeText = extras.realLife || (curTopic && curTopic.realLife) || (isNonPhys ? cfg.lesson : '');
    if (realLifeText) {
      notesCard.appendChild(buildEl('div', 'lab-reallife', '🌱 ' + realLifeText));
    }
    shell.appendChild(notesCard);

    // Bottom Prev / Next Topic Navigation
    if (flatIdx >= 0 && flat.length > 1) {
      var nav = buildEl('div', 'lab-footer-nav');
      var prev = flatIdx > 0 ? flat[flatIdx - 1] : null;
      var next = flatIdx < flat.length - 1 ? flat[flatIdx + 1] : null;
      function makeNavBtn(item, isNext) {
        if (!item) return buildEl('div');
        var a = buildEl('a', 'lab-nav-btn' + (isNext ? ' next' : ''),
          '<small>' + (isNext ? 'পরের টপিক →' : '← আগের টপিক') + ' (' + item.subject.name + ')</small><b>' + item.topic.title + '</b>');
        a.href = item.topic.file;
        a.onclick = function (e) {
          if (inIframe) {
            e.preventDefault();
            try { window.parent.postMessage({ type: 'simlab:open', file: item.topic.file }, '*'); } catch (_) { window.location.href = item.topic.file; }
          }
        };
        return a;
      }
      nav.appendChild(makeNavBtn(prev, false));
      nav.appendChild(makeNavBtn(next, true));
      shell.appendChild(nav);
    }

    shell.appendChild(buildEl('div', 'lab-kb-hint',
      'টিপস: <kbd>←</kbd> <kbd>→</kbd> দিয়ে স্লাইডার সূক্ষ্মভাবে নড়াও · <kbd>R</kbd> চেপে রিসেট করো'));

    // Replace body cleanly while keeping legacy wrap hidden (so existing scripts keep finding IDs!)
    oldWrap.classList.add('lab-hidden-legacy');
    document.body.insertBefore(shell, oldWrap);

    // Wire Reset button
    document.getElementById('labResetBtn').onclick = function () {
      var physReset = document.getElementById('btnReset');
      Object.keys(initialVals).forEach(function (id) {
        var el = document.getElementById(id);
        if (el && !el.disabled) {
          el.value = initialVals[id];
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          paintSlider(el);
        }
      });
      if (physReset) physReset.click();
    };

    // ----- DYNAMIC LIVE EXPLANATION + GRAPH + MISSIONS -----
    var activeGraphVar = 0;
    var lastResult = null;
    var mIdx = 0;
    var mDone = {};

    var graphTabsEl = document.getElementById('labGraphTabs');
    var graphCanvas = document.getElementById('labSensChart');
    var graphCap = document.getElementById('labGraphCaption');
    var liveTextEl = document.getElementById('labLiveText');
    var liveDeltaEl = document.getElementById('labLiveDelta');

    if (isNonPhys && graphTabsEl) {
      [cfg.varA, cfg.varB].forEach(function (v, idx) {
        var b = buildEl('button', 'lab-graph-tab' + (idx === 0 ? ' active' : ''), v.sym + ' অনুযায়ী');
        b.type = 'button';
        b.onclick = function () {
          activeGraphVar = idx;
          Array.prototype.forEach.call(graphTabsEl.children, function (c, ci) { c.classList.toggle('active', ci === idx); });
          updateVisualEnhancements(null);
        };
        graphTabsEl.appendChild(b);
      });
    } else if (!isNonPhys && sliderInfos.length >= 1 && graphTabsEl) {
      sliderInfos.slice(0, 3).forEach(function (s, idx) {
        var b = buildEl('button', 'lab-graph-tab' + (idx === 0 ? ' active' : ''), toBn(idx + 1, 0) + 'নং চলক');
        b.type = 'button';
        b.onclick = function () {
          activeGraphVar = idx;
          Array.prototype.forEach.call(graphTabsEl.children, function (c, ci) { c.classList.toggle('active', ci === idx); });
          updatePhysicsGraph();
        };
        graphTabsEl.appendChild(b);
      });
    }

    function updatePhysicsGraph() {
      if (!graphCanvas || sliderInfos.length === 0) return;
      var s = sliderInfos[activeGraphVar] || sliderInfos[0];
      // Find primary numeric result element inside formula card
      var resEl = formCard.querySelector('.kv-v') || formCard.querySelector('.calc-res');
      if (!resEl) { graphCard.style.display = 'none'; return; }
      var origVal = s.el.value;
      var curOut = fromBn(resEl.textContent);
      var lblEl = formCard.querySelector('.kv-k');
      var yName = lblEl ? lblEl.textContent.trim() : 'ফলাফল';
      if (Number.isNaN(curOut)) { graphCard.style.display = 'none'; return; }
      // Sample carefully without firing infinite recursion
      isSampling = true;
      var samples = 24;
      var xs = [], ys = [];
      for (var i = 0; i <= samples; i++) {
        var xv = s.min + (s.max - s.min) * (i / samples);
        s.el.value = xv;
        s.el.dispatchEvent(new Event('input', { bubbles: true }));
        var yv = fromBn(resEl.textContent);
        xs.push(xv);
        ys.push(Number.isFinite(yv) ? yv : 0);
      }
      s.el.value = origVal;
      s.el.dispatchEvent(new Event('input', { bubbles: true }));
      paintSlider(s.el);
      isSampling = false;

      drawSensChart(graphCanvas, s.min, s.max, parseFloat(origVal), function (qx) {
        var t = (qx - s.min) / Math.max(1e-9, s.max - s.min);
        var idx = Math.min(samples - 1, Math.max(0, Math.floor(t * samples)));
        var frac = t * samples - idx;
        return ys[idx] + (ys[idx + 1] - ys[idx]) * frac;
      }, s.label, yName, '');

      graphCap.textContent = s.label + ' বদলালে "' + yName + '" কীভাবে পরিবর্তিত হয় — কমলা বিন্দুটি বর্তমান অবস্থা দেখাচ্ছে।';
    }

    var isSampling = false;

    function updateMissionUI(val) {
      if (!isNonPhys || !missionPanel.classList.contains('show')) return;
      var m = cfg.missions[mIdx];
      var diff = m.target - val;
      var tol = m.tol || Math.abs(m.target) * 0.03 || 0.2;
      document.getElementById('lmPill').textContent = 'মিশন ' + toBn(mIdx + 1, 0) + '/' + toBn(cfg.missions.length, 0);
      document.getElementById('lmScore').textContent = 'সম্পন্ন: ' + toBn(Object.keys(mDone).length, 0) + '/' + toBn(cfg.missions.length, 0);
      document.getElementById('lmGoal').textContent = 'লক্ষ্য: ' + cfg.resultName + ' ঠিক ' + toBn(m.target, cfg.dec) + (cfg.unit ? ' ' + cfg.unit : '') + ' করো';
      document.getElementById('lmNow').textContent = toBn(val, cfg.dec) + (cfg.unit ? ' ' + cfg.unit : '');
      document.getElementById('lmTarget').textContent = toBn(m.target, cfg.dec) + (cfg.unit ? ' ' + cfg.unit : '');
      document.getElementById('lmGap').textContent = toBn(Math.abs(diff), cfg.dec) + (cfg.unit ? ' ' + cfg.unit : '');
      var pct = Math.max(0, Math.min(100, 100 - (Math.abs(diff) / (Math.abs(m.target) * 0.55 + tol)) * 100));
      document.getElementById('lmFill').style.width = pct + '%';
      document.getElementById('lmHint').textContent = m.hint || '';
      var fb = document.getElementById('lmFb');
      if (Math.abs(diff) <= tol) {
        mDone[mIdx] = true;
        fb.classList.add('ok');
        fb.textContent = '🎉 দারুণ! তুমি একদম সঠিক লক্ষ্যে পৌঁছেছ!';
        document.getElementById('lmScore').textContent = 'সম্পন্ন: ' + toBn(Object.keys(mDone).length, 0) + '/' + toBn(cfg.missions.length, 0);
      } else {
        fb.classList.remove('ok');
        fb.textContent = diff > 0 ? cfg.resultName + ' আরেকটু বাড়াও ↑' : cfg.resultName + ' আরেকটু কমাও ↓';
      }
    }

    function applyMissionLocks(active) {
      if (!isNonPhys) return;
      var inA = document.getElementById('inA'), inB = document.getElementById('inB');
      var cA = document.getElementById('ctrlA'), cB = document.getElementById('ctrlB');
      if (!active) {
        inA.disabled = false; inB.disabled = false;
        cA.classList.remove('locked'); cB.classList.remove('locked');
      } else {
        var m = cfg.missions[mIdx];
        inA.value = m.startA; inB.value = m.startB;
        inA.disabled = (m.lock === 'a'); inB.disabled = (m.lock === 'b');
        cA.classList.toggle('locked', m.lock === 'a');
        cB.classList.toggle('locked', m.lock === 'b');
        inA.dispatchEvent(new Event('input', { bubbles: true }));
        inB.dispatchEvent(new Event('input', { bubbles: true }));
      }
      document.querySelectorAll('.stepbtn').forEach(function (b) {
        var t = document.getElementById(b.getAttribute('data-input'));
        if (t) b.disabled = t.disabled;
      });
    }

    if (isNonPhys && cfg.missions && cfg.missions.length) {
      document.getElementById('lmPrev').onclick = function () {
        mIdx = (mIdx - 1 + cfg.missions.length) % cfg.missions.length;
        applyMissionLocks(true);
      };
      document.getElementById('lmNext').onclick = function () {
        mIdx = (mIdx + 1) % cfg.missions.length;
        applyMissionLocks(true);
      };
    }

    function updateVisualEnhancements(changedLabel) {
      if (isSampling) return;
      if (isNonPhys) {
        var inA = document.getElementById('inA'), inB = document.getElementById('inB');
        var a = parseFloat(inA.value), b = parseFloat(inB.value);
        var val = window.calc(a, b);
        paintSlider(inA); paintSlider(inB);

        var insight = getDomainInsight(fileName, a, b, val, cfg);
        if (insight) {
          liveTextEl.textContent = insight;
        } else {
          liveTextEl.textContent = cfg.varA.name + ' = ' + toBn(a, cfg.varA.dec) + (cfg.varA.unit ? ' ' + cfg.varA.unit : '') +
            ' এবং ' + cfg.varB.name + ' = ' + toBn(b, cfg.varB.dec) + (cfg.varB.unit ? ' ' + cfg.varB.unit : '') +
            ' হলে ' + cfg.resultName + ' দাঁড়ায় ' + toBn(val, cfg.dec) + (cfg.unit ? ' ' + cfg.unit : '') + '।';
        }

        if (lastResult !== null && Math.abs(val - lastResult) > 1e-6 && changedLabel) {
          var diff = val - lastResult;
          var pct = Math.abs(lastResult) > 1e-6 ? ' (' + toBn(Math.abs(diff / lastResult * 100), 1) + '%)' : '';
          liveDeltaEl.textContent = changedLabel + ' বদলানোয় ' + cfg.resultName + ' ' +
            (diff > 0 ? '+' + toBn(diff, cfg.dec) + pct + ' বেড়েছে ↑' : toBn(diff, cfg.dec) + pct + ' কমেছে ↓');
          liveDeltaEl.classList.add('show');
        }
        lastResult = val;

        // Draw Live Graph
        if (activeGraphVar === 0) {
          drawSensChart(graphCanvas, cfg.varA.min, cfg.varA.max, a, function (x) { return window.calc(x, b); }, cfg.varA.name + ' (' + cfg.varA.sym + ')', cfg.resultName, cfg.unit);
          graphCap.textContent = cfg.varB.sym + ' = ' + toBn(b, cfg.varB.dec) + ' স্থির রেখে ' + cfg.varA.name + ' বদলালে ' + cfg.resultName + '-এর পরিবর্তন।';
        } else {
          drawSensChart(graphCanvas, cfg.varB.min, cfg.varB.max, b, function (x) { return window.calc(a, x); }, cfg.varB.name + ' (' + cfg.varB.sym + ')', cfg.resultName, cfg.unit);
          graphCap.textContent = cfg.varA.sym + ' = ' + toBn(a, cfg.varA.dec) + ' স্থির রেখে ' + cfg.varB.name + ' বদলালে ' + cfg.resultName + '-এর পরিবর্তন।';
        }

        updateMissionUI(val);
      } else {
        // Physics live explanation
        var a0 = sliderInfos[0] ? parseFloat(sliderInfos[0].el.value) : 0;
        var b0 = sliderInfos[1] ? parseFloat(sliderInfos[1].el.value) : 0;
        var resNode = formCard.querySelector('.calc-res') || formCard.querySelector('.kv-v');
        var curOut = resNode ? fromBn(resNode.textContent) : NaN;
        var insight = getDomainInsight(fileName, a0, b0, curOut, null);
        if (insight) {
          liveTextEl.textContent = insight;
        } else if (resNode) {
          liveTextEl.textContent = 'বর্তমান ফলাফল: ' + resNode.textContent.trim() + '। একটি স্লাইডার স্থির রেখে অন্যটি বদলালে সম্পর্কটি গ্রাফে স্পষ্ট দেখা যাবে!';
        }
        if (lastResult !== null && Number.isFinite(curOut) && Math.abs(curOut - lastResult) > 1e-6 && changedLabel) {
          var d = curOut - lastResult;
          liveDeltaEl.textContent = changedLabel + ' পরিবর্তনের ফলে ফলাফল ' + (d > 0 ? 'বেড়েছে ↑' : 'কমেছে ↓') + ' (পার্থক্য: ' + toBn(Math.abs(d), 2) + ')';
          liveDeltaEl.classList.add('show');
        }
        if (Number.isFinite(curOut)) lastResult = curOut;
        updatePhysicsGraph();
      }
    }

    // Listen to all sliders & buttons
    sliderInfos.forEach(function (s) {
      s.el.addEventListener('input', function () {
        if (!isSampling) updateVisualEnhancements(s.label);
      });
    });
    ctrlCard.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setTimeout(function () { updateVisualEnhancements(null); }, 25);
      });
    });

    // ----- QUIZ RENDERER -----
    var quizBuilt = false;
    function renderQuiz() {
      if (quizBuilt) return;
      quizBuilt = true;
      var qItems = buildQuizItems(isNonPhys, cfg, window.calc, sliderInfos, fileName);
      var qIdx = 0;
      function showQ() {
        var q = qItems[qIdx];
        if (!q) return;
        quizCard.innerHTML =
          '<div class="lab-card-head">' +
            '<span class="lab-card-title">🧠 নিজেকে যাচাই (' + toBn(qIdx + 1, 0) + '/' + toBn(qItems.length, 0) + ')</span>' +
            (qItems.length > 1 ? '<button type="button" class="lab-preset-btn" id="lqNext">পরের প্রশ্ন →</button>' : '') +
          '</div>' +
          '<div class="lab-quiz-q">' + q.q + '</div>' +
          '<div class="lab-quiz-opts" id="lqOpts"></div>' +
          '<div class="lab-quiz-exp" id="lqExp">' + q.exp + '</div>';
        var optsEl = document.getElementById('lqOpts');
        q.opts.forEach(function (optText, oi) {
          var ob = buildEl('button', 'lab-quiz-opt', optText);
          ob.type = 'button';
          ob.onclick = function () {
            Array.prototype.forEach.call(optsEl.children, function (c, ci) {
              c.disabled = true;
              if (ci === q.ans) c.classList.add('correct');
              else if (ci === oi) c.classList.add('wrong');
            });
            document.getElementById('lqExp').classList.add('show');
          };
          optsEl.appendChild(ob);
        });
        var nx = document.getElementById('lqNext');
        if (nx) nx.onclick = function () { qIdx = (qIdx + 1) % qItems.length; showQ(); };
      }
      showQ();
    }

    // Mode Switching
    function setMode(mode) {
      [tExplore, tChallenge, tQuiz].forEach(function (t) { t.classList.remove('active'); });
      missionPanel.classList.remove('show');
      quizCard.classList.remove('show');
      if (mode === 'explore') {
        tExplore.classList.add('active');
        applyMissionLocks(false);
      } else if (mode === 'challenge') {
        tChallenge.classList.add('active');
        missionPanel.classList.add('show');
        applyMissionLocks(true);
      } else if (mode === 'quiz') {
        tQuiz.classList.add('active');
        quizCard.classList.add('show');
        renderQuiz();
      }
      updateVisualEnhancements(null);
    }
    tExplore.onclick = function () { setMode('explore'); };
    tChallenge.onclick = function () { setMode('challenge'); };
    tQuiz.onclick = function () { setMode('quiz'); };

    // Keyboard shortcut R for reset
    document.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'r' || e.key === 'R') {
        document.getElementById('labResetBtn').click();
      }
    });

    // Resize redraw graph
    var rTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(rTimer);
      rTimer = setTimeout(function () { updateVisualEnhancements(null); }, 120);
    });

    // Initial render
    setTimeout(function () { updateVisualEnhancements(null); }, 40);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
