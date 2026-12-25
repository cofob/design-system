import SwiftUI

/// How a person copies a code.
public enum CfCodeCopy: String, Sendable, CaseIterable {
  /// A button after the code.
  case button
  /// A button that is visible while the pointer is over the code. Touch devices always show it.
  case hover
  /// The code itself is the button.
  case click
}

/// A short code that a person can copy. For code in a sentence without a button use `Text.cfCode()`.
public struct CfCode: View {
  let code: String
  let copyable: CfCodeCopy
  let copyValue: String
  let labels: CfCopyLabels
  let resetAfter: Duration
  let onStateChange: (CfCopyState) -> Void

  @Environment(\.cfMetrics) private var metrics
  @State private var isHovered = false

  /// - Parameter copyValue: The text to copy if it is not the visible code.
  public init(
    _ code: String, copyable: CfCodeCopy = .button, copyValue: String? = nil,
    labels: CfCopyLabels = CfCopyLabels(), resetAfter: Duration = .seconds(1.8),
    onStateChange: @escaping (CfCopyState) -> Void = { _ in }
  ) {
    self.code = code
    self.copyable = copyable
    self.copyValue = copyValue ?? code
    self.labels = labels
    self.resetAfter = resetAfter
    self.onStateChange = onStateChange
  }

  public var body: some View {
    CfCopyAction(value: copyValue, labels: labels, resetAfter: resetAfter, onStateChange: onStateChange) {
      state, copy in
      if copyable == .click {
        Button(action: copy) {
          HStack(alignment: .firstTextBaseline, spacing: 2) {
            text
            icon(state)
          }
        }
        .buttonStyle(CodeButtonStyle(background: \.surfaceMuted, tone: state.tone))
        .accessibilityLabel(Text("\(Text(verbatim: code)), \(labels.text(state))"))
      } else {
        HStack(alignment: .firstTextBaseline, spacing: 0) {
          text.background(.cf(\.surfaceMuted), in: .rect(cornerRadius: metrics.radiusXs))
          Button(action: copy) { icon(state).frame(width: 24).padding(.leading, -4).padding(.trailing, -5) }
            .buttonStyle(
              CodeButtonStyle(
                background: \.transparent, tone: state.tone,
                isHidden: copyable == .hover && CfPlatform.hasPointer && !isHovered && state == .idle)
            )
            .accessibilityLabel(labels.text(state))
        }
        .onHover { isHovered = $0 }
      }
    }
    .focusEffectDisabled()
  }

  private var text: some View {
    Text(verbatim: code)
      .cfMonoFont(\.fontMd, scale: 0.9)
      .foregroundStyle(.cf(\.text))
      // The line height of the sentence around it would make the box higher below the text.
      .lineHeight(nil)
      .padding(.horizontal, metrics.space1)
      .padding(.vertical, metrics.space0_5)
  }

  private func icon(_ state: CfCopyState) -> some View {
    Image(systemName: state.icon).cfFont(\.fontXs, weight: .semibold)
  }
}

private struct CodeButtonStyle: ButtonStyle {
  let background: CfColor.Token
  let tone: CfTone?
  var isHidden = false

  func makeBody(configuration: Configuration) -> some View {
    CodeButtonBody(background: background, tone: tone, isHidden: isHidden, label: configuration.label)
  }
}

private struct CodeButtonBody: View {
  let background: CfColor.Token
  let tone: CfTone?
  let isHidden: Bool
  let label: ButtonStyleConfiguration.Label

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isFocused) private var isFocused
  @State private var isHovered = false

  var body: some View {
    label
      .foregroundStyle(.cf(tone?.text ?? (isHovered || isFocused ? \.accent : \.textMuted)))
      .padding(.trailing, background == \CfPalette.transparent ? 0 : metrics.space1_5)
      .background(.cf(background), in: .rect(cornerRadius: metrics.radiusXs))
      .cfFocusRing(isFocused, cornerRadius: metrics.radiusXs)
      .opacity(isHidden && !isFocused ? 0 : 1)
      .cfTarget()
      .contentShape(.rect)
      .onHover { isHovered = $0 }
  }
}
