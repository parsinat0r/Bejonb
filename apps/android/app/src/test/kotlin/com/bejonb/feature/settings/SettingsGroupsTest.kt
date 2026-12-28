package com.bejonb.feature.settings

import org.junit.Assert.assertEquals
import org.junit.Test

class SettingsGroupsTest {

    @Test
    fun `canonical seven settings groups match UX clarity plan order and titles`() {
        val titles = SettingsGroupId.entries.map { it.titleFa }
        assertEquals(
            listOf(
                "امروز و برنامه‌ریزی",
                "تمرکز و صدا",
                "یادآوری و اعلان‌ها",
                "تقویم و مناسبت‌ها",
                "ظاهر و حرکت",
                "داده‌ها و حریم خصوصی",
                "راهنما و دربارهٔ بجنب",
            ),
            titles,
        )
    }

    @Test
    fun `toggleSettingsGroup switches active group and collapses when clicked again`() {
        assertEquals(SettingsGroupId.CALENDAR, toggleSettingsGroup(SettingsGroupId.TODAY, SettingsGroupId.CALENDAR))
        assertEquals(null, toggleSettingsGroup(SettingsGroupId.CALENDAR, SettingsGroupId.CALENDAR))
        assertEquals(SettingsGroupId.LOOK, toggleSettingsGroup(null, SettingsGroupId.LOOK))
    }
}
