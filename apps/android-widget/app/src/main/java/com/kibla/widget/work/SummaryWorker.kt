package com.kibla.widget.work

import android.content.Context
import androidx.glance.appwidget.state.updateAppWidgetState
import androidx.glance.appwidget.updateAll
import androidx.glance.state.PreferencesGlanceStateDefinition
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.kibla.widget.data.SummaryRepository
import com.kibla.widget.data.SummaryStore
import com.kibla.widget.widget.TaskGlanceWidget
import java.util.concurrent.TimeUnit

/**
 * Периодический воркер: тянет сводку с бэкенда, кладёт её в Glance-состояние
 * (DataStore Preferences) и просит виджет перерисоваться.
 *
 * Планируется при первом размещении виджета и при старте приложения
 * (см. companion object: [schedulePeriodic] / [runOnce]).
 */
class SummaryWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val now = System.currentTimeMillis()
        val result = SummaryRepository.fetchSummary()

        // Обновляем состояние всех экземпляров виджета.
        updateAllWidgetsState { prefs ->
            result.fold(
                onSuccess = { summary -> SummaryStore.writeSuccess(prefs, summary, now) },
                onFailure = { SummaryStore.writeError(prefs, now) }
            )
        }

        // Перерисовываем виджет.
        TaskGlanceWidget().updateAll(applicationContext)

        // При сетевой ошибке просим систему повторить попытку позже.
        return if (result.isSuccess) Result.success() else Result.retry()
    }

    private suspend fun updateAllWidgetsState(
        transform: (androidx.datastore.preferences.core.MutablePreferences) -> Unit
    ) {
        val manager = androidx.glance.appwidget.GlanceAppWidgetManager(applicationContext)
        val ids = manager.getGlanceIds(TaskGlanceWidget::class.java)
        for (id in ids) {
            updateAppWidgetState(
                context = applicationContext,
                definition = PreferencesGlanceStateDefinition,
                glanceId = id
            ) { prefs ->
                prefs.toMutablePreferences().apply { transform(this) }
            }
        }
    }

    companion object {
        private const val PERIODIC_WORK_NAME = "kibla_summary_periodic"
        private const val ONE_TIME_WORK_NAME = "kibla_summary_once"

        /** Интервал периодического обновления — ~30 минут. */
        private const val REFRESH_INTERVAL_MINUTES = 30L

        private val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()

        /**
         * Планирует периодическую работу (раз в ~30 минут).
         * Идемпотентно: KEEP не пересоздаёт уже стоящую в очереди работу.
         */
        fun schedulePeriodic(context: Context) {
            val request = PeriodicWorkRequestBuilder<SummaryWorker>(
                REFRESH_INTERVAL_MINUTES, TimeUnit.MINUTES
            )
                .setConstraints(constraints)
                .build()

            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                PERIODIC_WORK_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                request
            )
        }

        /** Разовый немедленный запуск (кнопка "Обновить сейчас" / первое размещение). */
        fun runOnce(context: Context) {
            val request = OneTimeWorkRequestBuilder<SummaryWorker>()
                .setConstraints(constraints)
                .build()

            WorkManager.getInstance(context).enqueueUniqueWork(
                ONE_TIME_WORK_NAME,
                ExistingWorkPolicy.REPLACE,
                request
            )
        }
    }
}
