import WidgetKit
import SwiftUI

// MARK: - Timeline Entry

struct SummaryEntry: TimelineEntry {
    let date: Date
    let summary: WidgetSummary
}

// MARK: - Provider

struct SummaryProvider: TimelineProvider {

    /// Интервал обновления ~30 минут.
    private let refreshInterval: TimeInterval = 30 * 60

    func placeholder(in context: Context) -> SummaryEntry {
        SummaryEntry(date: Date(), summary: .sample)
    }

    func getSnapshot(in context: Context, completion: @escaping (SummaryEntry) -> Void) {
        // В режиме галереи/превью отдаём пример без сетевого запроса.
        if context.isPreview {
            completion(SummaryEntry(date: Date(), summary: .sample))
            return
        }
        Task {
            let summary = await SummaryService.fetchSummarySafe()
            completion(SummaryEntry(date: Date(), summary: summary))
        }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<SummaryEntry>) -> Void) {
        Task {
            let summary = await SummaryService.fetchSummarySafe()
            let now = Date()
            let entry = SummaryEntry(date: now, summary: summary)
            // Обновляем примерно каждые 30 минут.
            let next = now.addingTimeInterval(refreshInterval)
            let timeline = Timeline(entries: [entry], policy: .after(next))
            completion(timeline)
        }
    }
}

// MARK: - Widget

struct KiblaWidget: Widget {
    let kind = "KiblaWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: SummaryProvider()) { entry in
            KiblaWidgetEntryView(entry: entry)
                .containerBackground(.fill.tertiary, for: .widget)
        }
        .configurationDisplayName("Kibla")
        .description("Сводка по активным задачам и прогрессу.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

// MARK: - Root entry view (выбор по семейству)

struct KiblaWidgetEntryView: View {
    @Environment(\.widgetFamily) private var family
    let entry: SummaryEntry

    var body: some View {
        switch family {
        case .systemSmall:
            SmallSummaryView(summary: entry.summary)
        case .systemMedium:
            MediumSummaryView(summary: entry.summary)
        default:
            SmallSummaryView(summary: entry.summary)
        }
    }
}

// MARK: - Small family

struct SmallSummaryView: View {
    let summary: WidgetSummary

    private var isEmpty: Bool { summary.totals.totalActive == 0 && summary.tasks.isEmpty }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 6) {
                Image(systemName: "square.stack.3d.up.fill")
                    .font(.caption)
                    .foregroundStyle(.tint)
                Text("Kibla")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
            }

            if isEmpty {
                Spacer()
                Text("Нет данных")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                Spacer()
            } else {
                Spacer(minLength: 0)
                Text("\(summary.totals.totalActive)")
                    .font(.system(size: 40, weight: .bold, design: .rounded))
                Text("активных задач")
                    .font(.caption2)
                    .foregroundStyle(.secondary)

                Divider()

                HStack {
                    Label("\(summary.totals.avgProgress)%", systemImage: "chart.bar.fill")
                        .font(.caption2)
                    Spacer()
                    Label("\(summary.totals.totalOpenQuestions)", systemImage: "questionmark.circle.fill")
                        .font(.caption2)
                        .foregroundStyle(.orange)
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

// MARK: - Medium family

struct MediumSummaryView: View {
    let summary: WidgetSummary

    private var topTasks: [WidgetTask] { Array(summary.tasks.prefix(3)) }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Label("Kibla", systemImage: "square.stack.3d.up.fill")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
                Spacer()
                Text("\(summary.totals.totalActive) активн · ср. \(summary.totals.avgProgress)%")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            }

            if topTasks.isEmpty {
                Spacer()
                Text("Нет активных задач")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, alignment: .center)
                Spacer()
            } else {
                ForEach(topTasks) { task in
                    TaskRow(task: task)
                }
                Spacer(minLength: 0)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

struct TaskRow: View {
    let task: WidgetTask

    private var accent: Color { Color.from(hex: task.companyColor, fallback: .accentColor) }

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            HStack(spacing: 6) {
                Circle()
                    .fill(accent)
                    .frame(width: 8, height: 8)
                Text(task.title)
                    .font(.caption.weight(.medium))
                    .lineLimit(1)
                Spacer(minLength: 4)
                if task.openQuestions > 0 {
                    Text("\(task.openQuestions)?")
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 5)
                        .padding(.vertical, 1)
                        .background(Capsule().fill(Color.orange))
                }
                Text("\(task.progress)%")
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(.secondary)
            }
            ProgressView(value: Double(min(max(task.progress, 0), 100)), total: 100)
                .tint(accent)
                .scaleEffect(x: 1, y: 0.7, anchor: .center)
        }
    }
}

// MARK: - Previews

#Preview("Small", as: .systemSmall) {
    KiblaWidget()
} timeline: {
    SummaryEntry(date: .now, summary: .sample)
    SummaryEntry(date: .now, summary: .empty)
}

#Preview("Medium", as: .systemMedium) {
    KiblaWidget()
} timeline: {
    SummaryEntry(date: .now, summary: .sample)
    SummaryEntry(date: .now, summary: .empty)
}
