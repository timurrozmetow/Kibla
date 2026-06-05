import Foundation

// MARK: - Сетевой слой

enum SummaryServiceError: Error {
    case badResponse(Int)
    case decoding(Error)
    case transport(Error)
}

/// Сервис загрузки summary с бэкенда.
struct SummaryService {

    /// Выполняет GET-запрос к `{BASE_URL}/widget/summary`
    /// с заголовком `x-widget-key` и декодирует WidgetSummary.
    static func fetchSummary() async throws -> WidgetSummary {
        var request = URLRequest(url: Config.summaryURL)
        request.httpMethod = "GET"
        request.setValue(Config.widgetAPIKey, forHTTPHeaderField: "x-widget-key")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.cachePolicy = .reloadIgnoringLocalCacheData
        request.timeoutInterval = 20

        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await URLSession.shared.data(for: request)
        } catch {
            throw SummaryServiceError.transport(error)
        }

        if let http = response as? HTTPURLResponse,
           !(200...299).contains(http.statusCode) {
            throw SummaryServiceError.badResponse(http.statusCode)
        }

        do {
            return try JSONDecoder().decode(WidgetSummary.self, from: data)
        } catch {
            throw SummaryServiceError.decoding(error)
        }
    }

    /// Безопасная обёртка: при любой ошибке возвращает пустое состояние,
    /// чтобы виджет/приложение всегда могли что-то показать.
    static func fetchSummarySafe() async -> WidgetSummary {
        do {
            return try await fetchSummary()
        } catch {
            return .empty
        }
    }
}
