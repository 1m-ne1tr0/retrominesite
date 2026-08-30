/* ==========================================================================
   RetroMine — realtime.js
   One API for the live features (личный кабинет + «Обновления и Новости»)
   with two interchangeable drivers:

     • local    — server/server.js: REST + WebSocket broadcast (default)
     • firebase — Firestore onSnapshot + Firebase Auth

   Both drivers expose the same shape:
     state    = { posts: [...], drafts: { nickLower: {...} } }
     post     = { id, nick, body, image, publishedAt, reactions, voters }
     player   = { nick, head, privilege, playtimeMinutes, kills, deaths,
                  lastSeen, twoFA, online, admin }

   UI code (js/account.js, js/changelog.js) never talks to a backend directly.
   ========================================================================== */
(function () {
  'use strict';

  var cfg = window.RETROMINE_FIREBASE || { enabled: false };
  var mode = (cfg.enabled && cfg.config && cfg.config.apiKey) ? 'firebase' : 'local';

  var VOTER_KEY = 'retromine.voter';

  function voterId() {
    var id = null;
    try { id = localStorage.getItem(VOTER_KEY); } catch (e) {}
    if (!id) {
      id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      try { localStorage.setItem(VOTER_KEY, id); } catch (e) {}
    }
    return id;
  }

  /* ------------------------------------------------------------ local driver */

  function localDriver() {
    var state = { posts: [], drafts: {}, ts: 0 };
    var subs = [];
    var ws = null;
    var retry = null;
    var me = null;

    function emit() {
      subs.slice().forEach(function (fn) {
        try { fn(state); } catch (e) { /* keep other subscribers alive */ }
      });
    }

    function json(res) {
      if (!res.ok) throw new Error('http ' + res.status);
      return res.json();
    }

    /* (Re)connect. Called again after login/logout so that the socket picks up
       the new session cookie — the server binds admin rights to the session. */
    function connect() {
      clearTimeout(retry);
      if (ws) {
        try { ws.onclose = null; ws.close(); } catch (e) {}
        ws = null;
      }
      var proto = location.protocol === 'https:' ? 'wss://' : 'ws://';
      try {
        ws = new WebSocket(proto + location.host + '/ws');
      } catch (e) {
        retry = setTimeout(connect, 3000);
        return;
      }
      ws.onmessage = function (ev) {
        var msg;
        try { msg = JSON.parse(ev.data); } catch (e) { return; }
        if (msg && msg.type === 'state') {
          state = { posts: msg.posts || [], drafts: msg.drafts || {}, ts: msg.ts || 0, echo: msg.echo || '' };
          emit();
        }
      };
      ws.onclose = function () { retry = setTimeout(connect, 2500); };
      ws.onerror = function () { try { ws.close(); } catch (e) {} };
    }

    return {
      mode: 'local',
      init: function () {
        return fetch('api/me').then(json).then(function (data) {
          me = data.player || null;
          return fetch('api/state').then(json).then(function (s) {
            state = { posts: s.posts || [], drafts: s.drafts || {}, ts: s.ts || 0 };
            connect();
            emit();
            return me;
          });
        }).catch(function () {
          connect();
          return null;
        });
      },
      me: function () { return me; },
      login: function (nick, password) {
        return fetch('api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nick: nick, password: password })
        }).then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (data) {
            if (!res.ok || !data.ok) {
              var err = new Error(data.error || 'bad_credentials');
              err.code = data.error || 'bad_credentials';
              throw err;
            }
            me = data.player;
            connect();
            return me;
          });
        });
      },
      logout: function () {
        return fetch('api/logout', { method: 'POST' }).then(function () {
          me = null;
          connect();
        });
      },
      profile: function (nick) {
        return fetch('api/player/' + encodeURIComponent(nick)).then(json).then(function (d) { return d.player; });
      },
      head: function (nick) { return 'api/head/' + encodeURIComponent(nick) + '.png'; },
      state: function () { return state; },
      subscribe: function (fn) {
        subs.push(fn);
        return function () { subs = subs.filter(function (f) { return f !== fn; }); };
      },
      send: function (msg) {
        if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
      },
      saveDraft: function (body, image) { this.send({ type: 'draft', body: body, image: image }); },
      publish: function () { this.send({ type: 'publish' }); },
      react: function (postId, emoji) { this.send({ type: 'reaction', postId: postId, emoji: emoji, voter: voterId() }); },
      myReactions: function (post) {
        return (post && post.voters && post.voters[voterId()]) || [];
      }
    };
  }

  /* --------------------------------------------------------- firebase driver */

  function firebaseDriver() {
    var fb = null;
    var db = null;
    var auth = null;
    var state = { posts: [], drafts: {}, ts: 0 };
    var subs = [];
    var me = null;
    var unsubPosts = null;
    var unsubDrafts = null;
    var C = (cfg.collections || { players: 'players', posts: 'posts', drafts: 'drafts' });

    function emit() {
      subs.slice().forEach(function (fn) {
        try { fn(state); } catch (e) {}
      });
    }

    function load() {
      var v = cfg.sdkVersion || '10.12.2';
      var base = 'https://www.gstatic.com/firebasejs/' + v + '/';
      return Promise.all([
        import(base + 'firebase-app.js'),
        import(base + 'firebase-auth.js'),
        import(base + 'firebase-firestore.js')
      ]).then(function (mods) {
        fb = { app: mods[0], auth: mods[1], fs: mods[2] };
        var app = fb.app.getApps().length ? fb.app.getApp() : fb.app.initializeApp(cfg.config);
        auth = fb.auth.getAuth(app);
        db = fb.fs.getFirestore(app);
        return fb.auth.setPersistence(auth, fb.auth.browserLocalPersistence);
      });
    }

    function nickFromEmail(email) {
      var at = String(email || '').indexOf('@');
      return at > 0 ? email.slice(0, at) : '';
    }

    function readPlayer(nickLower) {
      return fb.fs.getDoc(fb.fs.doc(db, C.players, nickLower)).then(function (snap) {
        if (!snap.exists()) return null;
        var d = snap.data();
        return {
          nick: d.nick || nickLower,
          head: 'https://mc-heads.net/avatar/' + encodeURIComponent(d.nick || nickLower) + '/96',
          privilege: d.privilege || 'Игрок',
          playtimeMinutes: Number(d.playtimeMinutes || 0),
          kills: Number(d.kills || 0),
          deaths: Number(d.deaths || 0),
          lastSeen: d.lastSeen && d.lastSeen.toDate ? d.lastSeen.toDate().toISOString() : (d.lastSeen || null),
          twoFA: !!d.twoFA,
          online: !!d.online,
          admin: !!d.admin
        };
      });
    }

    function postFromSnap(snap) {
      var d = snap.data() || {};
      return {
        id: snap.id,
        nick: d.nick || '',
        body: d.body || '',
        image: d.image || '',
        publishedAt: d.publishedAt && d.publishedAt.toDate ? d.publishedAt.toDate().getTime() : Number(d.publishedAt || Date.now()),
        reactions: d.reactions || {},
        voters: d.voters || {}
      };
    }

    function watch() {
      if (unsubPosts) unsubPosts();
      if (unsubDrafts) unsubDrafts();
      unsubPosts = fb.fs.onSnapshot(fb.fs.query(fb.fs.collection(db, C.posts), fb.fs.orderBy('publishedAt', 'desc')), function (snap) {
        state.posts = snap.docs.map(postFromSnap);
        state.ts = Date.now();
        emit();
      });
      unsubDrafts = fb.fs.onSnapshot(fb.fs.collection(db, C.drafts), function (snap) {
        var drafts = {};
        snap.docs.forEach(function (doc) {
          var d = doc.data() || {};
          drafts[doc.id] = {
            nick: d.nick || doc.id,
            body: d.body || '',
            image: d.image || '',
            updatedAt: d.updatedAt && d.updatedAt.toDate ? d.updatedAt.toDate().getTime() : Number(d.updatedAt || 0)
          };
        });
        state.drafts = drafts;
        state.ts = Date.now();
        emit();
      });
    }

    return {
      mode: 'firebase',
      init: function () {
        return load().then(function () {
          fb.auth.onAuthStateChanged(auth, function (user) {
            if (user) {
              readPlayer(nickFromEmail(user.email)).then(function (p) { me = p; emit(); });
            } else {
              me = null;
              emit();
            }
          });
          watch();
          return null;
        });
      },
      me: function () { return me; },
      login: function (nick, password) {
        var email = String(nick).toLowerCase() + '@' + (cfg.emailDomain || 'retromine.fun');
        return fb.auth.signInWithEmailAndPassword(auth, email, password).then(function (cred) {
          return readPlayer(nickFromEmail(cred.user.email)).then(function (p) {
            me = p;
            return p;
          });
        });
      },
      logout: function () { return fb.auth.signOut(auth).then(function () { me = null; }); },
      profile: function (nick) { return readPlayer(String(nick).toLowerCase()); },
      head: function (nick) { return 'https://mc-heads.net/avatar/' + encodeURIComponent(nick) + '/96'; },
      state: function () { return state; },
      subscribe: function (fn) {
        subs.push(fn);
        return function () { subs = subs.filter(function (f) { return f !== fn; }); };
      },
      saveDraft: function (body, image) {
        if (!me) return;
        var ref = fb.fs.doc(db, C.drafts, me.nick.toLowerCase());
        if (!body && !image) return fb.fs.deleteDoc(ref);
        return fb.fs.setDoc(ref, {
          nick: me.nick, body: body, image: image, updatedAt: fb.fs.serverTimestamp()
        }, { merge: true });
      },
      publish: function () {
        if (!me) return;
        var key = me.nick.toLowerCase();
        var draft = state.drafts[key];
        if (!draft || (!draft.body.trim() && !draft.image)) return;
        return fb.fs.addDoc(fb.fs.collection(db, C.posts), {
          nick: me.nick,
          body: draft.body,
          image: draft.image,
          publishedAt: fb.fs.serverTimestamp(),
          reactions: {},
          voters: {}
        }).then(function () { return fb.fs.deleteDoc(fb.fs.doc(db, C.drafts, key)); });
      },
      react: function (postId, emoji) {
        var ref = fb.fs.doc(db, C.posts, postId);
        var post = state.posts.filter(function (p) { return p.id === postId; })[0];
        var mine = this.myReactions(post);
        var had = mine.indexOf(emoji) !== -1;
        var update = {};
        update['reactions.' + emoji] = fb.fs.increment(had ? -1 : 1);
        update['voters.' + voterId()] = had ? fb.fs.arrayRemove(emoji) : fb.fs.arrayUnion(emoji);
        return fb.fs.updateDoc(ref, update);
      },
      myReactions: function (post) {
        return (post && post.voters && post.voters[voterId()]) || [];
      }
    };
  }

  var driver = mode === 'firebase' ? firebaseDriver() : localDriver();
  var readyPromise = null;

  window.RetroMineRealtime = {
    mode: driver.mode,
    ready: function () {
      if (!readyPromise) readyPromise = driver.init();
      return readyPromise;
    },
    me: function () { return driver.me(); },
    login: function (nick, password) { return driver.login(nick, password); },
    logout: function () { return driver.logout(); },
    profile: function (nick) { return driver.profile(nick); },
    head: function (nick) { return driver.head(nick); },
    state: function () { return driver.state(); },
    subscribe: function (fn) { return driver.subscribe(fn); },
    saveDraft: function (body, image) { return driver.saveDraft(body, image); },
    publish: function () { return driver.publish(); },
    react: function (postId, emoji) { return driver.react(postId, emoji); },
    myReactions: function (post) { return driver.myReactions(post); },
    voterId: voterId
  };
})();
