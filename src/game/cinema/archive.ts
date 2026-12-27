import { TEST_MODE } from '../testMode';
import { validClip, type Clip } from './reel';

// One bounded value, in its own DB. A failed replacement leaves the old
// favorites intact and never competes for entries in the family photo album.
async function transaction(write?: Clip[][]): Promise<unknown> {
  if (TEST_MODE) return [];
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('silly-park-cinema', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('films');
    let blocked = false;
    request.onerror = () => reject(request.error);
    request.onblocked = () => { blocked = true; reject(); };
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) return db.close();
      try {
        const tx = db.transaction('films', write ? 'readwrite' : 'readonly');
        const store = tx.objectStore('films');
        const op = !write ? store.get('favorites') : write.length ? store.put(write, 'favorites') : store.clear();
        tx.oncomplete = () => resolve(op.result);
        tx.onabort = tx.onerror = () => reject(tx.error);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}

export async function loadFavorites(): Promise<Clip[][]> {
  try {
    const list = await transaction();
    return Array.isArray(list) ? list.slice(0, 3).filter(r => Array.isArray(r) && r.length > 0 && r.length <= 3 && r.every(validClip)) : [];
  } catch {
    return [];
  }
}

let writes = Promise.resolve(true);
export function storeFavorites(films: Clip[][]) {
  writes = writes.then(() => transaction(films).then(() => true, () => false));
  return writes;
}
