import { openDatabase } from '../data/db';

export interface ImageInput {
  file: File;
  maxEdge?: number;
  quality?: number;
}

interface DecodedImage {
  width: number;
  height: number;
  source?: CanvasImageSource;
  close?: () => void;
}

export interface NormalizeDeps {
  decode?: (file: File) => Promise<DecodedImage>;
  encode?: (width: number, height: number, quality: number, image: DecodedImage) => Promise<Blob>;
}

const HARD_MAX_EDGE = 1600;
const MAX_PIXELS = 50_000_000;
const TARGET_BYTES = 600 * 1024;
const HARD_MAX_BYTES = 2 * 1024 * 1024;
const QUALITIES = [0.85, 0.75, 0.65, 0.6];

function attachmentId(): string {
  const random = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `rev-img-${random}.jpg`;
}

async function defaultDecode(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return { width: bitmap.width, height: bitmap.height, source: bitmap, close: () => bitmap.close() };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('خواندن تصویر انجام نشد.'));
      el.src = url;
    });
    return { width: img.naturalWidth, height: img.naturalHeight, source: img };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function defaultEncode(width: number, height: number, quality: number, image: DecodedImage): Promise<Blob> {
  let canvas: HTMLCanvasElement | null = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx || !image.source) throw new Error('تبدیل تصویر در دسترس نیست.');
    ctx.drawImage(image.source, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas?.toBlob(resolve, 'image/jpeg', quality));
    if (!blob) throw new Error('فشرده‌سازی تصویر انجام نشد.');
    return blob;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    canvas = null;
  }
}

export async function normalizeReviewImage(
  input: ImageInput,
  deps: NormalizeDeps = {},
): Promise<{ name: string; blob: Blob }> {
  const { file } = input;
  if (!file || file.size === 0) {
    throw new Error('فایل انتخاب‌شده خالی است.');
  }
  if (!file.type.startsWith('image/')) {
    throw new Error('لطفاً یک فایل تصویر انتخاب کن.');
  }

  const maxEdge = Math.min(HARD_MAX_EDGE, Math.max(1, input.maxEdge ?? HARD_MAX_EDGE));
  const decode = deps.decode ?? defaultDecode;
  const encode = deps.encode ?? defaultEncode;
  const image = await decode(file);

  try {
    if (image.width <= 0 || image.height <= 0) {
      throw new Error('خواندن تصویر انجام نشد.');
    }
    if (image.width * image.height > MAX_PIXELS) {
      throw new Error('ابعاد تصویر بیش از حد بزرگ است.');
    }

    const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const steps = input.quality && input.quality > QUALITIES[0]!
      ? [Math.min(1, input.quality), ...QUALITIES]
      : QUALITIES;

    let lastBlob: Blob | null = null;
    for (const quality of steps) {
      const blob = await encode(width, height, quality, image);
      lastBlob = blob;
      if (blob.size <= TARGET_BYTES) return { name: attachmentId(), blob };
    }
    if (lastBlob && lastBlob.size <= HARD_MAX_BYTES) {
      return { name: attachmentId(), blob: lastBlob };
    }
    throw new Error('حجم تصویر بیش از ۲ مگابایت است.');
  } finally {
    image.close?.();
  }
}

async function withStore<T>(
  mode: IDBTransactionMode,
  idb: IDBFactory | undefined,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase(idb ?? globalThis.indexedDB);
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('attachments', mode);
      const req = run(tx.objectStore('attachments'));
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error ?? new DOMException('Attachment transaction aborted', 'AbortError'));
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function putAttachment(name: string, blob: Blob, idb?: IDBFactory): Promise<void> {
  await withStore('readwrite', idb, (store) => store.put({ name, blob }));
}

export async function getAttachment(name: string, idb?: IDBFactory): Promise<Blob | null> {
  const record = await withStore<{ name: string; blob: Blob } | undefined>('readonly', idb, (store) => store.get(name));
  return record?.blob ?? null;
}

export async function deleteAttachment(name: string, idb?: IDBFactory): Promise<void> {
  await withStore('readwrite', idb, (store) => store.delete(name));
}

export async function gcUnreferencedAttachments(referenced: ReadonlySet<string>, idb?: IDBFactory): Promise<string[]> {
  const db = await openDatabase(idb ?? globalThis.indexedDB);
  try {
    const keys = await new Promise<IDBValidKey[]>((resolve, reject) => {
      const tx = db.transaction('attachments', 'readonly');
      const req = tx.objectStore('attachments').getAllKeys();
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
    const removed: string[] = [];
    const stale = keys.filter((key): key is string => typeof key === 'string' && !referenced.has(key));
    if (stale.length === 0) return removed;
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('attachments', 'readwrite');
      const store = tx.objectStore('attachments');
      for (const name of stale) {
        store.delete(name);
        removed.push(name);
      }
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    return removed;
  } finally {
    db.close();
  }
}
