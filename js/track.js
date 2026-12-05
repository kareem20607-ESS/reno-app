/* تتبّع الأونلاين: طلبات المتجر والسوشيال حسب المرحلة، والمتأخر منها، وفلوس الدفع عند الاستلام اللي على الطريق.
   قراءة بس من الفواتير اللي التطبيق محمّلها (آخر ٦٠ يوم). الضغط على أي طلب بيفتح تفاصيل الفاتورة. */
(window.RENO_EXT = window.RENO_EXT || []).push(function (R) {
  'use strict';
  var S = R.S, esc = R.esc, num = R.num, A = R.acts;
  var SHOWROOM = 'معرض', COD = 'COD', DONE = 'مسلم';
  var LATE_PREP = 2, LATE_SHIP = 4;   // أيام: طلب جديد ما اتشحنش بعد يومين، أو مشحون ما اتسلّمش بعد ٤ أيام
  var TABS = [['prep', 'تحت التجهيز'], ['ship', 'مع الشحن'], ['done', 'اتسلّم'], ['closed', 'ملغي ومرتجع']];
  var ui = { tab: 'prep', q: '' };
  function egp(n) { return '<span class="num">' + num(n) + '</span> ج.م'; }
  function ltr(t) { return '<span class="ltr-n" dir="ltr">' + esc(t) + '</span>'; }
  function dayNum(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? Math.round(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime() / 864e5) : null; }
  function today() { var d = new Date(); return Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5); }
  function dayAr(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? num(Number(m[3])) + '/' + num(Number(m[2])) : ''; }
  function ago(n) { return n <= 0 ? 'النهارده' : n === 1 ? 'من يوم' : n === 2 ? 'من يومين' : 'من ' + num(n) + (n <= 10 ? ' أيام' : ' يوم'); }
  function stageOf(o) { return o.cancelled || o.returned ? 'closed' : o.status === DONE ? 'done' : o.status === 'مشحون' ? 'ship' : 'prep'; }
  function list() {
    var t = today();
    return (R.inv ? R.inv.all() : []).filter(function (o) { return o.channel !== SHOWROOM; }).map(function (o) {
      var st = stageOf(o), since = st === 'ship' ? dayNum(o.shipAt) : st === 'done' ? dayNum(o.doneAt) : dayNum(o.day);
      var age = since == null ? null : t - since;
      return { o: o, st: st, age: age, late: (st === 'prep' && age != null && age > LATE_PREP) || (st === 'ship' && age != null && age > LATE_SHIP) };
    });
  }
  function row(x) {
    var o = x.o, when = x.st === 'ship' ? 'اتشحن ' + ago(x.age) : x.st === 'done' ? 'اتسلّم ' + dayAr(o.doneAt || o.day) : x.st === 'prep' ? 'اتطلب ' + ago(x.age) : dayAr(o.day);
    return '<button class="card t-row' + (x.late ? ' late' : '') + '" data-act="nav" data-to="inv/' + encodeURIComponent(o.id) + '">' +
      '<span class="t-main"><b dir="auto">' + esc(o.name || 'من غير اسم') + '</b><small>' + ltr(o.no) + ' · ' + esc(o.channel) + (o.track ? ' · بوليصة ' + ltr(o.track) : '') + '</small>' +
      '<small class="' + (x.late ? 't-late' : '') + '">' + (x.late ? 'متأخر: ' : '') + when + '</small></span>' +
      '<span class="t-side"><b>' + egp(o.due) + '</b>' + (o.pay === COD ? '<span class="tag2 gold">عند الاستلام</span>' : '<span class="tag2 green">مدفوع</span>') + '</span></button>';
  }
  function group(all) { var by = { prep: [], ship: [], done: [], closed: [] }; all.forEach(function (x) { by[x.st].push(x); }); return by; }
  function listHtml(by) {
    var q = ui.q.trim().toLowerCase();
    var show = by[ui.tab].filter(function (x) { if (!q) return true; var o = x.o; return (o.no + ' ' + o.inv + ' ' + o.name + ' ' + o.phone + ' ' + o.track).toLowerCase().indexOf(q) >= 0; });
    show.sort(function (a, b) { return (b.late - a.late) || ((b.age || 0) - (a.age || 0)); });
    if (ui.tab === 'done' || ui.tab === 'closed') show.reverse();
    return show.map(row).join('') || '<p class="empty"><b>مفيش طلبات هنا</b></p>';
  }
  R.views.track = function () {
    var all = list(), by = group(all);
    var late = all.filter(function (x) { return x.late; }).length;
    var road = 0; by.ship.forEach(function (x) { if (x.o.pay === COD) road += x.o.due; });
    var week = today() - 7, doneWeek = by.done.filter(function (x) { var d = dayNum(x.o.doneAt || x.o.day); return d != null && d > week; });
    var got = 0; doneWeek.forEach(function (x) { if (x.o.pay === COD) got += x.o.due; });
    var h = R.head({ title: 'تتبّع الأونلاين', back: true }) + '<main class="view inv track">';
    if (!all.length) return h + '<p class="empty"><b>مفيش طلبات أونلاين</b>' + (S.data.user && S.data.user.role === 'Admin' ? 'طلبات المتجر بتظهر هنا أول ما المحرك يسحبها.' : 'الشاشة دي بتعرض طلبات الأونلاين اللي على اسمك بس.') + '</p></main>';
    h += '<section class="kpis"><div class="card kpi"><span class="k-label">تحت التجهيز</span><span class="k-val num">' + num(by.prep.length) + '</span><span class="k-sub">طلب</span></div>' +
      '<div class="card kpi"><span class="k-label">مع الشحن</span><span class="k-val num">' + num(by.ship.length) + '</span><span class="k-sub">طلب</span></div>' +
      '<div class="card kpi"><span class="k-label">اتسلّم</span><span class="k-val num">' + num(doneWeek.length) + '</span><span class="k-sub">آخر ٧ أيام</span></div></section>' +
      '<section class="card inv-sums"><div><span>فلوس عند الاستلام على الطريق</span><span>' + egp(road) + '</span></div><div><span>اتحصّلت عند بوسطة في آخر ٧ أيام</span><span>' + egp(got) + '</span></div></section>';
    if (late) h += '<p class="r-warn" role="note"><b>' + (late === 1 ? 'طلب واحد متأخر' : late === 2 ? 'طلبين متأخرين' : num(late) + ' طلبات متأخرة') + '.</b> المتأخر: طلب ما اتشحنش بعد ' + num(LATE_PREP) + ' يوم، أو مشحون ما اتسلّمش بعد ' + num(LATE_SHIP) + ' أيام. بيظهر أول القائمة باللون الأحمر.</p>';
    h += '<div class="chips" role="tablist">' + TABS.map(function (t) { return '<button class="chip' + (ui.tab === t[0] ? ' on' : '') + '" data-act="t-tab" data-t="' + t[0] + '" role="tab">' + t[1] + ' <span class="num">' + num(by[t[0]].length) + '</span></button>'; }).join('') + '</div>' +
      '<input id="t-q" class="r-in" type="search" autocomplete="off" placeholder="بحث بالاسم أو الموبايل أو رقم الطلب أو البوليصة" value="' + esc(ui.q) + '" aria-label="بحث في الطلبات">' +
      '<div id="t-list">' + listHtml(by) + '</div>';
    if (ui.tab === 'done') h += '<p class="inv-none day-note">فلوس الدفع عند الاستلام بتتحصّل عند بوسطة وبتتحوّل للبنك بعدها. مطابقة التحويل شحنة بشحنة هتيجي مع ملف «الدورة المالية» من بوسطة.</p>';
    return h + '</main>';
  };
  A['t-tab'] = function (b) { ui.tab = b.getAttribute('data-t'); R.render(); };
  R.inputs.push(function (ev) {
    if (ev.target.id !== 't-q') return false;
    ui.q = ev.target.value;
    var l = document.getElementById('t-list'); if (l) l.innerHTML = listHtml(group(list()));
    return true;
  });
});
