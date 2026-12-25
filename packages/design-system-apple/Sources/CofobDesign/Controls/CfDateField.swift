import SwiftUI

/// A field that opens the calendar of the OS.
public struct CfDateField: View {
  let label: LocalizedStringResource
  @Binding var date: Date?
  let prompt: LocalizedStringResource?
  let min: Date?
  let max: Date?
  let size: CfControlSize
  let hint: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let required: Bool

  /// - Parameters:
  ///   - date: `nil` for an empty field. The first opening of the calendar selects today.
  ///   - required: Hides the button that clears the field.
  public init(
    _ label: LocalizedStringResource,
    date: Binding<Date?>,
    prompt: LocalizedStringResource? = nil,
    min: Date? = nil,
    max: Date? = nil,
    size: CfControlSize = .md,
    hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil,
    required: Bool = false
  ) {
    self.label = label
    _date = date
    self.prompt = prompt
    self.min = min
    self.max = max
    self.size = size
    self.hint = hint
    _error = CfFieldError(error)
    self.required = required
  }

  public var body: some View {
    CfMomentField(
      label: label, date: $date, prompt: prompt.map { Text($0) } ?? Text("Choose a date", bundle: .module),
      format: .dateTime.day().month().year(), systemImage: "calendar", size: size, hint: hint, error: error,
      isInvalid: $error,
      required: required, start: clamped(.now)
    ) { date in
      DatePicker(
        selection: date, in: (min ?? .distantPast)...(max ?? .distantFuture), displayedComponents: .date
      ) {
        Text(label)
      }
      .datePickerStyle(.graphical)
      .labelsHidden()
      .frame(minWidth: CfPlatform.calendarWidth)
    }
  }

  private func clamped(_ date: Date) -> Date {
    let earliest = Swift.max(date, min ?? date)
    return Swift.min(earliest, max ?? earliest)
  }
}

/// The part that `CfDateField` and `CfTimeField` share.
struct CfMomentField<Picker: View>: View {
  let label: LocalizedStringResource
  @Binding var date: Date?
  let prompt: Text
  let format: Date.FormatStyle
  let systemImage: String
  let size: CfControlSize
  let hint: LocalizedStringResource?
  let error: LocalizedStringResource?
  let isInvalid: Bool
  let required: Bool
  /// The value of an empty field after the picker opens.
  let start: Date
  @ViewBuilder let picker: (Binding<Date>) -> Picker

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.locale) private var locale
  @Environment(\.timeZone) private var timeZone
  @State private var isOpen = false

  var body: some View {
    CfFieldScaffold(hint: hint, error: error) {
      CfFieldButton(size: size, isInvalid: isInvalid, systemImage: systemImage) {
        open()
      } label: {
        value.monospacedDigit()
      }
      .cfFieldAccessibility(label, required: required, message: error ?? hint)
      .accessibilityValue(value)
      .cfFieldPopover(isPresented: $isOpen) {
        VStack(spacing: metrics.space2) {
          // Binding($date) stops the app if the field becomes empty while the picker is still visible.
          picker(
            Binding {
              date ?? start
            } set: {
              date = $0
            })
          HStack {
            if !required {
              Button {
                clear()
              } label: {
                Text("Clear", bundle: .module)
              }.buttonStyle(.cf(.ghost))
            }
            Spacer(minLength: metrics.space4)
            Button {
              isOpen = false
            } label: {
              Text("Done", bundle: .module)
            }.buttonStyle(.cf())
          }
        }
        .padding(metrics.space4)
      }
    } label: {
      CfFieldLabel(text: label, required: required).onTapGesture { open() }
    }
  }

  private var value: Text {
    guard let date else { return prompt.foregroundStyle(.cf(\.textSubtle)) }
    var format = format.locale(locale)
    format.timeZone = timeZone
    return Text(date, format: format)
  }

  private func open() {
    if date == nil { date = start }
    isOpen = true
  }

  private func clear() {
    isOpen = false
    date = nil
  }
}
