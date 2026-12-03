/**
 * Capa de base de datos local-first con IndexedDB como almacenamiento principal
 * y copias automáticas de respaldo en un objectStore dedicado.
 */

const DB_NAME = "jardin_habitos_db";
const DB_VERSION = 1;
const STORE_STATE = "app_state";
const STORE_BACKUPS = "auto_backups";
const MAX_BACKUPS = 5;

function hasIndexedDB() {
  return typeof indexedDB !== "undefined";
}

function openDB() {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDB()) {
      reject(new Error("IndexedDB no disponible"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
      }
      if (!db.objectStoreNames.contains(STORE_BACKUPS)) {
        db.createObjectStore(STORE_BACKUPS, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Error abriendo IndexedDB"));
  });
}

export async function idbGet(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_STATE, "readonly");
    const store = tx.objectStore(STORE_STATE);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function idbSet(key, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_STATE, "readwrite");
    const store = tx.objectStore(STORE_STATE);
    const req = store.put(value, key);
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error);
  });
}

export async function idbAddBackup(label, snapshot) {
  const db = await openDB();
  const entry = {
    id: `bak-${Date.now()}`,
    createdAt: new Date().toISOString(),
    label,
    snapshot
  };
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BACKUPS, "readwrite");
    const store = tx.objectStore(STORE_BACKUPS);
    const req = store.put(entry);
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error);
  });

  // Mantener únicamente los últimos MAX_BACKUPS respaldos
  const all = await idbListBackups();
  if (all.length > MAX_BACKUPS) {
    const toDelete = all.slice(MAX_BACKUPS);
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_BACKUPS, "readwrite");
      const store = tx.objectStore(STORE_BACKUPS);
      toDelete.forEach((item) => store.delete(item.id));
      tx.oncomplete = () => resolve();
    });
  }
  return entry;
}

export async function idbListBackups() {
  if (!hasIndexedDB()) return [];
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BACKUPS, "readonly");
    const store = tx.objectStore(STORE_BACKUPS);
    const req = store.getAll();
    req.onsuccess = () => {
      const items = Array.isArray(req.result) ? req.result : [];
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}
