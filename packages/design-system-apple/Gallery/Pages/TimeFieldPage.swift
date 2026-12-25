import CofobDesign
import SwiftUI

struct TimeFieldPage: View {
  @State private var start: Date?
  @State private var appointment = Self.time(9, 30)
  @State private var closing = Self.time(7, 0)
  @State private var sizes: [Date?] = [nil, nil, nil]
  @State private var reminder = Self.time(18, 0)

  var body: some View {
    Examples(maxWidth: 360) {
      Example("Basic") {
        CfTimeField("Start time", time: $start)
      }
      Example("Range and step") {
        CfTimeField(
          "Appointment", time: $appointment, min: Self.time(9, 0), max: Self.time(17, 0), step: 15,
          hint: "From 9:00 to 17:00, every 15 minutes.")
      }
      Example("With an error") {
        CfTimeField("Closing time", time: $closing, error: "Enter a time after 8:00.", required: true)
      }
      Example("Sizes") {
        CfTimeField("Small", time: $sizes[0], size: .sm)
        CfTimeField("Medium", time: $sizes[1], size: .md)
        CfTimeField("Large", time: $sizes[2], size: .lg)
      }
      Example("Controlled") {
        CfTimeField("Reminder", time: $reminder, prompt: "No time")
        if let reminder {
          Text("Every day at \(reminder, format: .dateTime.hour().minute())")
        } else {
          Text("No reminder")
        }
      }
    }
    // The times below are in the time zone of the device.
    .environment(\.timeZone, .current)
  }

  private static func time(_ hour: Int, _ minute: Int) -> Date? {
    Calendar.current.date(from: DateComponents(year: 2026, month: 8, day: 10, hour: hour, minute: minute))
  }
}
