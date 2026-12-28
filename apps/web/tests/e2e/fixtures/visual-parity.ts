import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Page } from '@playwright/test';
import { guidanceStorageState } from './guidance';
import {
  completionKey,
  createStudyItem,
  emptyBackup,
  firstRunPreferences,
  ONCE,
  type UniversalBackupSnapshot,
} from '../../../src/lib/domain/model';

export const VP_TODAY = '2026-12-24';
export const VP_YESTERDAY = '2026-12-23';
export const VP_FIXED_ISO = '2026-12-24T09:30:00+03:30';
export const VP_FIXED_MS = Date.parse(VP_FIXED_ISO);
export const VP_OUT_DIR = join(process.cwd(), 'test-results', 'visual-parity');

export type VpScheme = 'light' | 'dark';

export interface VpMeta {
  caseId: string;
  scheme: VpScheme;
  origin: string;
  entryHash: string | null;
  viewport: { width: number; height: number };
  dpr: number;
  resolvedTheme: string | null;
  resolvedAccent: string | null;
  oledBlack: boolean;
  calmMotion: boolean;
  url: string;
  localTime: string;
  layers: string[];
  activeTag: string | null;
  activeLabel: string | null;
}

export function buildRichSnapshot(): UniversalBackupSnapshot {
  const snap = emptyBackup(VP_FIXED_MS);
  snap.preferences = {
    ...firstRunPreferences(),
    darkMode: 'system',
    accentPreset: 'bejonb',
    oledBlack: false,
    calmMotion: false,
    reviewBoxEnabled: true,
    fabOnRight: true,
  };

  snap.subjects['sub-bio'] = {
    id: 'sub-bio',
    name: 'زیست',
    colorTokenIndex: 0,
    iconKey: 'science',
    dailyTargetMinutes: null,
    weeklyTargetMinutes: null,
    sortOrder: 0,
    isArchived: false,
    createdAt: VP_FIXED_MS,
    updatedAt: VP_FIXED_MS,
    deletedAt: null,
  };

  const t1 = createStudyItem({
    id: 'item-vp-1',
    subjectId: 'sub-bio',
    title: 'مرور فصل اول',
    estimatedMinutes: 30,
    priority: 'P1',
    scheduledDate: VP_TODAY,
    scheduledTime: '08:00',
    sortOrder: 0,
    createdAt: VP_FIXED_MS,
    updatedAt: VP_FIXED_MS,
  });
  const t2 = createStudyItem({
    id: 'item-vp-2',
    subjectId: 'sub-bio',
    title: 'خلاصه‌نویسی نکات',
    estimatedMinutes: 30,
    priority: 'P2',
    scheduledDate: VP_TODAY,
    scheduledTime: '08:00',
    sortOrder: 1,
    createdAt: VP_FIXED_MS,
    updatedAt: VP_FIXED_MS,
  });
  const t3 = createStudyItem({
    id: 'item-vp-3',
    subjectId: 'sub-bio',
    title: 'تست‌زنی زمان‌دار',
    estimatedMinutes: 30,
    priority: 'P3',
    status: 'DONE',
    scheduledDate: VP_TODAY,
    scheduledTime: '08:00',
    sortOrder: 2,
    createdAt: VP_FIXED_MS,
    updatedAt: VP_FIXED_MS,
  });
  const overdue = createStudyItem({
    id: 'item-vp-overdue',
    subjectId: 'sub-bio',
    title: 'مرور عقب‌افتاده',
    estimatedMinutes: 20,
    priority: 'P4',
    scheduledDate: VP_YESTERDAY,
    sortOrder: 3,
    createdAt: VP_FIXED_MS - 86_400_000,
    updatedAt: VP_FIXED_MS - 86_400_000,
  });

  snap.studyItems[t1.id] = t1;
  snap.studyItems[t2.id] = t2;
  snap.studyItems[t3.id] = t3;
  snap.studyItems[overdue.id] = overdue;

  const doneKey = completionKey(t3.id, false, VP_TODAY);
  snap.itemCompletions[doneKey] = {
    itemId: t3.id,
    occurrenceDate: ONCE,
    done: true,
    actualMinutes: 30,
    completedAt: VP_FIXED_MS - 1_800_000,
    updatedAt: VP_FIXED_MS - 1_800_000,
    deletedAt: null,
  };

  snap.studySessions['sess-vp-1'] = {
    id: 'sess-vp-1',
    taskId: null,
    subject: 'زیست',
    localDate: VP_TODAY,
    durationMinutes: 30,
    startedAt: VP_FIXED_MS - 3_600_000,
    endedAt: VP_FIXED_MS - 1_800_000,
    updatedAt: VP_FIXED_MS - 1_800_000,
    deletedAt: null,
    itemId: t3.id,
  };

  snap.errorCards['card-vp-1'] = {
    id: 'card-vp-1',
    subject: 'زیست',
    question: 'تفاوت میتوز و میوز چیست؟',
    note: 'میتوز ۲ سلول مشابه، میوز ۴ سلول هاپلوئید می‌سازد.',
    attachmentName: null,
    easeFactor: 2.5,
    intervalDays: 1,
    reps: 0,
    dueDate: VP_TODAY,
    updatedAt: VP_FIXED_MS,
    deletedAt: null,
    subjectId: 'sub-bio',
  };

  return snap;
}

export function resolveVpBase(): string {
  return (process.env.VP_BASE || 'http://127.0.0.1:4173').replace(/\/+$/, '');
}

