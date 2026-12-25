import SwiftUI

/// The look of a switch: `Toggle("Build notifications", isOn: $on).toggleStyle(.cfSwitch())`.
///
/// A second `Text` in the label is the description.
public struct CfSwitchStyle: ToggleStyle {
  let size: CfControlSize
  let error: LocalizedStringResource?

  public func makeBody(configuration: Configuration) -> some View {
    CfSwitch(size: size, error: CfFieldError(error), configuration: configuration)
  }
}

extension ToggleStyle where Self == CfSwitchStyle {
  /// - Parameter error: A message under the switch.
  public static func cfSwitch(
    size: CfControlSize = .md, error: LocalizedStringResource? = nil
  ) -> CfSwitchStyle {
    CfSwitchStyle(size: size, error: error)
  }
}

private struct CfSwitch: View {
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
      switch theme.style {
      case .cofob:
        Button {
          configuration.isOn.toggle()
        } label: {
          configuration.label
        }
        .buttonStyle(CofobSwitchStyle(size: size, isOn: configuration.isOn))
        .focusEffectDisabled()
        // The stock switch as a representation exposes its texts as elements at wrong positions.
        .accessibilityRemoveTraits(.isButton)
        .accessibilityAddTraits(.isToggle)
        .accessibilityValue(Text(verbatim: configuration.isOn ? "1" : "0"))
      case .system:
        Toggle(configuration)
          .toggleStyle(.switch)
          .foregroundStyle(.cf(\.text), .cf(\.textMuted))
          .controlSize(CfPlatform.controlSize(size, density: theme.density))
          .cfTarget()
          .cfTargetTap { configuration.isOn.toggle() }
      }
    }
    #if os(iOS)
      // Without it the message makes a second element around the switch.
      .accessibilityElement(children: .combine)
    #endif
  }
}

private struct CofobSwitchStyle: ButtonStyle {
  let size: CfControlSize
  let isOn: Bool

  func makeBody(configuration: Configuration) -> some View {
    CofobSwitchBody(size: size, isOn: isOn, label: configuration.label)
  }
}

private struct CofobSwitchBody: View {
  let size: CfControlSize
  let isOn: Bool
  let label: ButtonStyleConfiguration.Label

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isFocused) private var isFocused

  var body: some View { CfChoiceLabel(size: size, label: label, mark: track) }

  private func track(_ scale: Double) -> some View {
    let height = (metrics.icon4_5 + 4) * scale
    let thumb = (metrics.icon4_5 - 2) * scale
    return Capsule(style: .circular)
      .fill(.cf(isOn ? \.accent : \.surfaceMuted))
      .strokeBorder(.cf(isOn ? \.accent : \.borderStrong))
      .overlay(alignment: isOn ? .trailing : .leading) {
        Circle()
          .fill(.cf(isOn ? \.accentContrast : \.textSubtle))
          .frame(width: thumb, height: thumb)
          .padding(.horizontal, (height - thumb) / 2)
      }
      .frame(width: (metrics.icon4_5 * 2 + 4) * scale, height: height)
      .cfFocusRing(isFocused, cornerRadius: height / 2)
      .cfAnimation(.cfNormal, value: isOn)
  }
}
