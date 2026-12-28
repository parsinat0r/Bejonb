package com.bejonb.data.calendar

import com.bejonb.domain.engine.ResolvedStudyOccurrence
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter

/**
 * Pure RFC-5545 single-day `.ics` exporter for Bejonb tasks.
 * Exports only the supplied day's effective occurrences — no calendar permissions required.
 */
object DayIcsExporter {

    private val UTC_STAMP_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'")
        .withZone(ZoneOffset.UTC)
    private val DATE_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd")
    private val LOCAL_DATE_TIME_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss")

    fun fileNameFor(date: LocalDate): String = "bejonb-$date.ics"

    fun buildIcs(
        date: LocalDate,
        occurrences: List<ResolvedStudyOccurrence>,
        zoneId: ZoneId = ZoneId.systemDefault(),
        nowInstant: Instant = Instant.now(),
    ): String {
        val dtStamp = UTC_STAMP_FORMAT.format(nowInstant)
        val lines = mutableListOf(
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//Bejonb//DailyPlanner//FA",
            "CALSCALE:GREGORIAN",
            "METHOD:PUBLISH",
        )

        occurrences.forEach { occ ->
            val item = occ.item
            val uid = escapeText("${item.id}-${occ.occurrenceKey}-$date@bejonb.app")
            val summary = escapeText(item.title)
            val description = buildString {
                occ.subject?.name?.takeIf { it.isNotBlank() }?.let { append("گروه: $it") }
                if (item.notes.isNotBlank()) {
                    if (isNotEmpty()) append("\n")
                    append(item.notes.trim())
                }
            }
            lines += "BEGIN:VEVENT"
            lines += "UID:$uid"
            lines += "DTSTAMP:$dtStamp"

            val parsedTime = item.scheduledTime?.let { parseLocalTime(it) }
            if (parsedTime != null) {
                val startLocal = date.atTime(parsedTime)
                val durationMinutes = item.estimatedMinutes.coerceAtLeast(1)
                val endLocal = startLocal.plusMinutes(durationMinutes.toLong())
                val tz = zoneId.id
                lines += "DTSTART;TZID=$tz:${startLocal.format(LOCAL_DATE_TIME_FORMAT)}"
                lines += "DTEND;TZID=$tz:${endLocal.format(LOCAL_DATE_TIME_FORMAT)}"
            } else {
                lines += "DTSTART;VALUE=DATE:${date.format(DATE_FORMAT)}"
                lines += "DTEND;VALUE=DATE:${date.plusDays(1).format(DATE_FORMAT)}"
            }

            lines += "SUMMARY:$summary"
            if (description.isNotBlank()) {
                lines += "DESCRIPTION:${escapeText(description)}"
            }
            if (occ.done) {
                lines += "STATUS:COMPLETED"
            }
            lines += "END:VEVENT"
        }

        lines += "END:VCALENDAR"
        return lines.joinToString("\r\n") { foldLine(it) } + "\r\n"
    }

    private fun parseLocalTime(raw: String): LocalTime? {
        val parts = raw.trim().split(":")
        if (parts.size < 2) return null
        val h = parts[0].toIntOrNull() ?: return null
        val m = parts[1].toIntOrNull() ?: return null
        if (h !in 0..23 || m !in 0..59) return null
        return LocalTime.of(h, m)
    }

    internal fun escapeText(raw: String): String = raw
        .replace("\\", "\\\\")
        .replace("\r\n", "\n")
        .replace("\r", "\n")
        .replace("\n", "\\n")
        .replace(";", "\\;")
        .replace(",", "\\,")

    internal fun foldLine(line: String): String {
        val bytes = line.toByteArray(Charsets.UTF_8)
        if (bytes.size <= 75) return line
        val out = StringBuilder()
        var currentLineBytes = 0
        var i = 0
        while (i < line.length) {
            val cp = line.codePointAt(i)
            val charStr = String(Character.toChars(cp))
            val charBytes = charStr.toByteArray(Charsets.UTF_8).size
            val limit = if (out.isEmpty() || !out.contains("\r\n")) 75 else 74
            if (currentLineBytes + charBytes > limit) {
                out.append("\r\n ")
                currentLineBytes = 0
            }
            out.append(charStr)
            currentLineBytes += charBytes
            i += Character.charCount(cp)
        }
        return out.toString()
    }
}
