/*! Sand + Stone Group site runtime for BoldTrail (mattboelk.equityunion.com) */
(function () {
  'use strict';
  if (window.__ssLoaded) return;
  window.__ssLoaded = true;

  var me = document.currentScript || (function () { var s = document.querySelectorAll('script[src*="ss.js"]'); return s[s.length - 1]; })();
  var CDN = me.src.split('?')[0].replace(/\/[^\/]*$/, '');
  var html = document.documentElement;
  var SEARCH = '/index.php?showagency=1&rtype=map';
  var OUR_LISTINGS = '/index.php?showagency=1&rtype=grid';
  var FAILSAFE = setTimeout(function () { html.classList.add('ss-failsafe'); }, 6000);

  /* ------------------------------------------------------------ routing */
  var PAGES = {
    '/': 'home', '/south-bay-homepage': 'southbay', '/about-us': 'about-us', '/buy-with-us': 'buy-with-us',
    '/sell-with-us': 'sell-with-us', '/relocation': 'relocation', '/perfect-home-finder': 'perfect-home-finder',
    '/whats-my-home-worth': 'whats-my-home-worth', '/join-us': 'join-us', '/testimonials': 'testimonials',
    '/contact-us': 'contact-us', '/communities': 'communities', '/lifestyle-searches': 'lifestyle-searches', '/blog': 'blog'
  };
  var TITLES = {
    home: 'Los Angeles Real Estate', southbay: 'South Bay Real Estate', 'about-us': 'About Us', 'buy-with-us': 'Buy With Us',
    'sell-with-us': 'Sell With Us', relocation: 'Relocation', 'perfect-home-finder': 'Perfect Home Finder',
    'whats-my-home-worth': "What's My Home Worth?", 'join-us': 'Join Us', testimonials: 'Testimonials', 'contact-us': 'Contact Us',
    communities: 'Communities', 'lifestyle-searches': 'Lifestyle Searches', blog: 'Blog'
  };
  var REDIRECTS = {
    '/properties': SEARCH, '/search': SEARCH, '/idx': '/login.php', '/contact': '/contact-us', '/our-listings': OUR_LISTINGS + '#rslt',
    '/privacy-policy': '/privacy.php', '/accessibility': '/accessibility.php', '/home-valuation': '/whats-my-home-worth'
  };

  var path = decodeURIComponent(location.pathname).replace(/\/+$/, '').toLowerCase() || '/';
  var bodyId = document.body ? document.body.id : '';
  if (path === '/index.php' && bodyId === 'home-bodycontent' && !location.search) path = '/';
  if (path.indexOf('/communities/') === 0) path = '/' + path.split('/').pop();
  if (!PAGES[path] && /-2$/.test(path) && PAGES[path.slice(0, -2)]) path = path.slice(0, -2);

  if (window.top !== window.self && /^\/(contact\.php|seller\/valuation)/.test(location.pathname)) { embedMode(); return; }
  if (REDIRECTS[path]) { location.replace(REDIRECTS[path]); return; }

  var NOT_FOUND = bodyId === 'not-found-bodycontent';

  /* ------------------------------------------------------------ utils */
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function get(u, type) {
    return fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return type === 'json' ? r.json() : r.text(); });
  }
  var tplCache = {};
  function tpl(name) {
    if (!tplCache[name]) tplCache[name] = get(CDN + '/pages/' + name + '.html').then(function (t) { return t.split('{{CDN}}').join(CDN); });
    return tplCache[name];
  }
  var dataP;
  function siteData() { return dataP || (dataP = get(CDN + '/data/site.json', 'json')); }
  function loadCSS(href) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); }
  var scripts = {};
  function loadJS(src) {
    if (!scripts[src]) scripts[src] = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.async = true; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    return scripts[src];
  }
  function onView(els, fn, margin) {
    if (!('IntersectionObserver' in window)) { els.forEach(fn); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }); }, { rootMargin: margin || '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }
  function titleCase(slug) { return slug.split('-').map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' '); }
  function done() { clearTimeout(FAILSAFE); html.classList.remove('ss-loading'); }

  /* ------------------------------------------------------------ assets */
  loadCSS('https://fonts.googleapis.com/css2?family=Lato:ital,wght@0,300;0,400;0,700;0,900;1,400&family=Montserrat:wght@300;400;600;700&family=Poppins:wght@300;400;600&display=swap');
  loadCSS(CDN + '/af.css');
  loadCSS(CDN + '/ss.css');
  if (!document.querySelector('link[href*="font-awesome"],link[href*="fontawesome"]')) loadCSS('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css');


  /* ------------------------------------------------------------ isolate BoldTrail theme CSS
     Theme rules are kept for BoldTrail's own markup (footer, modals, search pages) but are
     stopped from reaching inside .ss-root. Readable sheets are rewritten in place; the
     cross-origin theme sheets are swapped for a pre-scoped copy (bt-scoped.css). */
  var NOT = ':not(:where(.ss-root,.ss-root *))';
  var PSEUDO = /(::?(before|after|placeholder|selection|first-line|first-letter|marker|-webkit-[a-z-]+|-moz-[a-z-]+|-ms-[a-z-]+))+\s*$/i;
  function splitSel(sel) {
    var parts = [], depth = 0, cur = '';
    for (var i = 0; i < sel.length; i++) {
      var ch = sel[i];
      if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') depth--;
      if (ch === ',' && !depth) { parts.push(cur); cur = ''; } else cur += ch;
    }
    parts.push(cur);
    return parts.map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function scopePart(p) {
    if (/^(html|body|:root)$/i.test(p) || p.indexOf('.ss-root') > -1) return p;
    var m = p.match(PSEUDO);
    return m ? p.slice(0, m.index) + NOT + p.slice(m.index) : p + NOT;
  }
  function scopeRules(rules) {
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (r.selectorText) {
        if (r.selectorText.indexOf(NOT) > -1) continue;
        try { r.selectorText = splitSel(r.selectorText).map(scopePart).join(','); } catch (e) {}
      } else if (r.cssRules && (r.media || r.conditionText !== undefined)) {
        scopeRules(r.cssRules);
      }
    }
  }
  var BT_SHEETS = /hero-libraries\.css|kv-custom-colors\.css|kunversion-frontend-custom\.s3\.amazonaws\.com\/.*\.css/;
  var preSheets = null;
  function isolate() {
    if (!preSheets) { preSheets = []; Array.prototype.forEach.call(document.styleSheets, function (ss) { if (ss.ownerNode) preSheets.push(ss.ownerNode); }); }
    Array.prototype.forEach.call(document.styleSheets, function (ss) {
      var node = ss.ownerNode, href = ss.href || '';
      // sheets added after start are third-party widgets (Elfsight, Termly...) unless they are EU theme code
      if (node && preSheets.indexOf(node) < 0 && !/eu-luxury|--eu-/.test(node.textContent || '')) return;
      if (!node || node.__ssDone || href.indexOf(CDN) === 0 || /fonts\.googleapis|leaflet|font-awesome/.test(href)) return;
      if (node.closest && node.closest('.ss-root')) return;
      var rules; try { rules = ss.cssRules; } catch (e) { return; }
      node.__ssDone = true;
      scopeRules(rules);
    });
  }
  function swapThemeSheets() {
    var links = $$('link[rel="stylesheet"]').filter(function (l) { return BT_SHEETS.test(l.href); });
    if (!links.length) return Promise.resolve();
    return new Promise(function (res) {
      var l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = CDN + '/bt-scoped.css';
      l.onload = function () { links.forEach(function (x) { x.disabled = true; x.media = 'not all'; }); res(); };
      l.onerror = res;
      links[0].parentNode.insertBefore(l, links[0]);
    });
  }

  /* ------------------------------------------------------------ main */
  function guard() {
    // EU master scripts tag headings with auto-contrast classes/inline colors; keep them off our markup
    var strip = function (el) {
      if (!el.classList) return;
      if (el.style && (el.style.getPropertyPriority('color') === 'important' || el.style.getPropertyPriority('font-family') === 'important') && /eu-luxury/.test(el.getAttribute('style') || '')) {
        el.style.removeProperty('font-family'); el.style.removeProperty('color');
      } else if (el.style && el.style.getPropertyPriority('font-family') === 'important' && el.style.getPropertyPriority('color') === 'important') {
        el.style.removeProperty('font-family'); el.style.removeProperty('color');
      }
      Array.prototype.slice.call(el.classList).forEach(function (c) { if (/^eu-luxury-auto-contrast/.test(c)) el.classList.remove(c); });
    };
    var sweep = function () { $$('.ss-root [class*="eu-luxury-auto-contrast"], .ss-root [style*="!important"]').forEach(strip); };
    new MutationObserver(function (muts) {
      var restyle = false;
      muts.forEach(function (m) {
        if (m.type === 'attributes' && m.target.closest && m.target.closest('.ss-root')) strip(m.target);
        m.addedNodes && Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.tagName === 'STYLE' || n.tagName === 'LINK') restyle = true; });
      });
      if (restyle) setTimeout(isolate, 50);
    }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'] });
    sweep(); setTimeout(sweep, 1000); setTimeout(sweep, 3000);
  }
  function fonts() {
    // BoldTrail/EU theme fonts (Cormorant Garamond, Jost) -> the Sand + Stone typeface everywhere
    var st = document.documentElement.style, f = '"Lato", sans-serif';
    ['--eu-luxury-serif', '--eu-luxury-sans', '--eu-serif', '--eu-sans', '--text-font', '--heading-font'].forEach(function (v) { st.setProperty(v, f, 'important'); });
  }
  function start() {
    fonts();
    guard();
    isolate();
    setTimeout(isolate, 1500); window.addEventListener('load', function () { isolate(); setTimeout(isolate, 2500); });
    var swapped = swapThemeSheets();
    Promise.all([resolvePage(), swapped]).then(function (r) { return r[0]; }).then(function (pg) {
      if (!pg) return chromeOnly();
      return render(pg);
    }).catch(function (e) { console.error('[ss]', e); done(); });
  }

  function resolvePage() {
    if (PAGES[path]) return Promise.resolve({ key: PAGES[path], tpl: PAGES[path] });
    if (path === '/sold-listings') return Promise.resolve({ key: 'sold', tpl: 'lifestyle' });
    var slug = path.slice(1);
    if (!slug || slug.indexOf('/') > -1 || slug.indexOf('.') > -1) return Promise.resolve(null);
    return siteData().then(function (d) {
      if (d.c[slug]) return { key: 'community', tpl: 'community', slug: slug, c: d.c[slug], data: d };
      if (d.l[slug]) return { key: 'lifestyle', tpl: 'lifestyle', slug: slug, l: d.l[slug], data: d };
      return null;
    });
  }

  function shell(extraClass) {
    var root = document.createElement('div');
    root.id = 'ss-root';
    root.className = 'ss-root ssaf spark-theme body--spark page page-template-default et_non_fixed_nav' + (extraClass ? ' ' + extraClass : '');
    var wrap = $('.page-wrapper') || document.body;
    var foot = $('#footer');
    if (foot && foot.parentNode === wrap) wrap.insertBefore(root, foot); else wrap.appendChild(root);
    return root;
  }

  function render(pg) {
    return Promise.all([tpl('header'), tpl(pg.tpl), tpl('footer')]).then(function (t) {
      var page = t[1];
      if (pg.key === 'community') page = communityText(page, pg);
      if (pg.key === 'lifestyle' || pg.key === 'sold') page = lifestyleText(page, pg);
      document.body.classList.add('ss-managed');
      var root = shell(pg.key === 'home' || pg.key === 'southbay' ? 'home' : pg.key === 'community' ? 'ss-solid ss-community' : '');
      root.innerHTML = t[0] + page + t[2];
      var name = pg.c ? pg.c.n : pg.l ? pg.l.n : pg.key === 'sold' ? 'Sold Portfolio' : TITLES[pg.key];
      document.title = name + ' | Sand + Stone Real Estate Group';
      if (NOT_FOUND && window.history && history.replaceState) history.replaceState(null, '', location.href);
      init(root, pg);
      if (pg.key === 'community') initCommunity(root, pg);
      if (pg.key === 'lifestyle') initLifestyle(root, pg);
      if (pg.key === 'sold') initSold(root);
      window.scrollTo(0, 0);
      done();
    });
  }

  function chromeOnly() {
    return Promise.all([tpl('header'), tpl('footer')]).then(function (t) {
      document.body.classList.add('ss-chrome');
      var wrap = $('.page-wrapper') || document.body;
      var head = document.createElement('div');
      head.id = 'ss-root';
      head.className = 'ss-root ssaf spark-theme body--spark page ss-solid';
      head.innerHTML = t[0];
      wrap.insertBefore(head, wrap.firstChild);
      init(head, {});
      var mapPage = /rtype=map/.test(location.search) || document.getElementById('listings-map');
      if (mapPage) {
        // full-screen map search: pin the header and let BoldTrail's map fill the rest
        head.classList.add('ss-fixed');
        var fit = function () { var m = document.getElementById('listings-map'); if (m) m.style.top = head.offsetHeight + 'px'; };
        fit(); setTimeout(fit, 1500); window.addEventListener('resize', fit);
      } else {
        var foot = shell('ss-chrome-foot');
        foot.id = 'ss-root-foot';
        foot.innerHTML = t[1];
        init(foot, {});
      }
      done();
    });
  }

  /* ------------------------------------------------------------ widgets */
  function init(root, pg) {
    menus(root);
    reviews(root);
    counters(root);
    animations(root);
    maps(root);
    videos(root);
    searchWidget(root);
    lightbox(root);
    forms(root);
    elfsight(root);
    listingSliders(root, pg).then(function () { sliders(root); });
    $$('a[href="/index.php"]', root).forEach(function (a) { a.setAttribute('href', SEARCH); });
    $$('a[href="#"]', root).forEach(function (a) { if (!a.className.match(/read-|close|cbw|aiw/)) a.addEventListener('click', function (e) { e.preventDefault(); }); });
  }

  function menus(root) {
    // the root clips overflow; focus moving into the off-canvas menus must never scroll it sideways
    root.addEventListener('scroll', function () { if (root.scrollLeft || root.scrollTop) { root.scrollLeft = 0; root.scrollTop = 0; } });
    var mobile = $('.sp-menu-mobile', root);
    var backdrop = document.createElement('div');
    backdrop.className = 'ss-menu-backdrop';
    document.body.appendChild(backdrop);
    function closeAll() {
      if (mobile) mobile.classList.remove('ss-open');
      backdrop.classList.remove('ss-open');
      $$('.spark-mega-menu', root).forEach(function (m) { m.classList.add('spark-mega-menu--hidden'); });
      html.classList.remove('ss-noscroll');
    }
    root.addEventListener('click', function (e) {
      var a = e.target.closest('a,button');
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (a.getAttribute('data-role') === 'open_mobile_menu' && mobile && window.innerWidth < 992) {
        e.preventDefault(); mobile.classList.add('ss-open'); backdrop.classList.add('ss-open'); html.classList.add('ss-noscroll'); return;
      }
      if (/^#mm-\d+/.test(href)) {
        e.preventDefault();
        var mm = $(href, root) || $('.spark-mega-menu', root);
        if (mm) { mm.classList.remove('spark-mega-menu--hidden'); html.classList.add('ss-noscroll'); }
        return;
      }
      if (a.getAttribute('data-role') === 'close_mega_menu' || a.classList.contains('sp-menu-mobile__close')) { e.preventDefault(); closeAll(); return; }
      if (a.closest('.spark-menu') && href === '#') { e.preventDefault(); var li = a.parentNode; li.classList.toggle('ss-sub-open'); }
    });
    backdrop.addEventListener('click', closeAll);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });
    // "Property Search" / "Resources" placeholders in the off-canvas menu
    $$('.sp-menu-mobile a', root).forEach(function (a) {
      var t = a.textContent.trim().toLowerCase();
      if (t === 'property search') a.href = SEARCH;
      if (t === 'resources') a.href = '/resources.php';
    });
  }

  function reviews(root) {
    root.addEventListener('click', function (e) {
      var more = e.target.closest('.cbw-review__text--read-more'), less = e.target.closest('.cbw-review__text--read-less');
      var box = (more || less) && (more || less).closest('.cbw-review__text');
      if (!box) return;
      e.preventDefault();
      var open = !!more;
      var dots = $('.cbw-review__text--dots', box), cont = $('.cbw-review__text--continue', box);
      if (dots) dots.style.display = open ? 'none' : '';
      if (cont) cont.style.display = open ? 'inline' : 'none';
      var rm = $('.cbw-review__text--read-more', box), rl = $('.cbw-review__text--read-less', box);
      if (rm) rm.style.display = open ? 'none' : '';
      if (rl) rl.style.display = open ? '' : 'none';
      var sl = box.closest('.slick-slider');
      if (sl && window.jQuery) window.jQuery(sl).slick('setPosition');
    });
    $$('.cbw-review__text--read-less', root).forEach(function (a) { a.style.display = 'none'; });
  }

  function counters(root) {
    var els = $$('[data-to]', root);
    onView(els, function (el) {
      var to = parseFloat(el.getAttribute('data-to')) || 0, dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
      var dur = parseInt(el.getAttribute('data-speed') || '2000', 10), span = $('span', el) || el, t0 = null;
      function step(ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur), v = to * (1 - Math.pow(1 - p, 3));
        span.textContent = v.toFixed(dec).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  function animations(root) {
    var els = $$('.animate', root);
    onView(els, function (el) {
      var d = el.getAttribute('data-animation-delay'), u = el.getAttribute('data-animation-duration');
      if (d) el.style.animationDelay = d;
      if (u) el.style.animationDuration = u;
      el.classList.add('animated');
    });
  }

  function maps(root) {
    $$('.agentfire-svg-map[data-url]', root).forEach(function (box) {
      var url = box.getAttribute('data-url');
      if (url.indexOf('//') === 0) url = 'https:' + url;
      get(url).then(function (svg) {
        box.innerHTML = svg;
        box.classList.add('agentfire-svg-map--init');
        $$('a', box).forEach(function (a) {
          var h = a.getAttribute('xlink:href') || a.getAttribute('href') || '';
          if (/^#[A-Z-]+$/.test(h)) { a.setAttribute('href', '/' + h.slice(1).toLowerCase()); a.setAttribute('xlink:href', '/' + h.slice(1).toLowerCase()); }
        });
      }).catch(function (e) { console.warn('[ss] map', e); });
    });
  }

  function videos(root) {
    $$('video', root).forEach(function (v) {
      v.muted = true; v.setAttribute('playsinline', '');
      var p = v.play && v.play(); if (p && p.catch) p.catch(function () {});
    });
  }

  function searchWidget(root) {
    $$('.aiw-search', root).forEach(function (w) {
      w.addEventListener('click', function (e) {
        var btn = e.target.closest('.aiw-search__button--outline');
        if (btn) {
          e.preventDefault();
          var f = btn.closest('.aiw-filter');
          $$('.aiw-filter', w).forEach(function (o) { if (o !== f) o.classList.remove('ss-open'); });
          f.classList.toggle('ss-open');
          return;
        }
        if (e.target.closest('.aiw-search__button--search')) { e.preventDefault(); go(); }
      });
      w.addEventListener('change', function (e) {
        var r = e.target;
        if (r.type === 'radio') {
          var f = r.closest('.aiw-filter'), lab = $('.aiw-filter__label', f), val = $('.aiw-filter__value', r.parentNode);
          if (lab) lab.textContent = r.value === '0' ? lab.getAttribute('data-default') || lab.textContent : val.textContent;
          f.classList.remove('ss-open');
        }
      });
      var loc = $('.aiw-search__location', w);
      if (loc) loc.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      function num(s) { s = String(s || '').replace(/[^0-9.km]/gi, ''); var m = /k$/i.test(s) ? 1e3 : /m$/i.test(s) ? 1e6 : 1; return s ? Math.round(parseFloat(s) * m) : ''; }
      function go() {
        var q = ['advanced=1', 'rtype=grid'], l = loc ? loc.value.trim() : '';
        if (l) {
          q.push('display=' + encodeURIComponent(l));
          q.push('areas[]=' + encodeURIComponent((/^\d{5}$/.test(l) ? 'zip:' : 'city:') + l));
        }
        var mn = num(($('[data-range="min"]', w) || {}).value), mx = num(($('[data-range="max"]', w) || {}).value);
        if (mn) q.push('min=' + mn); if (mx) q.push('max=' + mx);
        var b = $('[data-dest="filter-beds"] input:checked', w), ba = $('[data-dest="filter-baths"] input:checked', w);
        if (b && b.value !== '0') q.push('beds=' + b.value); if (ba && ba.value !== '0') q.push('baths=' + ba.value);
        location.href = '/index.php?' + q.join('&') + '#rslt';
      }
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.aiw-filter')) $$('.aiw-filter.ss-open', root).forEach(function (f) { f.classList.remove('ss-open'); }); });
  }

  function lightbox(root) {
    root.addEventListener('click', function (e) {
      var a = e.target.closest('.cbw-slider__lightbox, a[data-mfp-src], a[href$=".jpg"], a[href$=".jpeg"], a[href$=".png"]');
      if (!a || !root.contains(a)) return;
      var group = $$('.cbw-slider__lightbox', a.closest('.cbw-slider') || root).filter(function (x) { return !x.closest('.slick-cloned'); });
      if (!group.length) group = [a];
      var srcOf = function (x) {
        var s = x.getAttribute('href') || x.getAttribute('data-mfp-src') || '';
        if (!/\.(jpe?g|png|webp)/i.test(s)) { var im = $('img', x); s = im ? (im.currentSrc || im.src) : s; }
        return s;
      };
      var i = Math.max(0, group.indexOf(a.closest('.slick-cloned') ? group[0] : a));
      e.preventDefault();
      var lb = document.createElement('div');
      lb.className = 'ss-lightbox';
      lb.innerHTML = '<img alt=""><button class="ss-lb-prev" aria-label="Previous">&#8249;</button><button class="ss-lb-next" aria-label="Next">&#8250;</button>';
      var img = $('img', lb);
      function show() { img.src = srcOf(group[i]); }
      lb.addEventListener('click', function (ev) {
        if (ev.target.classList.contains('ss-lb-prev')) { i = (i - 1 + group.length) % group.length; show(); return; }
        if (ev.target.classList.contains('ss-lb-next')) { i = (i + 1) % group.length; show(); return; }
        lb.remove();
      });
      show();
      document.body.appendChild(lb);
    });
  }

  function elfsight(root) {
    if ($('[class*="elfsight-app-"]', root)) loadJS('https://static.elfsight.com/platform/platform.js');
  }

  /* Lead forms: the Sand + Stone forms keep their look and fields. On submit, the answers are carried
     into the live BoldTrail contact form (shown in a dialog with its consent text and spam check),
     so every lead lands in the CRM through BoldTrail's own form. */
  function forms(root) {
    $$('form[data-ss-form]', root).forEach(function (f) {
      var kind = f.getAttribute('data-ss-form');
      $$('input[type=hidden]', f).forEach(function (h) { h.remove(); });
      f.setAttribute('novalidate', '');
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (f.checkValidity && !f.checkValidity()) { if (f.reportValidity) f.reportValidity(); return; }
        var v = {}, notes = [];
        $$('input,select,textarea', f).forEach(function (el) {
          if (!el.name || ((el.type === 'radio' || el.type === 'checkbox') && !el.checked) || el.type === 'file') return;
          var val = (el.value || '').trim();
          if (!val) return;
          var m = el.name.match(/^other\[(.+)\]$/);
          if (m && !/disclaimer/i.test(m[1])) notes.push(m[1] + ': ' + val);
          else if (/^aft2_(client_name)$/.test(el.name)) v.full = val;
          else if (/^aft2_text$/.test(el.name)) notes.push('Testimonial: ' + val);
          else if (/^aft2_client_location$/.test(el.name)) notes.push('Location: ' + val);
          else v[el.name] = val;
        });
        if (kind === 'whats-my-home-worth') {
          var addr = ['Street Address', 'City', 'State', 'Zip Code'].map(function (k) { var i = f.querySelector('[name="other[' + k + ']"]'); return i ? i.value.trim() : ''; }).filter(Boolean).join(', ');
          notes.unshift('Home valuation request');
          if (addr) notes.push('Address: ' + addr);
        }
        var label = { 'perfect-home-finder': 'Perfect Home Finder', 'join-us': 'Join Us inquiry', community: 'Market report request', testimonials: 'Client testimonial', 'contact-us': 'Website inquiry', 'whats-my-home-worth': '' }[kind];
        if (label) notes.unshift(label + ' (from ' + location.pathname + ')');
        openLeadDialog({
          first: v.first_name || (v.full || '').split(' ')[0] || '', last: v.last_name || (v.full || '').split(' ').slice(1).join(' '),
          email: v.email_address || '', phone: v.phone_number || '',
          comments: ((v.first_name || v.last_name || v.full) ? 'Name: ' + [v.first_name, v.last_name].filter(Boolean).join(' ') + (v.full || '') + '\n' : '') + notes.join('\n')
        });
      });
    });
    window.addEventListener('message', function (e) {
      if (e.origin !== location.origin || !e.data || e.data.ss !== 'h') return;
      $$('.ss-form-frame').forEach(function (fr) { if (fr.contentWindow === e.source) fr.style.height = Math.max(420, e.data.h + 10) + 'px'; });
    });
  }

  function openLeadDialog(d) {
    var ov = document.createElement('div');
    ov.className = 'ss-dialog';
    ov.innerHTML = '<div class="ss-dialog__box ssaf" role="dialog" aria-modal="true" aria-label="Send your message"><button class="ss-dialog__x" aria-label="Close">&times;</button>' +
      '<h3 class="ss-dialog__t">Almost done</h3><p class="ss-dialog__p">Review your details and press the button below to send them to Matt.</p>' +
      '<iframe class="ss-form-frame" title="Contact form" src="/contact.php"></iframe></div>';
    document.body.appendChild(ov);
    html.classList.add('ss-noscroll');
    function close() { ov.remove(); html.classList.remove('ss-noscroll'); }
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.classList.contains('ss-dialog__x')) close(); });
    var fr = $('iframe', ov);
    fr.addEventListener('load', function () {
      try {
        var doc = fr.contentDocument; if (!doc) return;
        var set = function (sels, val) {
          if (!val) return;
          for (var i = 0; i < sels.length; i++) {
            var el = doc.querySelector(sels[i]);
            if (el) { el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; }
          }
        };
        var hasFirst = set(['input[name*="first" i]', 'input[id*="first" i]', 'input[placeholder*="first" i]'], d.first);
        set(['input[name*="last" i]', 'input[id*="last" i]', 'input[placeholder*="last" i]'], d.last);
        if (!hasFirst) set(['input[name="name"]', 'input[name*="name" i]:not([name*="last" i])', 'input[placeholder*="name" i]'], (d.first + ' ' + d.last).trim());
        set(['input[type="email"]', 'input[name*="email" i]'], d.email);
        set(['input[type="tel"]', 'input[name*="phone" i]', 'input[name*="cell" i]'], d.phone);
        set(['textarea'], d.comments);
      } catch (err) { console.warn('[ss] prefill', err); }
    });
  }

  function embedMode() {
    html.classList.add('ss-embed');
    html.classList.remove('ss-loading');
    function run() {
      var form = $$('form').filter(function (f) { return $('input[type="email"],input[name*="email"]', f) && f.offsetParent !== null; })[0] || $$('form').filter(function (f) { return $('textarea', f); })[0];
      if (!form) return;
      var el = form;
      while (el && el !== document.body) {
        Array.prototype.forEach.call(el.parentNode.children, function (sib) { if (sib !== el && !/^(SCRIPT|STYLE|LINK)$/.test(sib.tagName)) sib.classList.add('ss-embed-hide'); });
        el = el.parentNode;
      }
      $$('body > *').forEach(function (n) { if (!n.contains(form) && !/^(SCRIPT|STYLE|LINK)$/.test(n.tagName)) n.classList.add('ss-embed-hide'); });
      var st = document.createElement('style');
      st.textContent = 'html.ss-embed .ss-embed-hide{display:none!important}html.ss-embed body{padding:0!important;margin:0!important}' +
        'html.ss-embed .container,html.ss-embed .main-wrapper{max-width:100%!important;width:100%!important;padding:0!important;margin:0!important}';
      document.head.appendChild(st);
      var post = function () { parent.postMessage({ ss: 'h', h: form.getBoundingClientRect().height + form.getBoundingClientRect().top + window.scrollY }, location.origin); };
      post(); setInterval(post, 800);
      form.setAttribute('target', '_self');
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  }

  /* ------------------------------------------------------------ listings */
  var resultCache = {};
  function fetchListings(query, limit) {
    var u = '/index.php?advanced=1&rtype=grid' + (query ? '&' + query : '');
    if (!resultCache[u]) resultCache[u] = get(u).then(parseListings).catch(function (e) { console.warn('[ss] listings', e); return []; });
    return resultCache[u].then(function (l) { return l.slice(0, limit || 12); });
  }
  function parseListings(htmlText) {
    var d = new DOMParser().parseFromString(htmlText, 'text/html'), out = [], seen = {};
    $$('.listing-box', d).forEach(function (b) {
      var a = $('a[href*="/property/"]', b);
      if (!a) return;
      var href = a.getAttribute('href');
      if (seen[href]) return; seen[href] = 1;
      var im = $('.listing-box-image', b);
      var img = im ? (im.getAttribute('data-src') || ((im.getAttribute('style') || '').match(/url\(['"]?([^'")]+)/) || [])[1] || '') : '';
      var mob = $('.mobile-listing-address', b), street = '', city = '';
      if (mob) { var parts = mob.textContent.trim().split(','); street = parts.shift().trim(); city = parts.join(',').replace(/\s+/g, ' ').trim(); }
      if (!street) { var ad = $('.listing-box-address', b) || $('.address-line', b); street = ad ? ad.textContent.trim() : ''; }
      if (!city) { var lc = $('.location-line', b) || $('.listing-box-title h2', b); city = lc ? lc.textContent.trim() : ''; }
      var spec = { type: '', size: '', beds: '', baths: '' };
      $$('dt', b).forEach(function (dt) {
        var k = dt.textContent.trim().toLowerCase(), dd = dt.nextElementSibling;
        if (!dd) return;
        var sp = $$('span', dd).map(function (s) { return s.textContent.trim(); });
        if (k === 'type') spec.type = dd.textContent.trim();
        if (k === 'size') spec.size = sp[0] || dd.textContent.replace(/[^0-9,]/g, '');
        if (k === 'rooms') { spec.beds = sp[0] || ''; spec.baths = sp[1] || ''; }
      });
      var price = ($('.listing-box-title h3', b) || {}).textContent || '';
      var label = $('.listing-box-image-label', b);
      out.push({ href: href, img: img, price: price.replace(/\$\s+/, '$').trim(), street: street, city: city, type: spec.type, sqft: spec.size, beds: spec.beds, baths: spec.baths, label: label ? label.textContent.trim() : '' });
    });
    return out;
  }
  function specs(l, cls) {
    var s = '';
    if (l.beds) s += '<span class="' + cls + '__spec text-center"> ' + esc(l.beds) + ' <span>Beds</span></span>';
    if (l.baths) s += '<span class="' + cls + '__spec text-center"> ' + esc(l.baths) + ' <span>Baths</span></span>';
    if (l.sqft) s += '<span class="' + cls + '__spec text-center"> ' + esc(l.sqft) + ' <span>Sqft</span></span>';
    return s;
  }
  function sliderCard(l) {
    return '<div class="cbw-slider__slide"><a class="cbw-slider__inner cbw-slider-listing ada-bg-color" href="' + esc(l.href) + '">' +
      '<div class="cbw-slider-listing__cover" style="background-image:url(\'' + esc(l.img) + '\')"><span class="cbw-slider-listing__price"> ' + esc(l.price) + ' </span></div>' +
      '<div class="cbw-slider-listing__details"><div class="cbw-slider-listing__primary-info"><div class="cbw-slider-listing__address">' +
      '<div class="cbw-slider-listing__street"><span class="div">' + esc(l.street) + '</span></div><div class="cbw-slider-listing__city-state"><span class="div">' + esc(l.city) + '</span></div></div></div></div>' +
      '<div class="cbw-slider-listing__specs">' + specs(l, 'cbw-slider-listing') + '</div></a></div>';
  }
  function gridCard(l) {
    return '<div class="sp-listings__item"><a class="sp-listing ada-bg-color" href="' + esc(l.href) + '">' +
      '<div class="sp-listing__cover" style="background-image:url(\'' + esc(l.img) + '\')">' +
      (l.label ? '<div class="sp-listing__badges"><span class="sp-listing__badge">' + esc(l.label) + '</span></div>' : '') +
      '<span class="sp-listing__price">' + esc(l.price) + '</span></div>' +
      '<div class="sp-listing__details"><div class="sp-listing__primary-info"><div class="sp-listing__address"><div class="sp-listing__street">' + esc(l.street) +
      '</div><div class="sp-listing__city-state">' + esc(l.city) + '</div></div></div></div><div class="sp-listing__specs">' + specs(l, 'sp-listing') + '</div></a></div>';
  }

  /* "exclusive listings" sliders get live listings; the Sold Portfolio slider keeps its curated cards */
  function listingSliders(root) {
    var jobs = $$('.cbw-slider.area-slider', root).map(function (sl) {
      var sec = sl.closest('.cbl__block, section') || sl.parentNode;
      var head = (sec.textContent || '').toLowerCase();
      var sold = head.indexOf('sold portfolio') > -1;
      var more = $$('a', sec).filter(function (a) { return /see all listings|browse more listings/i.test(a.textContent); });
      if (sold) {
        var sslides = $('.cbw-slider__slides', sl);
        if (sslides && !$('.cbw-slider__slide', sslides)) {
          return tpl('home').then(function (h) {
            var d = new DOMParser().parseFromString(h, 'text/html'), src = $$('.cbw-slider.area-slider', d)[0];
            if (src) sslides.innerHTML = $('.cbw-slider__slides', src).innerHTML;
            more.forEach(function (a) { a.href = '/sold-listings'; });
            $$('a.cbw-slider-listing', sl).forEach(function (a) { a.href = '/sold-listings'; });
          });
        }
        more.forEach(function (a) { a.href = '/sold-listings'; });
        $$('a.cbw-slider-listing', sl).forEach(function (a) { a.href = '/sold-listings'; });
        return null;
      }
      more.forEach(function (a) { a.href = OUR_LISTINGS + '#rslt'; });
      var slides = $('.cbw-slider__slides', sl);
      return fetchListings('showagency=1', 12).then(function (list) {
        if (list.length) slides.innerHTML = list.map(sliderCard).join('');
      });
    }).filter(Boolean);
    return Promise.all(jobs);
  }

  var SLICK = {
    'area-slider': { slidesToShow: 3, infinite: true, responsive: [{ breakpoint: 992, settings: { slidesToShow: 2 } }, { breakpoint: 768, settings: { slidesToShow: 1 } }] },
    'lifestyle-boxes': { slidesToShow: 4, infinite: false, responsive: [{ breakpoint: 1600, settings: { slidesToShow: 4 } }, { breakpoint: 1200, settings: { slidesToShow: 3 } }, { breakpoint: 992, settings: { slidesToShow: 2 } }, { breakpoint: 768, settings: { slidesToShow: 1 } }] },
    'homepage_reviews_slider': { slidesToShow: 1, infinite: true, adaptiveHeight: true },
    'home_testomonials_slider_new2023': { slidesToShow: 1, infinite: true, adaptiveHeight: true },
    'testimonials-slider': { slidesToShow: 3, infinite: true, responsive: [{ breakpoint: 992, settings: { slidesToShow: 2 } }, { breakpoint: 768, settings: { slidesToShow: 1 } }] },
    'join_advantages_slider': { slidesToShow: 3, infinite: false, responsive: [{ breakpoint: 992, settings: { slidesToShow: 2 } }, { breakpoint: 768, settings: { slidesToShow: 1 } }] }
  };
  var ARROW_L = '<span class="cbw-slider__arrow cbw-slider__arrow--prev"><button aria-label="Previous Slide" type="button"><svg xmlns="http://www.w3.org/2000/svg" viewBox="50 0 400 400"><path d="M315.869 21.178L294.621 0 91.566 203.718l203.055 203.718 21.248-21.178-181.945-182.54z"></path></svg></button></span>';
  var ARROW_R = '<span class="cbw-slider__arrow cbw-slider__arrow--next"><button aria-label="Next Slide" type="button"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 350 400"><path d="M112.814 0L91.566 21.178l181.946 182.54-181.946 182.54 21.248 21.178 203.055-203.718z"></path></svg></button></span>';
  function sliders(root) {
    var els = $$('.cbw-slider', root);
    if (!els.length) return;
    var need = window.jQuery ? Promise.resolve() : loadJS('https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.min.js');
    need.then(function () { return window.jQuery.fn.slick ? null : loadJS('https://cdn.jsdelivr.net/npm/slick-carousel@1.8.1/slick/slick.min.js'); }).then(function () {
      var jq = window.jQuery;
      els.forEach(function (sl) {
        var slides = $('.cbw-slider__slides', sl);
        if (!slides || jq(slides).hasClass('slick-initialized')) return;
        var cfg = { slidesToShow: 3, infinite: true };
        Object.keys(SLICK).forEach(function (k) { if (sl.classList.contains(k)) cfg = SLICK[k]; });
        var arrows = $('.cbw-slider__arrows', sl);
        jq(slides).slick(jq.extend({ slidesToScroll: 1, speed: 300, dots: false, arrows: !!arrows, prevArrow: ARROW_L, nextArrow: ARROW_R, appendArrows: arrows ? jq(arrows) : jq(sl) }, cfg));
      });
    }).catch(function (e) { console.warn('[ss] slick', e); });
  }

  /* ------------------------------------------------------------ community pages */
  function describe(c) {
    if (!c.res) return 'Discover ' + c.n + ', one of the Los Angeles area communities we know best. Explore homes for sale, local schools and the businesses that make the neighborhood special.';
    var n = c.n;
    var a = 'In the fantastic area of ' + n + ' you\u2019ll be in good company with around ' + c.res + ' residents with around ' + c.own + '% of those homeowners.\n';
    if (c.v === 'R') return a + 'With an average age of ' + c.age + ', the residents of ' + n + ' are fairly quiet and laid back, with many of them just about reaching retirement, or already retired. Many have downsized and picked ' + n + ' as their new home thanks to its peaceful and quiet environment.';
    if (c.v === 'Y') return a + 'With an average age of ' + c.age + ', ' + n + ' has a fairly young population filled with young professionals, new parents, and new homeowners.';
    return a + 'With an average age of ' + c.age + ', the residents of ' + n + ' are well established, made up of families of all age groups. Though fairly kicked back throughout the week, during weekends and holidays, you can see a lot more activity and excitement.';
  }
  function areaQuery(c) { return c.k.map(function (k) { return 'areas[]=' + encodeURIComponent(k); }).join('&') + '&display=' + encodeURIComponent(c.n); }

  function communityText(page, pg) {
    var n = esc(pg.c.n);
    return page.replace(/Silver ?[Ll]ake/g, n).replace(/data-polygon="[^"]*"/, '');
  }
  function initCommunity(root, pg) {
    var c = pg.c, q = areaQuery(c), more = '/index.php?advanced=1&rtype=grid&' + q + '#rslt';
    // description
    var desc = $('.agw-description__text', root);
    if (desc) desc.innerHTML = '<p>' + esc(describe(c)).replace(/\n/g, ' ') + '</p>';
    // area dropdown
    var sel = $('.ag-area-neighborhood__select', root), inp = $('.ag-area-neighborhood__input', root);
    if (sel) {
      var names = Object.keys(pg.data.c).map(function (s) { return [s, pg.data.c[s].n]; }).sort(function (x, y) { return x[1].localeCompare(y[1]); });
      sel.innerHTML = names.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === pg.slug ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('');
      sel.classList.remove('d-none');
      sel.style.cssText = 'position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%';
      sel.addEventListener('change', function () { location.href = '/' + sel.value; });
      if (inp) { inp.value = c.n; inp.readOnly = true; }
      sel.parentNode.style.position = 'relative';
    }
    $$('.ag-area-search__button, .agb-listing__view-all', root).forEach(function (a) { a.href = more; });
    $$('.agb-listing__view-all', root).forEach(function (a) { a.classList.remove('d-none'); });
    var top = $('.agb-listing__top', root); if (top) top.classList.remove('d-none');
    $$('.agb-listing__filters', root).forEach(function (x) { x.style.visibility = 'hidden'; });
    // listings
    var grid = $('.agb-listing__grid', root);
    if (grid) {
      grid.innerHTML = '<div class="ss-spinner"></div>';
      fetchListings(q, 9).then(function (list) {
        grid.innerHTML = list.length ? '<div class="ss-grid">' + list.map(function (l) { return '<div class="ss-cell">' + gridCard(l) + '</div>'; }).join('') + '</div>'
          : '<div class="ss-empty">No active listings right now. <a href="' + more + '">Search all homes in ' + esc(c.n) + '</a>.</div>';
      });
    }
    // market report CTA
    var mr = $('.agb-market-report .lead-form', root);
    if (mr) mr.outerHTML = '<div class="ss-cta-center" style="text-align:left"><a class="btn btn-spark" href="/contact-us">Request The Market Report</a></div>';
    // schools + area businesses -> trusted external directories
    var sc = $('.agb-schools__content', root);
    if (sc) sc.innerHTML = '<div class="ss-cta-center"><a class="btn btn-spark" target="_blank" rel="noopener" href="https://www.greatschools.org/search/search.page?q=' + encodeURIComponent(c.n + ', CA') + '">View Schools in ' + esc(c.n) + '</a></div>';
    $$('.agb-schools__modal', root).forEach(function (m) { m.remove(); });
    var yelp = $('.agb-yelp', root);
    if (yelp) {
      var cats = [['Dine', 'Restaurants'], ['Drink', 'Bars'], ['Shop', 'Shopping'], ['Perk', 'Coffee'], ['Sweat', 'Gyms'], ['Groom', 'Salons'], ['Wag', 'Pet Services']];
      var links = '<div class="ss-yelp-links container">' + cats.map(function (x) {
        return '<a target="_blank" rel="noopener" href="https://www.yelp.com/search?find_desc=' + encodeURIComponent(x[1]) + '&find_loc=' + encodeURIComponent(c.n + ', CA') + '">' + x[0] + '</a>';
      }).join('') + '</div>';
      var hdr = $('.agb-yelp__header', yelp);
      $$('.agb-yelp__wrapper > *:not(.agb-yelp__header)', yelp).forEach(function (x) { x.remove(); });
      if (hdr) { $$('.ml-lg-auto, [class*="tabs"], [class*="categories"]', hdr).forEach(function (x) { x.remove(); }); hdr.insertAdjacentHTML('afterend', links); }
    }
    // map
    var mapEl = $('.agw-map__map', root);
    $$('.agw-map__poi-button', root).forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var cat = (btn.getAttribute('data-category') || btn.getAttribute('aria-label') || 'places').replace(/_/g, ' ');
        window.open('https://www.google.com/maps/search/' + encodeURIComponent(cat + ' near ' + c.n + ', CA'), '_blank', 'noopener');
      });
    });
    if (mapEl) {
      loadCSS('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css');
      loadJS('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js').then(function () {
        var L = window.L;
        var m = L.map(mapEl, { scrollWheelZoom: false, zoomControl: false }).setView([c.lat, c.lng], 13);
        L.control.zoom({ position: 'bottomright' }).addTo(m);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 19 }).addTo(m);
        L.circle([c.lat, c.lng], { radius: 1300, color: '#080808', weight: 2, fillColor: '#080808', fillOpacity: 0.08 }).addTo(m);
      });
    }
  }

  /* ------------------------------------------------------------ lifestyle pages */
  function lifestyleText(page, pg) {
    var n = pg.l ? pg.l.n : 'Sold Portfolio';
    page = page.replace(/(<h1 class="sp-internal-header__title[^>]*>)[\s\S]*?(<\/h1>)/, '$1' + esc(n) + '$2');
    if (pg.l) page = page.replace(/sites_1429_2024_06_shutterstock-2159852651\.jpeg/g, pg.l.img);
    return page;
  }
  function renderGrid(root, list, moreHref) {
    var items = $('.sp-listings__items', root);
    if (items) items.innerHTML = list.length ? list.map(gridCard).join('') : '<div class="ss-empty">No matching listings right now \u2014 <a href="' + SEARCH + '">search all homes</a>.</div>';
    $$('.sp-listings__bottom a', root).forEach(function (a) { a.href = moreHref; });
  }
  function initLifestyle(root, pg) {
    var more = '/index.php?advanced=1&rtype=grid&' + pg.l.q + '#rslt';
    var items = $('.sp-listings__items', root);
    if (items) items.innerHTML = '<div class="ss-spinner"></div>';
    fetchListings(pg.l.q, 24).then(function (list) { renderGrid(root, list, more); });
  }
  function initSold(root) {
    tpl('home').then(function (h) {
      var d = new DOMParser().parseFromString(h, 'text/html');
      var sl = $$('.cbw-slider.area-slider', d)[0], list = [];
      if (sl) $$('.cbw-slider__slide', sl).forEach(function (s) {
        var bg = ($('.cbw-slider-listing__cover', s) || { getAttribute: function () { return ''; } }).getAttribute('style') || '';
        var sp = $$('.cbw-slider-listing__spec', s).map(function (x) { return x.firstChild ? x.firstChild.textContent.trim() : ''; });
        list.push({ href: '/sold-listings', img: (bg.match(/url\(['"]?([^'")]+)/) || [])[1] || '', price: ($('.cbw-slider-listing__price', s) || {}).textContent || '',
          street: ($('.cbw-slider-listing__street', s) || {}).textContent || '', city: ($('.cbw-slider-listing__city-state', s) || {}).textContent || '',
          beds: sp[0], baths: sp[1], sqft: sp[2], label: 'Sold' });
      });
      list.forEach(function (l) { l.price = l.price.trim(); l.street = l.street.trim(); l.city = l.city.trim(); });
      renderGrid(root, list, OUR_LISTINGS + '#rslt');
      $$('.sp-listing', root).forEach(function (a) { a.removeAttribute('href'); a.style.cursor = 'default'; });
      $$('.sp-listings__bottom a', root).forEach(function (a) { a.textContent = 'View Current Listings'; });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
