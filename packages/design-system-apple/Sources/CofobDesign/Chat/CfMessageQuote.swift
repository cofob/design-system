import SwiftUI

/// A short view of another message, in an answer or above a `CfMessageComposer`:
///
/// ```swift
/// CfMessageQuote("Ada", text: "Can you bring the map?", onOpen: { show(message) })
/// ```
public struct CfMessageQuote<Leading: View>: View {
  let author: String
  let text: String
  let removeLabel: LocalizedStringResource?
  let onOpen: (() -> Void)?
  let onRemove: (() -> Void)?
  let leading: Leading

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.dynamicTypeSize) private var typeSize

  /// - Parameters:
  ///   - removeLabel: The name of the button for assistive apps, "Remove the quote" by default.
  ///   - onOpen: For example, shows the message.
  ///   - onRemove: Adds a button that removes the quote.
  ///   - leading: A small picture.
  public init(
    _ author: String, text: String, removeLabel: LocalizedStringResource? = nil, onOpen: (() -> Void)? = nil,
    onRemove: (() -> Void)? = nil, @ViewBuilder leading: () -> Leading = { EmptyView() }
  ) {
    self.author = author
    self.text = text
    self.removeLabel = removeLabel
    self.onOpen = onOpen
    self.onRemove = onRemove
    self.leading = leading()
  }

  public var body: some View {
    HStack(spacing: 0) {
      if let onOpen {
        Button(action: onOpen) { content.cfTarget() }
          .buttonStyle(QuoteButtonStyle())
          .focusEffectDisabled()
      } else {
        content.accessibilityElement(children: .combine)
      }
      if let onRemove {
        Spacer(minLength: 0)
        Button(action: onRemove) {
          Label {
            removeLabel.map { Text($0) } ?? Text("Remove the quote", bundle: .module)
          } icon: {
            Image(systemName: "xmark")
          }
        }
        .buttonStyle(.cfIcon(.ghost, size: .sm))
      }
    }
    .background {
      // Transparent, because a message can have the soft accent color itself. More color is too much for the contrast
      // of the name there.
      Rectangle().fill(.cf(\.accent)).opacity(0.08)
        .overlay(alignment: .leading) { Rectangle().fill(.cf(\.accent)).frame(width: 3) }
    }
    .clipShape(.rect(cornerRadius: metrics.radiusMd))
  }

  private var content: some View {
    HStack(spacing: metrics.space2) {
      if Leading.self != EmptyView.self {
        leading
          .frame(width: metrics.space8, height: metrics.space8)
          .clipShape(.rect(cornerRadius: metrics.radiusSm))
      }
      VStack(alignment: .leading, spacing: 0) {
        Text(verbatim: author).cfFont(\.fontSm, weight: .semibold).foregroundStyle(.cf(\.accent))
        Text(verbatim: text).cfFont(\.fontSm).foregroundStyle(.cf(\.text))
      }
      .lineLimit(typeSize.isAccessibilitySize ? 4 : 1)
    }
    .padding(.horizontal, metrics.space3)
    .padding(.vertical, metrics.space1_5)
  }
}

private struct QuoteButtonStyle: ButtonStyle {
  func makeBody(configuration: Configuration) -> some View { QuoteButton(configuration: configuration) }
}

/// Pressed, the background becomes lighter. A transparent text or more accent color has not enough contrast.
private struct QuoteButton: View {
  let configuration: ButtonStyleConfiguration

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isFocused) private var isFocused

  var body: some View {
    configuration.label
      .background { Rectangle().fill(.cf(\.surfaceRaised)).opacity(configuration.isPressed ? 0.5 : 0) }
      .contentShape(.rect)
      .cfFocusRing(isFocused, cornerRadius: metrics.radiusMd)
  }
}
