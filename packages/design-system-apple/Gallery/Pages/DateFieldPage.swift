import CofobDesign
import SwiftUI

struct DateFieldPage: View {
  @State private var start: Date?
  @State private var delivery = Self.date(2026, 8, 10)
  @State private var birthday = Self.date(2030, 1, 1)
  @State private var sizes: [Date?] = [nil, nil, nil]
  @State private var checkIn = Self.date(2026, 8, 10)
  @State private var checkOut = Self.date(2026, 8, 14)

  var body: some View {
    Examples(maxWidth: 360) {
      Example("Basic") {
        CfDateField("Start date", date: $start)
      }
      Example("Range and hint") {
        CfDateField(
          "Delivery date", date: $delivery, min: Self.date(2026, 8, 3), max: Self.date(2026, 8, 28),
          hint: "From 3 to 28 August 2026.", required: true)
      }
      Example("With an error") {
        CfDateField("Date of birth", date: $birthday, error: "Enter a date in the past.")
      }
      Example("Sizes") {
        CfDateField("Small", date: $sizes[0], size: .sm)
        CfDateField("Medium", date: $sizes[1], size: .md)
        CfDateField("Large", date: $sizes[2], size: .lg)
      }
      Example("Start and end") {
        CfDateField("Check-in", date: $checkIn, required: true)
        CfDateField("Check-out", date: $checkOut, prompt: "Choose the last day", min: checkIn)
      }
    }
    // The dates below are in the time zone of the device.
    .environment(\.timeZone, .current)
    .onChange(of: checkIn) {
      if let checkIn, let end = checkOut, end < checkIn { checkOut = checkIn }
    }
  }

  private static func date(_ year: Int, _ month: Int, _ day: Int) -> Date? {
    Calendar.current.date(from: DateComponents(year: year, month: month, day: day, hour: 12))
  }
}
