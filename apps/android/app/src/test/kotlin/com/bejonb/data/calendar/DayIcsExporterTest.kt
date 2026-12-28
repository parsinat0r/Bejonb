package com.bejonb.data.calendar

import com.bejonb.domain.engine.ResolvedStudyOccurrence
import com.bejonb.domain.model.ItemCompletion
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.Subject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

class DayIcsExporterTest {

    @Test
    fun `fileNameFor uses ISO local date`() {
        assertEquals("bejonb-2026-12-28.ics", DayIcsExporter.fileNameFor(LocalDate.of(2026, 12, 28)))
    }

    @Test
    fun `buildIcs exports timed and all-day events with escaping and UTC stamp`() {
        val date = LocalDate.of(2026, 12, 28)
        val zone = ZoneId.of("Asia/Tehran")
        val now = Instant.parse("2026-12-27T10:00:00Z")
        val subject = Subject(id = "sub-1", name = "ریاضی", colorTokenIndex = 0)
        val timed = ResolvedStudyOccurrence(
            item = StudyItem(
                id = "t1",
                title = "مرور، فصل اول; مهم",
                subjectId = "sub-1",
                scheduledDate = date.toString(),
                scheduledTime = "09:30",
                estimatedMinutes = 45,
                notes = "خط اول\nخط دوم",
            ),
            subject = subject,
            occurrenceDate = date.toString(),
            occurrenceKey = ItemCompletion.ONCE,
            done = false,
            actualMinutes = 0,
        )
        val allDay = ResolvedStudyOccurrence(
            item = StudyItem(
                id = "t2",
                title = "جمع‌بندی",
                subjectId = null,
                scheduledDate = date.toString(),
                scheduledTime = null,
                estimatedMinutes = 30,
            ),
            subject = null,
            occurrenceDate = date.toString(),
            occurrenceKey = ItemCompletion.ONCE,
            done = true,
            actualMinutes = 30,
        )

        val ics = DayIcsExporter.buildIcs(date, listOf(timed, allDay), zoneId = zone, nowInstant = now)

        assertTrue(ics.contains("BEGIN:VCALENDAR\r\n"))
        assertTrue(ics.contains("DTSTAMP:20261227T100000Z\r\n"))
        assertTrue(ics.contains("DTSTART;TZID=Asia/Tehran:20261228T093000\r\n"))
        assertTrue(ics.contains("DTEND;TZID=Asia/Tehran:20261228T101500\r\n"))
        assertTrue(ics.contains("SUMMARY:مرور، فصل اول\\; مهم\r\n"))
        assertEquals("a\\, b\\; c\\nd", DayIcsExporter.escapeText("a, b; c\nd"))
        assertTrue(ics.contains("DTSTART;VALUE=DATE:20261228\r\n"))
        assertTrue(ics.contains("DTEND;VALUE=DATE:20261229\r\n"))
        assertTrue(ics.contains("STATUS:COMPLETED\r\n"))
        assertTrue(ics.contains("END:VCALENDAR\r\n"))
    }
}
