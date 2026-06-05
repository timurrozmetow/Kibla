import Foundation

// ВАЖНО: разработчик ДОЛЖЕН отредактировать эти значения.
// Это ЕДИНСТВЕННОЕ место, где задаются URL бэкенда и ключ виджета.
// Файл добавлен в оба таргета (приложение и расширение виджета),
// поэтому достаточно изменить его один раз.
enum Config {
    /// Базовый URL бэкенда. Без завершающего слэша.
    /// Пример: "https://api.kibla.app"
    static let baseURL = "https://your-domain.example"

    /// Ключ виджета, передаётся в заголовке `x-widget-key`.
    static let widgetAPIKey = "change-me-widget-key"

    /// Полный URL эндпоинта summary.
    static var summaryURL: URL {
        URL(string: baseURL + "/widget/summary")!
    }
}
