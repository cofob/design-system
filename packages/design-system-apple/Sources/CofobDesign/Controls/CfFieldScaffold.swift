import SwiftUI

/// The label, the control, and the message of a field. It announces a new error.
struct CfFieldScaffold<Label: View, Control: View, Footer: View>: View {
  let hint: LocalizedStringResource?
  let error: LocalizedStringResource?
  let showsFooter: Bool
  /// The control has the message as its hint. A stock slider of the Mac ignores a hint.
  let hidesMessage: Bool
  @ViewBuilder let control: Control
  @ViewBuilder let label: Label
  /// Content after the message, such as a counter.
  @ViewBuilder let footer: Footer

  @Environment(\.cfMetrics) private var metrics

  init(
    hint: LocalizedStringResource?, error: LocalizedStringResource?, showsFooter: Bool = false,
    hidesMessage: Bool = true,
    @ViewBuilder control: () -> Control, @ViewBuilder label: () -> Label,
    @ViewBuilder footer: () -> Footer = { EmptyView() }
  ) {
    self.hint = hint
    self.error = error
    self.showsFooter = showsFooter
    self.hidesMessage = hidesMessage
    self.control = control()
    self.label = label()
    self.footer = footer()
  }

  var body: some View {
    VStack(alignment: .leading, spacing: metrics.space1_5) {
      label
      control
      if message != nil || showsFooter {
        HStack(alignment: .firstTextBaseline, spacing: metrics.space2) {
          if let message { CfFieldMessage(message, isError: error != nil).accessibilityHidden(hidesMessage) }
          if showsFooter { footer }
        }
      }
    }
    .onChange(of: error) {
      if let error { AccessibilityNotification.Announcement(String(localized: error)).post() }
    }
  }

  private var message: LocalizedStringResource? { error ?? hint }
}

/// The visible label of a field. The control has the same text as its name.
struct CfFieldLabel: View {
  let text: LocalizedStringResource
  var required = false

  var body: some View {
    Text(required ? "\(Text(text)) *" : "\(Text(text))")
      .cfFont(\.fontMd, weight: .semibold)
      .foregroundStyle(.cf(\.textStrong))
      .accessibilityHidden(true)
  }
}

extension View {
  /// The name and the description of a control for assistive apps.
  func cfFieldAccessibility(
    _ label: LocalizedStringResource, required: Bool = false, message: LocalizedStringResource?
  ) -> some View {
    accessibilityLabel(required ? Text("\(Text(label)), required", bundle: .module) : Text(label))
      .accessibilityHint(message.map { Text($0) } ?? Text(verbatim: ""))
  }
}
