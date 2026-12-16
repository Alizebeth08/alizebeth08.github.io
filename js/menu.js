/* Site menu: the ☰ button in the top bar opens this drawer on every page. */
(function () {
  var MENU = [
    { t: 'Home', h: 'index.html' },
    { t: 'Robotics', h: 'robotics-hub.html', k: [
      ['Robot mechanisms &amp; CAD', 'robotics-hub.html#d-robotics'],
      ['X-SHARC leadership', 'robotics-hub.html#xsharc-leadership']
    ] },
    { t: 'Interact', h: 'interact.html' },
    { t: 'Research &amp; Internships', h: 'research-hub.html', k: [
      ['Marmara research', 'research-hub.html#d-research'],
      ['IB Research', 'research-hub.html#d-ib'],
      ['Internships', 'research-hub.html#d-internships'],
      ['LifeguardML', 'research-hub.html#d-lifeguardml']
    ] },
    { t: 'University Courses', h: 'courses-hub.html', k: [
      ['All courses', 'courses-hub.html#d-courses'],
      ['UCLA', 'courses-hub.html#d-ucla'],
      ['ASU', 'courses-hub.html#d-asu']
    ] },
    { t: 'Leadership', h: 'leadership.html', k: [
      ['X-SHARC', 'leadership.html#xsharc-leadership'],
      ['Digital Citizenship Community', 'leadership.html#dc-leadership'],
      ['LifeguardML team', 'leadership.html#lifeguardml-leadership']
    ] },
    { t: 'Contact', h: 'contact.html' }
  ];

  var here = location.pathname.split('/').pop() || 'index.html';
  function on(h) { return h.indexOf('#') < 0 && h === here ? 'on' : ''; }

  var html = '<div class="drawer-head"><span>Menu</span>' +
    '<button class="drawer-x" type="button" aria-label="Close menu">&times;</button></div>' +
    '<div class="drawer-links">';
  MENU.forEach(function (g) {
    html += '<div class="d-group"><a class="d-top ' + on(g.h) + '" href="' + g.h + '">' + g.t + '</a>';
    if (g.k) {
      html += '<div class="d-kids">';
      g.k.forEach(function (x) { html += '<a class="' + on(x[1]) + '" href="' + x[1] + '">' + x[0] + '</a>'; });
      html += '</div>';
    }
    html += '</div>';
  });
  html += '</div>';

  var bg = document.createElement('div');
  bg.className = 'drawer-bg';
  var dr = document.createElement('aside');
  dr.className = 'drawer';
  dr.setAttribute('aria-label', 'Site menu');
  dr.setAttribute('aria-hidden', 'true');
  dr.innerHTML = html;
  document.body.appendChild(bg);
  document.body.appendChild(dr);

  var btn = document.querySelector('.burger');
  function set(open) {
    document.body.classList.toggle('menu-open', open);
    dr.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) dr.querySelector('.drawer-x').focus();
  }
  if (btn) btn.addEventListener('click', function () { set(!document.body.classList.contains('menu-open')); });
  bg.addEventListener('click', function () { set(false); });
  dr.querySelector('.drawer-x').addEventListener('click', function () { set(false); });
  dr.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
})();
