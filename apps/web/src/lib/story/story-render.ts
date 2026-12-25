import { formatDuration } from '../domain/text/duration';
import { toPersianDigits } from '../domain/text/digits';
import type { StudyStoryData, StudyStoryStyle } from './story-data';

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1440;

interface StoryPalette {
  bgTop: string;
  bgBottom: string;
  card: string;
  border: string;
  ink: string;
  muted: string;
  accent: string;
  track: string;
  pillBg: string;
  pillInk: string;
}

const PALETTES: Record<StudyStoryStyle, StoryPalette> = {
  SOFT_PASTEL: {
    bgTop: '#F7F1EE',
    bgBottom: '#E9EEF9',
    card: '#FFFFFF',
    border: '#DDD6D2',
    ink: '#1F2430',
    muted: '#5D6475',
    accent: '#243150',
    track: '#E4E7F0',
    pillBg: '#FCE8EC',
    pillInk: '#8C243D',
  },
  EDITORIAL_TINT: {
    bgTop: '#243150',
    bgBottom: '#151B2A',
    card: '#1B202E',
    border: '#323C54',
    ink: '#F2F4F8',
    muted: '#B5BFD6',
    accent: '#B5C7F2',
    track: '#2B354D',
    pillBg: '#692234',
    pillInk: '#FFD9DF',
  },
  QUIET_NIGHT: {
    bgTop: '#0F121A',
    bgBottom: '#07090D',
    card: '#151923',
    border: '#252C3D',
    ink: '#EEF1F6',
    muted: '#9AA4BA',
    accent: '#F48FA0',
    track: '#242A3A',
    pillBg: '#2B3B61',
    pillInk: '#DCE6FF',
  },
};

export interface RenderStoryOptions {
  skipFontLoad?: boolean;
  canvasFactory?: () => HTMLCanvasElement;
}

export function wrapStoryText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0]!;
  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]!}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i]!;
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(' ');
        lines.push(rest);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

export async function renderStory(
  canvas: HTMLCanvasElement,
  data: StudyStoryData,
  style: StudyStoryStyle,
  options: RenderStoryOptions = {},
): Promise<void> {
  if (!options.skipFontLoad && typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.load('700 48px Estedad');
  }

  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas-2d-unavailable');

  const p = PALETTES[style];
  const bg = ctx.createLinearGradient(0, 0, 0, STORY_HEIGHT);
  bg.addColorStop(0, p.bgTop);
  bg.addColorStop(1, p.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  // Main card
  const pad = 72;
  const cardW = STORY_WIDTH - pad * 2;
  const cardH = STORY_HEIGHT - pad * 2;
  ctx.beginPath();
  ctx.roundRect(pad, pad, cardW, cardH, 48);
  ctx.fillStyle = p.card;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = p.border;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  const rx = STORY_WIDTH - pad - 64;
  const maxW = cardW - 128;

  // Brand + Date
  ctx.fillStyle = p.accent;
  ctx.font = '700 52px Estedad, sans-serif';
  ctx.fillText('بجنب', rx, pad + 64);

  ctx.fillStyle = p.muted;
  ctx.font = '500 34px Estedad, sans-serif';
  ctx.fillText(data.jalaliDateText, rx, pad + 144);

  // Phase pill
  ctx.fillStyle = p.pillBg;
  ctx.beginPath();
  ctx.roundRect(pad + 64, pad + 64, 280, 68, 34);
  ctx.fill();
  ctx.fillStyle = p.pillInk;
  ctx.textAlign = 'center';
  ctx.font = '600 28px Estedad, sans-serif';
  ctx.fillText(data.phaseTitle, pad + 204, pad + 82);
  ctx.textAlign = 'right';

  // Primary measure
  ctx.fillStyle = p.muted;
  ctx.font = '500 34px Estedad, sans-serif';
  ctx.fillText(data.measureLabel, rx, pad + 290);

  ctx.fillStyle = p.ink;
  ctx.font = '700 96px Estedad, sans-serif';
  ctx.fillText(formatDuration(data.displayedStudyMinutes), rx, pad + 350);

  // Progress bar
  const barY = pad + 510;
  ctx.fillStyle = p.track;
  ctx.beginPath();
  ctx.roundRect(pad + 64, barY, maxW, 24, 12);
  ctx.fill();

  const ratio = data.plannedMinutes > 0
    ? Math.min(1, data.completedMinutes / data.plannedMinutes)
    : (data.displayedStudyMinutes > 0 ? 1 : 0);
  if (ratio > 0) {
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.roundRect(pad + 64 + maxW * (1 - ratio), barY, maxW * ratio, 24, 12);
    ctx.fill();
  }

  ctx.fillStyle = p.muted;
  ctx.font = '500 30px Estedad, sans-serif';
  const denomLine = data.plannedMinutes > 0
    ? `وظایف روز: ${toPersianDigits(data.completedTasks)} از ${toPersianDigits(data.totalTasks)} · ${toPersianDigits(data.overallProgressPercent)}٪`
    : 'بدون برنامه ثبت‌شده برای این روز';
  ctx.fillText(denomLine, rx, barY + 46);

  // Active days
  ctx.fillStyle = p.ink;
  ctx.font = '600 38px Estedad, sans-serif';
  ctx.fillText(`روزهای فعال: ${toPersianDigits(data.activeDaysCount)}`, rx, pad + 660);

  // Top subjects
  if (data.topSubjects.length > 0) {
    ctx.fillStyle = p.muted;
    ctx.font = '500 30px Estedad, sans-serif';
    ctx.fillText('گروه‌های برتر امروز', rx, pad + 770);

    let y = pad + 835;
    for (const [name, mins] of data.topSubjects) {
      ctx.fillStyle = p.ink;
      ctx.font = '600 34px Estedad, sans-serif';
      const lines = wrapStoryText(ctx, `${name} — ${formatDuration(mins)}`, maxW, 2);
      for (const line of lines) {
        ctx.fillText(line, rx, y);
        y += 52;
      }
      y += 12;
    }
  }

  // Footer
  ctx.fillStyle = p.muted;
  ctx.font = '500 26px Estedad, sans-serif';
  ctx.fillText('گزارش واقعی از فعالیت‌های ثبت‌شده تو در بجنب', rx, STORY_HEIGHT - pad - 88);
}

export async function storyPng(
  data: StudyStoryData,
  style: StudyStoryStyle,
  options: RenderStoryOptions = {},
): Promise<Blob> {
  const canvas = options.canvasFactory
    ? options.canvasFactory()
    : document.createElement('canvas');
  await renderStory(canvas, data, style, options);
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('story-png-failed'));
    }, 'image/png');
  });
}
