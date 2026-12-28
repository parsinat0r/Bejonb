package com.bejonb.domain.date

import com.bejonb.domain.text.toPersianDigits
import java.time.LocalDate
import java.time.YearMonth

enum class PrimaryCalendarSystem(val key: String) {
    JALALI("jalali"),
    GREGORIAN("gregorian"),
    HIJRI("hijri"),
    ;

    companion object {
        fun fromKey(key: String?): PrimaryCalendarSystem =
            entries.firstOrNull { it.key == key } ?: JALALI
    }
}

data class CalendarMonthKey(
    val system: PrimaryCalendarSystem,
    val year: Int,
    val month: Int,
) {
    fun step(delta: Int): CalendarMonthKey {
        var m = month + delta
        var y = year
        while (m > 12) {
            m -= 12
            y += 1
        }
        while (m < 1) {
            m += 12
            y -= 1
        }
        return copy(year = y, month = m)
    }

    val sortableIndex: Int get() = year * 12 + month
}

data class CalendarMonthGrid(
    val key: CalendarMonthKey,
    val title: String,
    val isLatinTitle: Boolean,
    val startLocalDate: LocalDate,
    val daysInMonth: Int,
    val startOffsetSaturdayFirst: Int,
)

object CalendarMonthEngine {
    fun monthKeyFor(date: LocalDate, system: PrimaryCalendarSystem): CalendarMonthKey = when (system) {
        PrimaryCalendarSystem.JALALI -> {
            val j = JalaliCalendar.fromLocalDate(date)
            CalendarMonthKey(system, j.year, j.month)
        }
        PrimaryCalendarSystem.GREGORIAN -> CalendarMonthKey(system, date.year, date.monthValue)
        PrimaryCalendarSystem.HIJRI -> {
            val h = HijriCalendar.fromLocalDate(date)
            CalendarMonthKey(system, h.year, h.month)
        }
    }

    fun buildMonth(key: CalendarMonthKey): CalendarMonthGrid {
        val (title, isLatin, startLocal, days) = when (key.system) {
            PrimaryCalendarSystem.JALALI -> Quad(
                "${JalaliDate.monthName(key.month)} ${key.year.toPersianDigits()}",
                false,
                JalaliCalendar.toLocalDate(key.year, key.month, 1),
                JalaliCalendar.monthLength(key.year, key.month),
            )
            PrimaryCalendarSystem.GREGORIAN -> Quad(
                "${GregorianPersianFormatter.monthNameEn(key.month)} ${key.year}",
                true,
                LocalDate.of(key.year, key.month, 1),
                YearMonth.of(key.year, key.month).lengthOfMonth(),
            )
            PrimaryCalendarSystem.HIJRI -> Quad(
                "${HijriDate.monthName(key.month)} ${key.year.toPersianDigits()}",
                false,
                HijriCalendar.toLocalDate(key.year, key.month, 1),
                HijriCalendar.monthLength(key.year, key.month),
            )
        }
        val offset = (startLocal.dayOfWeek.value + 1) % 7 // Saturday = 0 .. Friday = 6
        return CalendarMonthGrid(
            key = key,
            title = title,
            isLatinTitle = isLatin,
            startLocalDate = startLocal,
            daysInMonth = days,
            startOffsetSaturdayFirst = offset,
        )
    }

    private data class Quad(
        val title: String,
        val isLatin: Boolean,
        val start: LocalDate,
        val days: Int,
    )
}
