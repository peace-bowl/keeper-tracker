/**
 * firebase.js — Lazy Firebase initialization with persistent multi-tab Firestore cache.
 *
 * Keeps the Firebase SDK out of the initial landing-page bundle and loads it
 * on-demand as a memoized singleton when room lookup or live sync begins.
 */

const firebaseConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyA68saSqaWfS7H-77YfHi072kdOQ8S9Kaw').trim(),
  authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'keeper-tracker-eb7c4.firebaseapp.com').trim(),
  projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID || 'keeper-tracker-eb7c4').trim(),
  storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'keeper-tracker-eb7c4.firebasestorage.app').trim(),
  messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1019334559405').trim(),
  appId: (import.meta.env.VITE_FIREBASE_APP_ID || '1:1019334559405:web:3e8d0b0a1499512b2be824').trim(),
};

// Check if Firebase has been configured — all required keys must be present
export const FIREBASE_CONFIGURED = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.appId &&
  firebaseConfig.apiKey !== 'undefined'
);

let firebasePromise = null;

/**
 * Lazily loads and initializes Firebase App + Firestore (with multi-tab IndexedDB
 * persistence and memory-cache fallback). Memoizes the resulting promise so
 * concurrent callers share a single initialization.
 *
 * @returns {Promise<{ app: object, db: object, firestore: object } | null>}
 */
export function loadFirebase() {
  if (!FIREBASE_CONFIGURED) return Promise.resolve(null);
  if (firebasePromise) return firebasePromise;

  firebasePromise = Promise.all([
    import('firebase/app'),
    import('firebase/firestore'),
  ])
    .then(([firebaseApp, firestore]) => {
      const { initializeApp, getApps } = firebaseApp;
      const {
        initializeFirestore,
        getFirestore,
        persistentLocalCache,
        persistentMultipleTabManager,
        memoryLocalCache,
      } = firestore;

      const existingApps = getApps();
      const app = existingApps.length > 0 ? existingApps[0] : initializeApp(firebaseConfig);

      let db;
      try {
        db = initializeFirestore(app, {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager(),
          }),
          ignoreUndefinedProperties: true,
        });
      } catch {
        try {
          db = initializeFirestore(app, {
            localCache: memoryLocalCache(),
            ignoreUndefinedProperties: true,
          });
        } catch {
          // Firestore already initialized on this app instance (e.g. Vite HMR)
          db = getFirestore(app);
        }
      }

      return { app, db, firestore };
    })
    .catch((err) => {
      console.error('[Keeper Tracker] Firebase init failed:', err);
      firebasePromise = null;
      return null;
    });

  return firebasePromise;
}
