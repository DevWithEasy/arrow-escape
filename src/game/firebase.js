/**
 * Optional Firebase Authentication (Google Sign-In) + Firestore Cloud Save.
 *
 * Guest-first by design:
 *   - When VITE_FIREBASE_* env vars are absent, every function degrades cleanly
 *     to a no-op so offline play, SSR, and tests never crash or touch the network.
 *   - The Firebase SDK itself is loaded dynamically only when configured and
 *     needed, keeping the initial game bundle fast and light.
 *   - Conflict resolution always uses monotonic merge from src/game/cloud.js so
 *     progress can never be overwritten backwards by another device.
 */

function readEnv(name) {
  try {
    return typeof import.meta !== 'undefined' && import.meta.env
      ? String(import.meta.env[name] || '').trim()
      : '';
  } catch {
    return '';
  }
}

export function getFirebaseConfig() {
  return {
    apiKey: readEnv('VITE_FIREBASE_API_KEY'),
    authDomain: readEnv('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: readEnv('VITE_FIREBASE_PROJECT_ID'),
    appId: readEnv('VITE_FIREBASE_APP_ID'),
  };
}

export function isFirebaseConfigured(config = getFirebaseConfig()) {
  return Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);
}

let sdkPromise = null;

async function loadFirebase() {
  if (!isFirebaseConfigured()) return null;
  if (sdkPromise) return sdkPromise;
  sdkPromise = (async () => {
    const [{ initializeApp, getApps }, authMod, dbMod] = await Promise.all([
      import('firebase/app'),
      import('firebase/auth'),
      import('firebase/firestore'),
    ]);
    const existing = getApps();
    const app = existing.length ? existing[0] : initializeApp(getFirebaseConfig());
    const auth = authMod.getAuth(app);
    const db = dbMod.getFirestore(app);
    return { app, auth, db, authMod, dbMod };
  })().catch(error => {
    sdkPromise = null;
    throw error;
  });
  return sdkPromise;
}

export function toPublicUser(user) {
  if (!user) return null;
  return {
    uid: user.uid,
    displayName: user.displayName || user.email || 'Player',
    email: user.email || '',
    photoURL: user.photoURL || '',
  };
}

export async function subscribeAuthState(callback) {
  if (!isFirebaseConfigured()) {
    callback(null);
    return () => {};
  }
  try {
    const fb = await loadFirebase();
    if (!fb) { callback(null); return () => {}; }
    return fb.authMod.onAuthStateChanged(fb.auth, user => callback(toPublicUser(user)));
  } catch {
    callback(null);
    return () => {};
  }
}

export async function signInWithGoogle() {
  const fb = await loadFirebase();
  if (!fb) return { ok: false, error: 'not-configured', user: null };
  try {
    const provider = new fb.authMod.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await fb.authMod.signInWithPopup(fb.auth, provider);
    return { ok: true, user: toPublicUser(result.user) };
  } catch (error) {
    return { ok: false, error: error?.code || error?.message || 'sign-in-failed', user: null };
  }
}

export async function signOutGoogle() {
  const fb = await loadFirebase();
  if (!fb) return { ok: true };
  try {
    await fb.authMod.signOut(fb.auth);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error?.code || error?.message || 'sign-out-failed' };
  }
}

export async function loadRemoteSave(uid) {
  if (!uid) return { ok: false, save: null, error: 'missing-uid' };
  const fb = await loadFirebase();
  if (!fb) return { ok: false, save: null, error: 'not-configured' };
  try {
    const ref = fb.dbMod.doc(fb.db, 'saves', uid);
    const snap = await fb.dbMod.getDoc(ref);
    if (!snap.exists()) return { ok: true, save: null };
    const data = snap.data();
    return { ok: true, save: data?.save || null };
  } catch (error) {
    return { ok: false, save: null, error: error?.code || error?.message || 'load-failed' };
  }
}

export async function writeRemoteSave(uid, save) {
  if (!uid || !save) return { ok: false, error: 'missing-args' };
  const fb = await loadFirebase();
  if (!fb) return { ok: false, error: 'not-configured' };
  try {
    const ref = fb.dbMod.doc(fb.db, 'saves', uid);
    await fb.dbMod.setDoc(ref, {
      save,
      updatedAt: fb.dbMod.serverTimestamp(),
    }, { merge: true });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error?.code || error?.message || 'write-failed' };
  }
}

export async function deleteRemoteSave(uid) {
  if (!uid) return { ok: false, error: 'missing-uid' };
  const fb = await loadFirebase();
  if (!fb) return { ok: false, error: 'not-configured' };
  try {
    const ref = fb.dbMod.doc(fb.db, 'saves', uid);
    await fb.dbMod.deleteDoc(ref);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error?.code || error?.message || 'delete-failed' };
  }
}
