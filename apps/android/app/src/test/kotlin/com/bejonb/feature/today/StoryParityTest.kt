package com.bejonb.feature.today

import com.bejonb.domain.engine.StudyStoryEngine
import com.bejonb.domain.engine.StudyStoryMeasure
import com.bejonb.domain.model.ItemCompletion
import com.bejonb.domain.model.RecurrenceRule
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.StudySession
import com.bejonb.domain.model.Subject
import com.bejonb.domain.model.TaskPriority
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.time.ZoneId

class StoryParityTest {
    private val date = LocalDate.of(2026, 12, 27)
    private val zone = ZoneId.of("Asia/Tehran")

    private fun item(
        id: String,
        minutes: Int = 20,
        subjectId: String? = null,
        priority: TaskPriority = TaskPriority.P4,
        dateIso: String = date.toString(),
        recurrence: RecurrenceRule? = null,
    ) = StudyItem(
        id = id,
        title = id,
        estimatedMinutes = minutes,
        priority = priority,
        subjectId = subjectId,
        scheduledDate = dateIso,
        recurrence = recurrence,
    )

    private fun session(id: String, localDate: LocalDate = date, minutes: Int = 45) = StudySession(
        id = id,
        taskId = null,
        subject = "ریاضی",
        localDate = localDate.toString(),
        durationMinutes = minutes,
        startedAt = localDate.atStartOfDay(zone).toInstant().toEpochMilli(),
        endedAt = localDate.atStartOfDay(zone).toInstant().toEpochMilli() + minutes * 60_000L,
        updatedAt = 0L,
    )

    @Test
    fun `focus duration wins when larger than completed estimates`() {
        val data = StudyStoryEngine.build(
            date = date,
            items = listOf(item("math", minutes = 20)),
            completions = mapOf(
                ("math" to ItemCompletion.ONCE) to ItemCompletion(
                    itemId = "math",
                    occurrenceDate = ItemCompletion.ONCE,
                    done = true,
                    completedAt = date.atStartOfDay(zone).toInstant().toEpochMilli(),
                ),
            ),
            sessions = listOf(session("s1", minutes = 45)),
            subjects = emptyList(),
            zoneId = zone,
        )
        assertEquals(20, data.completedMinutes)
        assertEquals(45, data.focusMinutesToday)
        assertEquals(45, data.displayedStudyMinutes)
        assertEquals(StudyStoryMeasure.FOCUS_LOGGED, data.measure)
        assertEquals("تمرکز ثبت‌شده", data.measureLabelFa)
        assertEquals(100, data.dayProgressPercent)
        assertEquals(1, data.activeDaysCount)
    }

    @Test
    fun `zero plan keeps neutral track even with logged focus`() {
        val data = StudyStoryEngine.build(
            date = date,
            items = emptyList(),
            completions = emptyMap(),
            sessions = listOf(session("s1", minutes = 45)),
            subjects = emptyList(),
            zoneId = zone,
        )
        assertEquals(0, data.plannedMinutes)
        assertEquals(45, data.displayedStudyMinutes)
        assertEquals(0f, data.dayFraction, 0.0001f)
        assertNull(data.dayProgressPercent)
        assertNull(data.overallProgressPercent)
        assertEquals("بدون برنامه", data.phaseTitle)
    }

    @Test
    fun `active days only count seven day window ending on card date`() {
        val sessions = (0..11).map { offset ->
            session("s$offset", localDate = date.minusDays(offset.toLong()), minutes = 10)
        }
        val data = StudyStoryEngine.build(
            date = date,
            items = emptyList(),
            completions = emptyMap(),
            sessions = sessions,
            subjects = emptyList(),
            zoneId = zone,
        )
        assertEquals(7, data.activeDaysCount)
        assertEquals(date.minusDays(6).toString(), data.activeDaysWindowStart)
        assertEquals(date.toString(), data.activeDaysWindowEnd)
    }

    @Test
    fun `once completion uses real completion date not occurrence sentinel`() {
        val completionDate = date.minusDays(1)
        val data = StudyStoryEngine.build(
            date = date,
            items = listOf(item("once", dateIso = date.minusDays(5).toString())),
            completions = mapOf(
                ("once" to ItemCompletion.ONCE) to ItemCompletion(
                    itemId = "once",
                    occurrenceDate = ItemCompletion.ONCE,
                    done = true,
                    completedAt = completionDate.atStartOfDay(zone).toInstant().toEpochMilli(),
                ),
            ),
            sessions = emptyList(),
            subjects = emptyList(),
            zoneId = zone,
        )
        assertEquals(1, data.activeDaysCount)
    }

