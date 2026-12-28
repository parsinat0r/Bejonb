package com.bejonb.feature.analytics

/**
 * Pure validator for manual exam/mock scores (A07 / B08 / D08).
 * Normalizes Persian/Arabic-Indic digits and decimal separators (`٫`, `.`, `/`).
 */
object ExamScoreValidator {

    sealed interface Result {
        data class Valid(val title: String, val scorePercent: Double) : Result
        data class Invalid(val messageFa: String) : Result
    }

    fun normalizeDigitsAndSeparator(raw: String): String {
        val sb = StringBuilder(raw.length)
        for (ch in raw.trim()) {
            when (ch) {
                in '۰'..'۹' -> sb.append(('0' + (ch - '۰')))
                in '٠'..'٩' -> sb.append(('0' + (ch - '٠')))
                '٫', '،', ',' -> sb.append('.')
                else -> sb.append(ch)
            }
        }
        return sb.toString()
    }

    fun validate(rawTitle: String, rawScore: String): Result {
        val title = rawTitle.trim()
        if (title.isEmpty()) {
            return Result.Invalid("عنوان آزمون رو وارد کن.")
        }
        val normalized = normalizeDigitsAndSeparator(rawScore)
        if (normalized.isEmpty()) {
            return Result.Invalid("نمره رو وارد کن (مثلاً ۷۲٫۵).")
        }
        if (normalized.count { it == '.' } > 1) {
            return Result.Invalid("فرمت نمره معتبر نیست (مثلاً ۷۲٫۵).")
        }
        if (!normalized.matches(Regex("""^\d+(\.\d+)?$"""))) {
            return Result.Invalid("فقط عدد بین ۰ تا ۱۰۰ وارد کن.")
        }
        val score = normalized.toDoubleOrNull()
        if (score == null || !score.isFinite() || score < 0.0 || score > 100.0) {
            return Result.Invalid("نمره باید بین ۰ تا ۱۰۰ باشه.")
        }
        return Result.Valid(title = title, scorePercent = score)
    }
}
