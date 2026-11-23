// Local references stay in this browser until the creator explicitly generates.
// Account-qualified keys prevent draft/media leakage between signed-in accounts.
async function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("aurora-visual-media", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("media");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("This browser couldn't save your reference. Keep this tab open or reimport it."));
  });
}
export async function storeMedia(owner: string, id: string, blob: Blob) {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("media", "readwrite");
      tx.objectStore("media").put(blob, `${owner}:${id}`);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error("Reference couldn't be saved in this browser."));
      tx.onabort = () => reject(new Error("Reference save was interrupted."));
    });
  } finally { db.close(); }
}
export async function loadMedia(owner: string, id: string): Promise<Blob | undefined> {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction("media").objectStore("media").get(`${owner}:${id}`);
      request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : undefined);
      request.onerror = () => reject(new Error("Saved reference couldn't be read."));
    });
  } finally { db.close(); }
}