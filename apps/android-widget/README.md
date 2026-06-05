# Kibla Android Widget

Домашний App Widget (Jetpack Glance + Kotlin), который периодически тянет сводку
по активным задачам с бэкенда и показывает её на главном экране.

## Что показывает

Виджет запрашивает:

```
GET {BASE_URL}/widget/summary
Header: x-widget-key: {WIDGET_API_KEY}
```

Ответ (см. `model/WidgetSummary.kt`):

```jsonc
{
  "tasks": [
    { "id": 1, "title": "...", "progress": 42, "openQuestions": 3,
      "currentStep": "...", "companyColor": "#53a7ff" }
  ],
  "totals": { "totalActive": 5, "avgProgress": 60, "totalOpenQuestions": 12 },
  "generatedAt": "2026-06-05T10:00:00.000Z"
}
```

Виджет использует `SizeMode.Responsive` с двумя размерами:

- **Компактный (узкий)** — агрегаты: число активных задач (`totals.totalActive`),
  средний прогресс (`totals.avgProgress`%) и число открытых вопросов
  (`totals.totalOpenQuestions`).
- **Широкий** — топ-3 задачи: заголовок, прогресс-бар, проценты и количество
  открытых вопросов. Акцентный цвет берётся из `companyColor` (HEX → Color).

## Где задать BASE_URL и WIDGET_API_KEY

Единственное место конфигурации —
`app/src/main/java/com/kibla/widget/Config.kt`:

```kotlin
const val BASE_URL: String = "https://your-domain.example"   // ОТРЕДАКТИРУЙТЕ
const val WIDGET_API_KEY: String = "change-me-widget-key"    // ОТРЕДАКТИРУЙТЕ
```

Поменяйте оба значения перед сборкой. Больше нигде в проекте они не задаются.

## Обновление (~30 минут)

- `work/SummaryWorker.kt` — `CoroutineWorker`, который ходит в API, кладёт ответ
  в Glance-состояние (DataStore Preferences) и перерисовывает виджет.
- Периодическая работа (`PeriodicWorkRequest`, интервал 30 минут) ставится:
  - при первом размещении виджета (`TaskGlanceWidgetReceiver.onUpdate`);
  - при старте приложения (`MainActivity.onCreate`).
  Постановка идемпотентна (`ExistingPeriodicWorkPolicy.KEEP`).
- Кнопка **«Обновить сейчас»** на экране приложения ставит разовую задачу
  (`SummaryWorker.runOnce`).

> WorkManager не гарантирует точный интервал: минимальный период периодической
> работы — 15 минут, фактическое время зависит от Doze/ограничений системы.

## Сбой сети / отсутствие данных

При ошибке сети, неуспешном HTTP-коде или битом JSON
(`data/SummaryRepository.kt` возвращает `Result.failure`) ранее загруженные
данные сохраняются, а статус помечается как ошибка. Если данных ещё нет вовсе —
виджет показывает placeholder («Загрузка…» / «Нет данных»).

## Как открыть и собрать

1. Откройте папку `apps/android-widget/` как проект в Android Studio
   (Giraffe/Koala или новее — AGP 8.5, Kotlin 2.0).
2. Дайте студии скачать зависимости (Gradle sync).
3. Отредактируйте `Config.kt` (см. выше).
4. Запустите конфигурацию `app` на устройстве/эмуляторе (Android 8.0+, minSdk 26).
5. Добавьте виджет «Kibla: задачи» на домашний экран и при желании измените его
   размер, чтобы увидеть компактную/широкую раскладку.

## Структура

```
apps/android-widget/
├── settings.gradle.kts / build.gradle.kts / gradle.properties
└── app/
    ├── build.gradle.kts            // glance, work, okhttp, serialization, datastore, compose
    └── src/main/
        ├── AndroidManifest.xml     // Activity + AppWidget receiver
        ├── res/                    // xml/task_widget_info.xml, strings, themes, colors, ...
        └── java/com/kibla/widget/
            ├── Config.kt                       // BASE_URL / WIDGET_API_KEY
            ├── MainActivity.kt                 // экран-объяснение + "Обновить сейчас"
            ├── model/WidgetSummary.kt          // @Serializable модели ответа
            ├── data/SummaryRepository.kt       // OkHttp + kotlinx.serialization
            ├── data/SummaryStore.kt            // DataStore Preferences (Glance state)
            ├── ui/ColorHex.kt                  // парсер HEX companyColor -> Color
            ├── widget/TaskGlanceWidget.kt      // Glance widget + 2 раскладки + Receiver
            └── work/SummaryWorker.kt           // CoroutineWorker, период 30 мин
```
