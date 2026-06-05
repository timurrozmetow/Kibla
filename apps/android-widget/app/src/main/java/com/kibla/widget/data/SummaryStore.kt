package com.kibla.widget.data

import androidx.datastore.preferences.core.MutablePreferences
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.stringPreferencesKey
import com.kibla.widget.model.WidgetSummary
import kotlinx.serialization.json.Json

/**
 * Сериализация/десериализация сводки в Glance-состояние (DataStore Preferences).
 *
 * Виджет хранит весь объект WidgetSummary одной JSON-строкой в Preferences —
 * это проще, чем раскладывать по отдельным ключам, и переживает перезапуск.
 */
object SummaryStore {

    private val json = Json {
        ignoreUnknownKeys = true
        coerceInputValues = true
        encodeDefaults = true
    }

    /** Ключ с JSON последней успешной сводки. */
    val KEY_SUMMARY_JSON = stringPreferencesKey("summary_json")

    /** Ключ со статусом последнего обновления: "ok" | "error" | "" (нет данных). */
    val KEY_STATUS = stringPreferencesKey("status")

    /** Время последнего обновления (epoch millis в виде строки). */
    val KEY_UPDATED_AT = stringPreferencesKey("updated_at_millis")

    const val STATUS_OK = "ok"
    const val STATUS_ERROR = "error"

    /** Читает сводку из Preferences. Возвращает null, если данных ещё нет/битые. */
    fun read(prefs: Preferences): WidgetSummary? {
        val raw = prefs[KEY_SUMMARY_JSON] ?: return null
        return try {
            json.decodeFromString(WidgetSummary.serializer(), raw)
        } catch (t: Throwable) {
            null
        }
    }

    fun status(prefs: Preferences): String = prefs[KEY_STATUS] ?: ""

    fun updatedAtMillis(prefs: Preferences): Long =
        prefs[KEY_UPDATED_AT]?.toLongOrNull() ?: 0L

    /** Записывает успешную сводку. */
    fun writeSuccess(prefs: MutablePreferences, summary: WidgetSummary, nowMillis: Long) {
        prefs[KEY_SUMMARY_JSON] = json.encodeToString(WidgetSummary.serializer(), summary)
        prefs[KEY_STATUS] = STATUS_OK
        prefs[KEY_UPDATED_AT] = nowMillis.toString()
    }

    /** Помечает последнюю попытку как ошибочную, сохраняя ранее загруженные данные. */
    fun writeError(prefs: MutablePreferences, nowMillis: Long) {
        prefs[KEY_STATUS] = STATUS_ERROR
        prefs[KEY_UPDATED_AT] = nowMillis.toString()
    }
}
