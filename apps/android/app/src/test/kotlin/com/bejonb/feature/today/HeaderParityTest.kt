package com.bejonb.feature.today

import org.junit.Assert.assertEquals
import org.junit.Test

/**
 * Table tests for A02 day-line summary copy and greeting clock boundaries.
 */
class HeaderParityTest {

    @Test
    fun `greeting boundaries match Iranian local clock`() {
        assertEquals("شب بخیر", TodayDayLine.greetingForHour(4))
        assertEquals("صبح بخیر", TodayDayLine.greetingForHour(5))
        assertEquals("صبح بخیر", TodayDayLine.greetingForHour(11))
        assertEquals("ظهر بخیر", TodayDayLine.greetingForHour(12))
        assertEquals("ظهر بخیر", TodayDayLine.greetingForHour(16))
        assertEquals("عصر بخیر", TodayDayLine.greetingForHour(17))
        assertEquals("عصر بخیر", TodayDayLine.greetingForHour(19))
        assertEquals("شب بخیر", TodayDayLine.greetingForHour(20))
    }

    @Test
    fun `today empty all-done light normal over-cap and overdue`() {
        assertEquals(
            "صبح بخیر، امروز هنوز چیزی توی برنامه‌ت نیست.",
            TodayDayLine.format(
                hour = 9,
                isToday = true,
                hasAnyTasksForDay = false,
                essentialPending = 0,
                otherPending = 0,
                pendingEstimatedMinutes = 0,
                dailyCapMinutes = 240,
                overdueCount = 0,
            ),
        )
        assertEquals(
            "عصر بخیر، همهٔ وظایف امروز رو انجام دادی. خسته نباشی!",
            TodayDayLine.format(
                hour = 18,
                isToday = true,
                hasAnyTasksForDay = true,
                essentialPending = 0,
                otherPending = 0,
                pendingEstimatedMinutes = 0,
                dailyCapMinutes = 240,
                overdueCount = 0,
            ),
        )
        assertEquals(
            "صبح بخیر، امروز سبکه. فقط ۱ وظیفهٔ ضروری و ۱ وظیفهٔ دیگه مونده.",
            TodayDayLine.format(
                hour = 9,
                isToday = true,
                hasAnyTasksForDay = true,
                essentialPending = 1,
                otherPending = 1,
                pendingEstimatedMinutes = 50,
                dailyCapMinutes = 240,
                overdueCount = 0,
            ),
        )
        assertEquals(
            "ظهر بخیر، امروز ۳ وظیفه داری. ۲۰ دقیقه بیشتر از وقتی که کنار گذاشتی.",
            TodayDayLine.format(
                hour = 13,
                isToday = true,
                hasAnyTasksForDay = true,
                essentialPending = 0,
                otherPending = 3,
                pendingEstimatedMinutes = 260,
                dailyCapMinutes = 240,
                overdueCount = 0,
            ),
        )
        assertEquals(
            "شب بخیر، امروز ۱ وظیفهٔ ضروری داری. ۲ وظیفه هم از قبل مونده.",
            TodayDayLine.format(
                hour = 21,
                isToday = true,
                hasAnyTasksForDay = true,
                essentialPending = 1,
                otherPending = 0,
                pendingEstimatedMinutes = 90,
                dailyCapMinutes = 240,
                overdueCount = 2,
            ),
        )
    }

    @Test
    fun `other date omits greeting and backlog`() {
        assertEquals(
            "برای این روز چیزی نچیدی.",
            TodayDayLine.format(
                hour = 9,
                isToday = false,
                hasAnyTasksForDay = false,
                essentialPending = 0,
                otherPending = 0,
                pendingEstimatedMinutes = 0,
                dailyCapMinutes = 240,
                overdueCount = 3,
            ),
        )
        assertEquals(
            "همهٔ وظایف این روز رو انجام دادی.",
            TodayDayLine.format(
                hour = 9,
                isToday = false,
                hasAnyTasksForDay = true,
                essentialPending = 0,
                otherPending = 0,
                pendingEstimatedMinutes = 0,
                dailyCapMinutes = 240,
                overdueCount = 3,
            ),
        )
        assertEquals(
            "برای این روز ۲ وظیفه مونده.",
            TodayDayLine.format(
                hour = 9,
                isToday = false,
                hasAnyTasksForDay = true,
                essentialPending = 0,
                otherPending = 2,
                pendingEstimatedMinutes = 60,
                dailyCapMinutes = 240,
                overdueCount = 3,
            ),
        )
    }

    @Test
    fun `filtered day suppresses backlog and never celebrates whole day`() {
        assertEquals(
            "با این فیلتر وظیفه‌ای نمی‌بینی.",
            TodayDayLine.format(
                hour = 10,
                isToday = true,
                hasAnyTasksForDay = true,
                essentialPending = 0,
                otherPending = 0,
                pendingEstimatedMinutes = 0,
                dailyCapMinutes = 240,
                overdueCount = 2,
                filterSubjectName = "ریاضی",
                visibleTaskCount = 0,
                hasHiddenPending = true,
            ),
        )
        assertEquals(
            "در ریاضی، ۲ وظیفهٔ ضروری مونده.",
            TodayDayLine.format(
                hour = 10,
                isToday = true,
                hasAnyTasksForDay = true,
                essentialPending = 2,
                otherPending = 0,
                pendingEstimatedMinutes = 60,
                dailyCapMinutes = 240,
                overdueCount = 4,
                filterSubjectName = "ریاضی",
                essentialsOnlyFilter = true,
                visibleTaskCount = 2,
            ),
        )
    }
}
