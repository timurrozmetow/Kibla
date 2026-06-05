# Kibla iOS Widget

Виджет для домашнего экрана iOS, который показывает сводку по активным задачам Kibla.
Данные берутся с бэкенда: `GET {BASE_URL}/widget/summary` с заголовком `x-widget-key: {WIDGET_API_KEY}`.

## Структура проекта

```
apps/ios-widget/
├── KiblaWidget.xcodeproj/
│   └── project.pbxproj            # Xcode-проект: app target + widget extension target
├── KiblaApp/                       # Хост-приложение (SwiftUI)
│   ├── KiblaAppApp.swift           # @main App entry
│   ├── ContentView.swift           # Экран с конфигом, сводкой и кнопкой «Обновить»
│   ├── Config.swift                # ← ЕДИНСТВЕННОЕ место для BASE_URL и ключа
│   ├── Assets.xcassets/            # AccentColor, AppIcon
│   └── Info.plist
└── KiblaWidgetExtension/           # Расширение виджета (WidgetKit)
    ├── KiblaWidgetBundle.swift     # @main WidgetBundle
    ├── KiblaWidget.swift           # TimelineProvider + small/medium views
    ├── SummaryModel.swift          # Codable-модель ответа + .sample / .empty
    ├── SummaryService.swift        # async сетевой слой (GET + декодинг)
    ├── Color+Hex.swift             # hex → Color
    └── Info.plist                  # NSExtension (widgetkit-extension)
```

`Config.swift` входит в оба таргета (app и extension), поэтому редактируется один раз.

## Как открыть в Xcode

1. Откройте `apps/ios-widget/KiblaWidget.xcodeproj` в Xcode 15+ (iOS 16+).
2. Выберите команду подписи (Signing Team) для обоих таргетов: `KiblaApp` и `KiblaWidgetExtension`
   на вкладке **Signing & Capabilities**. Bundle ID по умолчанию:
   - приложение: `app.kibla.KiblaApp`
   - расширение: `app.kibla.KiblaApp.KiblaWidgetExtension`
   (расширение должно быть «дочерним» по bundle ID — это уже настроено).
3. Соберите и запустите таргет `KiblaApp` на устройстве или симуляторе.
4. Добавьте виджет на домашний экран: долгое нажатие → «+» → найдите **Kibla** →
   выберите размер (маленький или средний).

> Примечание: если `project.pbxproj` по какой-то причине не открывается в вашей версии
> Xcode, создайте новый проект (iOS App, SwiftUI) + таргет **Widget Extension** и перетащите
> в него Swift-файлы из папок `KiblaApp/` и `KiblaWidgetExtension/`. `Config.swift` добавьте
> в обе таргет-мембершип (Target Membership: app + extension).

## Где задать BASE_URL и WIDGET_API_KEY

Только в `KiblaApp/Config.swift`:

```swift
enum Config {
    static let baseURL = "https://your-domain.example"   // ← поменяйте
    static let widgetAPIKey = "change-me-widget-key"      // ← поменяйте
}
```

Заголовок `x-widget-key` отправляется автоматически из `SummaryService`.

### HTTPS / App Transport Security

В обоих `Info.plist` стоит `NSAllowsArbitraryLoads = false`, то есть бэкенд должен быть
доступен по **HTTPS**. Для локальной отладки по HTTP добавьте исключение ATS в `Info.plist`
(например, `NSExceptionDomains` для своего хоста) — в продакшене этого делать не нужно.

## Что показывает виджет

- **Маленький (systemSmall):** агрегаты — число активных задач (`totals.totalActive`),
  средний прогресс (`totals.avgProgress`%) и общее число открытых вопросов
  (`totals.totalOpenQuestions`).
- **Средний (systemMedium):** топ-3 задачи (первые 3 из `tasks`): заголовок, прогресс-бар,
  процент и бейдж открытых вопросов. Акцентный цвет берётся из `companyColor` (hex → Color).

При ошибке сети/декодинга показывается пустое состояние (`WidgetSummary.empty`),
виджет не падает. В превью и галерее используется `WidgetSummary.sample`.

## Как обновляется

`TimelineProvider` в `KiblaWidget.swift` использует политику `.after(...)` с интервалом
**~30 минут** (`30 * 60` секунд). Точное время определяет система (WidgetKit имеет бюджет
обновлений), поэтому реальный интервал может быть немного больше.

Кнопка «Обновить» в хост-приложении дополнительно вызывает
`WidgetCenter.shared.reloadAllTimelines()`, чтобы принудительно обновить виджеты.

## App Group (опционально)

Сейчас и приложение, и расширение делают запрос к бэкенду независимо — общий контейнер
данных не требуется. Если в будущем понадобится кешировать ответ и делиться им между
приложением и виджетом (или хранить ключ в Keychain), включите **App Groups** на обоих
таргетах (например, `group.app.kibla.widget`) и используйте
`UserDefaults(suiteName:)` / shared container. Для текущей функциональности это не нужно.
