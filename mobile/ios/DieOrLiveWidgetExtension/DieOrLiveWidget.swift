//
//  DieOrLiveWidget.swift
//  DieOrLiveWidgetExtension
//
//  Widget đọc dữ liệu từ UserDefaults (App Group) do Flutter ghi qua home_widget.
//  Kind phải là "DieOrLiveWidget" để khớp với HomeWidget.updateWidget(iOSName:).
//

import SwiftUI
import WidgetKit

private let appGroupId = "group.com.trancongtien.dieorlive"

private enum WidgetKeys {
    static let checkedInToday = "checked_in_today"
    static let streak = "streak"
    static let totalCheckIns = "total_check_ins"
    static let userName = "user_name"
    static let daysLived = "days_lived"
}

struct DieOrLiveEntry: TimelineEntry {
    let date: Date
    let checkedInToday: Bool
    let streak: Int
    let totalCheckIns: Int
    let userName: String
    let daysLived: Int
}

struct DieOrLiveProvider: TimelineProvider {
    func placeholder(in context: Context) -> DieOrLiveEntry {
        DieOrLiveEntry(
            date: Date(),
            checkedInToday: false,
            streak: 0,
            totalCheckIns: 0,
            userName: "",
            daysLived: 0
        )
    }

    func getSnapshot(in context: Context, completion: @escaping (DieOrLiveEntry) -> Void) {
        let entry = loadEntry()
        completion(entry)
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<DieOrLiveEntry>) -> Void) {
        let entry = loadEntry()
        let timeline = Timeline(entries: [entry], policy: .atEnd)
        completion(timeline)
    }

    private func loadEntry() -> DieOrLiveEntry {
        let defaults = UserDefaults(suiteName: appGroupId)
        let checkedInToday = defaults?.bool(forKey: WidgetKeys.checkedInToday) ?? false
        let streak = defaults?.object(forKey: WidgetKeys.streak) as? Int ?? defaults?.integer(forKey: WidgetKeys.streak) ?? 0
        let totalCheckIns = defaults?.object(forKey: WidgetKeys.totalCheckIns) as? Int ?? defaults?.integer(forKey: WidgetKeys.totalCheckIns) ?? 0
        let userName = defaults?.string(forKey: WidgetKeys.userName) ?? ""
        let daysLived = defaults?.object(forKey: WidgetKeys.daysLived) as? Int ?? defaults?.integer(forKey: WidgetKeys.daysLived) ?? 0
        return DieOrLiveEntry(
            date: Date(),
            checkedInToday: checkedInToday,
            streak: streak,
            totalCheckIns: totalCheckIns,
            userName: userName,
            daysLived: daysLived
        )
    }
}

struct DieOrLiveWidgetEntryView: View {
    var entry: DieOrLiveProvider.Entry

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Die or Live")
                .font(.caption)
                .fontWeight(.semibold)
                .foregroundColor(Color(red: 99/255, green: 102/255, blue: 241/255))
            Text(entry.checkedInToday ? "Đã điểm danh hôm nay ✓" : "Chưa điểm danh hôm nay")
                .font(.subheadline)
                .fontWeight(.medium)
                .foregroundColor(.primary)
            HStack(spacing: 4) {
                Text("Streak:")
                    .font(.caption2)
                    .foregroundColor(.secondary)
                Text("\(entry.streak)")
                    .font(.caption2)
                    .fontWeight(.semibold)
                Text("•")
                    .font(.caption2)
                    .foregroundColor(.secondary)
                Text("Tổng:")
                    .font(.caption2)
                    .foregroundColor(.secondary)
                Text("\(entry.totalCheckIns)")
                    .font(.caption2)
                    .fontWeight(.semibold)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .padding()
        .widgetURL(URL(string: "dieorlive://home?homeWidget"))
    }
}

struct DieOrLiveWidget: Widget {
    let kind: String = "DieOrLiveWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: DieOrLiveProvider()) { entry in
            DieOrLiveWidgetEntryView(entry: entry)
        }
        .configurationDisplayName("Die or Live")
        .description("Điểm danh hôm nay, streak và tổng lần điểm danh.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

#Preview(as: .systemSmall) {
    DieOrLiveWidget()
} timeline: {
    DieOrLiveEntry(
        date: Date(),
        checkedInToday: true,
        streak: 7,
        totalCheckIns: 42,
        userName: "User",
        daysLived: 1000
    )
}
