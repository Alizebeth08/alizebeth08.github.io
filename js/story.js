/* Scroll-story hubs: reveal each card as it scrolls in, and keep the side dots in sync. */
(function () {
  var cards = [].slice.call(document.querySelectorAll('.st-card'));
  if (!cards.length) return;
  var io = 'IntersectionObserver' in window;
  if (io) document.documentElement.classList.add('st-ready');

  // Opened with a link to one card: line it up again once web fonts have settled the layout.
  var target = location.hash && document.getElementById(location.hash.slice(1));
  if (target && target.classList.contains('st-card') && document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { target.scrollIntoView({ behavior: 'instant', block: 'start' }); });
  }

  if (io) {
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    cards.forEach(function (c) { reveal.observe(c); });
  }

  var dots = document.createElement('div');
  dots.className = 'st-dots';
  dots.setAttribute('role', 'navigation');
  dots.setAttribute('aria-label', 'Sections on this page');
  cards.forEach(function (c) {
    var a = document.createElement('a');
    a.href = '#' + c.id;
    a.setAttribute('aria-label', c.getAttribute('data-title'));
    var s = document.createElement('span');
    s.textContent = c.getAttribute('data-title');
    a.appendChild(s);
    dots.appendChild(a);
  });
  document.body.appendChild(dots);
  var links = [].slice.call(dots.children);
  var slides = [].slice.call(document.querySelectorAll('.sx-slide'));

  if (io) {
    var seen = {};
    var active = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var i = cards.indexOf(e.target);
        if (e.isIntersecting) seen[i] = true; else delete seen[i];
      });
      var keys = Object.keys(seen).map(Number);
      var cur = keys.length ? Math.min.apply(null, keys) : -1;
      links.forEach(function (l, i) { l.classList.toggle('cur', i === cur); });
      if (cur >= 0) slides.forEach(function (sl, i) { sl.classList.toggle('on', i === cur); });
      dots.classList.toggle('on', cur >= 0);
    }, { rootMargin: '-45% 0px -50% 0px' });
    cards.forEach(function (c) { active.observe(c); });
  }
})();
