#!/usr/bin/env node
/* ==========================================================================
   RetroMine — server.js
   Minimal dependency-free node server used by the site's live features:
     • static hosting of retromine-site/
     • player profiles (личный кабинет) + nick/password login
     • "Обновления и Новости": published posts, admin drafts, reactions
     • WebSocket broadcast so every visitor sees changes in real time
     • /api/head/<nick>.png — cached proxy of the Minecraft skin head

   Start:  node server/server.js   (PORT=8080 by default)
   ========================================================================== */
'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'retromine-site');
const DATA_DIR = path.join(__dirname, 'data');
const HEAD_CACHE_DIR = path.join(__dirname, 'cache', 'heads');
const PLAYERS_FILE = path.join(DATA_DIR, 'players.json');
const STATE_FILE = path.join(DATA_DIR, 'changelog.json');
const PORT = Number(process.env.PORT || 8080);

/* The only nicks allowed to write "Чендж лог" entries. */
const ADMIN_NICKS = ['1m_ne1tr0', 's0nd3r', 'Morsonovich'];

/* The five positive reactions used under published posts. */
const REACTIONS = ['👍', '❤️', '😂', '🔥', '🎉'];

const MAX_BODY = 8000;      // changelog text
const MAX_IMAGE = 900000;   // ~1.2 MB base64 after canvas downscale

/* ------------------------------------------------------------------ utils */

function ensureDirs() {
  [DATA_DIR, HEAD_CACHE_DIR].forEach(function (dir) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return fallback;
  }
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

function clamp(v, max) {
  return typeof v === 'string' ? v.slice(0, max) : '';
}

function isAdminNick(nick) {
  if (!nick) return false;
  return ADMIN_NICKS.some(function (n) { return n.toLowerCase() === String(nick).toLowerCase(); });
}

/* ------------------------------------------------------------ players */

let PLAYERS = [];

function loadPlayers() {
  PLAYERS = readJson(PLAYERS_FILE, []).map(function (p) {
    return {
      nick: p.nick,
      salt: p.salt || '',
      hash: p.hash || '',
      privilege: p.privilege || 'Игрок',
      playtimeMinutes: Number(p.playtimeMinutes || 0),
      kills: Number(p.kills || 0),
      deaths: Number(p.deaths || 0),
      lastSeen: p.lastSeen || null,
      twoFA: !!p.twoFA,
      online: !!p.online
    };
  });
}

function findPlayer(nick) {
  var needle = String(nick || '').toLowerCase();
  return PLAYERS.find(function (p) { return p.nick.toLowerCase() === needle; }) || null;
}

function verifyPassword(player, password) {
  if (!player || !player.hash || !player.salt) return false;
  var hash = crypto.scryptSync(String(password || ''), player.salt, 64).toString('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(player.hash, 'hex'));
  } catch (e) {
    return false;
  }
}

/* Public profile shape consumed by js/account.js and js/changelog.js. */
function publicProfile(player) {
  return {
    nick: player.nick,
    head: 'api/head/' + encodeURIComponent(player.nick) + '.png',
    privilege: player.privilege,
    playtimeMinutes: player.playtimeMinutes,
    kills: player.kills,
    deaths: player.deaths,
    lastSeen: player.lastSeen,
    twoFA: player.twoFA,
    online: player.online,
    admin: isAdminNick(player.nick)
  };
}

/* ------------------------------------------------------------- sessions */

const SESSION_COOKIE = 'rm_session';
const sessions = new Map(); // token -> nick

function sessionFromReq(req) {
  var cookie = req.headers.cookie || '';
  var hit = cookie.split(';').map(function (s) { return s.trim(); }).find(function (s) {
    return s.indexOf(SESSION_COOKIE + '=') === 0;
  });
  if (!hit) return null;
  var token = hit.slice(SESSION_COOKIE.length + 1);
  var nick = sessions.get(token);
  if (!nick) return null;
  return { token: token, nick: nick };
}

function createSession(nick) {
  var token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, nick);
  return token;
}

/* --------------------------------------------------------------- state */

/* state = { posts: [...], drafts: { nickLower: { nick, body, image, updatedAt } } } */
let STATE = { posts: [], drafts: {} };

function loadState() {
  var raw = readJson(STATE_FILE, null);
  STATE = {
    posts: Array.isArray(raw && raw.posts) ? raw.posts.map(normalizePost) : [],
    drafts: (raw && raw.drafts && typeof raw.drafts === 'object') ? raw.drafts : {}
  };
  Object.keys(STATE.drafts).forEach(function (key) {
    STATE.drafts[key] = normalizeDraft(STATE.drafts[key]);
  });
  STATE.posts.sort(function (a, b) { return b.publishedAt - a.publishedAt; });
}

