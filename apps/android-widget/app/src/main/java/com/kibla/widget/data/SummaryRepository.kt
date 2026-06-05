package com.kibla.widget.data

import com.kibla.widget.Config
import com.kibla.widget.model.WidgetSummary
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import okhttp3.OkHttpClient
import okhttp3.Request
import java.util.concurrent.TimeUnit

/**
 * Загрузка и парсинг сводки с бэкенда.
 *
 * GET {BASE_URL}/widget/summary
 * Заголовок: x-widget-key: {WIDGET_API_KEY}
 *
 * Все ошибки (сеть, неуспешный код, битый JSON) глотаются и наружу
 * возвращается Result.failure — вызывающий код покажет placeholder-состояние.
 */
object SummaryRepository {

    private val json = Json {
        ignoreUnknownKeys = true
        coerceInputValues = true
    }

    private val client: OkHttpClient by lazy {
        OkHttpClient.Builder()
            .connectTimeout(10, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .build()
    }

    /**
     * Возвращает Result с распарсенной сводкой либо ошибкой.
     * Никогда не бросает исключений.
     */
    suspend fun fetchSummary(): Result<WidgetSummary> = withContext(Dispatchers.IO) {
        try {
            val request = Request.Builder()
                .url(Config.SUMMARY_URL)
                .header(Config.WIDGET_KEY_HEADER, Config.WIDGET_API_KEY)
                .header("Accept", "application/json")
                .get()
                .build()

            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    return@withContext Result.failure(
                        IllegalStateException("HTTP ${response.code}")
                    )
                }
                val body = response.body?.string()
                    ?: return@withContext Result.failure(
                        IllegalStateException("Пустое тело ответа")
                    )

                val summary = json.decodeFromString(WidgetSummary.serializer(), body)
                Result.success(summary)
            }
        } catch (t: Throwable) {
            Result.failure(t)
        }
    }
}
