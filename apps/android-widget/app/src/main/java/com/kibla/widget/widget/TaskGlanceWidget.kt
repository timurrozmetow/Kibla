package com.kibla.widget.widget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.LocalSize
import androidx.glance.action.actionStartActivity
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.components.LinearProgressIndicator
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.currentState
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.width
import androidx.glance.state.PreferencesGlanceStateDefinition
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import com.kibla.widget.MainActivity
import com.kibla.widget.data.SummaryStore
import com.kibla.widget.model.WidgetSummary
import com.kibla.widget.model.WidgetTask
import com.kibla.widget.ui.parseHexColor

/**
 * Glance App Widget.
 *
 * Использует SizeMode.Responsive с двумя размерами:
 *  - COMPACT (узкий) — агрегаты totals.
 *  - WIDE (широкий)  — топ-3 задачи с прогрессом, % и числом открытых вопросов.
 *
 * Данные читаются из Glance-состояния (DataStore Preferences), которое
 * наполняет SummaryWorker.
 */
class TaskGlanceWidget : GlanceAppWidget() {

    // Состояние храним в DataStore Preferences (тот же стор, что пишет воркер).
    override val stateDefinition = PreferencesGlanceStateDefinition

    companion object {
        /** Узкий размер — показываем только агрегаты. */
        val SIZE_COMPACT = androidx.compose.ui.unit.DpSize(140.dp, 80.dp)

        /** Широкий размер — показываем топ-3 задачи. */
        val SIZE_WIDE = androidx.compose.ui.unit.DpSize(250.dp, 150.dp)
    }

