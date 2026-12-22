import { storagePrefix } from '../storage-scope.js';

// One replaceable clip per fighter. Keep heavy media out of campaign saves.
// An old encoder can finish after a new fight. Compare in the same transaction.
export function highlightSlot(fighter, clip) {
  return new Promise(resolve => {
    let db, settled = false;
    const timer = setTimeout(() => finish(null), 3000);
    function finish(value) {
      clearTimeout(timer);
      settled = true;
      db?.close();
      resolve(value);
    }
    try {
      const open = indexedDB.open(storagePrefix + 'melee:highlights', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('latest');
      open.onerror = open.onblocked = () => finish(null);
      open.onsuccess = () => {
        db = open.result;
        if (settled) { db.close(); return; }
        try {
          const tx = db.transaction('latest', clip ? 'readwrite' : 'readonly');
          const store = tx.objectStore('latest');
          const get = store.get(fighter);
          let item;
          get.onsuccess = () => {
            item = get.result;
            if (clip && !(item?.time > clip.time)) {
              item = clip;
              try { store.put(clip, fighter); }
              catch { tx.abort(); }
            }
          };
          tx.oncomplete = () => finish(item?.fighter === fighter && (item.image instanceof Blob || item.movie instanceof Blob) ? item : null);
          tx.onabort = () => finish(null);
        } catch { finish(null); }
      };
    } catch { finish(null); }
  });
}
