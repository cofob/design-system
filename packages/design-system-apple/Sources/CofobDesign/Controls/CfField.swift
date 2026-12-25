import SwiftUI

/// A label, a hint, and an error for a control that has none, such as a stock `DatePicker`.
///
/// Give the control the same label. The field hides it, and assistive apps read it.
public struct CfField<Content: View>: View {
  let label: LocalizedStringResource
  let hint: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let required: Bool
  let content: Content

  public init(
    _ label: LocalizedStringResource, hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil, required: Bool = false, @ViewBuilder content: () -> Content
  ) {
    self.label = label
    self.hint = hint
    _error = CfFieldError(error)
    self.required = required
    self.content = content()
  }

  public var body: some View {
    CfFieldScaffold(hint: hint, error: error, hidesMessage: false) {
      content
        .labelsHidden()
        // A stock picker draws its text with the tint.
        .tint(CfColor(token: \.accent))
        .environment(\.cfIsInvalid, $error)
    } label: {
      CfFieldLabel(text: label, required: required)
    }
    .cfGroupAccessibility(label, required: required)
  }
}

/// Several controls in one line with one label. Each control also needs its own name.
public struct CfFieldRow<Content: View, Action: View>: View {
  let label: LocalizedStringResource
  let hint: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let content: Content
  let action: Action

  @Environment(\.cfMetrics) private var metrics

  /// - Parameter action: A button at the end of the line.
  public init(
    _ label: LocalizedStringResource, hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil, @ViewBuilder content: () -> Content,
    @ViewBuilder action: () -> Action = { EmptyView() }
  ) {
    self.label = label
    self.hint = hint
    _error = CfFieldError(error)
    self.content = content()
    self.action = action()
  }

  public var body: some View {
    // The controls keep the environment that they have here.
    let content =
      content
      .environment(\.cfIsInvalid, $error)
      .environment(\.cfIsInFieldRow, true)
      .environment(\.cfFormError, nil)
      .environment(\.cfFieldColumns, nil)
      .environment(\.cfHidesLabels, false)
    Group(subviews: content) { controls in
      CfFieldScaffold(hint: hint, error: error, hidesMessage: false, controlCount: controls.count) {
        HStack(spacing: metrics.space2) {
          HStack(spacing: metrics.space2) { controls }.frame(maxWidth: .infinity, alignment: .leading)
          action
        }
      } label: {
        CfFieldLabel(text: label)
      }
      .cfGroupAccessibility(label)
    }
  }
}

extension EnvironmentValues {
  @Entry var cfIsInFieldRow = false
}
