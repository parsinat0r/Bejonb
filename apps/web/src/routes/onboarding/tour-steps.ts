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
      id: 'timer-mode',
      selector: '[data-tour="timer-mode"]',
      title: 'چطور تمرکز می‌کنی؟',
      copy: 'برای یه بازهٔ پیوسته، تمرکز تکی رو بزن. برای چند دور با استراحت، پومودورو رو انتخاب کن.',
    },
    {
      id: 'timer-length',
      selector: '[data-tour="timer-length"]',
      title: 'زمانت رو تنظیم کن',
      copy: 'مدت تمرکز رو بررسی کن. توی پومودورو می‌تونی تعداد دورها و زمان استراحت رو هم عوض کنی.',
    },
    {
      id: 'sound',
      selector: '[data-tour="sound"]',
      title: 'صدا یا سکوت؟',
      copy: 'یه صدای پس‌زمینه انتخاب کن یا روی خاموش بذار. وسط تمرکز هم می‌تونی عوضش کنی.',
    },
    {
      id: 'start',
      selector: '[data-tour="start"]',
      title: 'وقتی آماده‌ای شروع کن',
      copy: 'بعد از شروع می‌تونی تایمر رو کوچک کنی. برای برگشتن، نوار بالای دکمه‌های پایین رو بزن.',
    },
  ],
  ai: [
    {
      id: 'ai-mode',
      selector: '[data-tour="ai-mode"]',
      title: 'بدون کلید هم می‌شه',
      copy: 'در حالت بدون کلید، خودت درخواست رو کپی می‌کنی و برای دستیار دلخواهت می‌فرستی.',
    },
    {
      id: 'ai-request',
      selector: '[data-tour="ai-request"]',
      title: 'بگو چه کمکی می‌خوای',
      copy: 'مثلاً بنویس «برای فردا یه برنامهٔ سبک بچین». قبل از فرستادن، متن رو بخون.',
    },
    {
      id: 'ai-paste',
      selector: '[data-tour="ai-paste"]',
      title: 'جواب رو اینجا بذار',
      copy: 'پاسخ رو بچسبون تا پیشنهادها رو ببینی. هنوز چیزی توی برنامه‌ت عوض نمی‌شه.',
      optional: true,
    },
    {
      id: 'ai-review',
      selector: '[data-tour="ai-review"]',
      title: 'انتخاب آخر با توئه',
      copy: 'هر پیشنهاد رو جدا بررسی کن. فقط تغییرهایی رو که می‌خوای انتخاب و تأیید کن.',
    },
  ],
  settings: [
    {
      id: 'set-today',
      selector: '[data-tour="set-today"]',
      title: 'صفحهٔ امروز رو بچین',
      copy: 'جای دکمهٔ افزودن رو عوض کن، گروه و هدف بساز یا جعبهٔ مرور رو روشن کن.',
    },
    {
      id: 'set-focus',
      selector: '[data-tour="set-focus"]',
      title: 'برای تمرکز هدف بذار',
      copy: 'بگو روزی چند دقیقه می‌خوای تمرکز کنی. صدای پس‌زمینه و زنگ پایان هم اینجان.',
    },
    {
      id: 'set-reminders',
      selector: '[data-tour="set-reminders"]',
      title: 'یادآور می‌خوای؟',
      copy: 'اگه روشنش کنی، وقتی بجنب بازه وظایف باقی‌مونده رو یادت می‌اندازه.',
    },
    {
      id: 'set-calendar',
      selector: '[data-tour="set-calendar"]',
      title: 'تقویم رو تنظیم کن',
      copy: 'تقویم اصلی و مناسبت‌ها رو انتخاب کن یا از وظایف یک روز فایل بگیر.',
    },
    {
      id: 'set-look',
      selector: '[data-tour="set-look"]',
      title: 'ظاهر دلخواهت',
      copy: 'رنگ‌ها و روشنی صفحه رو عوض کن. اگه دوست داری حرکت‌ها رو هم کمتر کن.',
    },
    {
      id: 'set-data',
      selector: '[data-tour="set-data"]',
      title: 'یه نسخه برای خودت نگه دار',
      copy: 'قبل از عوض کردن دستگاه، نسخهٔ پشتیبان بگیر. برای برگردوندنش هم به همین بخش بیا.',
    },
    {
      id: 'set-help',
      selector: '[data-tour="set-help"]',
      title: 'هر وقت خواستی برگرد',
      copy: 'راهنمای بخش‌ها، راه‌اندازی و روش نصب بجنب رو دوباره از اینجا ببین.',
    },
  ],
  editor: [
    {
      id: 'title',
      selector: '[data-tour="title"]',
      title: 'مثل حرف زدن بنویس',
      copy: 'مثلاً بنویس «خرید فردا ساعت ۶ عصر». تاریخ و ساعت پیشنهادی رو قبل از ذخیره ببین.',
    },
    {
      id: 'when',
      selector: '[data-tour="when"]',
      title: 'کی و چقدر؟',
      copy: 'تاریخ، ساعت یا مدت رو لمس کن تا عوضش کنی. اگه روزش معلوم نیست، تاریخ رو بردار.',
    },
    {
      id: 'subject',
      selector: '[data-tour="subject"]',
      title: 'کارهای مرتبط رو کنار هم بذار',
      copy: 'یه گروه انتخاب کن یا همین‌جا گروه تازه بساز. بدون گروه هم می‌تونی ذخیره کنی.',
    },
    {
      id: 'details',
      selector: '[data-tour="details"]',
      title: 'ضروریه یا تکرار می‌شه؟',
      copy: 'از جزئیات، اولویت و تکرار رو انتخاب کن. اولویت ۱ برای وظایف ضروریه.',
    },
    {
      id: 'save',
      selector: '[data-tour="save"]',
      title: 'یه بار نگاه کن و ذخیره کن',
      copy: 'وقتی آماده‌ای، ذخیره رو بزن. اگه نظرت عوض شد، از پیام پایین صفحه بازگردانی رو انتخاب کن.',
    },
  ],
  story: [
    {
      id: 'card-preview',
      selector: '[data-tour="card-preview"]',
      title: 'کارتت رو ببین',
      copy: 'تاریخ و عددهای روی کارت رو بررسی کن. برای دیدن نوشته‌ها پیش‌نمایش رو بزرگ کن.',
    },
    {
      id: 'card-style',
      selector: '[data-tour="card-style"]',
      title: 'یه رنگ‌بندی انتخاب کن',
      copy: 'هر سه حالت رو امتحان کن. فقط ظاهر کارت عوض می‌شه.',
    },
    {
      id: 'card-actions',
      selector: '[data-tour="card-actions"]',
      title: 'ذخیره کن یا بفرست',
      copy: 'ذخیره، عکس رو روی دستگاهت نگه می‌داره. برای فرستادن همین تصویر، اشتراک‌گذاری رو بزن.',
    },
  ],
};