    override val sizeMode = SizeMode.Responsive(setOf(SIZE_COMPACT, SIZE_WIDE))

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            GlanceTheme {
                WidgetContent()
            }
        }
    }

    @Composable
    private fun WidgetContent() {
        val prefs = currentState<androidx.datastore.preferences.core.Preferences>()
        val summary: WidgetSummary? = SummaryStore.read(prefs)
        val status = SummaryStore.status(prefs)

        val size = LocalSize.current
        val isWide = size.width >= SIZE_WIDE.width

        Box(
            modifier = GlanceModifier
                .fillMaxSize()
                .background(GlanceTheme.colors.background)
                .cornerRadius(16.dp)
                .padding(12.dp)
                .clickable(actionStartActivity<MainActivity>())
        ) {
            when {
                summary == null && status == SummaryStore.STATUS_ERROR -> ErrorState()
                summary == null -> EmptyState()
                isWide -> WideLayout(summary)
                else -> CompactLayout(summary)
            }
        }
    }

    // ---------- Узкий (компактный) layout: только агрегаты ----------

    @Composable
    private fun CompactLayout(summary: WidgetSummary) {
        val t = summary.totals
        Column(
            modifier = GlanceModifier.fillMaxSize(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalAlignment = Alignment.Start
        ) {
            Text(
                text = "Kibla",
                style = TextStyle(
                    fontWeight = FontWeight.Bold,
                    fontSize = 13.sp,
                    color = GlanceTheme.colors.onBackground
                )
            )
            Spacer(GlanceModifier.height(6.dp))
            StatLine(value = "${t.totalActive}", label = "активных")
            StatLine(value = "${t.avgProgress}%", label = "ср. прогресс")
            StatLine(value = "${t.totalOpenQuestions}", label = "вопросов")
        }
    }

    @Composable
    private fun StatLine(value: String, label: String) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                text = value,
                style = TextStyle(
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp,
                    color = GlanceTheme.colors.onBackground
                )
            )
            Spacer(GlanceModifier.width(6.dp))
            Text(
                text = label,
                style = TextStyle(
                    fontSize = 11.sp,
                    color = GlanceTheme.colors.onSurfaceVariant
                )
            )
        }
    }

    // ---------- Широкий layout: топ-3 задачи ----------

    @Composable
    private fun WideLayout(summary: WidgetSummary) {
        Column(modifier = GlanceModifier.fillMaxSize()) {
            Row(
                modifier = GlanceModifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Активные задачи",
                    style = TextStyle(
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp,
                        color = GlanceTheme.colors.onBackground
                    ),
                    modifier = GlanceModifier.defaultWeight()
                )
                Text(
                    text = "${summary.totals.totalActive} • ${summary.totals.avgProgress}%",
                    style = TextStyle(
                        fontSize = 12.sp,
                        color = GlanceTheme.colors.onSurfaceVariant
                    )
                )
            }
            Spacer(GlanceModifier.height(8.dp))

            val top = summary.tasks.take(3)
            if (top.isEmpty()) {
                Text(
                    text = "Нет активных задач",
                    style = TextStyle(color = GlanceTheme.colors.onSurfaceVariant)
                )
            } else {
                top.forEachIndexed { index, task ->
                    TaskRow(task)
                    if (index != top.lastIndex) Spacer(GlanceModifier.height(8.dp))
                }
            }
        }
    }

    @Composable
    private fun TaskRow(task: WidgetTask) {
        val accent = parseHexColor(task.companyColor, fallback = AccentFallback)
        Column(modifier = GlanceModifier.fillMaxWidth()) {
            Row(
                modifier = GlanceModifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                // Цветная "точка" компании из companyColor.
                Box(
                    modifier = GlanceModifier
                        .width(8.dp)
                        .height(8.dp)
                        .cornerRadius(4.dp)
                        .background(accent)
                ) {}
                Spacer(GlanceModifier.width(6.dp))
                Text(
                    text = task.title,
                    maxLines = 1,
                    style = TextStyle(
                        fontWeight = FontWeight.Medium,
                        fontSize = 13.sp,
                        color = GlanceTheme.colors.onBackground
                    ),
                    modifier = GlanceModifier.defaultWeight()
                )
                Text(
                    text = "${task.progress}%",
                    style = TextStyle(
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                        color = ColorProvider(accent)
                    )
                )
            }
            Spacer(GlanceModifier.height(4.dp))
            ProgressBar(progress = task.progress, accent = accent)
            if (task.openQuestions > 0) {
                Spacer(GlanceModifier.height(2.dp))
                Text(
                    text = "Открытых вопросов: ${task.openQuestions}",
                    style = TextStyle(
                        fontSize = 10.sp,
                        color = GlanceTheme.colors.onSurfaceVariant
                    )
                )
            }
        }
    }

    /**
     * Прогресс-индикатор на базе Glance LinearProgressIndicator.
     * Цвет заполнения берётся из companyColor (accent), трек — из темы.
     */
    @Composable
    private fun ProgressBar(progress: Int, accent: Color) {
        val fraction = progress.coerceIn(0, 100) / 100f
        LinearProgressIndicator(
            progress = fraction,
            modifier = GlanceModifier
                .fillMaxWidth()
                .height(6.dp),
            color = ColorProvider(accent),
            backgroundColor = GlanceTheme.colors.surfaceVariant
        )
    }

    // ---------- Пустое / ошибочное состояние ----------

    @Composable
    private fun EmptyState() {
        Column(
            modifier = GlanceModifier.fillMaxSize(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = "Kibla",
                style = TextStyle(
                    fontWeight = FontWeight.Bold,
                    color = GlanceTheme.colors.onBackground
                )
            )
            Spacer(GlanceModifier.height(4.dp))
            Text(
                text = "Загрузка…",
                style = TextStyle(color = GlanceTheme.colors.onSurfaceVariant)
            )
        }
    }

    @Composable
    private fun ErrorState() {
        Column(
            modifier = GlanceModifier.fillMaxSize(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = "Нет данных",
                style = TextStyle(
                    fontWeight = FontWeight.Bold,
                    color = GlanceTheme.colors.onBackground
                )
            )
            Spacer(GlanceModifier.height(4.dp))
            Text(
                text = "Нажмите, чтобы открыть приложение",
                style = TextStyle(color = GlanceTheme.colors.onSurfaceVariant)
            )
        }
    }
}

/** Цвет-акцент по умолчанию, если companyColor == null/некорректен. */
private val AccentFallback = Color(0xFF53A7FF)

/**
 * Receiver виджета. Регистрируется в AndroidManifest.
 */
class TaskGlanceWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = TaskGlanceWidget()

    // При первом размещении виджета планируем периодическое обновление и
    // делаем разовый немедленный запрос, чтобы данные появились сразу.
    override fun onUpdate(
        context: Context,
        appWidgetManager: android.appwidget.AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        super.onUpdate(context, appWidgetManager, appWidgetIds)
        com.kibla.widget.work.SummaryWorker.schedulePeriodic(context)
        com.kibla.widget.work.SummaryWorker.runOnce(context)
    }
}
