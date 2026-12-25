import CofobDesign
import SwiftUI

struct CalendarPage: View {
  private static func day(_ text: String) -> Date { try! Date("\(text)T00:00:00Z", strategy: .iso8601) }

  private let times: [Date: LocalizedStringKey] = [
    day("2026-07-02"): "3 h 20 min", day("2026-07-09"): "5 h 05 min", day("2026-07-14"): "1 h 45 min",
    day("2026-07-21"): "4 h 10 min",
  ]

  @State private var basic: Date? = day("2026-07-14")
  @State private var content: Date?
  @State private var limits: Date?
  @State private var controlled: Date? = day("2026-07-14")
  @State private var month = day("2026-07-01")
  @State private var locale: Date?

  var body: some View {
    Examples {
      Example("Basic") {
        CfCalendar(selection: $basic)
      }
      Example("Content of days") {
        CfCalendar(
          selection: $content, initialMonth: Self.day("2026-07-01"), today: Self.day("2026-07-15"),
          details: { date in times[date].map { Text($0) } })
      }
      Example("Limits and disabled days") {
        CfCalendar(
          selection: $limits, min: Self.day("2026-07-06"), max: Self.day("2026-08-14"),
          today: Self.day("2026-07-06"), isDateEnabled: { !isWeekend($0) })
      }
      Example("Controlled") {
        VStack(alignment: .leading, spacing: 16) {
          CfCalendar(selection: $controlled, month: $month)
          Text("Day \(text(controlled, "yyyy-MM-dd")), month \(text(month, "yyyy-MM"))")
          Button("Show 14 July") {
            controlled = Self.day("2026-07-14")
            month = Self.day("2026-07-01")
          }
          .buttonStyle(.cf())
        }
      }
      Example("Locale") {
        CfCalendar(selection: $locale, initialMonth: Self.day("2026-07-01"), firstDayOfWeek: .sunday)
          .environment(\.locale, Locale(identifier: "pt-BR"))
      }
    }
    .environment(\.timeZone, .gmt)
  }

  private func isWeekend(_ date: Date) -> Bool {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = .gmt
    return calendar.isDateInWeekend(date)
  }

  private func text(_ date: Date?, _ format: String) -> String {
    let formatter = DateFormatter()
    formatter.locale = Locale(identifier: "en_US_POSIX")
    formatter.timeZone = .gmt
    formatter.dateFormat = format
    return date.map(formatter.string) ?? ""
  }
}
