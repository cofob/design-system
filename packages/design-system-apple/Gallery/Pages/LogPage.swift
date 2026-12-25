import CofobDesign
import SwiftUI

struct LogPage: View {
  private let lines = [
    CfLogLine(id: 1, "Listening on port 8080", time: time("08:41:07"), level: "info"),
    CfLogLine(id: 2, "Connected to the database", time: time("08:41:09"), level: "debug"),
    CfLogLine(id: 3, "The queue has 1200 jobs", time: time("08:42:30"), level: "warn"),
    CfLogLine(id: 4, "Could not send the email to anna@example.com", time: time("08:42:31"), level: "error"),
  ]
  private let output = [
    CfLogLine(id: 1, "> npm run build", tone: .muted),
    CfLogLine(id: 2, "Built 214 files in 3 s"),
    CfLogLine(id: 3, "The image cover.png is larger than 1 MB", tone: .warning),
    CfLogLine(id: 4, "> npm run deploy", tone: .muted),
    CfLogLine(id: 5, "The token has expired", tone: .danger),
  ]
  private let history = (1...10_000).map { CfLogLine(id: $0, "Checked page \($0)") }

  @State private var count = 12

  var body: some View {
    Examples {
      Example("Basic") {
        CfLog("Server log", lines: lines)
      }
      Example("New lines") {
        VStack(alignment: .leading, spacing: 16) {
          CfLog(
            "Copied files", lines: (1...count).map { CfLogLine(id: $0, "Copied file \($0)") }, maxHeight: 160)
          Button("Copy a file") { count += 1 }.buttonStyle(.cf())
        }
      }
      Example("Search") {
        CfLog("Log with search results", lines: lines, query: "email")
      }
      Example("Command output") {
        CfPanel("Console", scrollable: false, padded: false) {
          CfLog("Output", lines: output, announces: true, maxHeight: nil)
        }
        .frame(height: 224)
      }
      Example("10,000 lines") {
        CfLog("Checked pages", lines: history, maxHeight: 160)
      }
      Example("Locale and time zone") {
        CfLog("گزارش سرور", lines: [CfLogLine(id: 1, "سرور شروع به کار کرد", time: Self.time("08:41:07"))])
          .environment(\.locale, Locale(identifier: "fa"))
          .environment(\.layoutDirection, .rightToLeft)
          .environment(\.timeZone, TimeZone(identifier: "Asia/Tehran")!)
      }
    }
  }

  private static func time(_ value: String) -> Date {
    try! Date("2026-07-14T\(value)Z", strategy: .iso8601)
  }
}
