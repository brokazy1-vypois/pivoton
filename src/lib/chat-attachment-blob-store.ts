const DB_NAME = "pivoton-chat-attachments";
const STORE = "blobs";
const DB_VERSION = 1;

export const LOCAL_CHAT_BLOB_PREFIX = "local-blob://";

export function isLocalChatBlobUrl(url: string): boolean {
  return url.startsWith(LOCAL_CHAT_BLOB_PREFIX);
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB unavailable"));
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
  });
}

export async function saveChatAttachmentBlob(file: File | Blob): Promise<string> {
  const id = crypto.randomUUID();
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => reject(tx.error ?? new Error("Could not save attachment"));
    tx.objectStore(STORE).put(file, id);
  });
  return `${LOCAL_CHAT_BLOB_PREFIX}${id}`;
}

export async function readChatAttachmentBlob(id: string): Promise<Blob | null> {
  if (typeof indexedDB === "undefined") return null;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).get(id);
    request.onsuccess = () => {
      db.close();
      resolve((request.result as Blob | undefined) ?? null);
    };
    request.onerror = () => reject(request.error ?? new Error("Could not read attachment"));
  });
}

export function localChatBlobId(url: string): string | null {
  if (!isLocalChatBlobUrl(url)) return null;
  return url.slice(LOCAL_CHAT_BLOB_PREFIX.length);
}
