import SwiftUI

/// A field that opens the time picker of the OS.
///
/// The value is a `Date`. The control reads and changes only its hour and its minute, also for `min` and `max`.
public struct CfTimeField: View {
  let label: LocalizedStringResource
  @Binding var time: Date?
  let prompt: LocalizedStringResource?
  let min: Date?
  let max: Date?
  let step: Int
  let size: CfControlSize
  let hint: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let required: Bool

  /// - Parameters:
  ///   - time: `nil` for an empty field. The first opening of the picker selects the time now.
  ///   - step: The distance between two times in minutes, a divisor of 60.
  ///   - required: Hides the button that clears the field.
  public init(
    _ label: LocalizedStringResource,
    time: Binding<Date?>,
    prompt: LocalizedStringResource? = nil,
    min: Date? = nil,
    max: Date? = nil,
    step: Int = 1,
    size: CfControlSize = .md,
    hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil,
    required: Bool = false
  ) {
    self.label = label
    _time = time
    self.prompt = prompt
    self.min = min
    self.max = max
    self.step = step
    self.size = size
    self.hint = hint
    _error = CfFieldError(error)
    self.required = required
  }

  @Environment(\.calendar) private var calendar
  @Environment(\.timeZone) private var timeZone

  public var body: some View {
    CfMomentField(
      label: label, date: $time, prompt: prompt.map { Text($0) } ?? Text("Choose a time", bundle: .module),
      format: .dateTime.hour().minute(), systemImage: "clock", size: size, hint: hint, error: error,
      isInvalid: $error,
      required: required, start: rules.nearest(to: .now)
    ) { time in
      CfTimePicker(
        label: label,
        time: Binding {
          time.wrappedValue
        } set: {
          time.wrappedValue = rules.nearest(to: $0)
        }, rules: rules)
    }
  }

  private var rules: CfTimeRules {
    var calendar = calendar
    calendar.timeZone = timeZone
    return CfTimeRules(min: min, max: max, step: step, calendar: calendar)
  }
}

/// The times that a `CfTimeField` accepts.
struct CfTimeRules {
  let min: Date?
  let max: Date?
  let step: Int
  let calendar: Calendar

  private func minutes(_ date: Date) -> Int {
    calendar.component(.hour, from: date) * 60 + calendar.component(.minute, from: date)
  }

  private func date(_ minutes: Int, on day: Date) -> Date {
    calendar.date(bySettingHour: minutes / 60, minute: minutes % 60, second: 0, of: day) ?? day
  }

  /// The nearest time that fits the step, the minimum, and the maximum, on the same day.
  func nearest(to time: Date) -> Date {
    let lowest = min.map(minutes) ?? 0
    let highest = max.map(minutes) ?? 24 * 60 - 1
    let step = Swift.max(1, step)
    let rounded = Int((Double(minutes(time)) / Double(step)).rounded()) * step
    let first = (lowest + step - 1) / step * step
    let last = highest / step * step
    return date(Swift.min(Swift.max(rounded, first), last), on: time)
  }

  /// The limits on the day of a time.
  func range(on day: Date) -> ClosedRange<Date> {
    date(min.map(minutes) ?? 0, on: day)...date(max.map(minutes) ?? 24 * 60 - 1, on: day)
  }
}
