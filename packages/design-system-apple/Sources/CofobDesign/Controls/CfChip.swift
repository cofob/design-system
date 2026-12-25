import SwiftUI

/// A value in a field with several values, with a button that removes it.
struct CfChip: View {
  let label: String
  let removeLabel: LocalizedStringResource
  let remove: () -> Void

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled

  var body: some View {
    Button(action: remove) {
      HStack(spacing: metrics.space1) {
        Text(verbatim: label)
        Image(systemName: "xmark").imageScale(.small).foregroundStyle(.cf(\.textMuted))
      }
      .cfFont(\.fontSm)
      .foregroundStyle(.cf(\.text))
      .padding(.horizontal, metrics.space2)
      .padding(.vertical, metrics.controlPaddingBlockSm)
      .background(.cf(isEnabled ? \.surfaceMuted : \.surfaceRaised), in: .capsule)
      .overlay { if theme.style == .cofob { Capsule().strokeBorder(.cf(\.border)) } }
      .cfTarget()
      .contentShape(.rect)
    }
    .buttonStyle(.plain)
    .accessibilityLabel(Text(removeLabel))
  }
}

/// Chips in lines. The last view gets the space at the end of its line, or a new line if it is too short.
struct CfChipLayout: Layout {
  let gap: Double
  var minLastWidth = 64.0

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let width = proposal.width.map { $0.isFinite ? $0 : 320 } ?? 320
    return CGSize(width: width, height: frames(subviews, width: width).map(\.maxY).max() ?? 0)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    for (view, frame) in zip(subviews, frames(subviews, width: bounds.width)) {
      view.place(
        at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY),
        proposal: ProposedViewSize(frame.size))
    }
  }

  private func frames(_ subviews: Subviews, width: Double) -> [CGRect] {
    var frames: [CGRect] = []
    var lineStart = 0
    var x = 0.0
    var y = 0.0
    var height = 0.0
    /// Centers the views of a line.
    func endLine() {
      for index in lineStart..<frames.count {
        frames[index].origin.y = y + (height - frames[index].height) / 2
      }
      lineStart = frames.count
      y += height
      x = 0
      height = 0
    }
    for (index, view) in subviews.enumerated() {
      let isLast = index == subviews.count - 1
      var size = view.sizeThatFits(ProposedViewSize(width: width, height: nil))
      if isLast { size.width = minLastWidth }
      if x > 0 && x + size.width > width { endLine() }
      if isLast {
        size = view.sizeThatFits(ProposedViewSize(width: width - x, height: nil))
        size.width = width - x
      }
      frames.append(CGRect(origin: CGPoint(x: x, y: y), size: size))
      x += size.width + gap
      height = max(height, size.height)
    }
    endLine()
    return frames
  }
}
