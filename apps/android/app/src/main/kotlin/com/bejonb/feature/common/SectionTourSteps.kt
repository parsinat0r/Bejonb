package com.bejonb.feature.common

/**
 * The ten section walkthrough keys defined by the Bejonb UX clarity plan (A10 / B22 / C18–C20).
 * Progress is stored per section in local DataStore only — never exported in portable backups.
 */
enum class TourSection(
    val key: String,
    val labelFa: String,
) {
    TODAY("today", "امروز"),
    EDITOR("editor", "افزودن وظیفه"),
    CALENDAR("calendar", "تقویم"),
    PLAN("plan", "برنامه‌ریز"),
    REVIEW("review", "جعبهٔ مرور"),
    FOCUS("focus", "تمرکز"),
    ANALYTICS("analytics", "آمار"),
    STORY("story", "کارت امروز"),
    AI("ai", "دستیار"),
    SETTINGS("settings", "تنظیمات"),
}

enum class TourStatus {
    NOT_STARTED,
    IN_PROGRESS,
    COMPLETED,
    SKIPPED,
}

data class TourProgress(
    val section: TourSection,
    val status: TourStatus = TourStatus.NOT_STARTED,
    val lastStepId: String? = null,
    val version: Int = 1,
    val updatedAtMs: Long = 0L,
)

data class TourStepDef(
    val id: String,
    val titleFa: String,
    val bodyFa: String,
    val optional: Boolean = false,
    val isEmptyAlternative: Boolean = false,
)

object SectionTourSteps {

    val allSections: List<TourSection> = TourSection.entries

