/* ==========================================================================
   RetroMine — changelog.js
   Section «Обновления и Новости» + live admin composer blocks («Чендж лог»)
   and post reactions. Everything is driven by js/realtime.js, so drafts,
   publishes and reactions appear for every visitor at the same time.
   ========================================================================== */
(function () {
  'use strict';

  var RT = window.RetroMineRealtime;

  /* Nicks allowed to write updates (mirrors server/server.js → ADMIN_NICKS). */
  var ADMIN_NICKS = ['1m_ne1tr0', 's0nd3r', 'Morsonovich'];

  /* Five positive reactions. */
  var REACTIONS = ['👍', '❤️', '😂', '🔥', '🎉'];

  var MAX_IMAGE_W = 1200;
  var SAVE_DELAY = 250;

  var composerEls = {};   // nickLower -> element
  var saveTimers = {};    // nickLower -> pending debounce
  var localDraft = {};    // nickLower -> { body, image } mirror of what is being written
  var lastDraftsSig = '';
  var lastPostsSig = '';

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

  /* Lightweight changelog markup, the way server changelogs are usually written:
       ## Название группы
       01. Пункт списка
     Everything else stays a plain paragraph. */
  function inlineMarkup(value) {
    return esc(value).replace(/(https?:\/\/[^\s<]+)/g, function (url) {
      return '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + url + '</a>';
    });
  }

  function renderBody(value) {
    var lines = String(value == null ? '' : value).split(/\r?\n/);
    var html = '';
    var inList = false;

    function closeList() {
      if (inList) { html += '</div>'; inList = false; }
    }

    lines.forEach(function (raw) {
      var line = raw.trim();
      if (!line) { closeList(); return; }

      var heading = line.match(/^#{1,3}\s+(.*)$/);
      if (heading) {
        closeList();
        html += '<h4 class="post-group">' + esc(heading[1]) + '</h4>';
        return;
      }

      var item = line.match(/^(\d{1,3})[.)]\s+(.*)$/);
      if (item) {
        if (!inList) { html += '<div class="post-items">'; inList = true; }
        var num = Number(item[1]);
        var pad = (num < 10 ? '0' : '') + num;
        html += '<p class="post-item"><span class="post-item-num mc-num">' + pad + '</span>' +
          '<span class="post-item-text">' + inlineMarkup(item[2]) + '</span></p>';
        return;
      }

      closeList();
      html += '<p class="post-line">' + inlineMarkup(line) + '</p>';
    });

    closeList();
    return html;
  }

  function formatDate(ts) {
    var d = new Date(Number(ts) || Date.now());
    try {
      return d.toLocaleString(lang() === 'uk' ? 'uk-UA' : lang(), {
        day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });
    } catch (e) {
      return d.toLocaleString();
    }
  }

  function me() {
    return RT.me();
  }

  /* ------------------------------------------------------------- reactions */

  function reactionsMarkup(post) {
    var mine = RT.myReactions(post) || [];
    return (
      '<div class="post-reactions">' +
        REACTIONS.map(function (emoji) {
          var count = (post.reactions && post.reactions[emoji]) || 0;
          var active = mine.indexOf(emoji) !== -1;
          return (
            '<button class="reaction' + (active ? ' is-active' : '') + '" type="button"' +
              ' data-react="' + esc(post.id) + '" data-emoji="' + esc(emoji) + '"' +
              ' aria-pressed="' + (active ? 'true' : 'false') + '"' +
              ' aria-label="' + esc(emoji + ' ' + count) + '">' +
              '<span class="reaction-emoji">' + emoji + '</span>' +
              '<span class="reaction-count">' + count + '</span>' +
            '</button>'
          );
        }).join('') +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------ posts */

  function postMarkup(post) {
    return (
      '<article class="post" data-post="' + esc(post.id) + '">' +
        '<header class="post-head">' +
          '<span class="post-author">' +
            '<span class="post-head-frame"><img src="' + esc(RT.head(post.nick)) + '" alt="" width="40" height="40" loading="lazy" /></span>' +
            '<span class="post-nick">' + esc(post.nick) + '</span>' +
          '</span>' +
          '<span class="post-meta">' +
            '<span class="post-badge">' + t('changelog_label') + '</span>' +
            '<time class="post-date" datetime="' + esc(new Date(post.publishedAt).toISOString()) + '">' + esc(formatDate(post.publishedAt)) + '</time>' +
          '</span>' +
        '</header>' +
        '<div class="post-body">' + renderBody(post.body) + '</div>' +
        (post.image ? '<div class="post-image"><img src="' + esc(post.image) + '" alt="" loading="lazy" /></div>' : '') +
        reactionsMarkup(post) +
      '</article>'
    );
  }

  function renderPosts(state) {
    var feed = document.getElementById('updatesFeed');
    if (!feed) return;
    var sig = JSON.stringify((state.posts || []).map(function (p) {
      return [p.id, p.body, p.image, JSON.stringify(p.reactions), JSON.stringify(p.voters || {})];
    }));
    if (sig === lastPostsSig) return;
    lastPostsSig = sig;

    if (!state.posts || !state.posts.length) {
      feed.innerHTML = '<p class="updates-empty">' + t('updates_empty') + '</p>';
      return;
    }
    feed.innerHTML = state.posts.map(postMarkup).join('');
  }

  /* --------------------------------------------------------- admin composers */

  function composerMarkup(nick, draft, own) {
    var body = (draft && draft.body) || '';
    var image = (draft && draft.image) || '';
    return (
      '<article class="composer" data-admin="' + esc(nick) + '">' +
        '<header class="composer-head">' +
          '<span class="composer-head-frame"><img src="' + esc(RT.head(nick)) + '" alt="" width="48" height="48" /></span>' +
          '<span class="composer-nick">' + esc(nick) + '</span>' +
          '<span class="composer-badge">' + t('changelog_label') + '</span>' +
        '</header>' +
        '<textarea class="composer-text" rows="4" placeholder="' + esc(t('composer_placeholder')) + '"' +
          (own ? '' : ' readonly') + '>' + esc(body) + '</textarea>' +
        '<div class="composer-photo"' + (image ? '' : ' hidden') + '>' +
          (image ? '<img src="' + esc(image) + '" alt="" />' : '') +
          (own ? '<button class="composer-photo-remove" type="button" data-i18n-aria="composer_remove_photo" aria-label="' + esc(t('composer_remove_photo')) + '">' +
            '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>' +
          '</button>' : '') +
        '</div>' +
        (own ?
          '<footer class="composer-foot">' +
            '<label class="composer-attach">' +
              '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>' +
              '<span>' + t('composer_add_photo') + '</span>' +
              '<input type="file" accept="image/*" class="composer-file" />' +
            '</label>' +
            '<button class="btn btn-primary composer-publish" type="button">' + t('composer_publish') + '</button>' +
          '</footer>' +
          '<p class="composer-hint">' + t('composer_hint') + '<br />' + t('composer_hint_format') + '</p>'
          : '<p class="composer-hint">' + t('composer_hint_live') + '</p>') +
      '</article>'
    );
  }

  function renderComposers(state) {
    var wrap = document.getElementById('adminComposers');
    if (!wrap) return;

    var drafts = state.drafts || {};
    var viewer = me();
    var nicks = ADMIN_NICKS.filter(function (nick) {
      if (drafts[nick.toLowerCase()]) return true;
      return viewer && viewer.admin && viewer.nick.toLowerCase() === nick.toLowerCase();
    });

    var sig = JSON.stringify(nicks);

    // Keep the local mirror in sync with the server for blocks nobody is typing in.
    nicks.forEach(function (nick) { syncLocal(nick, drafts[nick.toLowerCase()]); });

    if (sig !== lastDraftsSig) {
      lastDraftsSig = sig;
      wrap.hidden = nicks.length === 0;
      if (!nicks.length) {
        wrap.innerHTML = '';
        composerEls = {};
        return;
      }
      // Rebuild the list, then restore focus/caret for the admin who is typing.
      var active = document.activeElement;
      var activeComposer = (active && active.closest) ? active.closest('.composer') : null;
      var activeNick = activeComposer ? activeComposer.getAttribute('data-admin') : null;
      var caret = (active && typeof active.selectionStart === 'number') ? active.selectionStart : null;
      // Keep what the admin is typing: the broadcast draft can lag behind.
      var activeValue = (active && active.classList && active.classList.contains('composer-text')) ? active.value : null;

      wrap.innerHTML = nicks.map(function (nick) {
        var own = !!viewer && viewer.nick.toLowerCase() === nick.toLowerCase();
        return composerMarkup(nick, draftOf(nick), own);
      }).join('');

      composerEls = {};
      Array.prototype.forEach.call(wrap.querySelectorAll('.composer'), function (el) {
        composerEls[(el.getAttribute('data-admin') || '').toLowerCase()] = el;
      });

      if (activeNick && composerEls[activeNick.toLowerCase()]) {
        var text = composerEls[activeNick.toLowerCase()].querySelector('.composer-text');
        if (text) {
          if (activeValue !== null && text.value !== activeValue) text.value = activeValue;
          text.focus();
          if (caret !== null) { try { text.setSelectionRange(caret, caret); } catch (e) {} }
        }
      }
      return;
    }

    // Same set of blocks: only refresh their content.
    nicks.forEach(function (nick) {
      var el = composerEls[nick.toLowerCase()];
      if (!el) return;
      var draft = draftOf(nick);
      var text = el.querySelector('.composer-text');
      if (text && document.activeElement !== text && text.value !== (draft.body || '')) {
        text.value = draft.body || '';
      }
      var photo = el.querySelector('.composer-photo');
      if (photo) {
        if (draft.image) {
          if (!photo.querySelector('img') || photo.querySelector('img').getAttribute('src') !== draft.image) {
            var remove = photo.querySelector('.composer-photo-remove');
            var img = document.createElement('img');
            img.setAttribute('src', draft.image);
            img.setAttribute('alt', '');
            photo.innerHTML = '';
            photo.appendChild(img);
            if (remove) photo.appendChild(remove);
          }
          photo.hidden = false;
        } else {
          photo.hidden = true;
          photo.innerHTML = '';
        }
      }
    });
  }

  /* ------------------------------------------------------------ local edits */

  /* Local mirror of the draft: what the admin has typed/attached is kept here,
     so a debounced text save can never wipe a photo attached right after it. */
  function draftOf(nick) {
    var key = nick.toLowerCase();
    if (!localDraft[key]) {
      var d = (RT.state().drafts || {})[key] || {};
      localDraft[key] = { body: d.body || '', image: d.image || '' };
    }
    return localDraft[key];
  }

  /* Adopt the server draft when nothing is being typed right now. */
  function syncLocal(nick, draft) {
    var key = nick.toLowerCase();
    if (saveTimers[key]) return;
    localDraft[key] = { body: (draft && draft.body) || '', image: (draft && draft.image) || '' };
  }

  function sendNow(nick) {
    var key = nick.toLowerCase();
    clearTimeout(saveTimers[key]);
    saveTimers[key] = null;
    var d = draftOf(nick);
    RT.saveDraft(d.body, d.image);
  }

  function scheduleSave(nick) {
    var key = nick.toLowerCase();
    clearTimeout(saveTimers[key]);
    saveTimers[key] = setTimeout(function () {
      saveTimers[key] = null;
      sendNow(nick);
    }, SAVE_DELAY);
  }

  function shrinkImage(file, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, MAX_IMAGE_W / img.width);
        var w = Math.max(1, Math.round(img.width * scale));
        var h = Math.max(1, Math.round(img.height * scale));
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        cb(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = function () { cb(''); };
      img.src = reader.result;
    };
    reader.onerror = function () { cb(''); };
    reader.readAsDataURL(file);
  }

  function setupComposerEvents() {
    var wrap = document.getElementById('adminComposers');
    if (!wrap) return;

    wrap.addEventListener('input', function (e) {
      var text = e.target.closest ? e.target.closest('.composer-text') : null;
      if (!text || text.readOnly) return;
      var nick = text.closest('.composer').getAttribute('data-admin');
      draftOf(nick).body = text.value;
      scheduleSave(nick);
    });

    wrap.addEventListener('change', function (e) {
      var file = e.target.closest ? e.target.closest('.composer-file') : null;
      if (!file || !file.files || !file.files[0]) return;
      var nick = file.closest('.composer').getAttribute('data-admin');
      shrinkImage(file.files[0], function (dataUrl) {
        if (!dataUrl) return;
        var text = file.closest('.composer').querySelector('.composer-text');
        var d = draftOf(nick);
        if (text) d.body = text.value;
        d.image = dataUrl;
        sendNow(nick);
      });
      file.value = '';
    });

    wrap.addEventListener('click', function (e) {
      var remove = e.target.closest ? e.target.closest('.composer-photo-remove') : null;
      if (remove) {
        var nickRemove = remove.closest('.composer').getAttribute('data-admin');
        var textRemove = remove.closest('.composer').querySelector('.composer-text');
        var dRemove = draftOf(nickRemove);
        if (textRemove) dRemove.body = textRemove.value;
        dRemove.image = '';
        sendNow(nickRemove);
        return;
      }
      var publish = e.target.closest ? e.target.closest('.composer-publish') : null;
      if (publish) {
        var nick = publish.closest('.composer').getAttribute('data-admin');
        var text = publish.closest('.composer').querySelector('.composer-text');
        var d = draftOf(nick);
        if (text) d.body = text.value;
        sendNow(nick);
        setTimeout(function () {
          RT.publish();
          toast(t('toast_published'));
        }, 60);
      }
    });
  }

  function setupPostEvents() {
    var feed = document.getElementById('updatesFeed');
    if (!feed) return;
    feed.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-react]') : null;
      if (!btn) return;
      RT.react(btn.getAttribute('data-react'), btn.getAttribute('data-emoji'));
    });
  }

  /* ------------------------------------------------------------------- init */

  function render() {
    var state = RT.state();
    renderComposers(state);
    renderPosts(state);
  }

  function init() {
    setupComposerEvents();
    setupPostEvents();
    RT.ready().then(function () { render(); });

    RT.subscribe(function () { render(); });

    if (window.RetroMineAccount) {
      window.RetroMineAccount.onChange(function () {
        lastDraftsSig = '__reset__';
        render();
      });
    }

    window.addEventListener('retromine:lang', function () {
      lastPostsSig = '__reset__';
      lastDraftsSig = '__reset__';
      render();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
