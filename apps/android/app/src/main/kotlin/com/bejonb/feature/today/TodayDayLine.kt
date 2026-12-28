package com.bejonb.feature.today

import com.bejonb.domain.text.toPersianDigits

/**
 * Pure Persian day-line summary matching the UX clarity plan ("A sentence people can trust").
 */
object TodayDayLine {

    fun greetingForHour(hour: Int): String = when (hour) {
        in 5..11 -> "صبح بخیر"
        in 12..16 -> "ظهر بخیر"
        in 17..19 -> "عصر بخیر"
        else -> "شب بخیر"
    }

    private fun formatTaskCount(essentialCount: Int, otherCount: Int): String {
        val parts = mutableListOf<String>()
        if (essentialCount > 0) {
            parts += "${essentialCount.toPersianDigits()} وظیفهٔ ضروری"
        }
        if (otherCount > 0) {
            parts += if (essentialCount > 0) {
                "${otherCount.toPersianDigits()} وظیفهٔ دیگه"
            } else {
                "${otherCount.toPersianDigits()} وظیفه"
            }
        }
        return parts.joinToString(" و ")
    }

    fun format(
        hour: Int,
        isToday: Boolean,
        hasAnyTasksForDay: Boolean,
        essentialPending: Int,
        otherPending: Int,
        pendingEstimatedMinutes: Int,
        dailyCapMinutes: Int?,
        overdueCount: Int,
        filterSubjectName: String? = null,
        essentialsOnlyFilter: Boolean = false,
        visibleTaskCount: Int = essentialPending + otherPending,
        hasHiddenPending: Boolean = false,
    ): String {
        val totalPending = essentialPending + otherPending
        val isFiltered = !filterSubjectName.isNullOrBlank() || essentialsOnlyFilter

        // Filtered states take precedence when the underlying day is non-empty
        if (isFiltered && hasAnyTasksForDay) {
            if (visibleTaskCount == 0 && totalPending == 0) {
                return "با این فیلتر وظیفه‌ای نمی‌بینی."
            }
            if (totalPending == 0 && hasHiddenPending) {
                return "وظایف این فهرست رو انجام دادی."
            }
            if (totalPending == 0) {
                return "وظایف این فهرست رو انجام دادی."
            }
            return when {
                !filterSubjectName.isNullOrBlank() && essentialsOnlyFilter ->
                    "در $filterSubjectName، ${totalPending.toPersianDigits()} وظیفهٔ ضروری مونده."
                !filterSubjectName.isNullOrBlank() ->
                    "در $filterSubjectName، ${totalPending.toPersianDigits()} وظیفه مونده."
                else ->
                    "${totalPending.toPersianDigits()} وظیفهٔ ضروری مونده."
            }
        }

        // Other (non-today) date: no greeting or overdue backlog
        if (!isToday) {
            return when {
                !hasAnyTasksForDay -> "برای این روز چیزی نچیدی."
                totalPending == 0 -> "همهٔ وظایف این روز رو انجام دادی."
                else -> "برای این روز ${formatTaskCount(essentialPending, otherPending)} مونده."
            }
        }

        val greeting = greetingForHour(hour)
        val base = when {
            !hasAnyTasksForDay -> "$greeting، امروز هنوز چیزی توی برنامه‌ت نیست."
            totalPending == 0 -> "$greeting، همهٔ وظایف امروز رو انجام دادی. خسته نباشی!"
            dailyCapMinutes != null && pendingEstimatedMinutes > dailyCapMinutes -> {
                val excess = pendingEstimatedMinutes - dailyCapMinutes
                "$greeting، امروز ${formatTaskCount(essentialPending, otherPending)} داری. ${excess.toPersianDigits()} دقیقه بیشتر از وقتی که کنار گذاشتی."
            }
            totalPending in 1..2 && pendingEstimatedMinutes <= 60 -> {
                "$greeting، امروز سبکه. فقط ${formatTaskCount(essentialPending, otherPending)} مونده."
            }
            else -> "$greeting، امروز ${formatTaskCount(essentialPending, otherPending)} داری."
        }

        return if (overdueCount > 0) {
            "$base ${overdueCount.toPersianDigits()} وظیفه هم از قبل مونده."
        } else {
            base
        }
    }
}
