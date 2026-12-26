import type { TourSection } from '../../lib/data/guidance';

export interface TourStep {
  id: string;
  selector: string;
  fallbackSelector?: string;
  title?: string;
  fallbackTitle?: string;
  copy: string;
  fallbackCopy?: string;
  optional?: boolean;
}

export const TOUR_STEPS: Record<TourSection, readonly TourStep[]> = {
  today: [
    {
      id: 'fab',
      selector: '.dock-chrome .fab',
      copy: 'از اینجا یه وظیفه برای روزی که انتخاب کردی بساز.',
    },
    {
      id: 'hero',
      selector: '.tab-panel[data-tab="/today"] .hero .details-toggle',
      fallbackSelector: '.tab-panel[data-tab="/today"] .week-strip',
      copy: 'برای دیدن زمان باقی‌مونده و سهم هر گروه، جزئیات روز رو باز کن.',
      fallbackCopy: 'از این ردیف روزت رو عوض کن.',
    },
  ],
  calendar: [
    {
      id: 'today-line',
      selector: '.tab-panel[data-tab="/calendar"] .today-anchor',
      copy: 'اینجا تاریخ امروز رو می‌بینی. اگه از امروز دور شدی، با یک لمس برگرد.',
    },
    {
      id: 'month',
      selector: '.tab-panel[data-tab="/calendar"] .cal-grid',
      copy: 'روی یه روز بزن تا مناسبت‌ها و وظایفش رو ببینی.',
    },
  ],
  plan: [
    {
      id: 'mode',
      selector: '.tab-panel[data-tab="/plan"] .mode-seg',
      copy: 'بین فهرست، ماه و برد جابه‌جا شو.',
    },
    {
      id: 'range',
      selector: '.tab-panel[data-tab="/plan"] .frame-pills',
      fallbackSelector: '.tab-panel[data-tab="/plan"] .plan-cal .cal-card',
      copy: 'بازه و گروه رو انتخاب کن تا فقط همون کارها رو ببینی.',
      fallbackCopy: 'یه روز رو انتخاب کن تا ظرفیتش رو ببینی.',
    },
  ],
  review: [
    {
      id: 'add-card',
      selector: '.tab-panel[data-tab="/plan"] .review-head .pill',
      copy: 'سؤال و جواب رو روی یه کارت بنویس.',
    },
    {
      id: 'start-review',
      selector: '.tab-panel[data-tab="/plan"] .review-head .pill.primary',
      copy: 'اول جواب رو حدس بزن، بعد بگو مرور چقدر برات آسون بود.',
    },
  ],
  analytics: [
    {
      id: 'week',
      selector: '.tab-panel[data-tab="/analytics"] .week-nav',
      copy: 'هفته رو عوض کن تا زمان تمرکزت رو مقایسه کنی.',
    },
    {
      id: 'story',
      selector: '.tab-panel[data-tab="/analytics"] header .ph-pill',
      copy: 'از گزارش روزت یه کارت بساز و اگه خواستی به اشتراک بذار.',
    },
  ],
  focus: [
    {
      id: 'presets',
      selector: 'dialog[open] .preset-tray',
      copy: 'زمان تمرکز و استراحتت رو اینجا تنظیم کن.',
    },
    {
      id: 'sound',
      selector: 'dialog[open] .ambient',
      copy: 'صدا رو انتخاب کن. وسط تمرکز هم می‌تونی عوضش کنی.',
    },
  ],
  ai: [
    {
      id: 'no-key',
      selector: 'dialog[open] .tabs',
      copy: 'بدون کلید هم می‌تونی درخواستت رو کپی کنی و پاسخ رو اینجا بذاری.',
    },
    {
      id: 'review-action',
      selector: 'dialog[open] button.confirm',
      copy: 'پیشنهادها رو بررسی کن و فقط تغییرهایی رو که می‌خوای اعمال کن.',
    },
  ],
  settings: [
    {
      id: 'calendar-group',
      selector: '.shell-overlay .settings-body',
      copy: 'دسته‌های مناسبت‌ها رو از اینجا انتخاب کن.',
    },
    {
      id: 'privacy-group',
      selector: '.shell-overlay .settings-body',
      copy: 'از برنامه‌ات یه نسخه پشتیبان بگیر.',
    },
  ],
  editor: [
    {
      id: 'title',
      selector: 'dialog[open] .title-input',
      copy: 'عنوان وظیفه رو بنویس. می‌تونی زمانش رو هم توی عنوان بیاری.',
    },
    {
      id: 'details',
      selector: 'dialog[open] .group-pill',
      copy: 'گروه، اولویت و تکرار رو از اینجا تنظیم کن.',
    },
  ],
  story: [
    {
      id: 'styles',
      selector: '.story-sheet .style-row',
      copy: 'ظاهر کارتت رو انتخاب کن.',
    },
    {
      id: 'save',
      selector: '.story-sheet .story-actions',
      copy: 'کارت رو روی دستگاهت ذخیره کن.',
    },
  ],
};
