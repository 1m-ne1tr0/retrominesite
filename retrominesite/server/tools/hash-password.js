#!/usr/bin/env node
/* RetroMine — helper: generate a scrypt hash for server/data/players.json
   Usage: node server/tools/hash-password.js <password>            */
'use strict';
const crypto = require('crypto');

const password = process.argv[2] || '';
if (!password) {
  console.error('Usage: node server/tools/hash-password.js <password>');
  process.exit(1);
}
const salt = crypto.randomBytes(16).toString('hex');
const hash = crypto.scryptSync(password, salt, 64).toString('hex');
console.log(JSON.stringify({ salt: salt, hash: hash }, null, 2));
