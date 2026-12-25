import SwiftUI

public enum CfSidePosition: String, Sendable, CaseIterable {
  case start, end
}

public enum CfNarrowSide: String, Sendable, CaseIterable {
  case stacked, hidden
}

/// Content with a narrow side. Below a width of 704 pt they are one below the other.
///
/// For a window with a sidebar use `NavigationSplitView`. For a side that stays in place, scroll the content only.
public struct CfSplit<Content: View, Side: View>: View {
  let sidePosition: CfSidePosition
  let sideWidth: Double?
  let gap: CfGap
  let narrowSide: CfNarrowSide
  let content: Content
  let side: Side

  @Environment(\.cfMetrics) private var metrics
  @State private var isWide = true

  /// - Parameter sideWidth: 224 pt by default.
  public init(
    sidePosition: CfSidePosition = .start, sideWidth: Double? = nil, gap: CfGap = .lg,
    narrowSide: CfNarrowSide = .stacked, @ViewBuilder content: () -> Content,
    @ViewBuilder side: () -> Side
  ) {
    self.sidePosition = sidePosition
    self.sideWidth = sideWidth
    self.gap = gap
    self.narrowSide = narrowSide
    self.content = content()
    self.side = side()
  }

  public var body: some View {
    let width = sideWidth ?? 224 * metrics.densityScale
    SideLayout(gap: gap.block(metrics), sideIndex: sidePosition == .start ? 0 : 1, sideWidth: { _ in width })
    {
      if sidePosition == .start { sideColumn }
      column { content }
      if sidePosition == .end { sideColumn }
    }
    .onGeometryChange(for: Bool.self) {
      $0.size.width >= SideLayout.minimumWidth
    } action: {
      isWide = $0
    }
  }

  @ViewBuilder private var sideColumn: some View {
    if isWide || narrowSide == .stacked { column { side } }
  }

  private func column(@ViewBuilder _ content: () -> some View) -> some View {
    VStack(alignment: .leading, spacing: 0, content: content).frame(maxWidth: .infinity, alignment: .leading)
  }
}

/// Two views next to each other, or one below the other if there is no space.
struct SideLayout: Layout {
  static let minimumWidth = 704.0

  let gap: Double
  let sideIndex: Int
  let sideWidth: @Sendable (Double) -> Double

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let width =
      proposal.width.flatMap { $0.isFinite ? $0 : nil }
      ?? subviews.map { $0.sizeThatFits(.unspecified).width }.max() ?? 0
    let heights = frames(subviews, width: width).map(\.maxY)
    return CGSize(width: width, height: heights.max() ?? 0)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    for (view, frame) in zip(subviews, frames(subviews, width: bounds.width)) {
      view.place(
        at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY),
        proposal: ProposedViewSize(width: frame.width, height: nil))
    }
  }

  private func frames(_ subviews: Subviews, width: Double) -> [CGRect] {
    let isWide = width >= Self.minimumWidth && subviews.count == 2
    let side = min(sideWidth(width), width)
    var x = 0.0
    var y = 0.0
    return subviews.enumerated().map { index, view in
      let itemWidth = !isWide ? width : index == sideIndex ? side : width - side - gap
      let height = view.sizeThatFits(ProposedViewSize(width: itemWidth, height: nil)).height
      defer { if isWide { x += itemWidth + gap } else { y += height + gap } }
      return CGRect(x: x, y: y, width: itemWidth, height: height)
    }
  }
}
