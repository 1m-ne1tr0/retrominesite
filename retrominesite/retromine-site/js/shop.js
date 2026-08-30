/* ==========================================================================
   RetroMine — shop.js
   Shop data, category tabs, product cards and the checkout modal stub.
   Prices are fixed RUB/UAH pairs from the ТЗ — no auto conversion.
   Checkout is a stub, structured to be replaced by a real payment API.
   ========================================================================== */
(function () {
  'use strict';

  /* Prices: exact RUB/UAH pairs from the ТЗ (never auto-converted). */
  var CATALOG = {
    privileges: [
      { id: 'diplomat',  nameKey: 'prod_diplomat',   rub: 100,  uah: 50,   icon: 'assets/items/sword_stone.png' },
      { id: 'deputy',    nameKey: 'prod_deputy',     rub: 250,  uah: 130,  icon: 'assets/items/sword_iron.png' },
      { id: 'senator',   nameKey: 'prod_senator',    rub: 500,  uah: 250,  icon: 'assets/items/sword_gold.png' },
      { id: 'minister',  nameKey: 'prod_minister',   rub: 800,  uah: 400,  icon: 'assets/items/sword_diamond.png' },
      { id: 'chancellor',nameKey: 'prod_chancellor', rub: 1600, uah: 800,  icon: 'assets/items/sword_diamond.png', glint: true },
      { id: 'hegemon',   nameKey: 'prod_hegemon',    rub: 2300, uah: 1150, icon: 'assets/items/sword_netherite.png' }
    ],
    cases: [
      { id: 'case_silver',      nameKey: 'prod_case_silver',      rub: 50,  uah: 25,  icon: 'assets/items/case_silver.svg' },
      { id: 'case_keys',        nameKey: 'prod_case_keys',        rub: 80,  uah: 40,  icon: 'assets/items/case_keys.svg' },
      { id: 'case_mobs',        nameKey: 'prod_case_mobs',        rub: 80,  uah: 40,  icon: 'assets/items/case_mobs.svg' },
      { id: 'case_gold',        nameKey: 'prod_case_gold',        rub: 120, uah: 60,  icon: 'assets/items/case_gold.svg' },
      { id: 'case_ranks',       nameKey: 'prod_case_ranks',       rub: 250, uah: 130, icon: 'assets/items/case_ranks.svg' },
      { id: 'case_allornothing',nameKey: 'prod_case_allornothing',rub: 850, uah: 430, icon: 'assets/items/case_allornothing.svg' }
    ],
    currency: [
      { id: 'gold', nameKey: 'prod_gold', rub: 2, uah: 1, icon: 'assets/items/ingot_gold.png' }
    ],
    other: [
      { id: 'farm',   nameKey: 'prod_farm',   rub: 150, uah: 75,  icon: 'assets/items/farm.svg' },
      { id: 'unban',  nameKey: 'prod_unban',  rub: 250, uah: 130, icon: 'assets/items/unban.svg' },
      { id: 'unmute', nameKey: 'prod_unmute', rub: 100, uah: 50,  icon: 'assets/items/unmute.svg' }
    ]
  };

  var activeCategory = 'privileges';
  var lastFocused = null;

  function t(key) {
    return window.RetroMineI18n ? window.RetroMineI18n.t(key) : key;
  }

  /* ---------- Card rendering ---------- */

  function render() {
    var grid = document.getElementById('shopGrid');
    if (!grid) return;

    var items = CATALOG[activeCategory] || [];
    grid.setAttribute('data-count', String(items.length));

    var html = items.map(function (p) {
            var iconInner = p.glint
        ? '<span class="icon-wrap"><img src="' + p.icon + '" alt="" width="80" height="80" loading="lazy"><span class="glint-layer" aria-hidden="true"></span></span>'
        : '<img src="' + p.icon + '" alt="" width="80" height="80" loading="lazy">';
      return (
        '<article class="product-card">' +
                    '<span class="product-icon">' + iconInner + '</span>' +
          '<h3 class="product-name">' + t(p.nameKey) + '</h3>' +
          '<div class="product-prices">' +
            '<span class="price-rub">' + p.rub + ' ₽</span>' +
            '<span class="price-uah">' + p.uah + ' грн</span>' +
          '</div>' +
          '<button class="btn btn-primary buy-btn" type="button" data-buy="' + p.id + '" data-cat="' + activeCategory + '">' + t('buy') + '</button>' +
        '</article>'
      );
    }).join('');

    // Keep the noscript hint only when JS renders nothing (safety)
    grid.innerHTML = html;
  }

  /* ---------- Tabs ---------- */

  function setupTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab[data-cat]'));
    if (!tabs.length) return;

    function select(tab) {
      tabs.forEach(function (tb) {
        var selected = tb === tab;
        tb.setAttribute('aria-selected', selected ? 'true' : 'false');
        tb.tabIndex = selected ? 0 : -1;
      });
      activeCategory = tab.getAttribute('data-cat');
      var panel = document.getElementById('shopGrid');
      if (panel) panel.setAttribute('aria-labelledby', tab.id);
      render();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) {
          e.preventDefault();
          next.focus();
          select(next);
        }
      });
    });
  }

  /* ---------- Checkout modal (stub, API-ready) ---------- */

  function openModal(product) {
    var modal = document.getElementById('productModal');
    if (!modal || !product) return;

    var icon = modal.querySelector('#modalIcon');
    var title = modal.querySelector('#modalTitle');
    var price = modal.querySelector('#modalPrice');

    if (icon) icon.src = product.icon;
    var glint = modal.querySelector('#modalGlint');
    if (glint) glint.hidden = !product.glint;
    if (title) title.textContent = t(product.nameKey);
    if (price) {
      price.innerHTML = '<span class="rub">' + product.rub + ' ₽</span><span class="uah">' + product.uah + ' грн</span>';
    }

    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    var closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    var modal = document.getElementById('productModal');
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  function setupModal() {
    var modal = document.getElementById('productModal');
    if (!modal) return;

    modal.querySelectorAll('[data-close-modal]').forEach(function (el) {
      el.addEventListener('click', closeModal);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });

    // Simple focus trap
    modal.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var focusables = modal.querySelectorAll(
        'button, a[href], select, input, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  /* ---------- Buy buttons (event delegation) ---------- */

  function setupBuy() {
    var grid = document.getElementById('shopGrid');
    if (!grid) return;

    grid.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-buy]');
      if (!btn) return;
      var cat = btn.getAttribute('data-cat');
      var id = btn.getAttribute('data-buy');
      var product = (CATALOG[cat] || []).find(function (p) { return p.id === id; });
      if (!product) return;

      openModal(product);
      RetroMineShop.checkout(product);
    });
  }

  /* ---------- Public API ---------- */

  /**
   * Checkout stub. Replace the body with a real payment API call, e.g.:
   *   const res = await fetch('/api/checkout', { method: 'POST',
   *     body: JSON.stringify({ productId: product.id }) });
   *   const { paymentUrl } = await res.json();
   *   window.open(paymentUrl, '_blank');
   * The modal stays as the UI layer; show a spinner in .modal-note while
   * awaiting, then redirect or show a QR on success.
   */
  window.RetroMineShop = {
    catalog: CATALOG,
    checkout: function (product) {
      // TODO: integrate payment API (see docstring). For now: no-op,
      // the modal informs the user that payments are not live yet.
      return Promise.resolve({ ok: false, reason: 'payment_not_configured', product: product.id });
    }
  };

  function init() {
    setupTabs();
    setupModal();
    setupBuy();
    render();

    window.addEventListener('retromine:lang', render);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
