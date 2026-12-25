#if os(macOS)
  import SwiftUI

  /// The field of the OS with a stepper.
  struct CfTimePicker: View {
    let label: LocalizedStringResource
    @Binding var time: Date
    let rules: CfTimeRules

    var body: some View {
      DatePicker(selection: $time, in: rules.range(on: time), displayedComponents: .hourAndMinute) {
        Text(label)
      }
      .datePickerStyle(.stepperField)
      .labelsHidden()
    }
  }
#endif