function normalizePost(p) {
  var reactions = {};
  REACTIONS.forEach(function (e) { reactions[e] = 0; });
  if (p && p.reactions) {
    REACTIONS.forEach(function (e) {
      var n = Number(p.reactions[e]);
      if (n > 0) reactions[e] = n;
    });
  }
  return {
    id: (p && p.id) || crypto.randomBytes(8).toString('hex'),
    nick: (p && p.nick) || '',
    body: clamp(p && p.body, MAX_BODY),
    image: (p && p.image && String(p.image).indexOf('data:image/') === 0) ? String(p.image).slice(0, MAX_IMAGE) : '',
    publishedAt: Number(p && p.publishedAt) || Date.now(),
    reactions: reactions,
    voters: (p && p.voters && typeof p.voters === 'object') ? p.voters : {}
  };
}

function normalizeDraft(d) {
  return {
    nick: (d && d.nick) || '',
    body: clamp(d && d.body, MAX_BODY),
    image: (d && d.image && String(d.image).indexOf('data:image/') === 0) ? String(d.image).slice(0, MAX_IMAGE) : '',
    updatedAt: Number(d && d.updatedAt) || 0
  };
}

function saveState() {
  writeJson(STATE_FILE, STATE);
}

function publicState() {
  return { type: 'state', posts: STATE.posts, drafts: STATE.drafts, ts: Date.now() };
}

/* ----------------------------------------------------------- changelog */

function setDraft(nick, body, image) {
  var key = nick.toLowerCase();
  var draft = normalizeDraft({ nick: nick, body: body, image: image, updatedAt: Date.now() });
  if (!draft.body && !draft.image) {
    delete STATE.drafts[key];
  } else {
    STATE.drafts[key] = draft;
  }
  saveState();
}

function publishDraft(nick) {
  var key = nick.toLowerCase();
  var draft = STATE.drafts[key];
  if (!draft || (!draft.body.trim() && !draft.image)) return false;
  var post = normalizePost({
    nick: nick,
    body: draft.body,
    image: draft.image,
    publishedAt: Date.now()
  });
  STATE.posts.unshift(post);
  delete STATE.drafts[key];
  saveState();
  return post;
}

function toggleReaction(postId, emoji, voter) {
  if (REACTIONS.indexOf(emoji) === -1) return false;
  var post = STATE.posts.find(function (p) { return p.id === postId; });
  if (!post || !voter) return false;
  var mine = Array.isArray(post.voters[voter]) ? post.voters[voter].slice() : [];
  var had = mine.indexOf(emoji);
  if (had === -1) {
    mine.push(emoji);
    post.reactions[emoji] = (post.reactions[emoji] || 0) + 1;
  } else {
    mine.splice(had, 1);
    post.reactions[emoji] = Math.max(0, (post.reactions[emoji] || 0) - 1);
  }
  if (mine.length) post.voters[voter] = mine;
  else delete post.voters[voter];
  saveState();
  return true;
}

/* --------------------------------------------------------- HTTP helpers */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
};

