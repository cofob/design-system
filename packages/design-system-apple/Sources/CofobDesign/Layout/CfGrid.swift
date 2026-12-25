import SwiftUI

/// Columns of the same width. The number of columns follows the width.
///
/// `LazyVGrid` cannot limit the number of adaptive columns or give the views of a row the same height.
public struct CfGrid<Content: View>: View {
  let columns: Int?
  let minColumnWidth: Double?
  let gap: CfGap
  let align: CfAlign
  let content: Content

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - columns: The largest number of columns.
  ///   - minColumnWidth: 224 pt by default.
  public init(
    columns: Int? = nil, minColumnWidth: Double? = nil, gap: CfGap = .md, align: CfAlign = .stretch,
    @ViewBuilder content: () -> Content
  ) {
    self.columns = columns
    self.minColumnWidth = minColumnWidth
    self.gap = gap
    self.align = align
    self.content = content()
  }

  public var body: some View {
    GridLayout(
      columns: columns, minColumnWidth: minColumnWidth ?? 224 * metrics.densityScale,
      gap: gap.block(metrics), align: align
    ) { content }
  }
}

struct GridLayout: Layout {
  let columns: Int?
  let minColumnWidth: Double
  let gap: Double
  /// The space between the rows, if it is not `gap`.
  var rowGap: Double?
  let align: CfAlign

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    guard !subviews.isEmpty else { return .zero }
    let width = proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? idealWidth(subviews.count)
    let heights = rowHeights(subviews, column: column(width, subviews.count))
    return CGSize(width: width, height: heights.reduce(0, +) + (rowGap ?? gap) * Double(heights.count - 1))
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    guard !subviews.isEmpty else { return }
    let column = column(bounds.width, subviews.count)
    var y = bounds.minY
    for (row, height) in rowHeights(subviews, column: column).enumerated() {
      for (offset, view) in subviews.dropFirst(row * column.count).prefix(column.count).enumerated() {
        let size = ProposedViewSize(width: column.width, height: align == .stretch ? height : nil)
        let free = height - view.sizeThatFits(size).height
        let shift =
          switch align {
          case .start, .stretch: 0.0
          case .center: free / 2
          case .end: free
          }
        let x = bounds.minX + Double(offset) * (column.width + gap)
        view.place(at: CGPoint(x: x, y: y + shift), proposal: size)
      }
      y += height + (rowGap ?? gap)
    }
  }

  private func idealWidth(_ count: Int) -> Double {
    let count = Double(min(columns ?? count, count))
    return count * minColumnWidth + (count - 1) * gap
  }

  func column(_ width: Double, _ count: Int) -> (count: Int, width: Double) {
    let fitting = Int((width + gap + 0.5) / (minColumnWidth + gap))
    let columns = max(1, min(fitting, columns ?? count))
    return (columns, (width - Double(columns - 1) * gap) / Double(columns))
  }

  private func rowHeights(_ subviews: Subviews, column: (count: Int, width: Double)) -> [Double] {
    stride(from: 0, to: subviews.count, by: column.count).map { start in
      subviews[start..<min(start + column.count, subviews.count)]
        .map { $0.sizeThatFits(ProposedViewSize(width: column.width, height: nil)).height }.max() ?? 0
    }
  }
}
