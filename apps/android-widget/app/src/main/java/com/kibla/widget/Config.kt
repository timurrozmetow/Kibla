package com.kibla.widget

/**
 * Единственное место конфигурации виджета.
 *
 * ВНИМАНИЕ РАЗРАБОТЧИКУ:
 * Перед сборкой обязательно отредактируйте оба значения ниже.
 * Больше нигде в проекте BASE_URL и WIDGET_API_KEY не задаются.
 *
 *  - BASE_URL        — базовый адрес бэкенда (без завершающего слэша).
 *                      Виджет дергает {BASE_URL}/widget/summary.
 *  - WIDGET_API_KEY  — значение HTTP-заголовка x-widget-key.
 */
object Config {

    /** Базовый URL API. ОТРЕДАКТИРУЙТЕ. */
    const val BASE_URL: String = "https://your-domain.example"

    /** Ключ виджета, уходит в заголовке x-widget-key. ОТРЕДАКТИРУЙТЕ. */
    const val WIDGET_API_KEY: String = "change-me-widget-key"

    /** Полный путь до эндпоинта сводки. */
    val SUMMARY_URL: String
        get() = "${BASE_URL.trimEnd('/')}/widget/summary"

    /** Имя HTTP-заголовка с ключом. */
    const val WIDGET_KEY_HEADER: String = "x-widget-key"
}
