import SwiftUI

/// A topic or a filter: `CfTag("design")`.
///
/// With `onRemove` it has a cross, and a press on the tag removes it.
public struct CfTag: View {
  let text: LocalizedStringResource
  let tone: CfTone
  let size: CfControlSize
  let removeLabel: LocalizedStringResource?
  let onRemove: (() -> Void)?

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled

  /// - Parameter removeLabel: The name of the button for assistive apps. The default is "Remove" and the text.
  public init(
    _ text: LocalizedStringResource, tone: CfTone = .neutral, size: CfControlSize = .md,
    removeLabel: LocalizedStringResource? = nil, onRemove: (() -> Void)? = nil
  ) {
    self.text = text
    self.tone = tone
    self.size = size
    self.removeLabel = removeLabel
    self.onRemove = onRemove
  }

  public var body: some View {
    if let onRemove {
      Button(action: onRemove) {
        HStack(spacing: metrics.space1) {
          Text(text)
          Image(systemName: "xmark").imageScale(.small)
        }
        .modifier(CfTagFace(tone: tone, size: size))
        .opacity(isEnabled ? 1 : 0.55)
        .cfTarget()
        .contentShape(.rect)
      }
      .buttonStyle(.plain)
      .accessibilityLabel(
        removeLabel.map { Text($0) } ?? Text("Remove \(String(localized: text))", bundle: .module))
    } else {
      Text(text).modifier(CfTagFace(tone: tone, size: size))
    }
  }
}

private struct CfTagFace: ViewModifier {
  let tone: CfTone
  let size: CfControlSize

  func body(content: Content) -> some View {
    content
      .modifier(CfPill(size: size))
      .foregroundStyle(.cf(tone.softText))
      .background(.cf(tone.surface), in: .capsule)
  }
}
