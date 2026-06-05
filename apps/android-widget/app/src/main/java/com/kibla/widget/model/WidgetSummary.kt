package com.kibla.widget.model

import kotlinx.serialization.Serializable

/**
 * Модели ответа GET {BASE_URL}/widget/summary.
 * Соответствуют TypeScript-интерфейсу WidgetSummary на бэкенде.
 */
@Serializable
data class WidgetSummary(
    val tasks: List<WidgetTask> = emptyList(),
    val totals: WidgetTotals = WidgetTotals(),
    val generatedAt: String = ""
)

@Serializable
data class WidgetTask(
    val id: Int,
    val title: String,
    /** Прогресс 0..100. */
    val progress: Int,
    val openQuestions: Int,
    val currentStep: String? = null,
    /** HEX-цвет вида "#53a7ff" либо null. */
    val companyColor: String? = null
)

@Serializable
data class WidgetTotals(
    val totalActive: Int = 0,
    val avgProgress: Int = 0,
    val totalOpenQuestions: Int = 0
)