export function extractEntryHash(html: string): string | null {
  const m = html.match(/\/assets\/index-[A-Za-z0-9_-]+\.js/);
  return m ? m[0] : null;
}

export function writeArtifact(relPath: string, data: Buffer | string): string {
  const full = join(VP_OUT_DIR, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, data);
  return full;
}

export async function seedVpPage(
  page: Page,
  snapshot: UniversalBackupSnapshot | null,
  route = '/today',
): Promise<string | null> {
  const base = resolveVpBase();
  await page.context().setStorageState(guidanceStorageState(base));
  let entryHtml = '';
  page.on('response', async (res) => {
    if (res.request().resourceType() === 'document' && res.url().startsWith(base)) {
      try {
        if (!entryHtml) entryHtml = await res.text();
      } catch {
        // Ignore navigation-aborted bodies
      }
    }
  });

  await page.clock.setFixedTime(new Date(VP_FIXED_ISO));
  await page.goto(`${base}/today`, { waitUntil: 'domcontentloaded' });
  await page.locator('.dock-chrome').waitFor({ state: 'visible' });

  if (snapshot) {
    await page.evaluate(
      (data) =>
        new Promise<void>((resolve, reject) => {
          const open = indexedDB.open('bejonb', 1);
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result;
            const tx = db.transaction('kv', 'readwrite');
            tx.objectStore('kv').put(data, 'state');
            tx.oncomplete = () => {
              db.close();
              resolve();
            };
            tx.onabort = () => {
              db.close();
              reject(tx.error);
            };
          };
        }),
      snapshot,
    );
    await page.goto(`${base}${route}`, { waitUntil: 'domcontentloaded' });
    await page.locator('.dock-chrome').waitFor({ state: 'visible' });
  } else if (route !== '/today') {
    await page.goto(`${base}${route}`, { waitUntil: 'domcontentloaded' });
    await page.locator('.dock-chrome').waitFor({ state: 'visible' });
  }

  await page.evaluate(() => document.fonts.ready);
  return extractEntryHash(entryHtml);
}

export async function captureVpState(
  page: Page,
  caseId: string,
  scheme: VpScheme,
  label: string,
  entryHash: string | null,
): Promise<VpMeta> {
  const origin = resolveVpBase();
  const dir = `${origin.replace(/[^a-z0-9]+/gi, '_')}/${caseId}/${scheme}`;
  const info = await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled(document.getAnimations()
      .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime))
      .map((animation) => animation.finished));
    await new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    const html = document.documentElement;
    const active = document.activeElement as HTMLElement | null;
    return {
      resolvedTheme: html.getAttribute('data-theme'),
      resolvedAccent: html.getAttribute('data-accent'),
      oledBlack: html.getAttribute('data-oled') === 'true',
      calmMotion: html.getAttribute('data-calm-motion') === 'true',
      url: location.href,
      localTime: new Date().toLocaleString('sv-SE'),
      layers: Array.from(document.querySelectorAll('dialog[open], [role="dialog"]:not(dialog)'))
        .filter((layer) => layer.getClientRects().length > 0)
        .map((layer) => layer.getAttribute('aria-label') ?? layer.querySelector('h2')?.textContent ?? ''),
      activeTag: active?.tagName.toLowerCase() ?? null,
      activeLabel: active?.getAttribute('aria-label') ?? active?.textContent?.trim().slice(0, 40) ?? null,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      dpr: window.devicePixelRatio,
    };
  });

  const png = await page.screenshot({ animations: 'allow' });
  writeArtifact(`${dir}/${label}.png`, png);
  const meta: VpMeta = {
    caseId,
    scheme,
    origin,
    entryHash,
    ...info,
  };
  writeArtifact(`${dir}/${label}.meta.json`, JSON.stringify(meta, null, 2));
  return meta;
}

export interface SwipeSample {
  ms: number;
  url: string;
  scrollLeft: number;
  clientWidth: number;
  pagerHeight: number;
  historyPushes: Array<{ ms: number; url: string; scrollLeft: number; pagerHeight: number }>;
}

export async function sampleNativePagerSwipe(page: Page): Promise<SwipeSample> {
  return page.evaluate(async () => {
    const pager = document.querySelector<HTMLElement>('.tab-pager');
    if (!pager) {
      return {
        ms: 0,
        url: location.href,
        scrollLeft: 0,
        clientWidth: 0,
        pagerHeight: 0,
        historyPushes: [],
      };
    }
    const pushes: SwipeSample['historyPushes'] = [];
    const origPush = history.pushState.bind(history);
    const start = performance.now();
    history.pushState = (state: unknown, unused: string, url?: string | URL | null) => {
      pushes.push({
        ms: Math.round(performance.now() - start),
        url: String(url ?? ''),
        scrollLeft: Math.round(pager.scrollLeft),
        pagerHeight: Math.round(pager.getBoundingClientRect().height),
      });
      return origPush(state, unused, url);
    };

    try {
      const targetX = -pager.clientWidth;
      pager.dispatchEvent(new WheelEvent('wheel', { deltaX: targetX }));
      pager.scrollTo({ left: targetX, behavior: 'smooth' });
      await new Promise((r) => setTimeout(r, 900));
    } finally {
      history.pushState = origPush;
    }

    return {
      ms: Math.round(performance.now() - start),
      url: location.href,
      scrollLeft: Math.round(pager.scrollLeft),
      clientWidth: Math.round(pager.clientWidth),
      pagerHeight: Math.round(pager.getBoundingClientRect().height),
      historyPushes: pushes,
    };
  });
}
