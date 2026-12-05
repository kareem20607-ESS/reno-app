/* جرد المخزون والتالف — للمديرة بس (سكريبت الكتابة بيرفض غيرها).
   الجرد: امسحي أو دوّري على الصنف، اكتبي العدد اللي على الرف، والفرق عن رصيد السيستم بيتسجّل «تسوية جرد».
   التالف: قطعة اتشالت من البيع، بتتسجّل «صادر تالف».
   الجلسة محفوظة على الجهاز لحد ما تتسجّل، وكل سطر ليه مفتاح ثابت فإعادة الإرسال ما تكررش الحركة.
   قبل التسجيل الرصيد بيتجاب من جديد: لو صنف اتباع منه وقت الجرد، السطر بيقف لحد ما تراجعيه. */
(window.RENO_EXT = window.RENO_EXT || []).push(function (R) {
  'use strict';
  var S = R.S, CFG = R.CFG, esc = R.esc, num = R.num, A = R.acts;
  var COUNT = 'تسوية جرد', DAMAGED = 'صادر تالف', KEY = 'reno_count';
  var IX = { minus: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
    plus: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    x: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' };
  var ses = R.load(KEY) || {};
  if (!ses.lines) ses = { mode: COUNT, lines: [], note: '' };
  if (ses.mode !== COUNT && ses.mode !== DAMAGED) ses.mode = COUNT;
  var ui = { q: '', busy: false, err: '' };
  function save() { R.store(KEY, ses); }
  function item(b) { return (S.byBarcode || {})[String(b || '').toUpperCase()] || null; }
  function isAdmin() { return !!(S.data && S.data.user && S.data.user.role === 'Admin'); }
  function ltr(t) { return '<span class="ltr-n" dir="ltr">' + esc(t) + '</span>'; }
  function signed(n) { return n > 0 ? '+' + num(n) : n < 0 ? '−' + num(-n) : num(0); }
  function pieces(n) { return n === 1 ? 'قطعة' : n === 2 ? 'قطعتين' : num(n) + (n <= 10 ? ' قطع' : ' قطعة'); }
  function today() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function mine() { return ses.lines.filter(function (l) { return l.mode === ses.mode; }); }
  function diff(l) { return l.mode === COUNT ? l.got - l.sys : l.got; }
  function pending() { return mine().filter(function (l) { return !l.done && diff(l) !== 0; }); }

  function add(b) {
    var it = item(b); if (!it) return 'الباركود ' + b + ' مش موجود في الأصناف.';
    var l = mine().filter(function (x) { return x.b === it.b; })[0];
    if (l) { if (l.done) return 'الصنف ده اتسجّل في الجلسة دي خلاص.'; l.got++; save(); return ''; }
    ses.lines.unshift({ b: it.b, mode: ses.mode, sys: it.q, got: 1, key: R.rnd().slice(0, 24), done: false, changed: false });
    save(); return '';
  }
  function found() {
    var q = ui.q.trim().toLowerCase(); if (q.length < 2) return '';
    var out = [], all = (S.data && S.data.items) || [];
    for (var i = 0; i < all.length && out.length < 6; i++) {
      var it = item(all[i][0]); if (!it || (it.n + ' ' + it.b + ' ' + it.m + ' ' + it.s).toLowerCase().indexOf(q) < 0) continue;
      out.push('<button class="r-pick" data-act="k-add" data-b="' + esc(it.b) + '"><span><b dir="auto">' + esc(it.n) + '</b><small>مقاس ' + esc(it.s) + ' · ' + ltr(it.b) + ' · الرصيد ' + num(it.q) + '</small></span></button>');
    }
    return out.join('') || '<p class="inv-none">مفيش صنف بالاسم أو الباركود ده.</p>';
  }
  function lineHtml(l) {
    var it = item(l.b) || { n: l.b, s: '' }, d = diff(l), cls = l.done ? ' k-done' : l.changed ? ' k-changed' : '';
    var right = l.done ? '<span class="tag2 green">اتسجّل</span>' :
      '<div class="stepper"><button data-act="k-dec" data-b="' + esc(l.b) + '" aria-label="قلّل">' + IX.minus + '</button><input class="k-n num" data-b="' + esc(l.b) + '" inputmode="numeric" value="' + l.got + '" aria-label="العدد"><button data-act="k-inc" data-b="' + esc(l.b) + '" aria-label="زوّد">' + IX.plus + '</button></div>';
    var sub = l.mode === COUNT ? 'السيستم ' + num(l.sys) + ' · الفرق <b class="' + (d > 0 ? 'k-up' : d < 0 ? 'k-down' : '') + '">' + signed(d) + '</b>' : 'هتتشال ' + pieces(l.got) + ' من الرصيد (' + num(l.sys) + ')';
    return '<div class="inv-line k-line' + cls + '"><div><b dir="auto">' + esc(it.n) + '</b><span>مقاس ' + esc(it.s || '') + ' · ' + ltr(l.b) + '</span><span>' + sub + '</span>' +
      (l.mode === DAMAGED && !l.done && l.got > l.sys ? '<span class="k-warn">العدد أكتر من الرصيد اللي على السيستم. اتأكدي قبل التسجيل.</span>' : '') +
      (l.changed && !l.done ? '<span class="k-warn">الرصيد اتغيّر وقت الجرد (اتباع أو اتعدّل). عدّي تاني واضغطي «راجعته».</span><button class="r-link" data-act="k-ok" data-b="' + esc(l.b) + '">راجعته</button>' : '') +
      '</div>' + right + (l.done ? '' : '<button class="k-del" data-act="k-del" data-b="' + esc(l.b) + '" aria-label="شيل الصنف">' + IX.x + '</button>') + '</div>';
  }
  R.views.count = function () {
    var h = R.head({ title: 'جرد المخزون', back: true }) + '<main class="view inv ret count">';
    if (!isAdmin()) return h + '<p class="empty"><b>الجرد للمديرة بس</b>تعديل الرصيد بيغيّر المخزون في المتجر كمان.</p></main>';
    var l = mine(), p = pending(), up = 0, down = 0, off = navigator.onLine === false || (R.LIVE && (!S.token || !CFG.WRITE_URL));
    p.forEach(function (x) { var d = ses.mode === COUNT ? diff(x) : -x.got; if (d > 0) up += d; else down -= d; });
    var blocked = l.some(function (x) { return !x.done && x.changed; });
    h += '<div class="seg r-seg k-seg" role="tablist"><button data-act="k-mode" data-m="' + COUNT + '" role="tab"' + (ses.mode === COUNT ? ' class="on" aria-selected="true"' : '') + '>جرد</button><button data-act="k-mode" data-m="' + DAMAGED + '" role="tab"' + (ses.mode === DAMAGED ? ' class="on" aria-selected="true"' : '') + '>قطع تالفة</button></div>' +
      '<p class="inv-none">' + (ses.mode === COUNT ? 'امسحي كل قطعة على الرف بالقارئ، أو دوّري على الصنف واكتبي العدد. الأحسن تجردي والمعرض مقفول عشان البيع ما يغيّرش الرصيد في النص.' : 'القطعة التالفة بتتشال من الرصيد ومش بتتباع. لو هتترجع للمصنع اكتبي ده في الملاحظة.') + '</p>' +
      '<input id="k-q" class="r-in" type="search" autocomplete="off" placeholder="بحث بالاسم أو الباركود، أو امسحي بالقارئ" value="' + esc(ui.q) + '" aria-label="بحث عن صنف"><div id="k-found">' + found() + '</div>';
    h += l.length ? '<section class="card inv-box"><h2>' + (ses.mode === COUNT ? 'الأصناف اللي اتعدّت' : 'القطع التالفة') + ' <span class="num">' + num(l.length) + '</span></h2>' + l.map(lineHtml).join('') + '</section>'
      : '<p class="empty"><b>' + (ses.mode === COUNT ? 'لسه ما اتعدّش ولا صنف' : 'مفيش قطع تالفة في الجلسة') + '</b>امسحي أول قطعة عشان تبدأي.</p>';
    var saved = l.filter(function (x) { return x.done; }).length, allSaved = saved && !p.length && !blocked && !ui.busy;
    if (allSaved) {
      h += '<section class="card inv-sums"><div><span>اتسجّل</span><span>' + (saved === 1 ? 'صنف واحد' : saved === 2 ? 'صنفين' : num(saved) + ' أصناف') + '</span></div><p class="inv-none">الرصيد هيتعدّل هنا وفي المتجر في دقايق.' + (ses.mode === COUNT ? ' الأصناف اللي من غير فرق ما اتسجّلش ليها حاجة.' : '') + '</p></section>' +
        '<button class="btn big wide" data-act="k-clear">جلسة جديدة</button>';
    } else if (l.length) {
      h += '<section class="card inv-box"><h2>ملاحظة (اختياري)</h2><input id="k-note" class="r-in" type="text" maxlength="160" autocomplete="off" value="' + esc(ses.note) + '" aria-label="ملاحظة"></section>' +
        '<section class="card inv-sums"><div><span>' + (ses.mode === COUNT ? 'أصناف فيها فرق' : 'أصناف هتتسجّل') + '</span><span class="num">' + num(p.length) + '</span></div>' +
        (up ? '<div><span>زيادة في الرصيد</span><span>' + pieces(up) + '</span></div>' : '') + (down ? '<div><span>نقص في الرصيد</span><span>' + pieces(down) + '</span></div>' : '') +
        '<p class="inv-none">التسجيل بيعدّل الرصيد هنا وفي المتجر في دقايق.' + (ses.mode === COUNT ? ' الأصناف اللي من غير فرق مش هتتسجّل.' : '') + '</p></section>';
      if (ui.err) h += '<p class="r-err" role="alert">' + esc(ui.err) + '</p>';
      if (off) h += '<p class="r-warn" role="note">التسجيل محتاج اتصال بالنت.</p>';
      h += '<button class="btn big wide" data-act="k-send"' + (p.length && !ui.busy && !off && !blocked ? '' : ' disabled') + '>' + (ui.busy ? 'بيتسجّل…' : blocked ? 'راجعي الأصناف اللي رصيدها اتغيّر' : p.length ? 'سجّلي ' + (p.length === 1 ? 'صنف واحد' : p.length === 2 ? 'صنفين' : num(p.length) + ' أصناف') : 'مفيش فرق يتسجّل') + '</button>' +
        '<button class="btn ghost big wide" data-act="k-clear">امسحي الجلسة من غير تسجيل</button>';
    }
    return h + '</main>';
  };
  function send() {
    if (ui.busy) return;
    ui.busy = true; ui.err = ''; R.render();
    var stamp = today(), ref = (ses.mode === COUNT ? 'جرد ' : 'تالف ') + stamp;
    var check = R.LIVE ? R.refresh() : Promise.resolve();
    Promise.resolve(check).then(function () {
      var list = pending(), changed = 0;
      list.forEach(function (l) { var it = item(l.b); if (it && it.q !== l.sys) { l.changed = true; l.sys = it.q; changed++; } });
      save();
      if (changed) { ui.busy = false; ui.err = changed === 1 ? 'صنف واحد رصيده اتغيّر وقت الجرد. راجعيه قبل التسجيل.' : num(changed) + ' أصناف رصيدها اتغيّر وقت الجرد. راجعيهم قبل التسجيل.'; R.render(); return; }
      var i = 0, failed = 0;
      (function next() {
        if (i >= list.length) {
          ui.busy = false; save();
          if (failed) ui.err = failed === 1 ? 'صنف واحد ما اتسجّلش. اضغطي «سجّلي» تاني.' : num(failed) + ' أصناف ما اتسجّلتش. اضغطي «سجّلي» تاني.';
          else R.toast('اتسجّل. الرصيد هيتعدّل هنا وفي المتجر في دقايق.');
          R.render(); return;
        }
        var l = list[i++], q = ses.mode === COUNT ? diff(l) : l.got;
        var op = { key: l.key, at: Date.now(), type: ses.mode, barcode: l.b, qty: q, ref: ref, note: ses.note.trim() };
        var done = function (d) { if (d && d.ok) l.done = true; else failed++; next(); };
        if (!R.LIVE) return setTimeout(function () { done({ ok: true }); }, 50);
        R.post(CFG.WRITE_URL, { action: 'move', idToken: S.token, op: op }).then(done);
      })();
    });
  }
  function setGot(b, v) { var l = mine().filter(function (x) { return x.b === b; })[0]; if (!l || l.done) return; l.got = Math.max(ses.mode === COUNT ? 0 : 1, Math.min(9999, v)); save(); }
  A['k-mode'] = function (b) { ses.mode = b.getAttribute('data-m'); ui.err = ''; save(); R.render(); };
  A['k-add'] = function (b) { var m = add(b.getAttribute('data-b')); if (m) return R.toast(m); ui.q = ''; R.render(); };
  A['k-inc'] = function (b) { var k = b.getAttribute('data-b'), l = mine().filter(function (x) { return x.b === k; })[0]; if (l) { setGot(k, l.got + 1); R.render(); } };
  A['k-dec'] = function (b) { var k = b.getAttribute('data-b'), l = mine().filter(function (x) { return x.b === k; })[0]; if (l) { setGot(k, l.got - 1); R.render(); } };
  A['k-del'] = function (b) { var k = b.getAttribute('data-b'); ses.lines = ses.lines.filter(function (x) { return !(x.b === k && x.mode === ses.mode && !x.done); }); save(); R.render(); };
  A['k-ok'] = function (b) { var k = b.getAttribute('data-b'); mine().forEach(function (x) { if (x.b === k) x.changed = false; }); ui.err = ''; save(); R.render(); };
  A['k-send'] = send;
  A['k-clear'] = function () { ses.lines = ses.lines.filter(function (x) { return x.mode !== ses.mode; }); ses.note = ''; ui.err = ''; save(); R.render(); };
  R.inputs.push(function (ev) {
    var t = ev.target;
    if (t.id === 'k-q') { ui.q = t.value; var f = document.getElementById('k-found'); if (f) f.innerHTML = found(); return true; }
    if (t.id === 'k-note') { ses.note = t.value; save(); return true; }
    if (t.classList && t.classList.contains('k-n')) { var v = parseInt(String(t.value).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }), 10); if (!isNaN(v)) setGot(t.getAttribute('data-b'), v); return true; }
    return false;
  });
  document.addEventListener('change', function (ev) { if (ev.target.classList && ev.target.classList.contains('k-n') && /^#\/?count/.test(location.hash)) R.render(); });
  /* قارئ الباركود بسلك: كل مسح = قطعة */
  var wedge = { buf: '', last: 0 };
  document.addEventListener('keydown', function (e) {
    if (!/^#\/?count/.test(location.hash) || !isAdmin() || e.ctrlKey || e.altKey || e.metaKey) return;
    var now = Date.now(), c = e.code || '';
    if (e.key === 'Enter') {
      var code = wedge.buf, fast = code.length >= 6 && now - wedge.last <= 80; wedge.buf = '';
      if (!fast || !/^[A-Z]{2}\d{6}$/.test(code)) return;
      e.preventDefault(); e.stopPropagation();
      var m = add(code); ui.q = ''; R.render(); R.toast(m || 'اتعدّت: ' + ((item(code) || {}).n || code));
      return;
    }
    var ch = /^Key[A-Z]$/.test(c) ? c.slice(3) : /^(Digit|Numpad)\d$/.test(c) ? c.slice(-1) : '';
    if (!ch) { wedge.buf = ''; return; }
    if (now - wedge.last > 80) wedge.buf = '';
    wedge.buf += ch; wedge.last = now;
  }, true);
});
