package com.bejonb.feature.analytics

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ExamScoreValidatorTest {

    @Test
    fun `accepts Persian Arabic and ASCII scores in 0 to 100`() {
        val r1 = ExamScoreValidator.validate("آزمون زیست", "۷۲٫۵")
        assertTrue(r1 is ExamScoreValidator.Result.Valid)
        assertEquals(72.5, (r1 as ExamScoreValidator.Result.Valid).scorePercent, 0.0001)

        val r2 = ExamScoreValidator.validate("ریاضی", "۰")
        assertTrue(r2 is ExamScoreValidator.Result.Valid)
        assertEquals(0.0, (r2 as ExamScoreValidator.Result.Valid).scorePercent, 0.0001)

        val r3 = ExamScoreValidator.validate("فیزیک", "١٠٠")
        assertTrue(r3 is ExamScoreValidator.Result.Valid)
        assertEquals(100.0, (r3 as ExamScoreValidator.Result.Valid).scorePercent, 0.0001)
    }

    @Test
    fun `rejects blank title negative out-of-range mixed separators and non-numbers`() {
        assertTrue(ExamScoreValidator.validate("   ", "50") is ExamScoreValidator.Result.Invalid)
        assertTrue(ExamScoreValidator.validate("شیمی", "-1") is ExamScoreValidator.Result.Invalid)
        assertTrue(ExamScoreValidator.validate("شیمی", "101") is ExamScoreValidator.Result.Invalid)
        assertTrue(ExamScoreValidator.validate("شیمی", "72.5.1") is ExamScoreValidator.Result.Invalid)
        assertTrue(ExamScoreValidator.validate("شیمی", "72٫5.1") is ExamScoreValidator.Result.Invalid)
        assertTrue(ExamScoreValidator.validate("شیمی", "NaN") is ExamScoreValidator.Result.Invalid)
        assertTrue(ExamScoreValidator.validate("شیمی", "Infinity") is ExamScoreValidator.Result.Invalid)
        assertTrue(ExamScoreValidator.validate("شیمی", "") is ExamScoreValidator.Result.Invalid)
    }
}
