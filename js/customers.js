/* العملاء وملف العميلة: متجمّعين برقم الموبايل من الفواتير اللي التطبيق محمّلها (آخر ٦٠ يوم، والبائعة: عملاء فواتيرها بس).
   الشرائح بتتحسب لوحدها: كبار العملاء، متكررين، جدد، خاملين. */
(window.RENO_EXT = window.RENO_EXT || []).push(function (R) {
  'use strict';
  var S = R.S, esc = R.esc, num = R.num, A = R.acts;
  var VIP = 3000, IDLE = 45;   // كبار العملاء: مشتريات ٣٬٠٠٠ ج.م أو أكتر · خاملة: آخر طلب من أكتر من ٤٥ يوم
  var SEG = { vip: ['كبار العملاء', 'gold'], repeat: ['متكررة', 'green'], fresh: ['جديدة', 'blue'], idle: ['خاملة', 'gray'] };
  var TABS = [['all', 'الكل'], ['vip', 'كبار العملاء'], ['repeat', 'متكررين'], ['fresh', 'جدد'], ['idle', 'خاملين']];
  var ui = { tab: 'all', q: '' };
  var IC = { phone: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    chat: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/></svg>',
    cart: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/></svg>' };
  function egp(n) { return '<span class="num">' + num(n) + '</span> ج.م'; }
  function ltr(t) { return '<span class="ltr-n" dir="ltr">' + esc(t) + '</span>'; }
  function norm(p) { var d = String(p || '').replace(/\D/g, ''); if (/^1\d{9}$/.test(d)) d = '0' + d; if (/^201\d{9}$/.test(d)) d = d.slice(1); return /^01\d{9}$/.test(d) ? d : ''; }
  function show(p) { return p.slice(0, 4) + ' ' + p.slice(4, 7) + ' ' + p.slice(7); }
  function dayNum(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? Math.round(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime() / 864e5) : null; }
  function today() { var d = new Date(); return Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5); }
  function dayAr(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? num(Number(m[3])) + '/' + num(Number(m[2])) : ''; }
  function ago(n) { return n <= 0 ? 'النهارده' : n === 1 ? 'إمبارح' : n === 2 ? 'من يومين' : 'من ' + num(n) + (n <= 10 ? ' أيام' : ' يوم'); }
  function item(b) { return (S.byBarcode || {})[String(b || '').toUpperCase()] || null; }

  function people() {
    var by = {}, t = today();
    (R.inv ? R.inv.all() : []).forEach(function (o) {
      var p = norm(o.phone); if (!p) return;
      var c = by[p] || (by[p] = { phone: p, name: '', orders: [], spent: 0, n: 0, back: 0, first: null, last: null, lastDay: '' });
      c.orders.push(o);
      if (o.name && (!c.name || (o.day || '') >= c.lastDay)) c.name = o.name;
      if (o.cancelled) return;
      if (o.returned) { c.back++; return; }
      c.n++; c.spent += o.net;
      var d = dayNum(o.day);
      if (d != null) { if (c.first == null || d < c.first) c.first = d; if (c.last == null || d > c.last) { c.last = d; c.lastDay = o.day; } }
    });
    return Object.keys(by).map(function (k) {
      var c = by[k], idle = c.last != null && t - c.last > IDLE;
      c.seg = c.spent >= VIP ? 'vip' : idle ? 'idle' : c.n >= 2 ? 'repeat' : 'fresh';
      c.idleDays = c.last == null ? null : t - c.last;
      return c;
    }).filter(function (c) { return c.n > 0 || c.back > 0; });
  }
  function badge(c) { var s = SEG[c.seg]; return '<span class="tag2 ' + s[1] + '">' + s[0] + '</span>'; }
  function row(c) {
    return '<button class="card t-row" data-act="nav" data-to="cust/' + c.phone + '"><span class="t-main"><b dir="auto">' + esc(c.name || 'من غير اسم') + '</b>' +
      '<small>' + (c.n === 1 ? 'طلب واحد' : c.n === 2 ? 'طلبين' : num(c.n) + ' طلبات') + (c.idleDays != null ? ' · آخر طلب ' + ago(c.idleDays) : '') + '</small></span>' +
      '<span class="t-side"><b>' + egp(c.spent) + '</b>' + badge(c) + '</span></button>';
  }
  function listHtml(all) {
    var q = ui.q.trim().toLowerCase(), qd = q.replace(/\D/g, '');
    var l = all.filter(function (c) { return (ui.tab === 'all' || c.seg === ui.tab) && (!q || (c.name || '').toLowerCase().indexOf(q) >= 0 || (qd.length >= 3 && c.phone.indexOf(qd) >= 0)); });
    l.sort(function (a, b) { return b.spent - a.spent; });
    return l.map(row).join('') || '<p class="empty"><b>مفيش عملاء هنا</b></p>';
  }
  R.views.cust = function (r) {
    if (r.sub) return one(r.sub);
    var all = people(), count = {}; all.forEach(function (c) { count[c.seg] = (count[c.seg] || 0) + 1; });
    var h = R.head({ title: 'العملاء', back: true }) + '<main class="view inv track">';
    if (!all.length) return h + '<p class="empty"><b>مفيش عملاء لسه</b>العميلة بتظهر هنا لما رقم موبايلها يتكتب في فاتورة.</p></main>';
    var info = (S.data && S.data.ordersInfo) || {};
    return h + '<div class="chips" role="tablist">' + TABS.map(function (t) { var n = t[0] === 'all' ? all.length : (count[t[0]] || 0); return '<button class="chip' + (ui.tab === t[0] ? ' on' : '') + '" data-act="c-tab" data-t="' + t[0] + '" role="tab">' + t[1] + ' <span class="num">' + num(n) + '</span></button>'; }).join('') + '</div>' +
      '<input id="c-q" class="r-in" type="search" autocomplete="off" placeholder="بحث بالاسم أو رقم الموبايل" value="' + esc(ui.q) + '" aria-label="بحث في العملاء">' +
      '<div id="c-list">' + listHtml(all) + '</div>' +
      '<p class="inv-none day-note">محسوبة من فواتير آخر ' + num(info.days || 60) + ' يوم. كبار العملاء: مشتريات ' + num(VIP) + ' ج.م أو أكتر · خاملة: آخر طلب من أكتر من ' + num(IDLE) + ' يوم · الفاتورة الملغية مش محسوبة.</p></main>';
  };
  function one(phone) {
    var c = people().filter(function (x) { return x.phone === phone; })[0], head = R.head({ title: 'ملف العميلة', back: true });
    if (!c) return head + '<main class="view inv"><p class="empty"><b>العميلة دي مش في القائمة</b>ممكن تكون فواتيرها أقدم من المدة المعروضة.</p><button class="btn wide" data-act="nav" data-to="cust">كل العملاء</button></main>';
    var sizes = {}, cats = {}, catMap = (S.data && S.data.cats) || {};
    c.orders.forEach(function (o) { if (o.cancelled || o.returned) return; o.lines.forEach(function (l) { var it = item(l[0]), q = Number(l[2]) || 0; if (!it) return; if (it.s) sizes[it.s] = (sizes[it.s] || 0) + q; var k = String(catMap[it.m] || '').replace(/[‪-‮‎‏]/g, ''); if (k) cats[k] = (cats[k] || 0) + q; }); });
    var top = function (m, n) { return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).slice(0, n); };
    var wa = '2' + c.phone, since = c.first != null ? dayAr(new Date(c.first * 864e5).toISOString().slice(0, 10)) : '';
    var orders = c.orders.slice().sort(function (a, b) { return (b.day || '').localeCompare(a.day || ''); });
    return head + '<main class="view inv track"><section class="card inv-box c-id"><div class="r-top"><h2 class="c-name" dir="auto">' + esc(c.name || 'من غير اسم') + '</h2>' + badge(c) + '</div>' +
      '<p class="inv-note">' + ltr(show(c.phone)) + (since ? ' · أول طلب ' + since : '') + '</p>' +
      '<div class="c-acts"><a class="btn ghost" href="tel:' + c.phone + '">' + IC.phone + 'اتصال</a><a class="btn ghost" href="https://wa.me/' + wa + '" target="_blank" rel="noopener">' + IC.chat + 'واتساب</a>' +
      (R.views.sale ? '<button class="btn" data-act="c-sell" data-p="' + c.phone + '">' + IC.cart + 'بيع لها</button>' : '') + '</div></section>' +
      '<section class="kpis c-kpis"><div class="card kpi"><span class="k-label">المشتريات</span><span class="k-val num">' + num(c.spent) + '</span><span class="k-sub">جنيه</span></div>' +
      '<div class="card kpi"><span class="k-label">الطلبات</span><span class="k-val num">' + num(c.n) + '</span><span class="k-sub">متوسط ' + num(c.n ? Math.round(c.spent / c.n) : 0) + '</span></div>' +
      '<div class="card kpi"><span class="k-label">المرتجعات</span><span class="k-val num">' + num(c.back) + '</span><span class="k-sub">طلب</span></div></section>' +
      ((top(sizes, 1).length || top(cats, 2).length) ? '<section class="card inv-sums"><h2 class="c-h">بتشتري غالبًا</h2>' + (top(sizes, 1).length ? '<div><span>مقاسها</span><span>' + ltr(top(sizes, 1)[0]) + '</span></div>' : '') +
        (top(cats, 2).length ? '<div><span>الأنواع</span><span>' + esc(top(cats, 2).join('، ')) + '</span></div>' : '') + '</section>' : '') +
      '<h3 class="sec-title">طلباتها</h3>' + orders.map(function (o) {
        var tag = o.cancelled ? '<span class="tag2 red">ملغاة</span>' : o.returned ? '<span class="tag2 red">مرتجع</span>' : '<span class="tag2 ' + (o.status === 'مسلم' ? 'gray' : 'blue') + '">' + esc(o.channel) + '</span>';
        return '<button class="card t-row" data-act="nav" data-to="inv/' + encodeURIComponent(o.id) + '"><span class="t-main"><b>' + ltr(o.inv || o.no) + '</b><small>' + dayAr(o.day) + ' · ' + (o.lines.length === 1 ? 'صنف واحد' : num(o.lines.length) + ' أصناف') + '</small></span><span class="t-side"><b>' + egp(o.net) + '</b>' + tag + '</span></button>';
      }).join('') + '</main>';
  }
  A['c-tab'] = function (b) { ui.tab = b.getAttribute('data-t'); R.render(); };
  A['c-sell'] = function (b) {
    var c = people().filter(function (x) { return x.phone === b.getAttribute('data-p'); })[0]; if (!c) return;
    if (R.sale && R.sale.setCustomer && !R.sale.setCustomer(c.name, c.phone)) return R.toast('الفاتورة المفتوحة فيها عميلة تانية. خلّصيها أو فضّيها الأول.');
    R.go('sale');
  };
  R.inputs.push(function (ev) {
    if (ev.target.id !== 'c-q') return false;
    ui.q = ev.target.value; var l = document.getElementById('c-list'); if (l) l.innerHTML = listHtml(people());
    return true;
  });
});
