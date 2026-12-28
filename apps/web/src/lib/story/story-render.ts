import { formatDuration } from '../domain/text/duration';
import { toPersianDigits } from '../domain/text/digits';
import type { AccentId, Scheme } from '../theme/tokens';
import { resolveStoryPalette } from './card-palette';
import type { StudyStoryData, StudyStoryStyle } from './story-data';

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1440;

const LOGO_MONO_SRC = '/icons/logo-mono-128.webp';

export interface RenderStoryOptions {
  skipFontLoad?: boolean;
  skipLogoLoad?: boolean;
  preset?: AccentId;
  scheme?: Scheme;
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

function fitEllipsis(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out.trimEnd()}…`;
}

function buildScallopedCloverPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  lobes = 8,
): void {
  const steps = lobes * 12;
  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    const wave = (Math.cos(angle * lobes) + 1) * 0.5;
    const r = innerR + (outerR - innerR) * Math.pow(wave, 0.8);
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function joinedTileRadii(idx: number, outer = 42, inner = 14): [number, number, number, number] {
  // RTL reading order: idx 0 is rightmost, idx 2 is leftmost.
  if (idx === 0) return [inner, outer, outer, inner];
  if (idx === 2) return [outer, inner, inner, outer];
  return [inner, inner, inner, inner];
}

let cachedMonoLogo: Promise<HTMLImageElement | null> | null = null;

function loadMonoLogo(): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return Promise.resolve(null);
  if (cachedMonoLogo) return cachedMonoLogo;
  cachedMonoLogo = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      cachedMonoLogo = null;
      resolve(null);
    };
    img.src = LOGO_MONO_SRC;
  });
  return cachedMonoLogo;
}

function drawTintedLogo(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  targetWidth: number,
  tint: string,
): void {
  const naturalW = img.naturalWidth || 128;
  const naturalH = img.naturalHeight || 128;
  const w = targetWidth;
  const h = (w * naturalH) / naturalW;
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.ceil(w * 2));
  off.height = Math.max(1, Math.ceil(h * 2));
  const octx = off.getContext('2d');
  if (!octx) return;
  octx.drawImage(img, 0, 0, off.width, off.height);
  octx.globalCompositeOperation = 'source-in';
  octx.fillStyle = tint;
  octx.fillRect(0, 0, off.width, off.height);
  ctx.drawImage(off, cx - w / 2, cy - h / 2, w, h);
}

function drawRadialGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
): void {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
}

export async function renderStory(
  canvas: HTMLCanvasElement,
  data: StudyStoryData,
  style: StudyStoryStyle,
  options: RenderStoryOptions = {},
): Promise<void> {
  const loadFonts = !options.skipFontLoad && typeof document !== 'undefined' && 'fonts' in document;
  const logoPromise = !options.skipLogoLoad ? loadMonoLogo() : Promise.resolve(null);
  const [, logoImg] = await Promise.all([
    loadFonts
      ? Promise.all([
        document.fonts.load('500 32px Estedad'),
        document.fonts.load('700 62px Estedad'),
      ])
      : Promise.resolve(null),
    logoPromise,
  ]);

  const preset = options.preset
    ?? (typeof document !== 'undefined' ? (document.documentElement.dataset.accent as AccentId | undefined) : undefined)
    ?? 'bejonb';
  const scheme = options.scheme
    ?? (typeof document !== 'undefined' ? (document.documentElement.dataset.theme as Scheme | undefined) : undefined)
    ?? 'light';
  const p = resolveStoryPalette(style, preset, scheme);

  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas-2d-unavailable');

  // 1. Diagonal background gradient
  const bg = ctx.createLinearGradient(0, 0, STORY_WIDTH * 0.35, STORY_HEIGHT);
  bg.addColorStop(0, p.bgTop);
  bg.addColorStop(1, p.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  // 2. Soft ambient radial glows
  drawRadialGlow(ctx, STORY_WIDTH * 0.88, STORY_HEIGHT * 0.14, 480, p.glowPrimary);
  drawRadialGlow(ctx, STORY_WIDTH * 0.12, STORY_HEIGHT * 0.86, 480, p.glowSecondary);

  // 3. Elevated inner editorial frame
  ctx.beginPath();
  ctx.roundRect(52, 52, STORY_WIDTH - 104, STORY_HEIGHT - 104, 62);
  ctx.fillStyle = p.cardSurface;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = p.cardBorder;
  ctx.stroke();

  const hasSubjects = data.topSubjects.length > 0;
  const ringCx = STORY_WIDTH / 2;
  const ringCy = hasSubjects ? 558 : 630;

  // 4. Scalloped 8-lobe clover motif behind hero ring
  ctx.save?.();
  ctx.translate?.(ringCx, ringCy);
  ctx.rotate?.((12 * Math.PI) / 180);
  buildScallopedCloverPath(ctx, 0, 0, hasSubjects ? 338 : 372, hasSubjects ? 272 : 300, 8);
  ctx.fillStyle = p.motif;
  ctx.fill();
  ctx.restore?.();

  // 5. Header: right date + phase, left tinted brand mark + optional P1 badge
  const pad = 108;
  const rightEdge = STORY_WIDTH - pad;
  const iconCx = 148;
  const iconCy = 156;
  const iconR = 40;
  ctx.beginPath();
  ctx.arc(iconCx, iconCy, iconR, 0, Math.PI * 2);
  ctx.fillStyle = p.pillBg;
  ctx.fill();
  if (logoImg) {
    drawTintedLogo(ctx, logoImg, iconCx, iconCy, 46.44, p.pillInk);
  }

  ctx.direction = 'rtl';
  ctx.textBaseline = 'top';

  if (data.isFloorComplete) {
    const floorText = 'ضروری‌ها انجام شد ✓';
    ctx.font = '700 25px Estedad, sans-serif';
    const fw = ctx.measureText(floorText).width;
    ctx.beginPath();
    ctx.roundRect(pad, 214, fw + 38, 48, 24);
    ctx.fillStyle = p.pillBg;
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = p.pillInk;
    ctx.fillText(floorText, pad + 19, 224);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = p.inkPrimary;
  ctx.font = '700 62px Estedad, sans-serif';
  ctx.fillText(fitEllipsis(ctx, data.jalaliDateText, 680), rightEdge, 104);

  const daySubtitle = [
    data.dayNumber !== null
      ? `روز ${toPersianDigits(data.dayNumber)} از ${toPersianDigits(Math.max(1, data.totalPlanDays))}`
      : '',
    data.phaseTitle,
  ].filter(Boolean).join(' · ');
  if (daySubtitle) {
    ctx.fillStyle = p.inkSecondary;
    ctx.font = '500 31px Estedad, sans-serif';
    ctx.fillText(fitEllipsis(ctx, daySubtitle, 700), rightEdge, 188);
  }

  // 6. Centerpiece Hero Ring
  const ringR = hasSubjects ? 224 : 252;
  const ringStroke = hasSubjects ? 38 : 42;
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
  ctx.lineWidth = ringStroke;
  ctx.lineCap = 'round';
  ctx.strokeStyle = p.ringTrack;
  ctx.stroke();

  const ratio = data.dayProgressPercent !== null ? Math.min(1, Math.max(0, data.dayProgressPercent / 100)) : 0;
  if (ratio > 0) {
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + ratio * Math.PI * 2;
    const conic = typeof ctx.createConicGradient === 'function'
      ? ctx.createConicGradient(startAngle, ringCx, ringCy)
      : null;
    if (conic) {
      conic.addColorStop(0, p.accentPrimary);
      conic.addColorStop(0.55, p.accentTertiary);
      conic.addColorStop(1, p.accentPrimary);
      ctx.strokeStyle = conic;
    } else {
      ctx.strokeStyle = p.accentPrimary;
    }
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, ringR, startAngle, endAngle);
    ctx.lineWidth = ringStroke;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Center duration + supporting label + pill
  const heroDuration = data.displayedStudyMinutes > 0
    ? formatDuration(data.displayedStudyMinutes)
    : '۰ دقیقه';
  ctx.textAlign = 'center';
  ctx.fillStyle = p.inkPrimary;
  const durSize = heroDuration.length > 10 ? 56 : 68;
  ctx.font = `700 ${durSize}px Estedad, sans-serif`;
  const durLines = wrapStoryText(ctx, heroDuration, ringR * 1.65, 2);
  let durY = durLines.length > 1 ? ringCy - 102 : ringCy - 72;
  for (const line of durLines) {
    ctx.fillText(line, ringCx, durY);
    durY += durSize + 6;
  }

  ctx.fillStyle = p.inkSecondary;
  ctx.font = '500 31px Estedad, sans-serif';
  ctx.fillText(data.measureLabel, ringCx, ringCy + 16);

  const pillText = data.dayProgressPercent !== null
    ? `${toPersianDigits(data.dayProgressPercent)}٪ انجام شده`
    : 'بدون برنامه';
  ctx.font = '700 27px Estedad, sans-serif';
  const pw = ctx.measureText(pillText).width;
  const pillRectW = pw + 56;
  ctx.beginPath();
  ctx.roundRect(ringCx - pillRectW / 2, ringCy + 72, pillRectW, 50, 25);
  ctx.fillStyle = p.pillBg;
  ctx.fill();
  ctx.fillStyle = p.pillInk;
  ctx.fillText(pillText, ringCx, ringCy + 83);

  // 7. Three joined bento stat tiles
  const bentoTop = hasSubjects ? 852 : 1018;
  const bentoHeight = hasSubjects ? 178 : 224;
  const bentoGap = 10;
  const availW = STORY_WIDTH - pad * 2;
  const tileW = (availW - bentoGap * 2) / 3;

  const stats: ReadonlyArray<[string, string, string]> = [
    [
      'وظایف روز',
      data.totalTasks > 0 ? `${toPersianDigits(data.completedTasks)} از ${toPersianDigits(data.totalTasks)}` : '—',
      p.accentPrimary,
    ],
    [
      'روزهای فعال',
      `${toPersianDigits(data.activeDaysCount)} روز`,
      p.accentSecondary,
    ],
    [
      'پیشرفت کل',
      data.overallProgressPercent !== null ? `${toPersianDigits(data.overallProgressPercent)}٪` : '—',
      p.accentTertiary,
    ],
  ];

  stats.forEach(([label, value, dotColor], idx) => {
    const left = rightEdge - (idx + 1) * tileW - idx * bentoGap;
    const right = left + tileW;
    ctx.beginPath();
    ctx.roundRect(left, bentoTop, tileW, bentoHeight, joinedTileRadii(idx));
    ctx.fillStyle = p.tileBg;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(right - 28, bentoTop + 38, 8, 0, Math.PI * 2);
    ctx.fillStyle = dotColor;
    ctx.fill();

    ctx.textAlign = 'right';
    ctx.fillStyle = p.inkSecondary;
    ctx.font = '500 27px Estedad, sans-serif';
    ctx.fillText(fitEllipsis(ctx, label, tileW - 64), right - 48, bentoTop + 22);

    ctx.fillStyle = p.inkPrimary;
    ctx.font = `700 ${hasSubjects ? 46 : 54}px Estedad, sans-serif`;
    ctx.fillText(fitEllipsis(ctx, value, tileW - 50), right - 28, bentoTop + (hasSubjects ? 82 : 104));
  });

  // 8. Top 3 groups by completed estimate
  if (hasSubjects) {
    const subjStartY = 1072;
    ctx.textAlign = 'right';
    ctx.fillStyle = p.inkSecondary;
    ctx.font = '500 29px Estedad, sans-serif';
    ctx.fillText('گروه‌های برتر روز', rightEdge, subjStartY);

    const maxMin = Math.max(1, ...data.topSubjects.map(([, mins]) => mins));
    const fillColors = [p.accentPrimary, p.accentSecondary, p.accentTertiary];

    data.topSubjects.slice(0, 3).forEach(([subject, mins], idx) => {
      const y = subjStartY + 54 + idx * 78;
      const dur = formatDuration(mins);
      ctx.font = '700 28px Estedad, sans-serif';
      const durW = ctx.measureText(dur).width;
      ctx.textAlign = 'left';
      ctx.fillStyle = p.inkSecondary;
      ctx.fillText(dur, pad, y + 4);

      ctx.font = '500 29px Estedad, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = p.inkPrimary;
      ctx.fillText(fitEllipsis(ctx, subject, Math.max(120, availW - durW - 32)), rightEdge, y);

      ctx.beginPath();
      ctx.roundRect(pad, y + 46, availW, 14, 7);
      ctx.fillStyle = p.ringTrack;
      ctx.fill();

      const fillRatio = Math.max(0.12, Math.min(1, mins / maxMin));
      const fillW = availW * fillRatio;
      ctx.beginPath();
      ctx.roundRect(rightEdge - fillW, y + 46, fillW, 14, 7);
      ctx.fillStyle = fillColors[idx % fillColors.length]!;
      ctx.fill();
    });
  }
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
