/* Kundenstimmen: Reihe zum Blättern */
(function () {
  var d = document, t = d.getElementById('st-reihe'); if (!t) return;
  var leiste = d.querySelector('.st-leiste'), lauf = leiste && leiste.querySelector('.st-lauf i');
  var btns = [].slice.call(d.querySelectorAll('.st-btn'));
  var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  t.classList.add('st-js'); if (leiste) leiste.hidden = false;
  function stand() {
    var max = t.scrollWidth - t.clientWidth, x = t.scrollLeft, teil = t.clientWidth / t.scrollWidth;
    if (lauf) {
      lauf.style.width = Math.min(100, teil * 100) + '%';
      lauf.style.transform = 'translateX(' + (max > 0 ? (x / max) * (1 / teil - 1) * 100 : 0) + '%)';
    }
    t.classList.toggle('st-anf', x <= 2); t.classList.toggle('st-end', x >= max - 2);
    btns.forEach(function (b) { b.disabled = (+b.getAttribute('data-st') < 0) ? x <= 2 : x >= max - 2; });
    if (leiste) leiste.classList.toggle('st-ganz', max <= 2);
  }
  var ziel = null, zt = 0;
  function gehe(dir) {
    var ks = [].slice.call(t.querySelectorAll('.stimme')); if (!ks.length) return;
    var max = t.scrollWidth - t.clientWidth, x0 = ks[0].offsetLeft, basis = ziel !== null ? ziel : t.scrollLeft, n;
    var pos = ks.map(function (k) { return k.offsetLeft - x0; });
    if (dir > 0) { n = pos.filter(function (p) { return p > basis + 4; })[0]; if (n === undefined) n = max; }
    else { var v = pos.filter(function (p) { return p < basis - 4; }); n = v.length ? v[v.length - 1] : 0; }
    ziel = Math.max(0, Math.min(max, n));
    t.scrollTo({ left: ziel, behavior: ruhig ? 'auto' : 'smooth' });
    clearTimeout(zt); zt = setTimeout(function () { ziel = null; }, 700);
  }
  btns.forEach(function (b) { b.addEventListener('click', function () { gehe(+b.getAttribute('data-st')); }); });
  var r = 0;
  t.addEventListener('scroll', function () { if (r) return; r = requestAnimationFrame(function () { r = 0; stand(); }); }, { passive: true });
  /* lange Stimmen am Handy: gekuerzt, mit Knopf zum Aufklappen */
  var mehrT = t.getAttribute('data-mehr') || 'Weiterlesen', wenT = t.getAttribute('data-weniger') || 'Weniger anzeigen';
  function inhalt(q) { var c = q.children; return c.length ? c[c.length - 1].getBoundingClientRect().bottom - c[0].getBoundingClientRect().top : 0; }
  function auf(k, an) {
    var b = k.querySelector('.st-mehr'); k.classList.toggle('st-offen', an);
    if (b) { b.textContent = an ? wenT : mehrT; b.setAttribute('aria-expanded', an ? 'true' : 'false'); }
  }
  function kuerzen() {
    var max = parseFloat(getComputedStyle(t).getPropertyValue('--st-max')) || 0;
    [].forEach.call(t.querySelectorAll('.stimme'), function (k) {
      var q = k.querySelector('blockquote'), b = k.querySelector('.st-mehr'); if (!q) return;
      if (max > 0 && inhalt(q) > max + 60) {
        k.classList.add('st-lang');
        if (!b) {
          b = d.createElement('button'); b.type = 'button'; b.className = 'st-mehr'; b.textContent = mehrT; b.setAttribute('aria-expanded', 'false');
          b.addEventListener('click', function () { auf(k, !k.classList.contains('st-offen')); });
          q.parentNode.insertBefore(b, q.nextSibling);
        }
      } else { k.classList.remove('st-lang', 'st-offen'); if (b) b.parentNode.removeChild(b); }
    });
    stand();
  }
  function zu() {
    var k = t.querySelector('.stimme.st-offen'); if (!k) return;
    var a = k.getBoundingClientRect(), b = t.getBoundingClientRect();
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) < a.width * .35) auf(k, false);
  }
  t.addEventListener('scroll', zu, { passive: true });
  var kr = 0;
  window.addEventListener('resize', function () { if (kr) return; kr = requestAnimationFrame(function () { kr = 0; kuerzen(); }); });
  kuerzen();
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(kuerzen);
})();

/* Stimme im Feld der Ersteinschaetzung: wechselt alle paar Sekunden, ruht bei Maus, Tippen und Bewegungsverzicht */
(function () {
  var d = document, box = d.querySelector('.fz-stimme'); if (!box) return;
  var alle = [].slice.call(box.querySelectorAll('.fz-st')); if (alle.length < 2) return;
  var fz = box.closest ? (box.closest('.fz') || box.parentNode) : box.parentNode, i = 0, sicht = true;
  function zeige(n) { alle.forEach(function (s, k) { s.classList.toggle('on', k === n); }); i = n; }
  box.classList.add('st-sofort'); zeige(Math.floor(Math.random() * alle.length));
  requestAnimationFrame(function () { requestAnimationFrame(function () { box.classList.remove('st-sofort'); }); });
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { sicht = e[e.length - 1].isIntersecting; }).observe(box);
  function ruht() {
    if (d.hidden || !sicht || !box.offsetParent) return true;
    if (fz.contains(d.activeElement)) return true;
    try { return fz.matches(':hover'); } catch (x) { return false; }
  }
  setInterval(function () { if (!ruht()) zeige((i + 1) % alle.length); }, 6500);
})();

/* Weiter im ersten Bild: fuehrt zum Abschnitt, der als naechster zu sehen ist (am Handy die Kundenstimmen, am Computer wie bisher) */
(function () {
  var d = document, cue = d.querySelector('.intro-cue'), intro = d.getElementById('intro'); if (!cue || !intro) return;
  var alt = cue.getAttribute('href');
  function ziel() {
    var unten = intro.getBoundingClientRect().bottom, best = null, bt = Infinity;
    [].forEach.call(d.querySelectorAll('main > section[id]'), function (s) {
      if (s === intro || !s.getClientRects().length) return;
      var o = s.getBoundingClientRect().top;
      if (o >= unten - 4 && o < bt) { bt = o; best = s; }
    });
    cue.setAttribute('href', best ? '#' + best.id : alt);
  }
  var r = 0;
  window.addEventListener('resize', function () { if (r) return; r = requestAnimationFrame(function () { r = 0; ziel(); }); });
  ziel();
})();
