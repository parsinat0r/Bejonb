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
      id: 'add',
      selector: '[data-tour="add"]',
      title: 'از یه وظیفه شروع کن',
      copy: 'روی + بزن و چیزی رو که می‌خوای انجام بدی بنویس. تاریخش همون روزیه که انتخاب کردی.',
    },
    {
      id: 'week',
      selector: '[data-tour="week"]',
      title: 'روزت رو عوض کن',
      copy: 'یه روز رو انتخاب کن. برای برگشتن به امروز، بالای صفحه روی «امروز» بزن.',
    },
    {
      id: 'summary',
      selector: '[data-tour="summary"]',
      fallbackSelector: '[data-tour="empty"]',
      title: 'امروز چقدر وقت می‌خوای؟',
      fallbackTitle: 'این روز هنوز خالیه',
      copy: 'اینجا می‌بینی چقدر از برنامه‌ت انجام شده. جزئیات روز سهم هر گروه رو نشون می‌ده.',
      fallbackCopy: 'برای همین روز یه وظیفه اضافه کن یا از ردیف بالا روز دیگه‌ای رو ببین.',
    },
    {
      id: 'task',
      selector: '[data-tour="task"]',
      title: 'با یه حرکت',
      copy: 'وظیفه رو به راست بکش تا انجام بشه، یا به چپ بکش تا جزئیاتش رو ببینی. با لمس عنوان هم جزئیات باز می‌شه.',
      optional: true,
    },
    {
      id: 'play',
      selector: '[data-tour="play"]',
      title: 'همین حالا شروع کن',
      copy: 'مثلث کنار وظیفه، تمرکز رو به اندازهٔ زمانی که براش گذاشتی شروع می‌کنه.',
      optional: true,
    },
    {
      id: 'today-ai',
      selector: '[data-tour="today-ai"]',
      title: 'برای برنامه‌ریزی کمک بگیر',
      copy: 'از اینجا دستیار رو باز کن. قبل از هر تغییری خودت پیشنهادها رو بررسی می‌کنی.',
    },
    {
      id: 'gear',
      selector: '[data-tour="gear"]',
      title: 'بجنب رو به سلیقهٔ خودت بچین',
      copy: 'گروه‌ها، هدف‌ها و تنظیمات تقویم اینجان. راهنمای هر بخش رو هم می‌تونی دوباره ببینی.',
    },
  ],
  calendar: [
    {
      id: 'anchor',
      selector: '[data-tour="anchor"]',
      title: 'امروز چه روزیه؟',
      copy: 'تاریخ امروز همیشه این بالا می‌مونه، حتی وقتی ماه دیگه‌ای رو می‌بینی.',
    },
    {
      id: 'month-nav',
      selector: '[data-tour="month-nav"]',
      title: 'ماه رو ورق بزن',
      copy: 'با فلش‌ها ماه رو عوض کن. با دکمهٔ امروز برگرد به همین روز.',
    },
    {
      id: 'day',
      selector: '[data-tour="day"]',
      title: 'برای یه روز برنامه بچین',
      copy: 'روی روز بزن تا مناسبت‌ها و وظایفش رو ببینی یا برای همون روز وظیفه بسازی.',
    },
    {
      id: 'calendar-title',
      selector: '[data-tour="calendar-title"]',
      title: 'تقویم دلخواهت رو انتخاب کن',
      copy: 'از تنظیماتِ صفحهٔ امروز، تقویم و مناسبت‌ها رو باز کن. اونجا می‌تونی تقویم اصلی رو عوض کنی یا فایل یک روز رو بگیری.',
    },
  ],
  plan: [
    {
      id: 'inbox',
      selector: '[data-tour="inbox"]',
      title: 'هنوز روزش معلوم نیست؟',
      copy: 'وظایف بدون تاریخ توی صندوق می‌مونن. هر وقت آماده بودی براشون روز انتخاب کن.',
    },
    {
      id: 'upcoming',
      selector: '[data-tour="upcoming"]',
      title: 'چند روز بعد رو ببین',
      copy: 'روزهای بعد رو باز کن تا ببینی کجا وقت خالی داری.',
    },
    {
      id: 'capacity',
      selector: '[data-tour="capacity"]',
      title: 'برای روزت جا بذار',
      copy: 'زمان برنامه رو با ظرفیت کل روز مقایسه کن. با لمس این ردیف ظرفیت رو عوض کن.',
      optional: true,
    },
    {
      id: 'triage',
      selector: '[data-tour="triage"]',
      title: 'از قبل چیزی مونده؟',
      copy: 'روزهای پیشنهادی رو ببین. فقط وظایفی جابه‌جا می‌شن که انتخاب و تأیید کنی.',
      optional: true,
    },
    {
      id: 'views',
      selector: '[data-tour="views"]',
      title: 'یه جور دیگه نگاه کن',
      copy: 'از اینجا گروه رو عوض کن، ماه یا برد رو ببین یا سراغ انجام‌شده‌ها برو.',
    },
  ],
  review: [
    {
      id: 'review-add',
      selector: '[data-tour="review-add"]',
      title: 'یه کارت بساز',
      copy: 'سؤال رو روی کارت و جواب رو پشتش بنویس. اگه لازم داری عکس هم بذار.',
    },
    {
      id: 'review-due',
      selector: '[data-tour="review-due"]',
      title: 'وقت مرور که رسید',
      copy: 'اینجا تعداد کارت‌های آماده رو می‌بینی. اول خودت جواب رو حدس بزن، بعد پاسخ رو ببین.',
    },
    {
      id: 'review-start',
      selector: '[data-tour="review-start"]',
      title: 'چقدر یادت بود؟',
      copy: 'بعد از دیدن جواب، بگو چقدر آسون بود تا زمان مرور بعدی مشخص بشه.',
      optional: true,
    },
  ],
  analytics: [
    {
      id: 'stats-total',
      selector: '[data-tour="stats-total"]',
      title: 'چقدر پیش رفتی؟',
      copy: 'این عدد از وظایف انجام‌شدهٔ همهٔ گروه‌ها میاد. زمان تمرکزت جدا حساب می‌شه.',
    },
    {
      id: 'stats-week',
      selector: '[data-tour="stats-week"]',
      title: 'هفته‌ها رو مقایسه کن',
      copy: 'با فلش‌ها به هفته‌های دیگه سر بزن و زمان تمرکز ثبت‌شده رو مقایسه کن.',
      optional: true,
    },
    {
      id: 'stats-days',
      selector: '[data-tour="stats-days"]',
      title: 'ریز هر روز رو ببین',
      copy: 'جزئیات روزها رو باز کن تا تعداد وظایف انجام‌شده و زمان تمرکز هر روز رو ببینی.',
      optional: true,
    },
    {
      id: 'stats-card',
      selector: '[data-tour="stats-card"]',
      title: 'یه یادگاری از روزت',
      copy: 'کارت امروز رو باز کن، روزش رو انتخاب کن و قبل از فرستادن نتیجه رو ببین.',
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
