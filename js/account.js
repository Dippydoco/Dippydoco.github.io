/* ============ account.js — who's signed in (read only) ============
 * Every game on this site is served from the same address (dippydoco.github.io) and uses the same Firebase
 * project (megamon-2164e), so Firebase keeps ONE sign-in for all of them: sign in inside any game and the hub
 * (and every other game) sees it. The hub only reads it; signing in and out happens inside the games.
 *
 * The values below aren't secret: Firebase designs them to live in the website. What protects the data are the
 * Firestore and Realtime Database rules (in the Megamon repo).
 */
(() => {
  const SDK = 'https://www.gstatic.com/firebasejs/13.0.0/';   // (same version as Megamon)
  const CONFIG = {
    apiKey: 'AIzaSyD5cjBD5L7Bbnu0QTV-MUjNaTrrZZs9cEk',
    authDomain: 'megamon-2164e.firebaseapp.com',
    projectId: 'megamon-2164e',
    storageBucket: 'megamon-2164e.firebasestorage.app',
    messagingSenderId: '4975853875',
    appId: '1:4975853875:web:0151426f89d9a9ea843e46',
    databaseURL: 'https://megamon-2164e-default-rtdb.europe-west1.firebasedatabase.app'
  };
  // Megamon's username accounts sign in with an internal email: the name in hex @ this domain (Megamon js/core/db.js).
  const NAME_DOMAIN = 'jugadores.pokesurvivor.net';

  const load = src => new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = fail;
    document.head.appendChild(s);
  });

  function nameOf(u) {
    const email = u.email || '';
    if (email.endsWith('@' + NAME_DOMAIN)) {
      const hex = email.split('@')[0];
      try {
        const bytes = new Uint8Array(hex.match(/../g).map(h => parseInt(h, 16)));
        return new TextDecoder().decode(bytes);
      } catch (e) { /* falls through */ }
    }
    return (u.displayName || 'Trainer').trim().split(/\s+/)[0];
  }

  function show(name) {
    window.dispatchEvent(new CustomEvent('hubuser', { detail: name }));     // (the world shows it over your head)
    const el = document.getElementById('who');
    if (!el) return;
    el.classList.toggle('in', !!name);
    el.textContent = name ? 'Signed in as ' + name : 'Not signed in (sign in inside any game)';
  }

  async function start() {
    try {
      await load(SDK + 'firebase-app-compat.js');
      await load(SDK + 'firebase-auth-compat.js');
      if (!firebase.apps.length) firebase.initializeApp(CONFIG);
      firebase.auth().onAuthStateChanged(u => show(u && !u.isAnonymous ? nameOf(u) : null));
    } catch (e) {
      show(null);           // offline, or the SDK was blocked: the hub still works
    }
  }
  start();
})();
