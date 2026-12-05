/* الاستبدال والمرتجع وإلغاء فاتورة المعرض.
   البائعة بتسجّل الطلب، والمدير بيوافق أو يرفض؛ طلب المدير نفسه بيتنفذ على طول. المخزون والحسابات بتتغير بعد الموافقة بس (المحرك).
   القواعد (١٤ يوم، الفئات الممنوعة، الأسباب) جاية من سكريبت الكتابة، وكل الفحوصات بتتعاد هناك. */
(window.RENO_EXT = window.RENO_EXT || []).push(function (R) {
  'use strict';
  var S = R.S, CFG = R.CFG, esc = R.esc, num = R.num, A = R.acts;
  var $ = function (s) { return document.querySelector(s); };
  var ic = function (d) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var IX = { swap: ic('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'), x: ic('<path d="M6 6l12 12M18 6L6 18"/>'), plus: ic('<path d="M12 5v14M5 12h14"/>'), minus: ic('<path d="M5 12h14"/>'),
    check: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), clock: ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'), printer: ic('<path d="M7 8V4h10v4M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="6" rx="1"/>'), go: ic('<path d="M15 6l-6 6 6 6"/>') };
  var SHOWROOM = 'معرض', CASH = 'كاش', BANK = 'محفظة إلكترونية';
  var TYPES = { exchange: 'استبدال', defect: 'قطعة معيوبة', cancel: 'إلغاء الفاتورة', '': 'مرتجع' };
  var STATES = { pending: ['مستني المدير', 'low'], approved: ['اتنفّذ', 'ok'], rejected: ['اترفض', 'out'], other: ['متسجّل', 'low'] };
  var DEF = { days: 14, blocked: ['لانجري'], reasons: { exchange: ['مقاس غير مناسب', 'غير مطابق للوصف', 'تغيير رأي'] } };
  var REASON_AR = { 'مقاس غير مناسب': 'المقاس', 'غير مطابق للوصف': 'مش زي الصورة', 'تغيير رأي': 'غيّرت رأيها' };
  var ERR = { forbidden: 'الطلب ده مش من صلاحياتك.', no_order: 'الفاتورة مش موجودة في الدفتر.', not_showroom: 'الاستبدال من التطبيق لفواتير المعرض بس.', order_closed: 'الفاتورة ملغاة أو مرتجعة قبل كده.',
    not_in_order: 'القطعة دي مش في الفاتورة.', over_returned: 'الكمية أكتر من الباقي في الفاتورة.', nothing_left: 'مفيش قطع باقية في الفاتورة.', no_rep: 'اختاري البديل الأول.', unknown_barcode: 'باركود البديل مش موجود.',
    inactive: 'صنف البديل موقوف.', over_stock: 'البديل رصيده مش كفاية.', no_return: 'الطلب ده مش موجود.', return_edited: 'بيانات الطلب اتغيّرت في الشيت. سجّلي طلب جديد.', busy: 'السيرفر مشغول. جرّبي تاني بعد ثواني.',
    rate: 'طلبات كتير ورا بعض. استني دقيقة.', structure: 'تبويب المرتجعات في الشيت اتغيّر. كلّمي المدير.', bad_token: 'سجّلي الدخول من جديد.', no_token: 'سجّلي الدخول من جديد.', not_allowed: 'الحساب ده مش مسموح له.' };

  function egp(n) { return '<span class="num">' + num(n) + '</span> ج.م'; }
  function ltr(t) { return '<span class="ltr-n" dir="ltr">' + esc(t) + '</span>'; }
  function pieces(n) { return n === 1 ? 'قطعة واحدة' : n === 2 ? 'قطعتين' : num(n) + (n <= 10 ? ' قطع' : ' قطعة'); }
  function isAdmin() { return !!(S.data && S.data.user && S.data.user.role === 'Admin'); }
  function rules() { var r = (R.load('reno_meta') || {}).returns || {}; return { days: r.days || DEF.days, blocked: r.blocked || DEF.blocked, reasons: (r.reasons && r.reasons.exchange) || DEF.reasons.exchange }; }
  function item(b) { return (S.byBarcode || {})[String(b || '').toUpperCase()] || null; }
  function label(b, name) { var it = item(b); return { n: (it && it.n) || name || String(b), s: (it && it.s) || '' }; }
  function today() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function dayAr(day) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day || ''); return m ? num(Number(m[3])) + '/' + num(Number(m[2])) : ''; }

  /* ---------- الطلبات ---------- */
  function ret(r) {
    return { rt: String(r[0] || ''), day: String(r[1] || ''), order: String(r[2] || ''), type: String(r[3] || ''), state: String(r[4] || 'other'), reason: String(r[5] || ''), refund: Number(r[6]) || 0,
      method: String(r[7] || ''), seller: String(r[8] || ''), items: r[9] || [], rep: r[10] || [], flags: String(r[11] || ''), note: String(r[12] || ''), by: String(r[13] || '') };
  }
  /* اللي اتسجّل أو اتقرر من الجهاز ده في آخر ١٠ دقايق بيفضل ظاهر لحد ما السيرفر يرجّعه (القراءة بتتأخر لحد دقيقة) */
  function local() { var now = Date.now(); return (R.load('reno_ret_local') || []).filter(function (x) { return x && now - x.at < 600000; }); }
  function remember(x) { var l = local().filter(function (y) { return y.rt !== x.rt; }); x.at = Date.now(); l.push(x); R.store('reno_ret_local', l.slice(-20)); }
  function all() {
    var list = ((S.data && S.data.returns) || []).map(ret), by = {};
    list.forEach(function (q) { by[q.rt] = q; });
    local().forEach(function (x) {
      var q = by[x.rt];
      if (!q && x.row) { q = ret(x.row); list.push(q); by[q.rt] = q; }
      if (q && x.state && q.state === 'pending' && x.state !== 'pending') { q.state = x.state; q.by = x.by || q.by; if (x.method) q.method = x.method; if (x.state === 'rejected') q.refund = 0; }
    });
    return list;
  }
  function forOrder(no) { return all().filter(function (q) { return q.order === no; }); }
  function findRet(rt) { var l = all(); for (var i = 0; i < l.length; i++) if (l[i].rt === rt) return l[i]; return null; }
  function findOrder(no) { return R.inv ? R.inv.find(no) : null; }
  function invNo(no) { var o = findOrder(no); return (o && o.inv) || no; }

  /* لكل صنف في الفاتورة: المباع، اللي رجع قبل كده، الباقي، والقيمة المدفوعة فيه بعد الخصم */
  function sold(o) {
    var by = {}, order = [], lineDisc = 0, base = 0;
    (o.lines || []).forEach(function (l) {
      var b = String(l[0]).toUpperCase(), q = Number(l[2]) || 0, net = q * (Number(l[3]) || 0) - (Number(l[4]) || 0);
      if (!by[b]) { by[b] = { b: b, name: String(l[1] || ''), q: 0, net: 0, back: 0 }; order.push(b); }
      by[b].q += q; by[b].net += net; lineDisc += Number(l[4]) || 0; base += net;
    });
    var inv = Math.max(0, (o.disc || 0) - lineDisc), k = base > 0 ? Math.max(0, base - inv) / base : 0;
    forOrder(o.no).forEach(function (q) { if (q.state !== 'rejected') q.items.forEach(function (it) { var e = by[String(it[0]).toUpperCase()]; if (e) e.back += Number(it[1]) || 0; }); });
    return order.map(function (b) { var e = by[b]; e.v = e.net * k; e.left = Math.max(0, e.q - e.back); return e; });
  }
  function valueOf(e, q) { return e.q ? Math.round(e.v * q / e.q) : 0; }
  function can(o) { return !!o && o.channel === SHOWROOM && !o.shop && !o.cancelled && !o.returned && sold(o).some(function (e) { return e.left > 0; }); }
  function flagsOf(o, taken) {
    var r = rules(), f = [], m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(o.day || '');
    var age = m ? Math.round((new Date().setHours(0, 0, 0, 0) - new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime()) / 86400000) : 999;
    if (age > r.days) f.push('بعد ' + r.days + ' يوم');
    var cats = (S.data && S.data.cats) || {};
    if (taken.some(function (b) { var it = item(b); return it && r.blocked.indexOf(String(cats[it.m] || '').replace(/[‪-‮‎‏]/g, '')) >= 0; })) f.push(r.blocked.join('، '));
    return f;
  }

  /* ---------- شاشة الطلب ---------- */
  var ui = fresh('');
  function fresh(id) { return { id: id, type: 'exchange', reason: '', take: {}, rep: [], wantRep: true, method: '', note: '', q: '', busy: false, err: '', done: null, key: '' }; }
  function calc(o) {
    var rows = sold(o), back = 0, n = 0, taken = [];
    rows.forEach(function (e) { var q = ui.type === 'cancel' ? e.left : Math.min(ui.take[e.b] || 0, e.left); e.take = q; if (q > 0) { back += valueOf(e, q); n += q; taken.push(e.b); } });
    var rep = ui.type === 'cancel' || (ui.type === 'defect' && !ui.wantRep) ? [] : ui.rep, repTotal = 0, over = false;
    rep.forEach(function (l) { var it = item(l.b); repTotal += (it ? it.p : 0) * l.q; if (it && l.q > it.q && !isAdmin()) over = true; });
    var needRep = ui.type === 'exchange' || (ui.type === 'defect' && ui.wantRep);
    var ok = n > 0 && !over && (ui.type !== 'exchange' || !!ui.reason) && (!needRep || rep.length > 0);
    return { rows: rows, back: back, n: n, taken: taken, rep: rep, repTotal: repTotal, diff: repTotal - back, needRep: needRep, ok: ok, over: over, flags: flagsOf(o, taken),
      method: ui.method || (o.pay === CASH ? CASH : BANK) };
  }
  function repRows(c) {
    return c.rep.map(function (l) {
      var it = item(l.b), x = label(l.b);
      return '<div class="inv-line"><div><b dir="auto">' + esc(x.n) + '</b><span>' + (x.s ? 'مقاس ' + esc(x.s) + '، ' : '') + egp(it ? it.p : 0) + (it && l.q > it.q ? '، <span class="r-bad">المتاح ' + num(Math.max(0, it.q)) + '</span>' : '') + '</span></div>' +
        '<div class="stepper"><button data-act="r-rep-dec" data-b="' + esc(l.b) + '" aria-label="قلّل">' + IX.minus + '</button><span class="num">' + num(l.q) + '</span><button data-act="r-rep-inc" data-b="' + esc(l.b) + '" aria-label="زوّد">' + IX.plus + '</button></div></div>';
    }).join('');
  }
  function found() {
    var q = ui.q.trim().toLowerCase(); if (q.length < 2) return '';
    var out = [], all2 = (S.data && S.data.items) || [];
    for (var i = 0; i < all2.length && out.length < 6; i++) {
      var it = item(all2[i][0]); if (!it) continue;
      if ((it.n + ' ' + it.b + ' ' + it.m + ' ' + it.s).toLowerCase().indexOf(q) < 0) continue;
      out.push('<button class="r-pick" data-act="r-rep-add" data-b="' + esc(it.b) + '"' + (it.q <= 0 && !isAdmin() ? ' disabled' : '') + '><span><b dir="auto">' + esc(it.n) + '</b><small>مقاس ' + esc(it.s) + ' · ' + ltr(it.b) + ' · ' + (it.q > 0 ? 'متاح ' + num(it.q) : 'خلص') + '</small></span><span>' + egp(it.p) + '</span></button>');
    }
    return out.join('') || '<p class="inv-none">مفيش صنف بالاسم أو الباركود ده.</p>';
  }
  function summary(o, c) {
    var row = function (k, v, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><span>' + k + '</span><span>' + v + '</span></div>'; }, h = '';
    h += row('قيمة اللي راجع، ' + pieces(c.n), egp(c.back));
    if (c.rep.length) {
      h += row('قيمة البديل', egp(c.repTotal));
      h += c.diff > 0 ? row('العميلة تدفع الفرق', egp(c.diff), 'tot') : c.diff < 0 ? row('نرجّع للعميلة الفرق', egp(-c.diff), 'tot') : row('الفرق', 'مفيش فرق', 'tot');
    } else h += row('يرجع للعميلة', egp(c.back), 'tot');
    return '<section class="card inv-sums r-sum"><h2>بعد الموافقة</h2>' + h +
      '<p class="inv-none">' + (ui.type === 'defect' ? 'القطعة هتتسجّل تالف ومش هترجع رصيد يتباع.' : 'القطع اللي راجعة هترجع المخزون.') +
      (c.rep.length ? ' والبديل هيتسجّل فاتورة جديدة مربوطة بالفاتورة دي.' : ' والمبلغ ' + (c.method === CASH ? 'كاش من الدرج.' : 'على الحساب البنكي.')) + '</p></section>';
  }
  function viewForm(id) {
    if (ui.id !== id) ui = fresh(id);
    var o = findOrder(id), head = R.head({ title: 'استبدال / مرتجع', back: true });
    if (!o) return head + '<main class="view inv"><p class="empty"><b>الفاتورة دي مش في القائمة</b>ممكن تكون أقدم من المدة المعروضة، أو مش من فواتيرك.</p><button class="btn wide" data-act="nav" data-to="inv">كل الفواتير</button></main>';
    if (ui.done) return head + viewDone(o);
    if (!can(o)) return head + '<main class="view inv"><p class="empty"><b>الفاتورة دي مفيهاش حاجة تترجّع</b>' + (o.channel !== SHOWROOM || o.shop ? 'الاستبدال من التطبيق لفواتير المعرض بس.' : o.cancelled || o.returned ? 'الفاتورة ملغاة أو مرتجعة.' : 'كل قطعها رجعت قبل كده.') + '</p>' +
      '<button class="btn wide" data-act="back">رجوع للفاتورة</button></main>';
    var c = calc(o), r = rules(), admin = isAdmin(), off = navigator.onLine === false || (R.LIVE && (!S.token || !CFG.WRITE_URL));
    var lines = c.rows.filter(function (e) { return e.left > 0; }).map(function (e) {
      var x = label(e.b, e.name);
      return '<div class="inv-line"><div><b dir="auto">' + esc(x.n) + '</b><span>' + (x.s ? 'مقاس ' + esc(x.s) + '، ' : '') + 'الباقي ' + num(e.left) + (e.back ? ' من ' + num(e.q) : '') + '، القطعة ' + egp(valueOf(e, 1)) + '</span></div>' +
        (ui.type === 'cancel' ? '<b class="num">' + num(e.left) + '</b>' :
          '<div class="stepper"><button data-act="r-dec" data-b="' + esc(e.b) + '" aria-label="قلّل">' + IX.minus + '</button><span class="num">' + num(e.take) + '</span><button data-act="r-inc" data-b="' + esc(e.b) + '" aria-label="زوّد">' + IX.plus + '</button></div>') + '</div>';
    }).join('');
    var h = head + '<main class="view inv ret">' +
      '<section class="card inv-box"><h2>فاتورة ' + ltr(o.inv || o.no) + '، ' + dayAr(o.day) + (o.name ? '، ' + esc(o.name) : '') + '</h2>' +
      '<div class="seg r-seg" role="tablist">' + ['exchange', 'defect', 'cancel'].map(function (t) { return '<button data-act="r-type" data-t="' + t + '" role="tab"' + (ui.type === t ? ' class="on" aria-selected="true"' : '') + '>' + TYPES[t] + '</button>'; }).join('') + '</div>' +
      '<p class="inv-none">' + (ui.type === 'exchange' ? 'القطعة سليمة والعميلة هتاخد بديل. الفرق بيتحسب في الاتجاهين.' : ui.type === 'defect' ? 'القطعة فيها عيب أو تالفة: بديل أو استرداد الفلوس.' : 'الفاتورة اتسجّلت غلط: كل القطع ترجع والمبلغ يرجع.') + '</p></section>' +
      '<section class="card inv-box"><h2>' + (ui.type === 'cancel' ? 'القطع اللي هترجع' : 'القطعة اللي راجعة') + '</h2>' + lines + '</section>';
    if (ui.type === 'exchange') h += '<section class="card inv-box"><h2>السبب</h2><div class="r-chips">' + r.reasons.map(function (x) { return '<button class="chip' + (ui.reason === x ? ' on' : '') + '" data-act="r-reason" data-r="' + esc(x) + '">' + esc(REASON_AR[x] || x) + '</button>'; }).join('') + '</div></section>';
    if (ui.type === 'defect') h += '<section class="card inv-box"><h2>العميلة هتاخد</h2><div class="r-chips"><button class="chip' + (ui.wantRep ? ' on' : '') + '" data-act="r-want" data-v="1">بديل</button><button class="chip' + (!ui.wantRep ? ' on' : '') + '" data-act="r-want" data-v="0">فلوسها</button></div></section>';
    if (c.needRep) h += '<section class="card inv-box"><h2>البديل</h2>' + (repRows(c) || '<p class="inv-none">اكتبي اسم الصنف أو الباركود، أو امسحيه بالقارئ.</p>') +
      '<input id="r-q" class="r-in" type="search" inputmode="search" autocomplete="off" placeholder="بحث عن البديل بالاسم أو الباركود" value="' + esc(ui.q) + '" aria-label="بحث عن البديل"><div id="r-found">' + found() + '</div></section>';
    else if (ui.type !== 'exchange') h += '<section class="card inv-box"><h2>المبلغ يرجع</h2><div class="r-chips"><button class="chip' + (c.method === CASH ? ' on' : '') + '" data-act="r-method" data-m="' + CASH + '">كاش من الدرج</button><button class="chip' + (c.method === BANK ? ' on' : '') + '" data-act="r-method" data-m="' + BANK + '">على الحساب البنكي</button></div></section>';
    h += '<section class="card inv-box"><h2>ملاحظة (اختياري)</h2><input id="r-note" class="r-in" type="text" maxlength="160" autocomplete="off" value="' + esc(ui.note) + '" aria-label="ملاحظة"></section>';
    if (c.n) h += summary(o, c);
    if (c.flags.length && c.n) h += '<p class="r-warn" role="note"><b>خارج السياسة: ' + esc(c.flags.join('، ')) + '.</b> ' + (admin ? 'هيتسجّل استثناء باسمك.' : 'الطلب هيتبعت، والمدير بس هو اللي يقدر يعدّيه.') + '</p>';
    if (ui.err) h += '<p class="r-err" role="alert">' + esc(ui.err) + '</p>';
    if (off) h += '<p class="r-warn" role="note">الاستبدال محتاج اتصال بالنت ودخول شغّال.</p>';
    return h + '<button class="btn big wide" data-act="r-send"' + (c.ok && !ui.busy && !off ? '' : ' disabled') + '>' + (ui.busy ? 'بيتسجّل…' : admin ? 'نفّذ دلوقتي' : 'ابعتي الطلب للمدير') + '</button></main>';
  }
  function viewDone(o) {
    var d = ui.done, ok = d.state === 'approved', rej = d.state === 'rejected';
    var say = ok ? (d.diff > 0 ? 'حصّلي من العميلة ' + egp(d.diff) + '.' : d.diff < 0 ? 'رجّعي للعميلة ' + egp(-d.diff) + (d.method === BANK && !d.rep ? ' على الحساب البنكي.' : ' كاش.') : 'من غير فرق.') +
      (d.rep && d.rep.orderNo ? ' فاتورة البديل ' + ltr(d.rep.orderNo) + '.' : '') : rej ? 'المدير رفض الطلب ده.' : 'المدير هيجيله تنبيه. المخزون والحسابات مش هيتغيروا غير بعد موافقته.';
    return '<main class="view inv ret"><section class="card r-done ' + (ok ? 'ok' : rej ? 'no' : 'wait') + '"><span class="r-ico">' + (ok ? IX.check : rej ? IX.x : IX.clock) + '</span>' +
      '<h2>' + (ok ? 'اتنفّذ' : rej ? 'اترفض' : 'الطلب اتبعت للمدير') + '</h2><p>' + say + '</p><p class="inv-none">رقم الطلب ' + ltr(d.rt) + '</p></section>' +
      (ok ? '<button class="btn big wide" data-act="r-print" data-rt="' + esc(d.rt) + '">' + IX.printer + 'طباعة إيصال الاستبدال</button>' : '') +
      '<button class="btn ghost big wide" data-act="nav" data-to="inv/' + encodeURIComponent(o.id) + '">رجوع للفاتورة</button></main>';
  }
  function errText(d) { var t = ERR[d.error] || 'حصلت مشكلة في التسجيل. جرّبي تاني.'; if (d.error === 'over_returned' && d.detail && d.detail.left != null) t += ' الباقي ' + num(d.detail.left) + '.'; return t; }
  function send() {
    var o = findOrder(ui.id); if (!o || ui.busy) return;
    var c = calc(o); if (!c.ok) return;
    var op = { key: ui.key || (ui.key = R.rnd().slice(0, 24)), at: Date.now(), order: o.no, type: ui.type, reason: ui.type === 'exchange' ? ui.reason : '', note: ui.note.trim(),
      items: c.rows.filter(function (e) { return e.take > 0; }).map(function (e) { return { b: e.b, q: e.take }; }), rep: c.rep.map(function (l) { return { b: l.b, q: l.q }; }) };
    if (!c.rep.length) op.refundMethod = c.method;
    var keep = function (d) {
      ui.busy = false;
      if (!d) ui.err = 'مفيش اتصال بالسيرفر. الطلب ما اتسجّلش، جرّبي تاني.';
      else if (!d.ok) { ui.err = errText(d); if (d.error !== 'busy' && d.error !== 'rate') ui.key = ''; }
      else {
        if (d.repTotal == null) d.repTotal = c.repTotal; if (d.diff == null) d.diff = c.diff; if (!d.method) d.method = c.method;
        ui.done = d;
        remember({ rt: d.rt, state: d.state, method: d.method, by: d.state === 'approved' ? 'وافق: ' + ((S.data.user && S.data.user.name) || '') : '',
          row: [d.rt, today(), o.no, ui.type === 'cancel' ? 'cancel' : ui.type, d.state, op.reason, d.refund, d.method, (S.data.user && S.data.user.name) || '', op.items.map(function (i) { var e = c.rows.filter(function (x) { return x.b === i.b; })[0]; return [i.b, i.q, valueOf(e, i.q)]; }), op.rep.map(function (l) { return [l.b, l.q]; }), c.flags.join('، '), op.note, ''] });
        if (R.LIVE) R.refresh();
      }
      R.render();
    };
    ui.busy = true; ui.err = ''; R.render();
    if (!R.LIVE) return setTimeout(function () { keep({ ok: true, rt: 'RT-' + op.key.slice(0, 8).toUpperCase(), state: isAdmin() ? 'approved' : 'pending', refund: c.back, method: c.method, repTotal: c.repTotal, diff: c.diff }); }, 300);
    R.post(CFG.WRITE_URL, { action: 'return', idToken: S.token, op: op }).then(keep);
  }

  /* ---------- القائمة والتفاصيل ---------- */
  var one = { rt: '', method: '', busy: false, err: '' };
  function badge(q) { var s = STATES[q.state] || STATES.other; return '<span class="badge ' + s[1] + '">' + s[0] + '</span>'; }
  function rowOf(q) {
    var n = 0; q.items.forEach(function (i) { n += Number(i[1]) || 0; });
    return '<button class="card r-row" data-act="r-open" data-rt="' + esc(q.rt) + '"><span><b>' + TYPES[q.type] + '، ' + pieces(n) + '</b><small>فاتورة ' + ltr(invNo(q.order)) + ' · ' + dayAr(q.day) + (q.seller ? ' · ' + esc(q.seller) : '') + '</small></span>' + badge(q) + '</button>';
  }
  function viewList() {
    var l = all().slice().reverse(), wait = l.filter(function (q) { return q.state === 'pending'; }), rest = l.filter(function (q) { return q.state !== 'pending'; });
    return R.head({ title: 'الاستبدال والمرتجع', back: true }) + '<main class="view inv ret">' +
      (l.length ? '' : '<p class="empty"><b>مفيش طلبات استبدال أو مرتجع</b>الطلب بيتسجّل من تفاصيل فاتورة المعرض.</p>') +
      (wait.length ? '<h3 class="sec-title">' + (isAdmin() ? 'مستني موافقتك' : 'مستني المدير') + '</h3>' + wait.map(rowOf).join('') : '') +
      (rest.length ? '<h3 class="sec-title">اللي اتقرر</h3>' + rest.map(rowOf).join('') : '') + '</main>';
  }
  function repTotalOf(q) { var t = 0; q.rep.forEach(function (l) { var it = item(l[0]); t += (it ? it.p : 0) * (Number(l[1]) || 0); }); return t; }
  function viewOne(rt) {
    var q = findRet(rt), head = R.head({ title: 'طلب ' + (q ? TYPES[q.type] : ''), back: true });
    if (!q) return head + '<main class="view inv"><p class="empty"><b>الطلب ده مش في القائمة</b>ممكن يكون قديم أو مش من فواتيرك.</p><button class="btn wide" data-act="nav" data-to="rets">كل الطلبات</button></main>';
    if (one.rt !== rt) one = { rt: rt, method: '', busy: false, err: '' };
    var admin = isAdmin(), wait = q.state === 'pending', repT = repTotalOf(q), diff = repT - q.refund, method = one.method || q.method || CASH;
    var line = function (b, qty, right) { var x = label(b); return '<div class="inv-line"><div><b dir="auto">' + esc(x.n) + '</b><span>' + (x.s ? 'مقاس ' + esc(x.s) + '، ' : '') + ltr(b) + ' × <span class="num">' + num(qty) + '</span></span></div><b>' + right + '</b></div>'; };
    var sum = function (k, v, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><span>' + k + '</span><span>' + v + '</span></div>'; };
    var h = head + '<main class="view inv ret"><section class="card inv-box"><div class="r-top"><h2>' + TYPES[q.type] + ' · ' + ltr(q.rt) + '</h2>' + badge(q) + '</div>' +
      '<p class="inv-note">فاتورة ' + ltr(invNo(q.order)) + '، ' + dayAr(q.day) + (q.seller ? '، سجّله ' + esc(q.seller) : '') + (q.reason ? '، السبب: ' + esc(REASON_AR[q.reason] || q.reason) : '') + '</p>' +
      (q.note ? '<p class="inv-none">' + esc(q.note) + '</p>' : '') + (q.by ? '<p class="inv-none">' + esc(q.by) + '</p>' : '') +
      (findOrder(q.order) ? '<button class="r-link" data-act="nav" data-to="inv/' + encodeURIComponent(q.order) + '">فتح الفاتورة ' + IX.go + '</button>' : '') + '</section>' +
      (q.flags ? '<p class="r-warn" role="note"><b>خارج السياسة: ' + esc(q.flags) + '.</b>' + (wait ? ' موافقتك هي الاستثناء.' : '') + '</p>' : '') +
      '<section class="card inv-box"><h2>اللي راجع</h2>' + q.items.map(function (i) { return line(i[0], i[1], egp(i[2])); }).join('') + '</section>' +
      (q.rep.length ? '<section class="card inv-box"><h2>البديل</h2>' + q.rep.map(function (l) { var it = item(l[0]); return line(l[0], l[1], egp((it ? it.p : 0) * l[1])); }).join('') + '</section>' : '') +
      '<section class="card inv-sums">' + sum('قيمة اللي راجع', egp(q.refund)) + (q.rep.length ? sum('قيمة البديل', egp(repT)) + (diff > 0 ? sum('العميلة تدفع الفرق', egp(diff), 'tot') : diff < 0 ? sum('يرجع للعميلة الفرق', egp(-diff), 'tot') : sum('الفرق', 'مفيش فرق', 'tot')) :
        sum(q.state === 'rejected' ? 'المبلغ' : 'يرجع للعميلة، ' + (method === CASH ? 'كاش' : 'على الحساب البنكي'), egp(q.refund), 'tot')) + '</section>';
    if (wait && admin) {
      if (!q.rep.length) h += '<section class="card inv-box"><h2>المبلغ يرجع</h2><div class="r-chips"><button class="chip' + (method === CASH ? ' on' : '') + '" data-act="r-one-method" data-m="' + CASH + '">كاش من الدرج</button><button class="chip' + (method === BANK ? ' on' : '') + '" data-act="r-one-method" data-m="' + BANK + '">على الحساب البنكي</button></div></section>';
      h += '<section class="card inv-box"><h2>سبب الرفض (لو هترفض)</h2><input id="r-why" class="r-in" type="text" maxlength="120" autocomplete="off" aria-label="سبب الرفض"></section>' +
        (one.err ? '<p class="r-err" role="alert">' + esc(one.err) + '</p>' : '') +
        '<div class="r-two"><button class="btn big" data-act="r-ok"' + (one.busy ? ' disabled' : '') + '>' + (one.busy ? 'بيتسجّل…' : 'موافقة') + '</button><button class="btn ghost big r-no" data-act="r-no"' + (one.busy ? ' disabled' : '') + '>رفض</button></div>';
    } else if (wait) h += '<p class="r-warn" role="note">الطلب مستني موافقة المدير. المخزون والحسابات لسه زي ما هم.</p>';
    if (q.state === 'approved') h += '<button class="btn big wide" data-act="r-print" data-rt="' + esc(q.rt) + '">' + IX.printer + 'طباعة إيصال الاستبدال</button>';
    return h + '</main>';
  }
  function decide(approve) {
    var q = findRet(one.rt); if (!q || one.busy) return;
    var why = ($('#r-why') || {}).value || '', method = one.method || q.method;
    var keep = function (d) {
      one.busy = false;
      if (!d) one.err = 'مفيش اتصال بالسيرفر. القرار ما اتسجّلش.';
      else if (!d.ok) one.err = errText(d);
      else {
        remember({ rt: q.rt, state: d.state, method: d.method || method, by: (d.state === 'approved' ? 'وافق: ' : 'رفض: ') + ((S.data.user && S.data.user.name) || '') + (d.state === 'rejected' && why ? ' — ' + why : '') });
        R.toast(d.state === 'approved' ? 'اتوافق على الطلب. المحرك هيرجّع القطع للمخزون في دقايق.' : d.state === 'rejected' ? 'الطلب اترفض.' : 'الطلب اتقرر قبل كده.');
        if (R.LIVE) R.refresh();
      }
      R.render();
    };
    one.busy = true; one.err = ''; R.render();
    if (!R.LIVE) return setTimeout(function () { keep({ ok: true, rt: q.rt, state: approve ? 'approved' : 'rejected' }); }, 300);
    R.post(CFG.WRITE_URL, { action: 'returnDecide', idToken: S.token, op: { rt: q.rt, approve: approve, why: why, refundMethod: q.rep.length ? '' : method } }).then(keep);
  }

  R.views.ret = function (r) { return viewForm(decodeURIComponent(r.sub || '')); };
  R.views.rets = function (r) { return r.sub ? viewOne(decodeURIComponent(r.sub)) : viewList(); };

  /* ---------- الأفعال ---------- */
  function addRep(b) {
    var it = item(b); if (!it) return 'الباركود ' + b + ' مش موجود في الأصناف.';
    var l = ui.rep.filter(function (x) { return x.b === it.b; })[0];
    if (!isAdmin() && (l ? l.q + 1 : 1) > it.q) return it.q > 0 ? 'المتاح من الصنف ده ' + num(it.q) + ' بس.' : 'الصنف ده خلص.';
    if (l) l.q++; else ui.rep.push({ b: it.b, q: 1 });
    return '';
  }
  A['r-new'] = function (b) { var id = b.getAttribute('data-id'); ui = fresh(id); ui.type = b.getAttribute('data-t') || 'exchange'; R.go('ret/' + encodeURIComponent(id)); };
  A['r-type'] = function (b) { ui.type = b.getAttribute('data-t'); ui.err = ''; R.render(); };
  A['r-reason'] = function (b) { ui.reason = b.getAttribute('data-r'); R.render(); };
  A['r-want'] = function (b) { ui.wantRep = b.getAttribute('data-v') === '1'; R.render(); };
  A['r-method'] = function (b) { ui.method = b.getAttribute('data-m'); R.render(); };
  A['r-inc'] = function (b) { var o = findOrder(ui.id), k = b.getAttribute('data-b'), e = o && sold(o).filter(function (x) { return x.b === k; })[0]; if (e && (ui.take[k] || 0) < e.left) { ui.take[k] = (ui.take[k] || 0) + 1; R.render(); } };
  A['r-dec'] = function (b) { var k = b.getAttribute('data-b'); if (ui.take[k] > 0) { ui.take[k]--; R.render(); } };
  A['r-rep-add'] = function (b) { var m = addRep(b.getAttribute('data-b')); if (m) return R.toast(m); ui.q = ''; R.render(); };
  A['r-rep-inc'] = function (b) { var m = addRep(b.getAttribute('data-b')); if (m) return R.toast(m); R.render(); };
  A['r-rep-dec'] = function (b) { var k = b.getAttribute('data-b'); ui.rep = ui.rep.map(function (l) { return l.b === k ? { b: l.b, q: l.q - 1 } : l; }).filter(function (l) { return l.q > 0; }); R.render(); };
  A['r-send'] = send;
  A['r-open'] = function (b) { R.go('rets/' + encodeURIComponent(b.getAttribute('data-rt'))); };
  A['r-one-method'] = function (b) { one.method = b.getAttribute('data-m'); R.render(); };
  A['r-ok'] = function () { decide(true); };
  A['r-no'] = function () { decide(false); };
  A['r-print'] = function (b) {
    var q = findRet(b.getAttribute('data-rt')); if (!q) return R.toast('الطلب ده مش في القائمة.');
    var o = findOrder(q.order);
    R.receipt.printReturn({ rt: q.rt, inv: (o && o.inv) || q.order, day: q.day, type: TYPES[q.type], seller: q.seller, name: (o && o.name) || '', refund: q.refund, repTotal: repTotalOf(q), method: q.method,
      back: q.items.map(function (i) { var x = label(i[0]); return { name: x.n, size: x.s, qty: i[1], value: i[2] }; }),
      rep: q.rep.map(function (l) { var it = item(l[0]), x = label(l[0]); return { name: x.n, size: x.s, qty: l[1], price: it ? it.p : 0 }; }) });
  };
  R.inputs.push(function (ev) {
    var t = ev.target;
    if (t.id === 'r-q') { ui.q = t.value; var f = $('#r-found'); if (f) f.innerHTML = found(); return true; }
    if (t.id === 'r-note') { ui.note = t.value; return true; }
    return false;
  });
  /* قارئ الباركود بسلك في شاشة الطلب: بيضيف البديل (نفس طريقة شاشة البيع) */
  var wedge = { buf: '', last: 0 };
  document.addEventListener('keydown', function (e) {
    if (!/^#\/?ret\//.test(location.hash) || ui.done || e.ctrlKey || e.altKey || e.metaKey) return;
    var now = Date.now(), c = e.code || '';
    if (e.key === 'Enter') {
      var code = wedge.buf, fast = code.length >= 6 && now - wedge.last <= 80; wedge.buf = '';
      if (!fast || !/^[A-Z]{2}\d{6}$/.test(code)) return;
      e.preventDefault(); e.stopPropagation();
      var o = findOrder(ui.id); if (!o || !calc(o).needRep) return R.toast('اختاري «استبدال» أو «بديل» الأول.');
      var m = addRep(code); ui.q = ''; R.render(); R.toast(m || 'اتضاف البديل: ' + label(code).n);
      return;
    }
    var ch = /^Key[A-Z]$/.test(c) ? c.slice(3) : /^(Digit|Numpad)\d$/.test(c) ? c.slice(-1) : '';
    if (!ch) { wedge.buf = ''; return; }
    if (now - wedge.last > 80) wedge.buf = '';
    wedge.buf += ch; wedge.last = now;
  }, true);

  /* ---------- اللي الفاتورة والرئيسية بيستخدموه ---------- */
  R.ret = {
    can: can, forOrder: forOrder, all: all,
    section: function (o) {
      var l = forOrder(o.no); if (!l.length) return '';
      return '<section class="card inv-box"><h2>الاستبدال والمرتجع</h2>' + l.map(function (q) {
        var n = 0; q.items.forEach(function (i) { n += Number(i[1]) || 0; });
        return '<button class="r-mini" data-act="r-open" data-rt="' + esc(q.rt) + '"><span><b>' + TYPES[q.type] + '، ' + pieces(n) + '</b><small>' + dayAr(q.day) + ' · ' + ltr(q.rt) + '</small></span>' + badge(q) + '</button>';
      }).join('') + '</section>';
    },
    buttons: function (o) {
      if (!can(o)) return '';
      return '<button data-act="r-new" data-id="' + esc(o.id) + '" data-t="exchange">' + IX.swap + 'استبدال / مرتجع</button><button class="red" data-act="r-new" data-id="' + esc(o.id) + '" data-t="cancel">' + IX.x + 'إلغاء الفاتورة</button>';
    }
  };
  R.homeExtra = function () {
    var n = all().filter(function (q) { return q.state === 'pending'; }).length;
    if (!n) return '';
    return '<button class="card r-alert" data-act="nav" data-to="rets"><span class="r-ico">' + IX.swap + '</span><span><b>' + (n === 1 ? 'طلب استبدال واحد' : n === 2 ? 'طلبين استبدال' : num(n) + ' طلبات استبدال') + ' ' + (isAdmin() ? 'مستني موافقتك' : 'مستني المدير') + '</b><small>اضغطي للمراجعة</small></span></button>';
  };
});