function sendJson(res, code, payload) {
  var body = JSON.stringify(payload);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readBody(req, limit, cb) {
  var chunks = [];
  var size = 0;
  req.on('data', function (c) {
    size += c.length;
    if (size > limit) {
      cb(new Error('payload too large'), null);
      req.destroy();
      return;
    }
    chunks.push(c);
  });
  req.on('end', function () {
    var raw = Buffer.concat(chunks).toString('utf8');
    try {
      cb(null, raw ? JSON.parse(raw) : {});
    } catch (e) {
      cb(e, null);
    }
  });
  req.on('error', function (e) { cb(e, null); });
}

/* ------------------------------------------------------ skin head proxy */

function headCacheFile(nick) {
  return path.join(HEAD_CACHE_DIR, nick.toLowerCase().replace(/[^a-z0-9_]/g, '_') + '.png');
}

function serveHead(req, res, nick) {
  var cacheFile = headCacheFile(nick);
  var fallback = path.join(SITE_DIR, 'assets', 'items', 'head_default.png');

  function pipe(file, cacheHit) {
    fs.readFile(file, function (err, buf) {
      if (err) return serveHeadFallback(res, fallback);
      res.writeHead(200, {
        'Content-Type': 'image/png',
        'Content-Length': buf.length,
        'Cache-Control': 'public, max-age=3600',
        'X-Cache': cacheHit ? 'HIT' : 'MISS'
      });
      res.end(buf);
    });
  }

  fs.stat(cacheFile, function (err, st) {
    var fresh = !err && (Date.now() - st.mtimeMs) < 6 * 60 * 60 * 1000;
    if (fresh) return pipe(cacheFile, true);

    var url = 'https://mc-heads.net/avatar/' + encodeURIComponent(nick) + '/96';
    var request = https.get(url, { timeout: 8000, headers: { 'User-Agent': 'RetroMineSite/1.0' } }, function (up) {
      if (up.statusCode !== 200) {
        up.resume();
        return fs.existsSync(cacheFile) ? pipe(cacheFile, true) : serveHeadFallback(res, fallback);
      }
      var bufs = [];
      up.on('data', function (c) { bufs.push(c); });
      up.on('end', function () {
        var buf = Buffer.concat(bufs);
        if (buf.length < 100) return fs.existsSync(cacheFile) ? pipe(cacheFile, true) : serveHeadFallback(res, fallback);
        fs.writeFile(cacheFile, buf, function () {});
        res.writeHead(200, {
          'Content-Type': 'image/png',
          'Content-Length': buf.length,
          'Cache-Control': 'public, max-age=3600',
          'X-Cache': 'MISS'
        });
        res.end(buf);
      });
    });
    request.on('error', function () {
      fs.existsSync(cacheFile) ? pipe(cacheFile, true) : serveHeadFallback(res, fallback);
    });
    request.on('timeout', function () {
      request.destroy();
      fs.existsSync(cacheFile) ? pipe(cacheFile, true) : serveHeadFallback(res, fallback);
    });
  });
}

function serveHeadFallback(res, fallback) {
  fs.readFile(fallback, function (err, buf) {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': buf.length, 'Cache-Control': 'public, max-age=600' });
    res.end(buf);
  });
}

/* ----------------------------------------------------------- HTTP server */

function handleApi(req, res, url) {
  var pathname = url.pathname;

  /* ---- session ---- */
  if (pathname === '/api/me' && req.method === 'GET') {
    var session = sessionFromReq(req);
    var player = session ? findPlayer(session.nick) : null;
    return sendJson(res, 200, { player: player ? publicProfile(player) : null });
  }

  if (pathname === '/api/login' && req.method === 'POST') {
    return readBody(req, 4096, function (err, data) {
      if (err || !data) return sendJson(res, 400, { ok: false, error: 'bad_request' });
      var found = findPlayer(data.nick);
      if (!found || !verifyPassword(found, data.password)) {
        return sendJson(res, 401, { ok: false, error: 'bad_credentials' });
      }
      var token = createSession(found.nick);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Set-Cookie': SESSION_COOKIE + '=' + token + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000'
      });
      res.end(JSON.stringify({ ok: true, player: publicProfile(found) }));
    });
  }

  if (pathname === '/api/logout' && req.method === 'POST') {
    var s = sessionFromReq(req);
    if (s) sessions.delete(s.token);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Set-Cookie': SESSION_COOKIE + '=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'
    });
    return res.end(JSON.stringify({ ok: true }));
  }

  /* ---- public player profile ---- */
  var m = pathname.match(/^\/api\/player\/([^/]+)$/);
  if (m && req.method === 'GET') {
    var p = findPlayer(decodeURIComponent(m[1]));
    if (!p) return sendJson(res, 404, { ok: false, error: 'not_found' });
    return sendJson(res, 200, { ok: true, player: publicProfile(p) });
  }

  /* ---- changelog state (also delivered over the WebSocket) ---- */
  if (pathname === '/api/state' && req.method === 'GET') {
    return sendJson(res, 200, publicState());
  }

  /* ---- skin head ---- */
  var hm = pathname.match(/^\/api\/head\/(.+)\.png$/);
  if (hm && req.method === 'GET') {
    return serveHead(req, res, decodeURIComponent(hm[1]));
  }

  return sendJson(res, 404, { ok: false, error: 'not_found' });
}

