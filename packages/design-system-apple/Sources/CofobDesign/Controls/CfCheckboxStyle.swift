import SwiftUI

/// The look of a checkbox: `Toggle("Include drafts", isOn: $drafts).toggleStyle(.cfCheckbox())`.
///
/// A second `Text` in the label is the description. `Toggle(_:sources:isOn:)` has the mixed state.
/// A link in the label opens with a click or a tap, but assistive apps do not get it as an element, also in the
/// stock checkbox. Show the same `Link` next to the checkbox too.
public struct CfCheckboxStyle: ToggleStyle {
  let size: CfControlSize
  let error: LocalizedStringResource?

  public func makeBody(configuration: Configuration) -> some View {
    CfCheckbox(size: size, error: CfFieldError(error), configuration: configuration)
  }
}

extension ToggleStyle where Self == CfCheckboxStyle {
  /// - Parameter error: A message under the checkbox.
  public static func cfCheckbox(
    size: CfControlSize = .md, error: LocalizedStringResource? = nil
  ) -> CfCheckboxStyle {
    CfCheckboxStyle(size: size, error: error)
  }
}

private struct CfCheckbox: View {
  let size: CfControlSize
  @CfFieldError var error: LocalizedStringResource?
  let configuration: ToggleStyleConfiguration

  @Environment(\.cofobTheme) private var theme

  init(size: CfControlSize, error: CfFieldError, configuration: ToggleStyleConfiguration) {
    self.size = size
    _error = error
    self.configuration = configuration
  }

  var body: some View {
    CfToggleMessage(error: error) {
      if theme.style == .system && CfPlatform.hasStockChoices {
        Toggle(configuration)
          .cfStockCheckbox()
          .cfFont(size.font)
          // A foreground style also fills the box.
          .controlSize(CfPlatform.controlSize(size, density: theme.density))
      } else {
        Button {
          configuration.isOn.toggle()
        } label: {
          configuration.label
        }
        .buttonStyle(CheckboxButtonStyle(size: size, state: state))
        .focusEffectDisabled()
        .accessibilityRemoveTraits(.isButton)
        .accessibilityAddTraits(.isToggle)
        .accessibilityValue(Text(verbatim: state == .mixed ? "2" : state == .on ? "1" : "0"))
      }
    }
  }

  private var state: CfChoiceMark.State {
    configuration.isMixed ? .mixed : configuration.isOn ? .on : .off
  }
}

private struct CheckboxButtonStyle: ButtonStyle {
  let size: CfControlSize
  let state: CfChoiceMark.State

  func makeBody(configuration: Configuration) -> some View {
    CheckboxBody(size: size, state: state, label: configuration.label)
  }
}

private struct CheckboxBody: View {
  let size: CfControlSize
  let state: CfChoiceMark.State
  let label: ButtonStyleConfiguration.Label

  @Environment(\.isFocused) private var isFocused

  var body: some View {
    CfChoiceLabel(size: size, label: label) {
      CfChoiceMark(shape: .checkbox, state: state, scale: $0, isFocused: isFocused)
    }
    // A link in the label would be an element without a name. The same modifiers on the button would hide the
    // focus from assistive apps.
    .accessibilityElement(children: .ignore)
    .accessibilityLabel { _ in label }
  }
}

/// The error under a checkbox or a switch. The control reads it as its hint.
struct CfToggleMessage<Control: View>: View {
  let error: LocalizedStringResource?
  @ViewBuilder let control: Control

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfIsInFieldRow) private var isInFieldRow

  var body: some View {
    VStack(alignment: .leading, spacing: metrics.space1) {
      control.accessibilityHint(error.map { Text($0) } ?? Text(verbatim: ""))
      if let error { CfFieldMessage(error, isError: true).accessibilityHidden(true) }
    }
    // The box of the next control must not look like a part of this label.
    .padding(.trailing, isInFieldRow ? metrics.space2 : 0)
    .cfAnnounces(error)
  }
}
