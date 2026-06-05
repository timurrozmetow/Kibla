import SwiftUI
import WidgetKit

struct ContentView: View {
    @State private var summary: WidgetSummary?
    @State private var isLoading = false
    @State private var errorText: String?

    var body: some View {
        NavigationStack {
            List {
                Section("Конфигурация") {
                    LabeledContent("BASE_URL", value: Config.baseURL)
                        .font(.caption)
                    LabeledContent("x-widget-key", value: maskedKey)
                        .font(.caption)
                    Text("Виджет настраивается в файле Config.swift. Отредактируйте BASE_URL и WIDGET_API_KEY перед запуском.")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }

                Section("Текущая сводка") {
                    if isLoading {
                        ProgressView()
                    } else if let summary {
                        LabeledContent("Активных задач", value: "\(summary.totals.totalActive)")
                        LabeledContent("Средний прогресс", value: "\(summary.totals.avgProgress)%")
                        LabeledContent("Открытых вопросов", value: "\(summary.totals.totalOpenQuestions)")
                        LabeledContent("Обновлено", value: summary.generatedAt)
                            .font(.caption2)

                        ForEach(summary.tasks) { task in
                            VStack(alignment: .leading, spacing: 4) {
                                HStack {
                                    Circle()
                                        .fill(Color.from(hex: task.companyColor, fallback: .accentColor))
                                        .frame(width: 10, height: 10)
                                    Text(task.title).font(.subheadline)
                                    Spacer()
                                    Text("\(task.progress)%").foregroundStyle(.secondary)
                                }
                                ProgressView(value: Double(task.progress), total: 100)
                                    .tint(Color.from(hex: task.companyColor, fallback: .accentColor))
                                if let step = task.currentStep {
                                    Text(step).font(.caption2).foregroundStyle(.secondary)
                                }
                            }
                            .padding(.vertical, 2)
                        }
                    } else if let errorText {
                        Text(errorText).foregroundStyle(.red).font(.caption)
                    } else {
                        Text("Нажмите «Обновить», чтобы загрузить данные.")
                            .foregroundStyle(.secondary)
                            .font(.caption)
                    }
                }
            }
            .navigationTitle("Kibla")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        Task { await refresh() }
                    } label: {
                        Label("Обновить", systemImage: "arrow.clockwise")
                    }
                    .disabled(isLoading)
                }
            }
            .task { await refresh() }
        }
    }

    private var maskedKey: String {
        let key = Config.widgetAPIKey
        guard key.count > 4 else { return "••••" }
        return String(repeating: "•", count: max(0, key.count - 4)) + key.suffix(4)
    }

    @MainActor
    private func refresh() async {
        isLoading = true
        errorText = nil
        defer { isLoading = false }
        do {
            summary = try await SummaryService.fetchSummary()
            // Просим WidgetKit перезагрузить таймлайны после ручного обновления.
            WidgetCenter.shared.reloadAllTimelines()
        } catch {
            errorText = "Ошибка загрузки: \(error.localizedDescription)"
            summary = nil
        }
    }
}

#Preview {
    ContentView()
}
