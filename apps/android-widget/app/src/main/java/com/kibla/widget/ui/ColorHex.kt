package com.kibla.widget.ui

import androidx.compose.ui.graphics.Color

/**
 * Хелпер для разбора HEX-строки цвета компании (companyColor) в Compose Color.
 *
 * Поддерживаются форматы:
 *  - "#RGB"      (короткая запись)
 *  - "#RRGGBB"
 *  - "#AARRGGBB"
 * Допускается отсутствие ведущего '#'.
 *
 * При null/пустой/некорректной строке возвращается [fallback].
 */
fun parseHexColor(hex: String?, fallback: Color): Color {
    if (hex.isNullOrBlank()) return fallback
    val cleaned = hex.trim().removePrefix("#")

    val normalized = when (cleaned.length) {
        3 -> {
            // #RGB -> #RRGGBB
            val r = cleaned[0]
            val g = cleaned[1]
            val b = cleaned[2]
            "FF$r$r$g$g$b$b"
        }
        6 -> "FF$cleaned"          // RRGGBB -> добавляем непрозрачную альфу
        8 -> cleaned              // AARRGGBB как есть
        else -> return fallback
    }

    return try {
        val value = normalized.toLong(16)
        Color(value.toInt())
    } catch (e: NumberFormatException) {
        fallback
    }
}