    @Test
    fun `overall progress and top groups match done estimates across all active groups`() {
        val subjects = listOf(
            Subject(id = "s-math", name = "ریاضی"),
            Subject(id = "s-phys", name = "فیزیک"),
        )
        val items = listOf(
            item("a", minutes = 30, subjectId = "s-math"),
            item("b", minutes = 60, subjectId = "s-phys"),
            item("c", minutes = 15, subjectId = null),
            item("future", minutes = 30, subjectId = "s-math", dateIso = date.plusDays(2).toString()),
        )
        val completions = mapOf(
            ("a" to ItemCompletion.ONCE) to ItemCompletion("a", ItemCompletion.ONCE, done = true),
            ("b" to ItemCompletion.ONCE) to ItemCompletion("b", ItemCompletion.ONCE, done = true),
        )
        val data = StudyStoryEngine.build(
            date = date,
            items = items,
            completions = completions,
            sessions = emptyList(),
            subjects = subjects,
            zoneId = zone,
        )
        assertEquals(2, data.overallCompletedTasks)
        assertEquals(4, data.overallTotalTasks)
        assertEquals(50, data.overallProgressPercent)
        assertEquals(listOf("فیزیک" to 60, "ریاضی" to 30), data.topSubjects)
        assertEquals(2, data.completedTasks)
        assertEquals(3, data.totalTasks)
        assertEquals(0, data.focusMinutesToday)
        assertEquals(StudyStoryMeasure.TASK_TIME, data.measure)
    }

    @Test
    fun `floor badge requires at least one p1 and all done`() {
        val noP1 = StudyStoryEngine.build(
            date = date,
            items = listOf(item("x", priority = TaskPriority.P2)),
            completions = emptyMap(),
            sessions = emptyList(),
            subjects = emptyList(),
            zoneId = zone,
        )
        assertFalse(noP1.isFloorComplete)

        val p1Done = StudyStoryEngine.build(
            date = date,
            items = listOf(item("x", priority = TaskPriority.P1)),
            completions = mapOf(
                ("x" to ItemCompletion.ONCE) to ItemCompletion("x", ItemCompletion.ONCE, done = true),
            ),
            sessions = emptyList(),
            subjects = emptyList(),
            zoneId = zone,
        )
        assertTrue(p1Done.isFloorComplete)
    }

    @Test
    fun `accessible description names date measure counts window and groups`() {
        val data = StudyStoryEngine.build(
            date = date,
            items = listOf(item("math", minutes = 20, subjectId = "s-math")),
            completions = mapOf(
                ("math" to ItemCompletion.ONCE) to ItemCompletion("math", ItemCompletion.ONCE, done = true),
            ),
            sessions = listOf(session("s1", minutes = 45)),
            subjects = listOf(Subject(id = "s-math", name = "ریاضی")),
            zoneId = zone,
        )
        val text = data.accessibleDescription
        assertTrue(text.startsWith("کارت امروزِ بجنب برای"))
        assertTrue(text.contains("تمرکز ثبت‌شده"))
        assertTrue(text.contains("روزهای فعال"))
        assertTrue(text.contains("پیشرفت کل همهٔ گروه‌ها"))
        assertTrue(text.contains("ریاضی"))
        assertFalse(text.contains("کارت خلاصه"))
        assertFalse(text.contains("داستان"))
    }

    @Test
    fun `top groups are three by completed estimate with stable tie order`() {
        val subjects = listOf("الف", "ب", "ج", "د").mapIndexed { i, name ->
            Subject(id = "s$i", name = name, sortOrder = i)
        }
        val items = listOf(
            item("i1", minutes = 10, subjectId = "s0"),
            item("i2", minutes = 30, subjectId = "s1"),
            item("i3", minutes = 30, subjectId = "s2"),
            item("i4", minutes = 5, subjectId = "s3"),
        )
        val completions = items.associate { item ->
            (item.id to ItemCompletion.ONCE) to ItemCompletion(item.id, ItemCompletion.ONCE, done = true)
        }
        val data = StudyStoryEngine.build(
            date = date,
            items = items,
            completions = completions,
            sessions = emptyList(),
            subjects = subjects,
            zoneId = zone,
        )
        assertEquals(listOf("ب" to 30, "ج" to 30, "الف" to 10), data.topSubjects)
    }
}
