/* إيصال الطباعة الحراري: ورق ٨٠ مم وعرض الطباعة ٧٢ مم.
   بيتطبع من المتصفح عن طريق تعريف الطابعة، فالعربي بيطلع مرسوم سليم. بيانات المحل جاية من الشيت («الإعدادات»). */
(window.RENO_EXT = window.RENO_EXT || []).push(function (R) {
  'use strict';
  var S = R.S, esc = R.esc;
  /* الإيصال بأرقام 0-9: الصفر العربي نقطة صغيرة، ومع أرقام الفواتير والأسعار بيبقى صعب يتقري على الورق الحراري */
  function num(n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); }
  function ar(v) { return String(v); }
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  function shop() {
    var s = (S.data && S.data.shop) || {};
    return { name: s.name || 'RENO', tagline: s.tagline || '', address: s.address || '', phone: s.phone || '', whatsapp: s.whatsapp || '', instagram: s.instagram || '', facebook: s.facebook || '', site: s.site || '', policy: s.policy || '', footer: s.footer || '' };
  }
  function no(t) { t = String(t == null ? '' : t); return '<span class="rc-n" dir="ltr">' + esc(/[A-Za-z]/.test(t) ? t : ar(t)) + '</span>'; }
  function dateAr(d) { return ar(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' ' + ar(d.getFullYear()); }
  function timeAr(d) { var h = d.getHours(), m = d.getMinutes(); return '<span class="rc-n" dir="ltr">' + ar((h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m) + '</span> ' + (h < 12 ? 'ص' : 'م'); }
  function dayToDate(day) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || '')); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null; }
  function size(b) { var it = S.byBarcode && S.byBarcode[String(b || '').toUpperCase()]; return it ? it.s : ''; }
  /* عنوان الموقع من الشيت ← رابط كامل للـQR. بيتقبل http/https بس، ومن غير مسافات، وبحد أقصى ١٢٠ حرف عشان الكود يفضل واسع ويتقري. */
  function siteUrl(site) {
    var u = String(site || '').trim();
    if (!u) return '';
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    return /^https?:\/\/[A-Za-z0-9][A-Za-z0-9.\-]*\.[A-Za-z]{2,}(?:[\/?#][!-~]*)?$/.test(u) && u.length <= 120 ? u : '';
  }
  /* QR مرسوم SVG (مربعات حادة) عشان يطلع نضيف على الطابعة الحرارية. لو المكتبة مش محمّلة بيرجع فاضي والإيصال يكمّل عادي. */
  function qrSvg(text) {
    if (!text || typeof window.qrcode !== 'function') return '';
    try {
      var q = window.qrcode(0, 'M'); q.addData(text); q.make();
      var n = q.getModuleCount(), pad = 4, d = '';
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + pad) + ' ' + (r + pad) + 'h1v1h-1z';
      var w = n + pad * 2;
      return '<svg class="rc-qr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + w + '" shape-rendering="crispEdges" role="img" aria-label="QR"><rect width="' + w + '" height="' + w + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
    } catch (e) { return ''; }
  }
  function row(k, v, cls) { return '<div class="rc-row' + (cls ? ' ' + cls : '') + '"><span>' + k + '</span><b>' + v + '</b></div>'; }

  /* فاتورة من قائمة الفواتير (الصف بعد ما invoices.js يقراه) */
  function fromOrder(o) {
    return {
      no: o.inv || o.no, isInv: !!o.inv, ref: o.inv && o.shop ? o.no : '', date: dayToDate(o.day), time: null, channel: o.channel, seller: o.shop ? '' : o.seller, name: o.name, phone: o.phone,
      lines: (o.lines || []).map(function (l) { return { name: String(l[1] || l[0] || ''), size: size(l[0]), qty: Number(l[2]) || 0, price: Number(l[3]) || 0, disc: Number(l[4]) || 0 }; }),
      gross: o.gross, disc: o.disc, net: o.net, ship: o.ship, due: o.due, pay: o.pay, track: o.track,
      state: o.cancelled ? 'ملغاة' : o.returned ? 'مرتجع' : o.payState === 'paid' ? 'مدفوعة' : o.status === 'مسلم' ? 'اتحصّلت عند الاستلام' : 'الدفع عند الاستلام'
    };
  }
  /* بيع لسه خارج من شاشة الدفع (عنصر طابور الإرسال) */
  function fromSale(e) {
    var op = e.op || {}, gross = 0;
    var lines = (op.lines || []).map(function (l) {
      var it = S.byBarcode && S.byBarcode[String(l.b).toUpperCase()]; gross += l.q * l.p;
      return { name: it ? it.n : l.b, size: it ? it.s : '', qty: l.q, price: l.p, disc: 0 };
    });
    var disc = Number(op.discount) || 0, net = gross - disc, at = new Date(e.at || Date.now());
    return {
      no: e.orderNo || '', isInv: false, ref: '', pending: !e.orderNo, date: at, time: at, channel: op.channel, seller: e.seller || '', name: op.name || '', phone: op.phone || '',
      lines: lines, gross: gross, disc: disc, net: net, ship: 0, due: net, pay: op.pay, track: '', state: 'مدفوعة',
      paid: e.change > 0 ? net + e.change : 0, change: e.change > 0 ? e.change : 0
    };
  }

  function html(m) {
    var s = shop(), head = '', body = '', sums = '', foot = '';
    head += '<h1 class="rc-name">' + esc(s.name) + '</h1>';
    if (s.tagline) head += '<p class="rc-tag' + (/[\u0600-\u06FF]/.test(s.tagline) ? '' : ' en') + '">' + esc(s.tagline) + '</p>';
    if (s.address) head += '<p class="rc-addr">' + esc(s.address) + '</p>';
    if (s.phone) head += '<p class="rc-addr">ت: <span class="rc-n" dir="ltr">' + esc(ar(s.phone)) + '</span></p>';
    /* رقم الواتساب بيتكتب باسمه؛ ولو هو نفس رقم التليفون ما بيتكررش */
    if (s.whatsapp && s.whatsapp !== s.phone) head += '<p class="rc-addr">واتساب: <span class="rc-n" dir="ltr">' + esc(ar(s.whatsapp)) + '</span></p>';

    var meta = '';
    meta += row(m.pending ? 'إيصال مؤقت' : m.isInv ? 'فاتورة رقم' : 'طلب رقم', m.pending ? 'قيد التسجيل' : no(m.no), 'big');
    if (m.ref) meta += row('رقم الطلب في المتجر', no(m.ref));
    if (m.date) meta += row('التاريخ', dateAr(m.date) + (m.time ? '، ' + timeAr(m.time) : ''));
    if (m.channel) meta += row('القناة', esc(m.channel));
    if (m.seller) meta += row('البائعة', esc(m.seller));
    if (m.name) meta += row('العميلة', esc(m.name));
    if (m.phone) meta += row('الموبايل', '<span class="rc-n" dir="ltr">' + esc(ar(m.phone)) + '</span>');
    if (m.track) meta += row('بوليصة الشحن', no(m.track));

    var pieces = 0;
    body += '<div class="rc-th"><span>الصنف</span><span>الإجمالي</span></div>';
    m.lines.forEach(function (l) {
      pieces += l.qty;
      var total = l.qty * l.price - l.disc;
      body += '<div class="rc-line"><div><b>' + esc(l.name) + '</b><span>' + (l.size ? '<span class="rc-i">مقاس <span class="rc-n" dir="ltr">' + esc(l.size) + '</span></span>، ' : '') + '<span class="rc-i">' + num(l.qty) + ' × ' + num(l.price) + '</span>' + (l.disc ? '، خصم ' + num(l.disc) : '') + '</span></div><b>' + num(total) + '</b></div>';
    });
    if (!m.lines.length) body += '<p class="rc-none">تفاصيل الأصناف مش متاحة.</p>';

    sums += row('عدد القطع', num(pieces));
    if (m.disc || m.ship) sums += row('الإجمالي', num(m.gross));
    if (m.disc) sums += row('الخصم', '<span class="rc-n" dir="ltr">−' + num(m.disc) + '</span>');
    if (m.ship) sums += row('الشحن', num(m.ship));
    sums += row('المطلوب', num(m.due) + ' ج.م', 'total');
    if (m.pay) sums += row('طريقة الدفع', esc(m.pay === 'COD' ? 'عند الاستلام' : m.pay));
    if (m.paid) sums += row('المدفوع', num(m.paid)) + row('الباقي للعميلة', num(m.change));
    if (m.state) sums += row('الحالة', esc(m.state));

    if (s.policy) foot += '<p class="rc-policy">' + esc(s.policy) + '</p>';
    if (s.footer) foot += '<p class="rc-thanks">' + esc(s.footer) + '</p>';
    /* آخر الإيصال: QR الموقع وتحته عنوان الموقع بس */
    var qr = qrSvg(siteUrl(s.site)), site = s.site ? '<p class="rc-site"><span class="rc-n" dir="ltr">' + esc(s.site) + '</span></p>' : '';
    if (qr) foot += '<div class="rc-qrbox">' + qr + site + '</div>'; else foot += site;

    return '<div class="rc"><header class="rc-head">' + head + '</header><div class="rc-sec">' + meta + '</div><div class="rc-sec">' + body + '</div><div class="rc-sec">' + sums + '</div><footer class="rc-foot">' + foot + '</footer></div>';
  }

  /* إيصال استبدال / مرتجع: اللي رجع، البديل، والفرق */
  function htmlReturn(m) {
    var s = shop(), head = '<h1 class="rc-name">' + esc(s.name) + '</h1>', meta = '', body = '', sums = '', foot = '', diff = m.repTotal - m.refund;
    if (s.tagline) head += '<p class="rc-tag' + (/[\u0600-\u06FF]/.test(s.tagline) ? '' : ' en') + '">' + esc(s.tagline) + '</p>';
    meta += row('إيصال ' + esc(m.type), no(m.rt), 'big') + row('عن فاتورة', no(m.inv));
    var d = dayToDate(m.day); if (d) meta += row('التاريخ', dateAr(d));
    if (m.seller) meta += row('سجّله', esc(m.seller));
    if (m.name) meta += row('العميلة', esc(m.name));
    var line = function (l, total) { return '<div class="rc-line"><div><b>' + esc(l.name) + '</b><span>' + (l.size ? '<span class="rc-i">مقاس <span class="rc-n" dir="ltr">' + esc(l.size) + '</span></span>، ' : '') + '<span class="rc-i">' + num(l.qty) + ' قطعة</span></span></div><b>' + num(total) + '</b></div>'; };
    body += '<div class="rc-th"><span>اللي رجع</span><span>القيمة</span></div>' + m.back.map(function (l) { return line(l, l.value); }).join('');
    if (m.rep.length) body += '<div class="rc-th rc-th2"><span>البديل</span><span>الإجمالي</span></div>' + m.rep.map(function (l) { return line(l, l.qty * l.price); }).join('');
    sums += row('قيمة اللي رجع', num(m.refund));
    if (m.rep.length) sums += row('قيمة البديل', num(m.repTotal)) + row(diff > 0 ? 'دفعت العميلة الفرق' : diff < 0 ? 'رجع للعميلة الفرق' : 'الفرق', diff ? num(Math.abs(diff)) + ' ج.م' : 'مفيش فرق', 'total');
    else sums += row('رجع للعميلة', num(m.refund) + ' ج.م', 'total') + row('طريقة الاسترداد', m.method === 'كاش' ? 'كاش' : 'على الحساب البنكي');
    if (s.policy) foot += '<p class="rc-policy">' + esc(s.policy) + '</p>';
    if (s.footer) foot += '<p class="rc-thanks">' + esc(s.footer) + '</p>';
    var qr = qrSvg(siteUrl(s.site)), site = s.site ? '<p class="rc-site"><span class="rc-n" dir="ltr">' + esc(s.site) + '</span></p>' : '';
    if (qr) foot += '<div class="rc-qrbox">' + qr + site + '</div>'; else foot += site;
    return '<div class="rc"><header class="rc-head">' + head + '</header><div class="rc-sec">' + meta + '</div><div class="rc-sec">' + body + '</div><div class="rc-sec">' + sums + '</div><footer class="rc-foot">' + foot + '</footer></div>';
  }
  function printReturn(m) { show(htmlReturn(m)); }
  function print(m) { show(html(m)); }
  function show(inner) {
    var box = document.getElementById('receipt');
    if (!box) { box = document.createElement('section'); box.id = 'receipt'; box.setAttribute('aria-hidden', 'true'); document.body.appendChild(box); }
    box.innerHTML = inner;
    var root = document.documentElement;
    var done = function () { root.classList.remove('printing'); window.removeEventListener('afterprint', done); };
    root.classList.add('printing');
    window.addEventListener('afterprint', done);
    /* الخطوط محمّلة من أول فتح؛ بنستنى لفّة رسم واحدة عشان الإيصال يتبني قبل نافذة الطباعة */
    var go = function () { try { window.print(); } catch (e) { done(); R.toast('الطباعة مش متاحة على الجهاز ده.'); } };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(go, 30); }); else setTimeout(go, 30);
  }

  R.receipt = { print: print, html: html, fromOrder: fromOrder, fromSale: fromSale, printReturn: printReturn, htmlReturn: htmlReturn };
});
