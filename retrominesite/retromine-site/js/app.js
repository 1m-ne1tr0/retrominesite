/* ==========================================================================
   RetroMine — app.js
   Theme (dark by default), mobile sheet menu, rank accordions, IP copy,
   placeholder-link toasts, hero particle canvas.
   No external dependencies.
   ========================================================================== */
(function () {
  'use strict';

  var THEME_KEY = 'retromine.theme';

  function t(key) {
    return window.RetroMineI18n ? window.RetroMineI18n.t(key) : key;
  }

  /* ---------- Theme ---------- */

  function setupTheme() {
    function currentTheme() {
      return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    }

    function toggle() {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    }

    ['themeToggle', 'themeToggleMobile'].forEach(function (id) {
      var btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', function () {
        toggle();
        // The mobile copy also closes the sheet
        var sheet = document.getElementById('mobileMenu');
        if (id === 'themeToggleMobile' && sheet) closeMenu();
      });
    });
  }

  /* ---------- Mobile sheet menu ---------- */

  function openMenu() {
    var sheet = document.getElementById('mobileMenu');
    if (!sheet) return;
    sheet.hidden = false;
    // force reflow so the transition plays
    void sheet.offsetWidth;
    sheet.classList.add('open');
    document.body.style.overflow = 'hidden';
    var trigger = document.getElementById('menuToggle');
    if (trigger) {
      trigger.setAttribute('aria-expanded', 'true');
      trigger.setAttribute('aria-label', t('aria_menu_close'));
    }
    var closeBtn = sheet.querySelector('[data-close-menu]');
    if (closeBtn && closeBtn.focus) closeBtn.focus();
  }

  function closeMenu() {
    var sheet = document.getElementById('mobileMenu');
    if (!sheet || sheet.hidden) return;
    sheet.classList.remove('open');
    document.body.style.overflow = '';
    var trigger = document.getElementById('menuToggle');
    if (trigger) {
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-label', t('aria_menu_open'));
    }
    // Hide after the slide-out transition
    setTimeout(function () {
      if (!sheet.classList.contains('open')) sheet.hidden = true;
    }, 320);
  }

  function setupMenu() {
    var trigger = document.getElementById('menuToggle');
    if (trigger) trigger.addEventListener('click', openMenu);

    document.querySelectorAll('#mobileMenu [data-close-menu]').forEach(function (el) {
      el.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
  }

  /* ---------- Rank accordions (mobile expand/collapse) ---------- */

  function setupRanks() {
    document.querySelectorAll('.rank-head').forEach(function (head) {
      head.addEventListener('click', function () {
        var card = head.closest('.rank-card');
        if (!card) return;
        var open = card.classList.toggle('open');
        head.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  }

  /* ---------- Toast ---------- */

  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el || !msg) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  /* Shared with js/account.js and js/changelog.js (same #toast element). */
  window.RetroMineToast = toast;

  /* Lets js/account.js close the sheet before opening the account modal. */
  window.RetroMineMenu = { open: openMenu, close: closeMenu };

  /* ---------- Placeholder links (GitBook URLs not published yet) ---------- */

  function setupPlaceholders() {
    document.querySelectorAll('a[data-placeholder-link]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        toast(t('toast_placeholder'));
      });
    });
  }

  /* ---------- IP copy ---------- */

  function setupCopyIp() {
    var btn = document.getElementById('copyIp');
    var ip = document.getElementById('serverIp');
    if (!btn || !ip) return;

    btn.addEventListener('click', function () {
      var text = ip.textContent.trim();
      function done() {
        toast(t('copied'));
        btn.classList.add('copied');
        setTimeout(function () { btn.classList.remove('copied'); }, 1500);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); });
      } else {
        fallback();
      }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
        done();
      }
    });
  }

  /* ---------- Hero particle canvas (pixel dust, like the original hero) ---------- */

  function setupParticles() {
    var canvas = document.getElementById('heroParticles');
    if (!canvas || !canvas.getContext) return;

    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    var ctx = canvas.getContext('2d');
    var particles = [];
    var raf = null;
    var visible = true;
    var W = 0, H = 0, dpr = 1;

    function resize() {
      var rect = canvas.parentElement.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function seed() {
      var count = Math.max(14, Math.min(42, Math.round(W / 34)));
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push(makeParticle(true));
      }
    }

    function makeParticle(anywhere) {
      var size = 2 + Math.random() * 3;
      return {
        x: Math.random() * W,
        y: anywhere ? Math.random() * H : H + size,
        s: size,
        vy: 0.12 + Math.random() * 0.3,
        vx: (Math.random() - 0.5) * 0.12,
        a: 0.12 + Math.random() * 0.25,
        o: Math.random() < 0.75 ? '255,255,255' : '120,53,15'
      };
    }

    function tick() {
      if (!visible) { raf = null; return; }
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.y -= p.vy;
        p.x += p.vx;
        if (p.y < -p.s) particles[i] = makeParticle(false);
        if (p.x < -p.s) p.x = W + p.s;
        if (p.x > W + p.s) p.x = -p.s;
        ctx.fillStyle = 'rgba(' + p.o + ',' + p.a + ')';
        ctx.fillRect(p.x | 0, p.y | 0, p.s, p.s);
      }
      raf = requestAnimationFrame(tick);
    }

    function start() {
      if (!raf && visible) {
        canvas.classList.add('ready');
        raf = requestAnimationFrame(tick);
      }
    }

    function stop() {
      if (raf) { cancelAnimationFrame(raf); raf = null; }
    }

    resize();
    window.addEventListener('resize', function () {
      resize();
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0] && entries[0].isIntersecting;
        if (visible) start(); else stop();
      }, { threshold: 0.05 }).observe(canvas.parentElement);
    } else {
      start();
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
  }

  /* ---------- Year ---------- */

  function setupYear() {
    var el = document.getElementById('year');
    if (el) el.textContent = String(new Date().getFullYear());
  }

  /* ---------- Re-apply dynamic labels on language change ---------- */

  function setupLangRefresh() {
    window.addEventListener('retromine:lang', function () {
      var trigger = document.getElementById('menuToggle');
      if (trigger && trigger.getAttribute('aria-expanded') !== 'true') {
        trigger.setAttribute('aria-label', t('aria_menu_open'));
      }
    });
  }

  function init() {
    setupTheme();
    setupMenu();
    setupRanks();
    setupPlaceholders();
    setupCopyIp();
    setupParticles();
    setupYear();
    setupLangRefresh();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
