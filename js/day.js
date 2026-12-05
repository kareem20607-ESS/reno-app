/* ملخص اليوم لمبيعات المعرض: عدد الفواتير، التحصيل حسب طريقة الدفع، المرتجعات، وحركة الكاش في الدرج.
   قراءة بس من الفواتير والمرتجعات اللي التطبيق محمّلها (البائعة: فواتيرها بس). العدّ الفعلي ورصيد أول اليوم بييجوا مع إقفال اليومية. */
(window.RENO_EXT = window.RENO_EXT || []).push(function (R) {
  'use strict';
  var S = R.S, esc = R.esc, num = R.num, A = R.acts;
  var SHOWROOM = 'معرض', CASH = 'كاش', PAYS = ['كاش', 'بطاقة', 'محفظة إلكترونية', 'تحويل بنكي'];
  var ui = { back: 0 };
  function ymd(back) { var d = new Date(Date.now() - back * 86400000), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function egp(n) { return '<span class="num">' + num(n) + '</span> ج.م'; }
  function isAdmin() { return !!(S.data && S.data.user && S.data.user.role === 'Admin'); }
  function build(day) {
    var o = { n: 0, pieces: 0, net: 0, pay: {}, sellers: {}, cancelled: 0 }, r = { n: 0, cash: 0, bank: 0, wait: 0 };
    (R.inv ? R.inv.all() : []).forEach(function (x) {
      if (x.day !== day || x.channel !== SHOWROOM || x.shop) return;
      if (x.cancelled) { o.cancelled++; return; }
      o.n++; o.net += x.net; x.lines.forEach(function (l) { o.pieces += Number(l[2]) || 0; });
      var p = x.pay || 'غير محدد', s = x.seller || 'من غير اسم';
      o.pay[p] = (o.pay[p] || 0) + x.net; o.sellers[s] = (o.sellers[s] || 0) + x.net;
    });
    (R.ret ? R.ret.all() : []).forEach(function (q) {
      if (q.day !== day) return;
      if (q.state === 'pending') r.wait++;
      if (q.state !== 'approved') return;
      r.n++; if (q.method === CASH) r.cash += q.refund; else r.bank += q.refund;
    });
    return { o: o, r: r, cashIn: o.pay[CASH] || 0, drawer: (o.pay[CASH] || 0) - r.cash };
  }
  function row(k, v, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><span>' + k + '</span><span>' + v + '</span></div>'; }
  R.views.day = function () {
    var d = build(ymd(ui.back)), o = d.o, r = d.r, pays = PAYS.concat(Object.keys(o.pay).filter(function (p) { return PAYS.indexOf(p) < 0; })).filter(function (p) { return o.pay[p]; });
    var h = R.head({ title: 'ملخص اليوم', back: true }) + '<main class="view inv day">' +
      '<div class="r-chips"><button class="chip' + (ui.back === 0 ? ' on' : '') + '" data-act="d-day" data-b="0">النهارده</button><button class="chip' + (ui.back === 1 ? ' on' : '') + '" data-act="d-day" data-b="1">إمبارح</button></div>' +
      '<section class="kpis"><div class="card kpi"><span class="k-label">فواتير المعرض</span><span class="k-val num">' + num(o.n) + '</span><span class="k-sub">فاتورة</span></div>' +
      '<div class="card kpi"><span class="k-label">القطع</span><span class="k-val num">' + num(o.pieces) + '</span><span class="k-sub">قطعة</span></div>' +
      '<div class="card kpi"><span class="k-label">صافي البيع</span><span class="k-val num">' + num(o.net) + '</span><span class="k-sub">جنيه</span></div></section>';
    var closeBtn = R.closeButton ? R.closeButton(ui.back) : '';
    if (!o.n && !r.n && !r.wait) return h + '<p class="empty"><b>مفيش فواتير معرض في اليوم ده</b>' + (isAdmin() ? '' : 'الملخص بيحسب فواتيرك انتي بس.') + '</p>' + closeBtn + '</main>';
    h += '<section class="card inv-sums r-sum"><h2>التحصيل حسب طريقة الدفع</h2>' + (pays.map(function (p) { return row(esc(p), egp(o.pay[p])); }).join('') || '<p class="inv-none">مفيش تحصيل.</p>') + row('الإجمالي', egp(o.net), 'tot') + '</section>';
    if (r.n || r.wait) h += '<section class="card inv-sums r-sum"><h2>الاستبدال والمرتجع</h2>' + (r.cash ? row('رجع كاش من الدرج', egp(r.cash)) : '') + (r.bank ? row('رجع على الحساب البنكي', egp(r.bank)) : '') +
      (r.wait ? row('طلبات مستنية المدير', '<span class="num">' + num(r.wait) + '</span>') : '') + '<p class="inv-none">فاتورة البديل في الاستبدال محسوبة فوق مع فواتير اليوم.</p></section>';
    h += '<section class="card inv-sums r-sum"><h2>درج النقدية</h2>' + row('كاش دخل من البيع', egp(d.cashIn)) + row('كاش خرج في المرتجعات', egp(r.cash)) + row('حركة الكاش في اليوم', egp(d.drawer), 'tot') +
      '<p class="inv-none">ده حركة اليوم بس. رصيد أول اليوم والعدّ الفعلي للدرج بيتسجّلوا في «إقفال اليومية».</p></section>' + closeBtn;
    if (isAdmin() && Object.keys(o.sellers).length) h += '<section class="card inv-sums r-sum"><h2>حسب البائعة</h2>' + Object.keys(o.sellers).map(function (s) { return row(esc(s), egp(o.sellers[s])); }).join('') + '</section>';
    return h + '<p class="inv-none day-note">' + (o.cancelled ? 'فيه ' + num(o.cancelled) + ' فاتورة ملغاة مش محسوبة. ' : '') + 'الفواتير اللي لسه بتتسجّل من غير نت بتظهر هنا بعد ما تتبعت.</p></main>';
  };
  A['d-day'] = function (b) { ui.back = Number(b.getAttribute('data-b')) || 0; R.render(); };
});
