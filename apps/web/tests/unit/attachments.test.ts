import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  deleteAttachment,
  gcUnreferencedAttachments,
  getAttachment,
  normalizeReviewImage,
  putAttachment,
} from '../../src/lib/services/attachments';

let indexedDB: IDBFactory;

beforeEach(() => {
  indexedDB = new IDBFactory();
});

describe('attachments storage (Task 6.3)', () => {
  it('round-trips a Blob in the attachments store and deletes unreferenced orphans', async () => {
    const blob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/jpeg' });
    await putAttachment('rev-keep.jpg', blob, indexedDB);
    await putAttachment('rev-orphan.jpg', blob, indexedDB);

    const loaded = await getAttachment('rev-keep.jpg', indexedDB);
    expect(loaded).not.toBeNull();
    expect(loaded!.size).toBe(4);
    expect(loaded!.type).toBe('image/jpeg');

    const removed = await gcUnreferencedAttachments(new Set(['rev-keep.jpg']), indexedDB);
    expect(removed).toEqual(['rev-orphan.jpg']);
    expect(await getAttachment('rev-keep.jpg', indexedDB)).not.toBeNull();
    expect(await getAttachment('rev-orphan.jpg', indexedDB)).toBeNull();

    await deleteAttachment('rev-keep.jpg', indexedDB);
    expect(await getAttachment('rev-keep.jpg', indexedDB)).toBeNull();
  });

  it('rejects non-image and zero-byte files before decoding', async () => {
    const empty = new File([], 'empty.png', { type: 'image/png' });
    await expect(normalizeReviewImage({ file: empty })).rejects.toThrow(/خالی/);

    const text = new File(['hello'], 'fake.png', { type: 'text/plain' });
    await expect(normalizeReviewImage({ file: text })).rejects.toThrow(/تصویر/);
  });

  it('resizes without upscaling and steps down quality to fit 600 KB or 2 MB hard cap', async () => {
    const seenQualities: number[] = [];
    const seenSize = { width: 0, height: 0 };
    const result = await normalizeReviewImage(
      { file: new File([new Uint8Array(100)], 'photo.png', { type: 'image/png' }) },
      {
        decode: async () => ({ width: 3200, height: 1600, close() {} }),
        encode: async (width, height, quality) => {
          seenSize.width = width;
          seenSize.height = height;
          seenQualities.push(quality);
          const size = quality > 0.7 ? 700_000 : 500_000;
          return new Blob([new Uint8Array(size)], { type: 'image/jpeg' });
        },
      },
    );

    expect(seenSize).toEqual({ width: 1600, height: 800 });
    expect(seenQualities).toEqual([0.85, 0.75, 0.65]);
    expect(result.blob.size).toBe(500_000);
    expect(result.name).toMatch(/^rev-img-.*\.jpg$/);
  });

  it('rejects images exceeding 50 million decoded pixels or 2 MB final size', async () => {
    await expect(
      normalizeReviewImage(
        { file: new File([new Uint8Array(10)], 'huge.png', { type: 'image/png' }) },
        {
          decode: async () => ({ width: 8000, height: 7000, close() {} }),
          encode: async () => new Blob([new Uint8Array(10)], { type: 'image/jpeg' }),
        },
      ),
    ).rejects.toThrow(/بزرگ/);

    await expect(
      normalizeReviewImage(
        { file: new File([new Uint8Array(10)], 'heavy.png', { type: 'image/png' }) },
        {
          decode: async () => ({ width: 1000, height: 1000, close() {} }),
          encode: async () => new Blob([new Uint8Array(2_200_000)], { type: 'image/jpeg' }),
        },
      ),
    ).rejects.toThrow(/حجم/);
  });
});
