package com.bejonb.feature.calendar

import androidx.lifecycle.viewModelScope
import com.bejonb.core.mvi.BaseViewModel
import com.bejonb.data.calendar.DeviceCalendarRepository
import com.bejonb.data.preferences.BejonbPreferences
import com.bejonb.data.preferences.BejonbSettings
import com.bejonb.data.sync.BejonbRepository
import com.bejonb.domain.date.CalendarOccasion
import com.bejonb.domain.date.CalendarOccasions
import com.bejonb.domain.date.GregorianPersianFormatter
import com.bejonb.domain.date.HijriCalendar
import com.bejonb.domain.date.JalaliCalendar
import com.bejonb.domain.date.OccasionCategory
import com.bejonb.domain.engine.ResolvedStudyOccurrence
import com.bejonb.domain.engine.UniversalPlanEngine
import com.bejonb.domain.model.ExternalCalendarEvent
import com.bejonb.domain.model.StudyItem
import com.bejonb.domain.model.Subject
import com.bejonb.ui.designsystem.CalendarDayUiMarker
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.flow.onStart
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

data class CalendarUiState(
    val selectedDate: LocalDate = LocalDate.now(),
    val today: LocalDate = LocalDate.now(),
    val jalaliLong: String = JalaliCalendar.fromLocalDate(LocalDate.now()).formatLongPersian(),
    val gregorianFa: String = GregorianPersianFormatter.formatPersian(LocalDate.now()),
    val gregorianEn: String = GregorianPersianFormatter.formatCompactEn(LocalDate.now()),
    val hijriLong: String = HijriCalendar.fromLocalDate(LocalDate.now()).formatLongPersian(),
    val primaryCalendarSystem: String = "jalali",
    val enabledCategories: Set<OccasionCategory> = OccasionCategory.entries.toSet(),
    val occasions: List<CalendarOccasion> = emptyList(),
    val dayTasks: List<ResolvedStudyOccurrence> = emptyList(),
    val externalEvents: List<ExternalCalendarEvent> = emptyList(),
    val markersByDate: Map<String, CalendarDayUiMarker> = emptyMap(),
    val eventDates: Set<String> = emptySet(),
    val subjects: List<Subject> = emptyList(),
)

sealed interface CalendarIntent {
    data class SelectDate(val date: LocalDate) : CalendarIntent
    data object JumpToToday : CalendarIntent
    data class ToggleCategory(val category: OccasionCategory) : CalendarIntent
    data class ToggleTaskDone(val itemId: String, val occurrenceKey: String, val done: Boolean) : CalendarIntent
    data class SaveTask(val item: StudyItem) : CalendarIntent
    data class SaveSubject(val subject: Subject) : CalendarIntent
}

sealed interface CalendarEffect

class CalendarViewModel(
    private val repository: BejonbRepository,
    private val prefs: BejonbPreferences,
    private val calendarRepository: DeviceCalendarRepository? = null,
) : BaseViewModel<CalendarUiState, CalendarIntent, CalendarEffect>(CalendarUiState()) {

    private val selectedDate = MutableStateFlow(LocalDate.now())

    init {
        val calChanges = calendarRepository?.observeCalendarChanges()?.onStart { emit(Unit) } ?: flowOf(Unit)
        combine(
            selectedDate,
            repository.subjects,
            repository.studyItems,
            repository.completionsMap,
            prefs.settings,
            calChanges,
        ) { arr ->
            val date = arr[0] as LocalDate
            @Suppress("UNCHECKED_CAST")
            val subjects = (arr[1] as List<com.bejonb.domain.model.Subject>).associateBy { it.id }
            @Suppress("UNCHECKED_CAST")
            val items = arr[2] as List<com.bejonb.domain.model.StudyItem>
            @Suppress("UNCHECKED_CAST")
            val completions = arr[3] as Map<Pair<String, String>, com.bejonb.domain.model.ItemCompletion>
            val settings = arr[4] as BejonbSettings

            val today = LocalDate.now()
            val enabledCats = settings.enabledOccasionCategories
                .mapNotNull { name -> runCatching { OccasionCategory.valueOf(name) }.getOrNull() }
                .toSet()

            val daySnap = UniversalPlanEngine.computeDaySnapshot(
                date = date,
                items = items,
                completions = completions,
                subjects = subjects,
            )

            val markers = (-35L..45L).associate { offset ->
                val d = date.plusDays(offset)
                val snap = UniversalPlanEngine.computeDaySnapshot(d, items, completions, subjects)
                val occs = CalendarOccasions.occasionsOn(d, enabledCats)
                d.toString() to CalendarDayUiMarker(
                    dateKey = d.toString(),
                    plannedMinutes = snap.plannedMinutes,
                    completedMinutes = snap.completedMinutes,
                    completedCount = snap.scheduledItems.count { it.done },
                    totalCount = snap.scheduledItems.size,
                    isExamDay = occs.any { it.isHoliday },
                )
            }

            val allEvents = if (calendarRepository != null && settings.calendarSyncEnabled && settings.selectedCalendarIds.isNotEmpty()) {
                calendarRepository.getEventsInRange(date.minusDays(35), date.plusDays(45), settings.selectedCalendarIds)
            } else {
                emptyList()
            }
            val zone = ZoneId.systemDefault()
            val selectedEvents = allEvents.filter { ev ->
                val s = Instant.ofEpochMilli(ev.startEpochMillis).atZone(zone).toLocalDate()
                val e = Instant.ofEpochMilli((ev.endEpochMillis - 1L).coerceAtLeast(ev.startEpochMillis)).atZone(zone).toLocalDate()
                !date.isBefore(s) && !date.isAfter(e)
            }
            val eventDates = allEvents.map { ev ->
                Instant.ofEpochMilli(ev.startEpochMillis).atZone(zone).toLocalDate().toString()
            }.toSet()

            CalendarUiState(
                selectedDate = date,
                today = today,
                jalaliLong = JalaliCalendar.fromLocalDate(date).formatLongPersian(),
                gregorianFa = GregorianPersianFormatter.formatPersian(date),
                gregorianEn = GregorianPersianFormatter.formatCompactEn(date),
                hijriLong = HijriCalendar.fromLocalDate(date).formatLongPersian(),
                primaryCalendarSystem = settings.primaryCalendarSystem,
                enabledCategories = enabledCats,
                occasions = CalendarOccasions.occasionsOn(date, enabledCats),
                dayTasks = daySnap.scheduledItems,
                externalEvents = selectedEvents,
                markersByDate = markers,
                eventDates = eventDates,
                subjects = subjects.values.filter { !it.isArchived },
            )
        }.onEach { updateState { it } }.launchIn(viewModelScope)
    }

    override fun onIntent(intent: CalendarIntent) {
        when (intent) {
            is CalendarIntent.SelectDate -> selectedDate.value = intent.date
            CalendarIntent.JumpToToday -> selectedDate.value = LocalDate.now()
            is CalendarIntent.ToggleCategory -> launchGuarded {
                val cur = prefs.settings.first().enabledOccasionCategories
                val key = intent.category.name
                val next = if (key in cur) cur - key else cur + key
                prefs.setEnabledOccasionCategories(next)
            }
            is CalendarIntent.ToggleTaskDone -> launchGuarded {
                repository.toggleItemCompletion(intent.itemId, intent.occurrenceKey, intent.done)
            }
            is CalendarIntent.SaveTask -> launchGuarded {
                repository.upsertStudyItem(intent.item)
            }
            is CalendarIntent.SaveSubject -> launchGuarded {
                repository.upsertSubject(intent.subject)
            }
        }
    }
}
