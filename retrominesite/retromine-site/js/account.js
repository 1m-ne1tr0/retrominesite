/* ==========================================================================
   RetroMine — account.js
   «Личный кабинет»: login by Minecraft nick + password, then the player card
   (skin head, playtime, kills, deaths, privilege, last seen, 2FA, online).
   Reuses the existing modal component from index.html / css/style.css.
   ========================================================================== */
(function () {
  'use strict';

  var RT = window.RetroMineRealtime;
  var listeners = [];
  var lastFocused = null;

  function t(key) {
    return window.RetroMineI18n ? window.RetroMineI18n.t(key) : key;
  }

  function lang() {
    return (window.RetroMineI18n && window.RetroMineI18n.lang) || 'ru';
  }

  function toast(msg) {
    if (window.RetroMineToast) window.RetroMineToast(msg);
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function nl2br(value) {
    return esc(value).replace(/\n/g, '<br>');
  }

  function formatPlaytime(minutes) {
    var total = Math.max(0, Math.round(Number(minutes) || 0));
    var h = Math.floor(total / 60);
    var m = total % 60;
    var mm = (m < 10 ? '0' : '') + m;
    return h + ' ' + t('time_h') + ' ' + mm + ' ' + t('time_m');
  }

  function formatDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    try {
      return d.toLocaleString(lang() === 'uk' ? 'uk-UA' : lang(), {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    } catch (e) {
      return d.toLocaleString();
    }
  }

  function notify() {
    listeners.forEach(function (fn) {
      try { fn(); } catch (e) {}
    });
  }

  /* ------------------------------------------------------------- rendering */

  function statRow(label, value) {
    return '<li><span>' + label + '</span><strong>' + value + '</strong></li>';
  }

  function renderLogin(error) {
    return (
      '<form class="cabinet-login" id="cabinetLogin" novalidate>' +
        '<p class="cabinet-hint" data-i18n="cabinet_login_hint">' + t('cabinet_login_hint') + '</p>' +
        '<label class="cabinet-field">' +
          '<span data-i18n="cabinet_nick">' + t('cabinet_nick') + '</span>' +
          '<input class="cabinet-input" id="cabinetNick" type="text" name="nick" autocomplete="username" spellcheck="false" required />' +
        '</label>' +
        '<label class="cabinet-field">' +
          '<span data-i18n="cabinet_password">' + t('cabinet_password') + '</span>' +
          '<input class="cabinet-input" id="cabinetPass" type="password" name="password" autocomplete="current-password" required />' +
        '</label>' +
        '<p class="cabinet-error"' + (error ? '' : ' hidden') + '>' + esc(error || '') + '</p>' +
        '<button class="btn btn-primary btn-block" type="submit">' + t('cabinet_login_btn') + '</button>' +
      '</form>'
    );
  }

  function renderProfile(p) {
    var status = p.online ? t('status_online') : t('status_offline');
    return (
      '<div class="cabinet-grid">' +
        '<div class="cabinet-head-frame">' +
          '<img src="' + esc(RT.head(p.nick)) + '" alt="" width="96" height="96" />' +
        '</div>' +
        '<div class="cabinet-main">' +
          '<p class="cabinet-nick">' + esc(p.nick) + '</p>' +
          '<p class="cabinet-status ' + (p.online ? 'is-online' : 'is-offline') + '">' +
            '<span class="status-dot" aria-hidden="true"></span>' + esc(status) +
          '</p>' +
          '<ul class="cabinet-stats">' +
            statRow(t('label_playtime'), formatPlaytime(p.playtimeMinutes)) +
            statRow(t('label_kills'), esc(p.kills)) +
            statRow(t('label_deaths'), esc(p.deaths)) +
            statRow(t('label_privilege'), esc(p.privilege)) +
            statRow(t('label_last_seen'), esc(formatDate(p.lastSeen))) +
            statRow(t('label_2fa'), esc(p.twoFA ? t('twofa_on') : t('twofa_off'))) +
          '</ul>' +
          (p.admin ? '<p class="cabinet-admin-note">' + t('cabinet_admin_note') + '</p>' : '') +
          '<button class="btn btn-primary btn-block" id="accountLogout" type="button">' + t('cabinet_logout') + '</button>' +
        '</div>' +
      '</div>'
    );
  }

  function render(error) {
    var body = document.getElementById('accountBody');
    if (!body) return;
    var p = RT.me();
    body.innerHTML = p ? renderProfile(p) : renderLogin(error);

    if (!p) {
      var form = document.getElementById('cabinetLogin');
      if (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var nick = (document.getElementById('cabinetNick') || {}).value || '';
          var pass = (document.getElementById('cabinetPass') || {}).value || '';
          var btn = form.querySelector('button[type="submit"]');
          if (btn) btn.disabled = true;
          RT.login(nick.trim(), pass).then(function (player) {
            render();
            notify();
            if (player && player.admin) toast(t('toast_admin_ready'));
          }).catch(function () {
            render(t('cabinet_bad_creds'));
            var first = document.getElementById('cabinetNick');
            if (first) first.focus();
          });
        });
      }
      var nickInput = document.getElementById('cabinetNick');
      if (nickInput) nickInput.focus();
      return;
    }

    var out = document.getElementById('accountLogout');
    if (out) {
      out.addEventListener('click', function () {
        RT.logout().then(function () {
          render();
          notify();
        });
      });
    }
  }

  /* ---------------------------------------------------------------- modal */

  function openModal() {
    var modal = document.getElementById('accountModal');
    if (!modal) return;
    lastFocused = document.activeElement;

    var p = RT.me();
    if (p) {
      // Refresh the live fields (online / last seen) every time it is opened.
      RT.profile(p.nick).then(function (fresh) {
        if (fresh && document.getElementById('accountBody')) render();
      }).catch(function () {});
    }
    render();
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    var closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    var modal = document.getElementById('accountModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  function setupModal() {
    var modal = document.getElementById('accountModal');
    if (!modal) return;

    modal.querySelectorAll('[data-close-modal]').forEach(function (el) {
      el.addEventListener('click', closeModal);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });

    modal.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var focusables = modal.querySelectorAll('button, a[href], select, input, [tabindex]:not([tabindex="-1"])');
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  function init() {
    var btn = document.getElementById('accountBtn');
    if (btn) btn.addEventListener('click', openModal);

    var mobileBtn = document.getElementById('accountBtnMobile');
    if (mobileBtn) {
      mobileBtn.addEventListener('click', function () {
        if (window.RetroMineMenu && window.RetroMineMenu.close) window.RetroMineMenu.close();
        setTimeout(openModal, 260);
      });
    }

    setupModal();
    RT.ready().then(function () { render(); });

    window.addEventListener('retromine:lang', function () { render(); });
  }

  window.RetroMineAccount = {
    open: openModal,
    close: closeModal,
    onChange: function (fn) { listeners.push(fn); },
    player: function () { return RT.me(); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
