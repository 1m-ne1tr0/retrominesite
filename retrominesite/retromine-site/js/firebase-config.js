/* ==========================================================================
   RetroMine — firebase-config.js
   Config for the Firebase realtime mode (Firestore + Firebase Auth).

   The site ships with the local realtime driver (server/server.js) enabled, so
   everything works out of the box. Fill in this config and the site switches to
   Firebase automatically — see README.md → «Реальное время».
   ========================================================================== */
window.RETROMINE_FIREBASE = {
  /* true → Firebase mode, false → local server/server.js mode */
  enabled: false,

  /* Firebase web app config (Project settings → Your apps → SDK setup) */
  config: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: ''
  },

  /* Logins are Minecraft nicks; Firebase Auth needs an e-mail, so the nick is
     turned into <nick>@<emailDomain> (create those users in Firebase Auth). */
  emailDomain: 'retromine.fun',

  /* Firestore layout used by the site (see firestore.rules):
       players/{nickLower}  — player profile fields
       posts/{postId}       — published changelog entries
       drafts/{nickLower}   — live admin drafts                        */
  collections: {
    players: 'players',
    posts: 'posts',
    drafts: 'drafts'
  },

  /* Version of the modular Firebase JS SDK loaded from the official CDN. */
  sdkVersion: '10.12.2'
};
