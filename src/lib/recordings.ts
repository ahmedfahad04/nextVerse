/**
 * The user's own recitations: the latest one for each ayah, kept in IndexedDB
 * on this device only. Audio is too large for localStorage.
 */

export interface Recording {
  surah: number;
  /** One recording can run over several ayahs; it is kept under the first. */
  from: number;
  to: number;
  blob: Blob;
  /** When it was made, in milliseconds */
  at: number;
}

const STORE = "recordings";
const CHANGED = "nextverse-recording";

/** Also keeps recordings playable for this visit when the browser refuses to store them. */
const memory = new Map<string, Recording | null>();

const keyOf = (surah: number, ayah: number) => `${surah}:${ayah}`;

function request<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open("nextverse", 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore(STORE);
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      const transaction = db.transaction(STORE, mode);
      const result = run(transaction.objectStore(STORE));
      transaction.oncomplete = () => {
        db.close();
        resolve(result.result);
      };
      transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };
    };
  });
}

function change(key: string, recording: Recording | null) {
  memory.set(key, recording);
  window.dispatchEvent(new CustomEvent(CHANGED, { detail: key }));
}

export async function getRecording(surah: number, ayah: number): Promise<Recording | null> {
  const key = keyOf(surah, ayah);
  if (!memory.has(key)) {
    const stored = await request<Recording | undefined>("readonly", (s) => s.get(key)).catch(
      () => undefined,
    );
    // A new recording may have arrived while this was loading.
    if (!memory.has(key)) memory.set(key, stored ?? null);
  }
  return memory.get(key) ?? null;
}

/** Returns false when it could not be stored and will be gone after this visit. */
export async function saveRecording(recording: Recording): Promise<boolean> {
  const key = keyOf(recording.surah, recording.from);
  change(key, recording);
  try {
    await request("readwrite", (s) => s.put(recording, key));
    return true;
  } catch (err) {
    console.warn("Failed to store the recording:", err);
    return false;
  }
}

export async function deleteRecording(surah: number, ayah: number): Promise<void> {
  const key = keyOf(surah, ayah);
  await request("readwrite", (s) => s.delete(key));
  change(key, null);
}

/** Calls back whenever the recording kept under this ayah is replaced or deleted. */
export function onRecordingChange(surah: number, ayah: number, callback: () => void): () => void {
  const listener = (e: Event) => {
    if ((e as CustomEvent<string>).detail === keyOf(surah, ayah)) callback();
  };
  window.addEventListener(CHANGED, listener);
  return () => window.removeEventListener(CHANGED, listener);
}
