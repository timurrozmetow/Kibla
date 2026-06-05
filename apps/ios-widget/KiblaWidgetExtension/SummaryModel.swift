import Foundation

// MARK: - Модель ответа бэкенда

/// Соответствует TypeScript-интерфейсу WidgetSummary на бэкенде.
struct WidgetSummary: Codable, Hashable {
    let tasks: [WidgetTask]
    let totals: WidgetTotals
    let generatedAt: String // ISO-строка
}

struct WidgetTask: Codable, Hashable, Identifiable {
    let id: Int
    let title: String
    let progress: Int          // 0...100
    let openQuestions: Int
    let currentStep: String?
    let companyColor: String?  // hex, например "#53a7ff", или nil
}

struct WidgetTotals: Codable, Hashable {
    let totalActive: Int
    let avgProgress: Int       // в процентах, 0...100
    let totalOpenQuestions: Int
}

// MARK: - Примеры для превью и состояний ошибки

extension WidgetSummary {
    /// Пример данных для превью в Xcode и для плейсхолдера в таймлайне.
    static let sample = WidgetSummary(
        tasks: [
            WidgetTask(id: 1, title: "Редизайн лендинга", progress: 72,
                       openQuestions: 3, currentStep: "Согласование макета",
                       companyColor: "#53a7ff"),
            WidgetTask(id: 2, title: "Интеграция платежей", progress: 40,
                       openQuestions: 1, currentStep: "Подключение API",
                       companyColor: "#34c759"),
            WidgetTask(id: 3, title: "Мобильное приложение", progress: 18,
                       openQuestions: 5, currentStep: "Прототип",
                       companyColor: "#ff9f0a")
        ],
        totals: WidgetTotals(totalActive: 3, avgProgress: 43, totalOpenQuestions: 9),
        generatedAt: ISO8601DateFormatter().string(from: Date())
    )

    /// Пустое состояние (нет данных / ошибка сети).
    static let empty = WidgetSummary(
        tasks: [],
        totals: WidgetTotals(totalActive: 0, avgProgress: 0, totalOpenQuestions: 0),
        generatedAt: ISO8601DateFormatter().string(from: Date())
    )
}
