import SwiftUI

/// A field that opens a picker. It looks like a text field and works like a button.
struct CfFieldButton<Label: View>: View {
  let size: CfControlSize
  let isInvalid: Bool
  let systemImage: String
  let action: () -> Void
  @ViewBuilder let label: Label

  @Environment(\.cofobTheme) private var theme

  var body: some View {
    let button = Button(action: action) { CfFieldButtonLabel(systemImage: systemImage) { label } }
    switch theme.style {
    case .cofob:
      button.buttonStyle(CfFieldButtonStyle(size: size, isInvalid: isInvalid)).focusEffectDisabled()
    case .system:
      button
        .buttonStyle(.bordered)
        // Gray like a field, and not the accent color of a button.
        .tint(.secondary)
        .foregroundStyle(.cf(\.text))
        .cfFont(size.font)
        .controlSize(CfPlatform.controlSize(size, density: theme.density))
        .cfTarget()
        .cfTargetTap(action)
    }
  }
}

/// The value of the field and the symbol at its end.
struct CfFieldButtonLabel<Label: View>: View {
  let systemImage: String
  @ViewBuilder let label: Label

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    HStack(spacing: metrics.space2) {
      label.multilineTextAlignment(.leading).frame(maxWidth: .infinity, alignment: .leading)
      Image(systemName: systemImage)
        .imageScale(.small)
        .foregroundStyle(.cf(\.textMuted))
        .accessibilityHidden(true)
    }
  }
}

struct CfFieldButtonStyle: ButtonStyle {
  let size: CfControlSize
  let isInvalid: Bool

  func makeBody(configuration: Configuration) -> some View {
    Face(style: self, configuration: configuration)
  }

  private struct Face: View {
    let style: CfFieldButtonStyle
    let configuration: ButtonStyleConfiguration

    @Environment(\.cfMetrics) private var metrics
    @Environment(\.isFocused) private var isFocused

    var body: some View {
      configuration.label
        .padding(.vertical, style.size.paddingBlock(metrics))
        .cfFieldFace(
          size: style.size, isInvalid: style.isInvalid, isFocused: isFocused || configuration.isPressed
        )
        .cfTarget()
        .contentShape(.rect)
    }
  }
}

extension View {
  /// A popover next to the field. With large text the iPhone shows a sheet, because a popover has too little space.
  func cfFieldPopover(
    isPresented: Binding<Bool>, @ViewBuilder content: @escaping () -> some View
  ) -> some View {
    modifier(CfFieldPopover(isPresented: isPresented, popover: content))
  }
}

private struct CfFieldPopover<Popover: View>: ViewModifier {
  @Binding var isPresented: Bool
  @ViewBuilder let popover: () -> Popover

  @Environment(\.dynamicTypeSize) private var textSize

  func body(content: Content) -> some View {
    content.popover(isPresented: $isPresented) {
      popover()
        .presentationCompactAdaptation(textSize.isAccessibilitySize ? .sheet : .popover)
        .presentationDetents([.medium, .large])
    }
  }
}