function serveStatic(req, res, pathname) {
  var rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  var filePath = path.normalize(path.join(SITE_DIR, rel));
  if (filePath.indexOf(SITE_DIR) !== 0) {
    res.writeHead(403); res.end('forbidden'); return;
  }
  fs.stat(filePath, function (err, st) {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 — not found');
      return;
    }
    var type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': st.size,
      'Cache-Control': type.indexOf('text/html') === 0 ? 'no-cache' : 'public, max-age=600',
      'Last-Modified': st.mtime.toUTCString()
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer(function (req, res) {
  var url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  if (url.pathname.indexOf('/api/') === 0) return handleApi(req, res, url);
  return serveStatic(req, res, url.pathname);
});

/* ---------------------------------------------------------- WebSocket */

function wsAcceptKey(key) {
  return crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
}

const clients = new Set();

server.on('upgrade', function (req, socket) {
  var url = new URL(req.url, 'http://localhost');
  if (url.pathname !== '/ws') {
    socket.destroy();
    return;
  }
  var key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    'Sec-WebSocket-Accept: ' + wsAcceptKey(key) + '\r\n\r\n'
  );
  socket.setNoDelay(true);

  var session = sessionFromReq(req);
  var client = {
    socket: socket,
    nick: session ? session.nick : null,
    buffer: Buffer.alloc(0)
  };
  clients.add(client);
  wsSend(client, publicState());

  socket.on('data', function (chunk) {
    client.buffer = Buffer.concat([client.buffer, chunk]);
    var frame;
    while ((frame = wsReadFrame(client.buffer))) {
      client.buffer = frame.rest;
      if (frame.opcode === 0x8) {
        wsClose(client);
        return;
      }
      if (frame.opcode === 0x9) {
        wsSendRaw(client, 0xA, frame.payload);
        continue;
      }
      if (frame.opcode === 0x1) {
        handleWsMessage(client, frame.payload.toString('utf8'));
      }
    }
  });

  socket.on('close', function () { clients.delete(client); });
  socket.on('error', function () { clients.delete(client); });
});

function wsReadFrame(buf) {
  if (buf.length < 2) return null;
  var b0 = buf[0];
  var b1 = buf[1];
  var opcode = b0 & 0x0f;
  var masked = (b1 & 0x80) !== 0;
  var len = b1 & 0x7f;
  var offset = 2;
  if (len === 126) {
    if (buf.length < offset + 2) return null;
    len = buf.readUInt16BE(offset);
    offset += 2;
  } else if (len === 127) {
    if (buf.length < offset + 8) return null;
    var big = buf.readBigUInt64BE(offset);
    if (big > 8 * 1024 * 1024) return { opcode: opcode, payload: Buffer.alloc(0), rest: Buffer.alloc(0) };
    len = Number(big);
    offset += 8;
  }
  var mask = null;
  if (masked) {
    if (buf.length < offset + 4) return null;
    mask = buf.slice(offset, offset + 4);
    offset += 4;
  }
  if (buf.length < offset + len) return null;
  var payload = Buffer.from(buf.slice(offset, offset + len));
  if (mask) {
    for (var i = 0; i < payload.length; i++) payload[i] = payload[i] ^ mask[i & 3];
  }
  return { opcode: opcode, payload: payload, rest: buf.slice(offset + len) };
}

function wsSendRaw(client, opcode, payload) {
  if (!client.socket || client.socket.destroyed) return;
  var len = payload.length;
  var header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  header[0] = 0x80 | opcode;
  try {
    client.socket.write(Buffer.concat([header, payload]));
  } catch (e) { /* dropped connection */ }
}

function wsSend(client, obj) {
  wsSendRaw(client, 0x1, Buffer.from(JSON.stringify(obj), 'utf8'));
}

function wsClose(client) {
  try {
    client.socket.write(Buffer.from([0x88, 0x00]));
    client.socket.end();
  } catch (e) {}
  clients.delete(client);
}

function broadcast(obj) {
  clients.forEach(function (c) { wsSend(c, obj); });
}

function handleWsMessage(client, raw) {
  var msg;
  try {
    msg = JSON.parse(raw);
  } catch (e) {
    return;
  }
  if (!msg || typeof msg.type !== 'string') return;

  /* Reactions are open to every visitor (anonymous voter id). */
  if (msg.type === 'reaction') {
    if (toggleReaction(String(msg.postId || ''), String(msg.emoji || ''), String(msg.voter || ''))) {
      broadcast(publicState());
    }
    return;
  }

  /* Everything below requires an admin session. */
  var nick = client.nick;
  if (!nick || !isAdminNick(nick)) return;

  if (msg.type === 'draft') {
    setDraft(nick, String(msg.body || ''), String(msg.image || ''));
    broadcast({ type: 'state', posts: STATE.posts, drafts: STATE.drafts, ts: Date.now(), echo: nick.toLowerCase() });
    return;
  }

  if (msg.type === 'publish') {
    var post = publishDraft(nick);
    if (post) broadcast(publicState());
    return;
  }
}

/* ------------------------------------------------------------------ boot */

ensureDirs();
loadPlayers();
loadState();

server.listen(PORT, '0.0.0.0', function () {
  console.log('RetroMine site  →  http://0.0.0.0:' + PORT);
  console.log('players: ' + PLAYERS.length + ' · posts: ' + STATE.posts.length + ' · drafts: ' + Object.keys(STATE.drafts).length);
});
