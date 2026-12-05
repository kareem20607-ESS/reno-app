/* إقفال اليومية — للمديرة بس.
   الأرقام المتوقعة (كاش البيع، كاش المرتجعات، رصيد أول اليوم المقترح) بتيجي من سكريبت الكتابة (closePreview)، مش من الجهاز.
   المديرة بتكتب العدّ الفعلي للدرج واللي هتسلّمه، والفرق لو مش صفر لازم ملاحظة. الإقفال بيتسجّل في تبويب «إقفال_اليومية». */
(window.RENO_EXT = window.RENO_EXT || []).push(function (R) {
  'use strict';
  var S = R.S, CFG = R.CFG, esc = R.esc, num = R.num, A = R.acts;
  var ui = { day: '', pv: null, loading: false, err: '', busy: false, edit: false, open: '', counted: '', handed: '', note: '', key: '' };
  function isAdmin() { return !!(S.data && S.data.user && S.data.user.role === 'Admin'); }
  function ymd(back) { var d = new Date(Date.now() - back * 86400000), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function egp(n) { return '<span class="num">' + num(Math.round(n)) + '</span> ج.م'; }
  function val(s) { s = String(s == null ? '' : s).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/[,،\s]/g, ''); if (!/^\d+(\.\d{1,2})?$/.test(s)) return null; return Number(s); }
  function dayName(d) { return d === ymd(0) ? 'النهارده' : d === ymd(1) ? 'إمبارح' : d; }
  function off() { return navigator.onLine === false || (R.LIVE && (!S.token || !CFG.WRITE_URL)); }
  function row(k, v, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><span>' + k + '</span><span>' + v + '</span></div>'; }
  function newKey() { ui.key = R.rnd().slice(0, 24); }
  function fill(pv) {
    var c = pv.closed;
    ui.open = String(pv.open); ui.counted = c ? String(c.counted) : ''; ui.handed = c ? String(c.handed) : ''; ui.note = ''; newKey();
  }
  /* معاينة من غير نت (وضع العرض): من فواتير ومرتجعات الجهاز */
  function sample(day) {
    var cashIn = 0, other = 0, n = 0, out = 0, pending = 0;
    (R.inv ? R.inv.all() : []).forEach(function (x) { if (x.day !== day || x.channel !== 'معرض' || x.shop || x.cancelled) return; n++; if (x.pay === 'كاش') cashIn += x.net; else other += x.net; });
    (R.ret ? R.ret.all() : []).forEach(function (q) { if (q.day !== day) return; if (q.state === 'pending') pending++; else if (q.state === 'approved' && q.method === 'كاش') out += q.refund; });
    return { ok: true, day: day, open: 0, openFrom: 'none', cashIn: cashIn, cashOut: out, expected: cashIn - out, other: other, n: n, pending: pending, closed: null, recent: [] };
  }
  function load(day) {
    ui.day = day; ui.pv = null; ui.err = ''; ui.edit = false; ui.loading = true; R.render();
    var done = function (d) {
      ui.loading = false;
      if (d && d.ok) { ui.pv = d; fill(d); }
      else ui.err = !d ? 'مفيش اتصال. جرّبي تاني.' : d.error === 'forbidden' ? 'الإقفال للمديرة بس.' : d.error === 'structure' ? 'تبويب «إقفال_اليومية» مش موجود أو عناوينه اتغيّرت.' : d.error === 'bad_day' ? 'الإقفال للنهارده أو إمبارح بس.' : 'حصلت مشكلة. جرّبي تاني.';
      if (/^#\/?close/.test(location.hash)) R.render();
    };
    if (!R.LIVE) return setTimeout(function () { done(sample(day)); }, 50);
    R.post(CFG.WRITE_URL, { action: 'closePreview', idToken: S.token, op: { day: day } }).then(done);
  }
  function calc() {
    var pv = ui.pv, open = val(ui.open), counted = val(ui.counted), handed = ui.handed === '' ? 0 : val(ui.handed);
    var expected = open === null ? null : Math.round((open + pv.cashIn - pv.cashOut) * 100) / 100;
    var diff = expected === null || counted === null ? null : Math.round((counted - expected) * 100) / 100;
    return { open: open, counted: counted, handed: handed, expected: expected, diff: diff, left: counted === null || handed === null ? null : Math.round((counted - handed) * 100) / 100 };
  }
  function diffHtml(c) {
    if (c.diff === null) return '<span class="cl-muted">اكتبي العدّ الفعلي</span>';
    if (c.diff === 0) return '<b class="cl-ok">مظبوط</b>';
    return '<b class="' + (c.diff > 0 ? 'cl-up' : 'cl-down') + '">' + (c.diff > 0 ? 'زيادة ' : 'عجز ') + egp(Math.abs(c.diff)) + '</b>';
  }
  function liveParts(c) {
    return {
      'cl-expected': c.expected === null ? '—' : egp(c.expected),
      'cl-diff': diffHtml(c),
      'cl-left': c.left === null || c.left < 0 ? '—' : egp(c.left)
    };
  }
  function problem(c) {
    if (c.open === null) return 'رصيد أول اليوم لازم يبقى رقم.';
    if (c.counted === null) return '';
    if (c.handed === null) return 'المبلغ اللي هيتسلّم لازم يبقى رقم.';
    if (c.handed > c.counted) return 'مينفعش تسلّمي أكتر من اللي في الدرج.';
    if (c.diff !== 0 && !ui.note.trim()) return 'فيه فرق، اكتبي ملاحظة بالسبب.';
    return '';
  }
  function noteHint(c) { return c.diff ? '(لازم لما يكون فيه فرق)' : '(اختياري)'; }
  function dayLabel(d) { if (d === ymd(0)) return 'النهارده'; if (d === ymd(1)) return 'إمبارح'; var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d); return m ? num(Number(m[3])) + '/' + num(Number(m[2])) : d; }
  function summary(cl) {
    return '<section class="card inv-sums r-sum"><h2>اتقفل ' + esc(dayName(cl.day)) + ' <span class="tag2 green">مقفول</span></h2>' +
      row('رصيد أول اليوم', egp(cl.open)) + row('كاش من البيع', egp(cl.cashIn)) + row('كاش خرج في المرتجعات', egp(cl.cashOut)) + row('المتوقع في الدرج', egp(cl.expected), 'tot') +
      row('العدّ الفعلي', egp(cl.counted)) + row('الفرق', diffHtml({ diff: cl.diff })) + row('اتسلّم من الدرج', egp(cl.handed)) + row('فضل في الدرج', egp(cl.left), 'tot') +
      (cl.note ? '<p class="inv-none">ملاحظة: ' + esc(cl.note) + '</p>' : '') +
      '<p class="inv-none">قفلته ' + esc(cl.by) + (cl.at && typeof cl.at === 'number' ? ' الساعة ' + R.timeAr(new Date(cl.at)) : '') + '.</p></section>';
  }
  R.views.close = function (r) {
    var sub = r && r.sub;
    var h = R.head({ title: 'إقفال اليومية', back: true }) + '<main class="view inv day close">';
    if (!isAdmin()) return h + '<p class="empty"><b>الإقفال للمديرة بس</b>البائعة تقدر تشوف «ملخص اليوم».</p></main>';
    if (ui.away) { ui.away = false; ui.day = ''; }
    var day = sub === ymd(1) ? ymd(1) : ymd(0);
    if (ui.day !== day && !ui.loading) { setTimeout(function () { load(day); }, 0); return h + '<p class="empty"><b>بيحمّل…</b></p></main>'; }
    h += '<div class="r-chips"><button class="chip' + (day === ymd(0) ? ' on' : '') + '" data-act="cl-day" data-d="' + ymd(0) + '">النهارده</button><button class="chip' + (day === ymd(1) ? ' on' : '') + '" data-act="cl-day" data-d="' + ymd(1) + '">إمبارح</button></div>';
    if (ui.loading) return h + '<p class="empty"><b>بيحسب أرقام اليوم…</b></p></main>';
    if (ui.err && !ui.pv) return h + '<p class="r-err" role="alert">' + esc(ui.err) + '</p><button class="btn big wide" data-act="cl-reload">جرّبي تاني</button></main>';
    var pv = ui.pv;
    if (pv.closed && !ui.edit) {
      h += summary(pv.closed) + '<button class="btn ghost big wide" data-act="cl-edit">عدّلي الإقفال</button>';
    } else {
      var c = calc(), p = liveParts(c), why = problem(c);
      if (pv.pending) h += '<p class="r-warn" role="note">فيه ' + (pv.pending === 1 ? 'طلب مرتجع واحد مستني' : num(pv.pending) + ' طلبات مرتجع مستنية') + ' قرارك. قرري الأول عشان الكاش اللي خرج يبقى محسوب.</p>';
      h += '<section class="card inv-sums r-sum"><h2>الدرج ' + esc(dayName(pv.day)) + '</h2>' +
        '<label class="cl-field"><span>رصيد أول اليوم (الفكة)</span><input id="cl-open" class="r-in num" inputmode="decimal" autocomplete="off" value="' + esc(ui.open) + '"></label>' +
        '<p class="inv-none">' + (pv.openFrom === 'prev' ? 'من «فضل في الدرج» في آخر إقفال.' : pv.openFrom === 'saved' ? 'زي ما اتسجّل في الإقفال.' : 'مفيش إقفال قبل كده. اكتبي الفكة اللي كانت في الدرج الصبح.') + '</p>' +
        row('كاش من البيع (' + (pv.n === 1 ? 'فاتورة واحدة' : num(pv.n) + ' فواتير') + ')', egp(pv.cashIn)) + row('كاش خرج في المرتجعات', egp(pv.cashOut)) +
        row('المتوقع في الدرج', '<span id="cl-expected">' + p['cl-expected'] + '</span>', 'tot') +
        (pv.other ? '<p class="inv-none">بطاقة ومحفظة وتحويل ' + egp(pv.other) + ' مش في الدرج.</p>' : '') + '</section>' +
        '<section class="card inv-box"><h2>العدّ</h2>' +
        '<label class="cl-field"><span>العدّ الفعلي للدرج</span><input id="cl-counted" class="r-in num" inputmode="decimal" autocomplete="off" placeholder="عدّي الفلوس واكتبي المبلغ" value="' + esc(ui.counted) + '"></label>' +
        '<div class="cl-diff" aria-live="polite">الفرق: <span id="cl-diff">' + p['cl-diff'] + '</span></div>' +
        '<label class="cl-field"><span>هتسلّمي كام من الدرج؟</span><input id="cl-handed" class="r-in num" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(ui.handed) + '"></label>' +
        '<div class="cl-diff">هيفضل في الدرج لبكرة: <span id="cl-left">' + p['cl-left'] + '</span></div>' +
        '<label class="cl-field"><span>ملاحظة <span id="cl-need">' + noteHint(c) + '</span></span><input id="cl-note" class="r-in" type="text" maxlength="200" autocomplete="off" value="' + esc(ui.note) + '"></label></section>';
      h += '<p class="r-err" id="cl-why" role="alert"' + (why || ui.err ? '' : ' hidden') + '>' + esc(why || ui.err) + '</p>';
      if (off()) h += '<p class="r-warn" role="note">الإقفال محتاج اتصال بالنت.</p>';
      h += '<button class="btn big wide" id="cl-send" data-act="cl-send"' + (!why && c.counted !== null && !ui.busy && !off() ? '' : ' disabled') + '>' + (ui.busy ? 'بيتسجّل…' : pv.closed ? 'سجّلي التعديل' : 'اقفلي ' + esc(dayName(pv.day))) + '</button>';
      if (pv.closed) h += '<button class="btn ghost big wide" data-act="cl-cancel">رجوع من غير تعديل</button>';
    }
    if (pv.recent && pv.recent.length) h += '<h3 class="sec-title">آخر الإقفالات</h3>' + pv.recent.map(function (x) {
      return '<div class="t-row cl-row"><div class="t-main"><b>' + esc(dayLabel(x.day)) + '</b><span>عدّ ' + egp(x.counted) + ' · ' + esc(x.by) + '</span></div><div class="t-side">' + diffHtml({ diff: x.diff }) + '</div></div>';
    }).join('');
    return h + '</main>';
  };
  function refreshLive() {
    var c = calc(), p = liveParts(c), why = problem(c), k;
    for (k in p) { var el = document.getElementById(k); if (el) el.innerHTML = p[k]; }
    var nh = document.getElementById('cl-need'); if (nh) nh.textContent = noteHint(c);
    var w = document.getElementById('cl-why'); if (w) { w.textContent = why || ui.err; w.hidden = !(why || ui.err); }
    var b = document.getElementById('cl-send'); if (b) b.disabled = !!why || c.counted === null || ui.busy || off();
  }
  R.inputs.push(function (ev) {
    var t = ev.target, m = { 'cl-open': 'open', 'cl-counted': 'counted', 'cl-handed': 'handed', 'cl-note': 'note' }[t.id];
    if (!m) return false;
    ui[m] = t.value; ui.err = ''; refreshLive(); return true;
  });
  A['cl-day'] = function (b) { R.go('close/' + b.getAttribute('data-d')); };
  A['cl-reload'] = function () { load(ui.day); };
  A['cl-edit'] = function () { ui.edit = true; fill(ui.pv); R.render(); };
  A['cl-cancel'] = function () { ui.edit = false; R.render(); };
  A['cl-send'] = function () {
    var c = calc(); if (problem(c) || c.counted === null || ui.busy) return;
    ui.busy = true; ui.err = ''; R.render();
    var op = { key: ui.key, day: ui.pv.day, open: c.open, counted: c.counted, handed: c.handed || 0, note: ui.note.trim() };
    var done = function (d) {
      ui.busy = false;
      if (d && d.ok) {
        ui.pv.closed = d.close; ui.edit = false; ui.pv.recent = [d.close].concat((ui.pv.recent || []).filter(function (x) { return x.id !== d.close.id; })).slice(0, 7);
        R.toast(d.edited ? 'الإقفال اتعدّل.' : 'اليوم اتقفل.'); newKey();
      } else ui.err = !d ? 'مفيش اتصال. اضغطي تاني، مش هيتسجّل مرتين.' : d.error === 'note_required' ? 'فيه فرق، اكتبي ملاحظة بالسبب.' : d.error === 'bad_handed' ? 'مينفعش تسلّمي أكتر من اللي في الدرج.' : d.error === 'busy' ? 'السيستم مشغول ثانية. اضغطي تاني.' : d.error === 'bad_day' ? 'الإقفال للنهارده أو إمبارح بس.' : 'ما اتسجّلش (' + esc(d.error || 'خطأ') + '). اضغطي تاني.';
      R.render();
    };
    if (!R.LIVE) return setTimeout(function () { var x = { id: 'DC-' + op.day.replace(/-/g, ''), day: op.day, open: c.open, cashIn: ui.pv.cashIn, cashOut: ui.pv.cashOut, expected: c.expected, counted: c.counted, diff: c.diff, other: ui.pv.other, n: ui.pv.n, handed: op.handed, left: c.left, by: (S.data.user && S.data.user.name) || '', at: Date.now(), note: op.note }; done({ ok: true, close: x, edited: !!ui.pv.closed }); }, 50);
    R.post(CFG.WRITE_URL, { action: 'close', idToken: S.token, op: op }).then(done);
  };
  /* كل دخول للشاشة من برّه بيجيب الأرقام من جديد: الخروج بيعلّم، والدخول اللي بعده بيحمّل */
  window.addEventListener('hashchange', function () { if (!/^#\/?close/.test(location.hash) && !ui.busy) ui.away = true; });
  /* زرار في «ملخص اليوم» */
  R.closeButton = function (back) {
    if (!isAdmin()) return '';
    return '<button class="btn big wide" data-act="nav" data-to="close/' + ymd(back || 0) + '">إقفال ' + (back ? 'إمبارح' : 'اليوم') + '</button>';
  };
});
