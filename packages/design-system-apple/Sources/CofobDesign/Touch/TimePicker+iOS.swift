#if os(iOS)
  import SwiftUI

  /// The wheels of the OS. `DatePicker` of SwiftUI has no step for the minutes.
  struct CfTimePicker: UIViewRepresentable {
    let label: LocalizedStringResource
    @Binding var time: Date
    let rules: CfTimeRules

    func makeUIView(context: Context) -> UIDatePicker {
      let picker = UIDatePicker()
      picker.datePickerMode = .time
      picker.preferredDatePickerStyle = .wheels
      picker.minuteInterval = rules.step
      picker.addAction(
        UIAction { [coordinator = context.coordinator, unowned picker] _ in
          coordinator.time.wrappedValue = picker.date
        }, for: .valueChanged)
      return picker
    }

    func updateUIView(_ picker: UIDatePicker, context: Context) {
      context.coordinator.time = $time
      let range = rules.range(on: time)
      picker.calendar = rules.calendar
      picker.locale = context.environment.locale
      picker.minimumDate = rules.min == nil ? nil : range.lowerBound
      picker.maximumDate = rules.max == nil ? nil : range.upperBound
      if picker.date != time { picker.date = time }
      picker.accessibilityLabel = String(localized: label)
    }

    func makeCoordinator() -> Coordinator { Coordinator(time: $time) }

    @MainActor final class Coordinator {
      var time: Binding<Date>
      init(time: Binding<Date>) { self.time = time }
    }
  }
#endif
