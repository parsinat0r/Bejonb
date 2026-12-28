package com.bejonb.domain.date

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.DayOfWeek
import java.time.LocalDate

class CalendarMonthEngineTest {

    @Test
    fun `hijri toLocalDate round-trips fromLocalDate across 400 days`() {
        val start = LocalDate.of(2026, 1, 1)
        for (i in 0 until 400) {
            val d = start.plusDays(i.toLong())
            val h = HijriCalendar.fromLocalDate(d)
            val back = HijriCalendar.toLocalDate(h.year, h.month, h.day)
            assertEquals("Round-trip mismatch for $d -> $h", d, back)
        }
    }

    @Test
    fun `gregorian month uses actual length and bounds`() {
        val dec2026 = CalendarMonthEngine.monthKeyFor(LocalDate.of(2026, 12, 28), PrimaryCalendarSystem.GREGORIAN)
        val grid = CalendarMonthEngine.buildMonth(dec2026)
        assertEquals(LocalDate.of(2026, 12, 1), grid.startLocalDate)
        assertEquals(31, grid.daysInMonth)
        assertEquals("December 2026", grid.title)
        assertTrue(grid.isLatinTitle)
        assertEquals(DayOfWeek.TUESDAY, grid.startLocalDate.dayOfWeek)
        assertEquals(3, grid.startOffsetSaturdayFirst) // Sat=0 Sun=1 Mon=2 Tue=3
    }

    @Test
    fun `jalali and hijri month grids use their own actual start and length`() {
        val date = LocalDate.of(2026, 12, 28)
        val jGrid = CalendarMonthEngine.buildMonth(CalendarMonthEngine.monthKeyFor(date, PrimaryCalendarSystem.JALALI))
        val hGrid = CalendarMonthEngine.buildMonth(CalendarMonthEngine.monthKeyFor(date, PrimaryCalendarSystem.HIJRI))
        assertEquals(30, jGrid.daysInMonth) // Dey 1405
        assertEquals(1, JalaliCalendar.fromLocalDate(jGrid.startLocalDate).day)
        assertTrue(hGrid.daysInMonth in 29..30)
        assertEquals(1, HijriCalendar.fromLocalDate(hGrid.startLocalDate).day)
        assertTrue(jGrid.startLocalDate != hGrid.startLocalDate)
    }

    @Test
    fun `month key step wraps across year boundaries`() {
        val dec = CalendarMonthKey(PrimaryCalendarSystem.GREGORIAN, 2026, 12)
        assertEquals(CalendarMonthKey(PrimaryCalendarSystem.GREGORIAN, 2027, 1), dec.step(1))
        val jan = CalendarMonthKey(PrimaryCalendarSystem.GREGORIAN, 2026, 1)
        assertEquals(CalendarMonthKey(PrimaryCalendarSystem.GREGORIAN, 2025, 12), jan.step(-1))
    }
}
