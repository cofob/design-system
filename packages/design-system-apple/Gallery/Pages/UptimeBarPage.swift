import CofobDesign
import SwiftUI

struct UptimeBarPage: View {
  private static let days: [CfUptimePeriod] = {
    let start = try! Date("2026-09-01T00:00:00Z", strategy: .iso8601)
    let style = Date.FormatStyle(locale: Locale(identifier: "en_GB"), timeZone: .gmt).day().month(.wide)
      .year()
    return (0..<90).map { index in
      let label = start.addingTimeInterval(Double(index) * 86_400).formatted(style)
      return switch index {
      case 0: CfUptimePeriod(label, status: "No data")
      case 41:
        CfUptimePeriod(
          label, status: "Degraded", tone: .warning, description: "slow responses for 25 minutes")
      case 72: CfUptimePeriod(label, status: "Down", tone: .danger, description: "14 minutes")
      default: CfUptimePeriod(label, status: "Operational", tone: .success)
      }
    }
  }()

  var body: some View {
    Examples {
      Example("Basic") {
        CfUptimeBar(
          "API",
          periods: [
            CfUptimePeriod("Monday", status: "Operational", tone: .success),
            CfUptimePeriod("Tuesday", status: "Operational", tone: .success),
            CfUptimePeriod("Wednesday", status: "Degraded", tone: .warning),
            CfUptimePeriod("Thursday", status: "Operational", tone: .success),
            CfUptimePeriod("Friday", status: "Down", tone: .danger),
            CfUptimePeriod("Saturday", status: "Operational", tone: .success),
            CfUptimePeriod("Sunday", status: "Operational", tone: .success),
          ])
      }
      Example("90 days") {
        CfUptimeBar("Website", periods: Self.days, valueLabel: "99.97%")
      }
      Example("Summary") {
        CfUptimeBar(
          "Database",
          periods: [
            CfUptimePeriod("09:00", status: "Operational", tone: .success),
            CfUptimePeriod("10:00", status: "Operational", tone: .success),
            CfUptimePeriod("11:00", status: "Maintenance", tone: .info),
            CfUptimePeriod("12:00", status: "Operational", tone: .success),
          ], summary: "One hour of maintenance today")
      }
    }
  }
}
