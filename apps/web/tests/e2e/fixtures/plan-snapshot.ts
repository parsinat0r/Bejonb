import { expect, type Page } from '@playwright/test';
import { emptyBackup, type UniversalBackupSnapshot } from '../../../src/lib/domain/model';

export const today = '2026-12-24';
export async function seed(page: Page, snapshot = emptyBackup(1), route = '/plan') {
  await page.clock.setFixedTime(new Date('2026-12-24T09:30:00+03:30'));
  await page.goto('/today');
  await expect(page.locator('.dock-chrome')).toBeVisible();
  await page.evaluate((data) => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('bejonb', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(data, 'state');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }), snapshot);
  await page.goto(route);
  await expect(page.locator('.dock-chrome')).toBeVisible();
  await expect(page.locator('.tab-panel[data-active="true"]')).toBeVisible();
}

export function stored(page: Page): Promise<UniversalBackupSnapshot> {
  return page.evaluate(() => new Promise<UniversalBackupSnapshot>((resolve, reject) => {
    const open = indexedDB.open('bejonb', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('kv');
      const read = tx.objectStore('kv').get('state');
      tx.oncomplete = () => { db.close(); resolve(read.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }));
}
