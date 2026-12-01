import { MAX_PHOTO_BYTES } from '../config';

/**
 * The team photo is shrunk on the phone, then kept in this browser's
 * IndexedDB until (and after) it is sent. It is never placed anywhere public.
 */

const DB_NAME = 'balkan-passport';
const STORE = 'photos';
const KEY = 'team-photo';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    t.oncomplete = () => db.close();
  });
}

export const savePhotoBlob = (blob: Blob) => tx('readwrite', (s) => s.put(blob, KEY));
export const loadPhotoBlob = () => tx<Blob | undefined>('readonly', (s) => s.get(KEY) as IDBRequest<Blob | undefined>);
export const deletePhotoBlob = () => tx('readwrite', (s) => s.delete(KEY));

export interface CompressedPhoto {
  blob: Blob;
  width: number;
  height: number;
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That file could not be opened as a photo. Try a JPEG or PNG.'));
    };
    img.src = url;
  });
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not prepare the photo.'))), 'image/jpeg', quality),
  );
}

/** Resize to fit 1600px and re-encode as JPEG under MAX_PHOTO_BYTES. Strips location metadata. */
export async function compressPhoto(file: File): Promise<CompressedPhoto> {
  if (!file.type.startsWith('image/') && !/\.(heic|heif|jpe?g|png|webp)$/i.test(file.name)) {
    throw new Error('Please choose a photo file.');
  }
  const img = await loadImage(file);
  let maxEdge = 1600;
  for (let attempt = 0; attempt < 4; attempt++) {
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot prepare photos.');
    ctx.drawImage(img, 0, 0, w, h);
    for (const q of [0.82, 0.7, 0.6]) {
      const blob = await toBlob(canvas, q);
      if (blob.size <= MAX_PHOTO_BYTES) return { blob, width: w, height: h };
    }
    maxEdge = Math.round(maxEdge * 0.75);
  }
  throw new Error('That photo is too large even after shrinking. Try another one.');
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