    fun stepsFor(
        section: TourSection,
        isEmptyState: Boolean = false,
        availableTargets: Set<String>? = null,
    ): List<TourStepDef> {
        val raw = when (section) {
            TourSection.TODAY -> listOf(
                TourStepDef(
                    id = "add",
                    titleFa = "از یه وظیفه شروع کن",
                    bodyFa = "روی + بزن و چیزی رو که می‌خوای انجام بدی بنویس. تاریخش همون روزیه که انتخاب کردی.",
                ),
                TourStepDef(
                    id = "week",
                    titleFa = "روزت رو عوض کن",
                    bodyFa = "یه روز رو انتخاب کن. برای برگشتن به امروز، بالای صفحه روی «امروز» بزن.",
                ),
                if (isEmptyState) {
                    TourStepDef(
                        id = "empty",
                        titleFa = "این روز هنوز خالیه",
                        bodyFa = "برای همین روز یه وظیفه اضافه کن یا از ردیف بالا روز دیگه‌ای رو ببین.",
                        isEmptyAlternative = true,
                    )
                } else {
                    TourStepDef(
                        id = "summary",
                        titleFa = "امروز چقدر وقت می‌خوای؟",
                        bodyFa = "اینجا می‌بینی چقدر از برنامه‌ت انجام شده. جزئیات روز سهم هر گروه رو نشون می‌ده.",
                    )
                },
                TourStepDef(
                    id = "task",
                    titleFa = "با یه حرکت",
                    bodyFa = "وظیفه رو به راست بکش تا انجام بشه، یا به چپ بکش تا جزئیاتش رو ببینی. با لمس عنوان هم جزئیات باز می‌شه.",
                    optional = true,
                ),
                TourStepDef(
                    id = "play",
                    titleFa = "همین حالا شروع کن",
                    bodyFa = "مثلث کنار وظیفه، تمرکز رو به اندازهٔ زمانی که براش گذاشتی شروع می‌کنه.",
                    optional = true,
                ),
                TourStepDef(
                    id = "today-ai",
                    titleFa = "برای برنامه‌ریزی کمک بگیر",
                    bodyFa = "از اینجا دستیار رو باز کن. قبل از هر تغییری خودت پیشنهادها رو بررسی می‌کنی.",
                ),
                TourStepDef(
                    id = "gear",
                    titleFa = "بجنب رو به سلیقهٔ خودت بچین",
                    bodyFa = "گروه‌ها، هدف‌ها و تنظیمات تقویم اینجان. راهنمای هر بخش رو هم می‌تونی دوباره ببینی.",
                ),
            )

            TourSection.EDITOR -> listOf(
                TourStepDef(
                    id = "title",
                    titleFa = "مثل حرف زدن بنویس",
                    bodyFa = "مثلاً بنویس «خرید فردا ساعت ۶ عصر». تاریخ و ساعت پیشنهادی رو قبل از ذخیره ببین.",
                ),
                TourStepDef(
                    id = "when",
                    titleFa = "کی و چقدر؟",
                    bodyFa = "تاریخ، ساعت یا مدت رو لمس کن تا عوضش کنی. اگه روزش معلوم نیست، تاریخ رو بردار.",
                ),
                TourStepDef(
                    id = "subject",
                    titleFa = "کارهای مرتبط رو کنار هم بذار",
                    bodyFa = "یه گروه انتخاب کن یا همین‌جا گروه تازه بساز. بدون گروه هم می‌تونی ذخیره کنی.",
                ),
                TourStepDef(
                    id = "details",
                    titleFa = "ضروریه یا تکرار می‌شه؟",
                    bodyFa = "از جزئیات، اولویت و تکرار رو انتخاب کن. اولویت ۱ برای وظایف ضروریه.",
                ),
                TourStepDef(
                    id = "save",
                    titleFa = "یه بار نگاه کن و ذخیره کن",
                    bodyFa = "وقتی آماده‌ای، ذخیره رو بزن. اگه نظرت عوض شد، از پیام پایین صفحه بازگردانی رو انتخاب کن.",
                ),
            )

            TourSection.CALENDAR -> listOf(
                TourStepDef(
                    id = "anchor",
                    titleFa = "امروز چه روزیه؟",
                    bodyFa = "تاریخ امروز همیشه این بالا می‌مونه، حتی وقتی ماه دیگه‌ای رو می‌بینی.",
                ),
                TourStepDef(
                    id = "month-nav",
                    titleFa = "ماه رو ورق بزن",
                    bodyFa = "با فلش‌ها ماه رو عوض کن. با دکمهٔ امروز برگرد به همین روز.",
                ),
                TourStepDef(
                    id = "day",
                    titleFa = "برای یه روز برنامه بچین",
                    bodyFa = "روی روز بزن تا مناسبت‌ها و وظایفش رو ببینی یا برای همون روز وظیفه بسازی.",
                ),
                TourStepDef(
                    id = "calendar-title",
                    titleFa = "تقویم دلخواهت رو انتخاب کن",
                    bodyFa = "از تنظیماتِ صفحهٔ امروز، تقویم و مناسبت‌ها رو باز کن. اونجا می‌تونی تقویم اصلی رو عوض کنی یا فایل یک روز رو بگیری.",
                ),
            )

            TourSection.PLAN -> listOf(
                TourStepDef(
                    id = "inbox",
                    titleFa = "هنوز روزش معلوم نیست؟",
                    bodyFa = "وظایف بدون تاریخ توی صندوق می‌مونن. هر وقت آماده بودی براشون روز انتخاب کن.",
                ),
                TourStepDef(
                    id = "upcoming",
                    titleFa = "چند روز بعد رو ببین",
                    bodyFa = "روزهای بعد رو باز کن تا ببینی کجا وقت خالی داری.",
                ),
                TourStepDef(
                    id = "capacity",
                    titleFa = "برای روزت جا بذار",
                    bodyFa = "زمان برنامه رو با ظرفیت کل روز مقایسه کن. با لمس این ردیف ظرفیت رو عوض کن.",
                    optional = true,
                ),
                TourStepDef(
                    id = "triage",
                    titleFa = "از قبل چیزی مونده؟",
                    bodyFa = "روزهای پیشنهادی رو ببین. فقط وظایفی جابه‌جا می‌شن که انتخاب و تأیید کنی.",
                    optional = true,
                ),
                TourStepDef(
                    id = "views",
                    titleFa = "یه جور دیگه نگاه کن",
                    bodyFa = "از اینجا گروه رو عوض کن، ماه یا برد رو ببین یا سراغ انجام‌شده‌ها برو.",
                ),
            )

            TourSection.REVIEW -> listOf(
                TourStepDef(
                    id = "review-add",
                    titleFa = "یه کارت بساز",
                    bodyFa = "سؤال رو روی کارت و جواب رو پشتش بنویس. اگه لازم داری عکس هم بذار.",
                ),
                TourStepDef(
                    id = "review-due",
                    titleFa = "وقت مرور که رسید",
                    bodyFa = "اینجا تعداد کارت‌های آماده رو می‌بینی. اول خودت جواب رو حدس بزن، بعد پاسخ رو ببین.",
                ),
                TourStepDef(
                    id = "review-start",
                    titleFa = "چقدر یادت بود؟",
                    bodyFa = "بعد از دیدن جواب، بگو چقدر آسون بود تا زمان مرور بعدی مشخص بشه.",
                    optional = true,
                ),
            )

            TourSection.FOCUS -> listOf(
                TourStepDef(
                    id = "timer-mode",
                    titleFa = "چطور تمرکز می‌کنی؟",
                    bodyFa = "برای یه بازهٔ پیوسته، تمرکز تکی رو بزن. برای چند دور با استراحت، پومودورو رو انتخاب کن.",
                ),
                TourStepDef(
                    id = "timer-length",
                    titleFa = "زمانت رو تنظیم کن",
                    bodyFa = "مدت تمرکز رو بررسی کن. توی پومودورو می‌تونی تعداد دورها و زمان استراحت رو هم عوض کنی.",
                ),
                TourStepDef(
                    id = "sound",
                    titleFa = "صدا یا سکوت؟",
                    bodyFa = "یه صدای پس‌زمینه انتخاب کن یا روی خاموش بذار. وسط تمرکز هم می‌تونی عوضش کنی.",
                ),
                TourStepDef(
                    id = "start",
                    titleFa = "وقتی آماده‌ای شروع کن",
                    bodyFa = "بعد از شروع می‌تونی تایمر رو کوچک کنی. برای برگشتن، نوار بالای دکمه‌های پایین رو بزن.",
                ),
            )

            TourSection.ANALYTICS -> listOf(
                TourStepDef(
                    id = "stats-total",
                    titleFa = "چقدر پیش رفتی؟",
                    bodyFa = if (isEmptyState) {
                        "برای دیدن آمار، اولین تمرکزت رو از صفحهٔ امروز شروع کن."
                    } else {
                        "این عدد از وظایف انجام‌شدهٔ همهٔ گروه‌ها میاد. زمان تمرکزت جدا حساب می‌شه."
                    },
                ),
                TourStepDef(
                    id = "stats-week",
                    titleFa = "هفته‌ها رو مقایسه کن",
                    bodyFa = "با فلش‌ها به هفته‌های دیگه سر بزن و زمان تمرکز ثبت‌شده رو مقایسه کن.",
                    optional = true,
                ),
                TourStepDef(
                    id = "stats-days",
                    titleFa = "ریز هر روز رو ببین",
                    bodyFa = "جزئیات روزها رو باز کن تا تعداد وظایف انجام‌شده و زمان تمرکز هر روز رو ببینی.",
                    optional = true,
                ),
                TourStepDef(
                    id = "stats-card",
                    titleFa = "یه یادگاری از روزت",
                    bodyFa = "کارت امروز رو باز کن، روزش رو انتخاب کن و قبل از فرستادن نتیجه رو ببین.",
                ),
            )

            TourSection.STORY -> listOf(
                TourStepDef(
                    id = "card-preview",
                    titleFa = "کارتت رو ببین",
                    bodyFa = "تاریخ و عددهای روی کارت رو بررسی کن. برای دیدن نوشته‌ها پیش‌نمایش رو بزرگ کن.",
                ),
                TourStepDef(
                    id = "card-style",
                    titleFa = "یه رنگ‌بندی انتخاب کن",
                    bodyFa = "هر سه حالت رو امتحان کن. فقط ظاهر کارت عوض می‌شه.",
                ),
                TourStepDef(
                    id = "card-actions",
                    titleFa = "ذخیره کن یا بفرست",
                    bodyFa = "ذخیره، عکس رو روی دستگاهت نگه می‌داره. برای فرستادن همین تصویر، اشتراک‌گذاری رو بزن.",
                ),
            )

            TourSection.AI -> listOf(
                TourStepDef(
                    id = "ai-mode",
                    titleFa = "بدون کلید هم می‌شه",
                    bodyFa = "در حالت بدون کلید، خودت درخواست رو کپی می‌کنی و برای دستیار دلخواهت می‌فرستی.",
                ),
                TourStepDef(
                    id = "ai-request",
                    titleFa = "بگو چه کمکی می‌خوای",
                    bodyFa = "مثلاً بنویس «برای فردا یه برنامهٔ سبک بچین». قبل از فرستادن، متن رو بخون.",
                ),
                TourStepDef(
                    id = "ai-paste",
                    titleFa = "جواب رو اینجا بذار",
                    bodyFa = "پاسخ رو بچسبون تا پیشنهادها رو ببینی. هنوز چیزی توی برنامه‌ت عوض نمی‌شه.",
                    optional = true,
                ),
                TourStepDef(
                    id = "ai-review",
                    titleFa = "انتخاب آخر با توئه",
                    bodyFa = "هر پیشنهاد رو جدا بررسی کن. فقط تغییرهایی رو که می‌خوای انتخاب و تأیید کن.",
                ),
            )

            TourSection.SETTINGS -> listOf(
                TourStepDef(
                    id = "set-today",
                    titleFa = "صفحهٔ امروز رو بچین",
                    bodyFa = "جای دکمهٔ افزودن رو عوض کن، گروه و هدف بساز یا جعبهٔ مرور رو روشن کن.",
                ),
                TourStepDef(
                    id = "set-focus",
                    titleFa = "برای تمرکز هدف بذار",
                    bodyFa = "بگو روزی چند دقیقه می‌خوای تمرکز کنی. صدای پس‌زمینه و زنگ پایان هم اینجان.",
                ),
                TourStepDef(
                    id = "set-reminders",
                    titleFa = "یادآور می‌خوای؟",
                    bodyFa = "اگه روشنش کنی، وقتی بجنب بازه وظایف باقی‌مونده رو یادت می‌اندازه.",
                ),
                TourStepDef(
                    id = "set-calendar",
                    titleFa = "تقویم رو تنظیم کن",
                    bodyFa = "تقویم اصلی و مناسبت‌ها رو انتخاب کن یا از وظایف یک روز فایل بگیر.",
                ),
                TourStepDef(
                    id = "set-look",
                    titleFa = "ظاهر دلخواهت",
                    bodyFa = "رنگ‌ها و روشنی صفحه رو عوض کن. اگه دوست داری حرکت‌ها رو هم کمتر کن.",
                ),
                TourStepDef(
                    id = "set-data",
                    titleFa = "یه نسخه برای خودت نگه دار",
                    bodyFa = "قبل از عوض کردن دستگاه، نسخهٔ پشتیبان بگیر. برای برگردوندنش هم به همین بخش بیا.",
                ),
                TourStepDef(
                    id = "set-help",
                    titleFa = "هر وقت خواستی برگرد",
                    bodyFa = "راهنمای بخش‌ها، راه‌اندازی و روش نصب بجنب رو دوباره از اینجا ببین.",
                ),
            )
        }
        return if (availableTargets == null) {
            raw
        } else {
            raw.filter { !it.optional || it.id in availableTargets }
        }
    }

    fun resumeIndexFor(steps: List<TourStepDef>, savedStepId: String?): Int {
        if (steps.isEmpty() || savedStepId.isNullOrBlank()) return 0
        val idx = steps.indexOfFirst { it.id == savedStepId }
        return if (idx >= 0) idx else 0
    }
}
