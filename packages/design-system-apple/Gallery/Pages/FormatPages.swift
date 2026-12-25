import CofobDesign
import SwiftUI

struct FormatNumberPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        Text(1_284_300, format: .number)
      }
      Example("Format") {
        VStack(alignment: .leading, spacing: 8) {
          Text("Views: \(1_284_300, format: .number.notation(.compactName))")
          Text("Uptime: \(0.9997, format: .percent.precision(.fractionLength(2)))")
          Text("Price: \(12.5, format: .currency(code: "EUR"))")
        }
      }
      Example("Locale") {
        Text(1_284_300.5, format: .number).environment(\.locale, Locale(identifier: "de"))
      }
    }
  }
}

struct FormatBytesPage: View {
  private let size = Measurement(value: 1_536_000, unit: UnitInformationStorage.bytes)
  private let mebibytes = Measurement<UnitInformationStorage>.FormatStyle.measurement(
    width: .abbreviated, usage: .asProvided, numberFormatStyle: .number.precision(.fractionLength(0...1)))

  var body: some View {
    Examples {
      Example("Basic") {
        Text(1_536_000, format: .byteCount(style: .decimal))
      }
      Example("Units") {
        VStack(alignment: .leading, spacing: 8) {
          Text("Decimal: \(1_536_000, format: .byteCount(style: .decimal))")
          Text("Binary: \(size.converted(to: .mebibytes), format: mebibytes)")
        }
      }
      Example("Locale") {
        Text(1_536_000, format: .byteCount(style: .decimal)).environment(\.locale, Locale(identifier: "fr"))
      }
    }
  }
}

struct RelativeTimePage: View {
  /// The time of the page in the snapshots does not matter, because the dates are relative to now.
  private let backup = Date.now.addingTimeInterval(-3 * 86_400 - 60)
  private let deployment = try! Date("2026-12-20T12:00:00Z", strategy: .iso8601)
  private let now = try! Date("2026-12-23T15:04:00Z", strategy: .iso8601)

  var body: some View {
    Examples {
      Example("Basic") {
        // The text changes with the clock.
        Text("Last backup: \(.currentDate, format: Date.AnchoredRelativeFormatStyle(anchor: backup))")
          .help(Text(backup, format: .dateTime))
      }
      Example("Time of the request") {
        Text("Last deployment: \(now, format: Date.AnchoredRelativeFormatStyle(anchor: deployment))")
      }
      Example("Locale and time zone") {
        VStack(alignment: .leading, spacing: 8) {
          Text(now, format: Date.AnchoredRelativeFormatStyle(anchor: deployment))
          Text(deployment, format: Date.FormatStyle(date: .long, time: .shortened))
        }
        .environment(\.locale, Locale(identifier: "de"))
        .environment(\.timeZone, TimeZone(identifier: "Europe/Berlin")!)
      }
    }
  }
}
