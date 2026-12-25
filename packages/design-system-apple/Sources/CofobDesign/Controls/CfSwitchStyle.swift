import SwiftUI

/// The look of a switch: `Toggle("Build notifications", isOn: $on).toggleStyle(.cfSwitch())`.
///
/// A second `Text` in the label is the description.
public struct CfSwitchStyle: ToggleStyle {
  let size: CfControlSize
  let error: LocalizedStringResource?

  public func makeBody(configuration: Configuration) -> some View {
    CfSwitch(size: size, error: error, configuration: configuration)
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
  let error: LocalizedStringResource?
  let configuration: ToggleStyleConfiguration

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    VStack(alignment: .leading, spacing: metrics.space1) {
      Group {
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
      .accessibilityHint(error.map { Text($0) } ?? Text(verbatim: ""))
      if let error { CfFieldMessage(error, isError: true).accessibilityHidden(true) }
    }
    // Without it the message makes a second element around the switch.
    .accessibilityElement(children: .combine)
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
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.isFocused) private var isFocused
  @ScaledMetric(relativeTo: .body) private var textScale = 1.0

  var body: some View {
    // Centers the track on the first line of the label.
    let baselineOffset = metrics.icon4_5 * 0.28 * scale
    HStack(alignment: .firstTextBaseline, spacing: metrics.space2) {
      track.alignmentGuide(.firstTextBaseline) { $0[VerticalAlignment.center] + baselineOffset }
      VStack(alignment: .leading, spacing: metrics.space0_5) {
        Group(subviews: label) { parts in
          parts.first
          ForEach(parts.dropFirst()) { part in
            part.cfFont(\.fontSm).foregroundStyle(.cf(\.textMuted))
          }
        }
      }
      .cfFont(size.font)
      .foregroundStyle(.cf(\.text))
    }
    .frame(minHeight: metrics.targetSize)
    .compositingGroup()
    .opacity(isEnabled ? 1 : 0.52)
    .cfTarget()
    .contentShape(.rect)
  }

  private var track: some View {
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

  private var scale: Double {
    // A larger track leaves too little width for the label.
    let textScale = min(textScale, 1.5)
    return switch size {
    case .sm: 0.875 * textScale
    case .md: textScale
    case .lg: 1.25 * textScale
    }
  }
}
