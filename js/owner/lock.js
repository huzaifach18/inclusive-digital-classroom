/* Owner sign-in.

   The passcode itself is never stored. /published/owner-lock.js holds only a salted, slow hash of it
   (PBKDF2, 600,000 rounds), so every copy of the website checks against the owner's one passcode.
   Nobody can create a passcode on the public website: that is possible only when this page is
   opened from the owner's own computer.

   The passcode opens this studio. What protects the public website itself is that publishing needs
   write access to the website's files or its GitHub repository, which visitors do not have. */
window.IDC = window.IDC || {};

IDC.lock = (function () {
  "use strict";

  const ROUNDS = 600000;
  const MINIMUM = 10;
  const ATTEMPTS_KEY = "idc-owner-attempts";
  const KEY_STORE = "idc-owner-publishing";
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  let key = null;

  const toBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
  const fromBase64 = (text) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

  const settings = () => window.IDC_OWNER_LOCK || null;
  const isOwnComputer = () => window.location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
  const isAvailable = () => Boolean(window.isSecureContext && window.crypto && window.crypto.subtle);

  // One slow calculation gives two separate secrets: a check value, and a key for encrypting.
  async function derive(passcode, salt, rounds) {
    const material = await crypto.subtle.importKey("raw", encoder.encode(passcode.normalize("NFKC").trim()), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds }, material, 512));
    return {
      check: toBase64(bits.slice(0, 32)),
      key: await crypto.subtle.importKey("raw", bits.slice(32), "AES-GCM", false, ["encrypt", "decrypt"]),
    };
  }

  function waitingTime() {
    const attempts = JSON.parse(localStorage.getItem(ATTEMPTS_KEY) || "{}");
    if (!attempts.count || attempts.count < 5) return 0;
    const pause = Math.min(15 * 60, 30 * 2 ** (attempts.count - 5)) * 1000;
    return Math.max(0, Math.ceil((attempts.last + pause - Date.now()) / 1000));
  }

  async function signIn(passcode) {
    const lock = settings();
    if (!lock || waitingTime() > 0) return false;
    const derived = await derive(passcode, fromBase64(lock.salt), lock.rounds);
    if (derived.check !== lock.check) {
      const attempts = JSON.parse(localStorage.getItem(ATTEMPTS_KEY) || "{}");
      localStorage.setItem(ATTEMPTS_KEY, JSON.stringify({ count: (attempts.count || 0) + 1, last: Date.now() }));
      return false;
    }
    localStorage.removeItem(ATTEMPTS_KEY);
    key = derived.key;
    return true;
  }

  function weakness(passcode) {
    const clean = passcode.trim();
    if (clean.length < MINIMUM) return `Use at least ${MINIMUM} characters.`;
    if (/^(.)\1+$/.test(clean) || /^(0123456789|1234567890|abcdefghij|qwertyuiop|password)/i.test(clean)) return "That passcode is too easy to guess.";
    return "";
  }

  // Makes a new lock. The caller saves it with the website's other files.
  async function create(passcode) {
    const secret = await readSecret();
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const derived = await derive(passcode, salt, ROUNDS);
    window.IDC_OWNER_LOCK = { rounds: ROUNDS, salt: toBase64(salt), check: derived.check };
    key = derived.key;
    if (secret) await saveSecret(secret);
    return window.IDC_OWNER_LOCK;
  }

  const lockFile = () => `/* Owner sign-in check. It does not contain the passcode. To set a new passcode, delete this file and open owner.html on your own computer. */\nwindow.IDC_OWNER_LOCK = ${JSON.stringify(settings(), null, 2)};\n`;

  function signOut() {
    key = null;
  }

  /* The GitHub details are encrypted with the passcode before they are kept in this browser. */
  async function saveSecret(value) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(JSON.stringify(value)));
    localStorage.setItem(KEY_STORE, JSON.stringify({ iv: toBase64(iv), data: toBase64(data) }));
  }

  async function readSecret() {
    const stored = JSON.parse(localStorage.getItem(KEY_STORE) || "null");
    if (!stored || !key) return null;
    try {
      const data = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(stored.iv) }, key, fromBase64(stored.data));
      return JSON.parse(decoder.decode(data));
    } catch (error) {
      return null;
    }
  }

  const forgetSecret = () => localStorage.removeItem(KEY_STORE);

  return { settings, isOwnComputer, isAvailable, isOpen: () => Boolean(key), waitingTime, signIn, signOut, weakness, create, lockFile, saveSecret, readSecret, forgetSecret };
})();
