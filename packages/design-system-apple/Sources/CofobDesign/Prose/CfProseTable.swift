import SwiftUI

/// A column of a `CfProseTable`.
public struct CfProseColumn {
  let title: Text
  let alignment: HorizontalAlignment

  public init(_ title: LocalizedStringResource, alignment: HorizontalAlignment = .leading) {
    self.init(Text(title), alignment: alignment)
  }

  public init(_ title: Text, alignment: HorizontalAlignment = .leading) {
    self.title = title
    self.alignment = alignment
  }
}

/// A small table in a `CfProse`. Its content is the cells, row by row:
///
/// ```swift
/// CfProseTable([CfProseColumn("Command"), CfProseColumn("Key")]) {
///   Text("save").monospaced()
///   CfKbd("Ctrl", "S")
/// }
/// ```
///
/// It scrolls to the side if there is no space. For many rows, sorting, or selection use the stock `Table`.
public struct CfProseTable<Cells: View>: View {
  let columns: [CfProseColumn]
  let cells: Cells

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfProseEm) private var em
  @State private var width = 0.0

  public init(_ columns: [CfProseColumn], @ViewBuilder cells: () -> Cells) {
    self.columns = columns
    self.cells = cells()
  }

  public var body: some View {
    CfSideScroll {
      Group(subviews: cells) { cells in
        CfProseTableLayout(alignments: columns.map(\.alignment), width: width, smallestColumn: em * 8) {
          ForEach(columns.indices, id: \.self) { index in
            columns[index].title
              .cfFont(\.fontSm, weight: .semibold)
              .foregroundStyle(.cf(\.textStrong))
              .accessibilityAddTraits(.isHeader)
              .modifier(cell(index))
          }
          ForEach(Array(cells.enumerated()), id: \.element.id) { index, cell in
            cell.modifier(self.cell(index % columns.count))
          }
          ForEach(0...max(1, cells.count / max(1, columns.count)), id: \.self) { _ in
            CfHairline().layoutValue(key: CfProseTableLine.self, value: true)
          }
        }
      }
    }
    .cfFont(\.fontSm)
    .lineHeight(.multiple(factor: metrics.lineHeightNormal))
    .onGeometryChange(for: Double.self) {
      $0.size.width
    } action: {
      width = $0
    }
    .accessibilityElement(children: .contain)
    .modifier(CfProseSpace(top: 1, isWide: true))
  }

  private func cell(_ column: Int) -> CfProseCell {
    CfProseCell(alignment: columns[column].alignment, x: metrics.space3, y: metrics.space2)
  }
}

private struct CfProseCell: ViewModifier {
  let alignment: HorizontalAlignment
  let x: Double
  let y: Double

  func body(content: Content) -> some View {
    content
      .multilineTextAlignment(alignment == .trailing ? .trailing : alignment == .center ? .center : .leading)
      .padding(.horizontal, x)
      .padding(.vertical, y)
  }
}

private struct CfProseTableLine: LayoutValueKey {
  static let defaultValue = false
}

/// Each column gets the width of its content, or a part of it if all columns together have no space.
struct CfProseTableLayout: Layout {
  let alignments: [HorizontalAlignment]
  let width: Double
  let smallestColumn: Double

  static func widths(_ ideal: [Double], smallest: Double, available: Double) -> [Double] {
    let sum = ideal.reduce(0, +)
    guard available > 0, sum > available else { return ideal }
    let least = ideal.map { min($0, smallest) }
    let leastSum = least.reduce(0, +)
    guard leastSum < available else { return least }
    let part = (available - leastSum) / (sum - leastSum)
    return zip(least, ideal).map { $0 + ($1 - $0) * part }
  }

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let (rows, lines) = parts(subviews)
    let widths = widths(rows)
    return CGSize(
      width: widths.reduce(0, +),
      height: rows.map { height($0, widths) }.reduce(0, +) + Double(lines.count))
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    let (rows, lines) = parts(subviews)
    let widths = widths(rows)
    var y = bounds.minY
    for (index, row) in rows.enumerated() {
      var x = bounds.minX
      for (column, cell) in row.enumerated() {
        let proposal = ProposedViewSize(width: widths[column], height: nil)
        let rest = widths[column] - cell.sizeThatFits(proposal).width
        let shift = alignments[column] == .trailing ? rest : alignments[column] == .center ? rest / 2 : 0
        cell.place(at: CGPoint(x: x + shift, y: y), proposal: proposal)
        x += widths[column]
      }
      y += height(row, widths)
      if index < lines.count {
        lines[index].place(at: CGPoint(x: bounds.minX, y: y), proposal: .init(width: bounds.width, height: 1))
      }
      y += 1
    }
  }

  private func parts(_ subviews: Subviews) -> (rows: [[LayoutSubview]], lines: [LayoutSubview]) {
    let cells = subviews.filter { !$0[CfProseTableLine.self] }
    let rows = stride(from: 0, to: cells.count, by: max(1, alignments.count)).map {
      Array(cells[$0..<min($0 + alignments.count, cells.count)])
    }
    return (rows, subviews.filter { $0[CfProseTableLine.self] })
  }

  private func widths(_ rows: [[LayoutSubview]]) -> [Double] {
    let ideal = alignments.indices.map { column -> Double in
      rows.filter { $0.indices.contains(column) }.map { $0[column].sizeThatFits(.unspecified).width }.max()
        ?? 0
    }
    return Self.widths(ideal, smallest: smallestColumn, available: width)
  }

  private func height(_ row: [LayoutSubview], _ widths: [Double]) -> Double {
    zip(row, widths).map { Double($0.sizeThatFits(ProposedViewSize(width: $1, height: nil)).height) }.max()
      ?? 0
  }
}
