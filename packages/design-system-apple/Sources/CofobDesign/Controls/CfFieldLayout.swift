import SwiftUI

/// Fields with the labels at the start of the line, or above the controls if the layout is narrow.
///
/// Controls with their label inside, such as a checkbox or a button, are in the column of the controls.
public struct CfFieldLayout<Content: View>: View {
  let labelWidth: Double?
  let content: Content

  @Environment(\.self) private var environment
  @ScaledMetric(relativeTo: .body) private var textScale = 1.0
  @State private var width: Double?

  /// - Parameter labelWidth: The width of all labels for the default text size. By default it follows the width of
  ///   the layout.
  public init(labelWidth: Double? = nil, @ViewBuilder content: () -> Content) {
    self.labelWidth = labelWidth
    self.content = content()
  }

  public var body: some View {
    CfFieldStack { content }
      .environment(\.cfFieldColumns, columns)
      .frame(maxWidth: .infinity, alignment: .leading)
      .onGeometryChange(for: Double.self) {
        $0.size.width
      } action: {
        width = $0
      }
  }

  private var columns: CfFieldColumns? {
    let textSize = CfPlatform.size(environment.cfMetrics.fontMd, in: environment) * textScale
    let width = width ?? 24 * textSize
    guard width > 18 * textSize else { return nil }
    let labelWidth =
      labelWidth.map { $0 * textScale } ?? min(max(6 * textSize, width * 0.3), 12 * textSize)
    return CfFieldColumns(labelWidth: labelWidth, isNarrow: width < 24 * textSize)
  }
}

struct CfFieldColumns: Equatable {
  let labelWidth: Double
  /// The width is too small for a label and three controls in one line.
  let isNarrow: Bool
}

extension EnvironmentValues {
  /// The columns of the `CfFieldLayout` around a field.
  @Entry var cfFieldColumns: CfFieldColumns?
}

/// A view that has a label in the first column, or that needs the whole width.
struct CfFillsColumns: LayoutValueKey {
  static let defaultValue = false
}

/// The rows of a `CfFieldLayout`, or of a fieldset inside.
struct CfFieldStack<Content: View>: View {
  @ViewBuilder let content: Content

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfFieldColumns) private var columns

  var body: some View {
    FieldStackLayout(
      start: columns.map { $0.labelWidth + metrics.space3 } ?? 0, gap: metrics.space3
    ) { content }
  }
}

private struct FieldStackLayout: Layout {
  let start: Double
  let gap: Double

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    var size = CGSize.zero
    for view in subviews {
      let viewSize = view.sizeThatFits(self.proposal(for: view, in: proposal.width))
      size.width = max(size.width, start(of: view) + viewSize.width)
      size.height += viewSize.height + (view == subviews.last ? 0 : gap)
    }
    return size
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    var y = bounds.minY
    for view in subviews {
      let proposal = self.proposal(for: view, in: bounds.width)
      view.place(at: CGPoint(x: bounds.minX + start(of: view), y: y), proposal: proposal)
      y += view.sizeThatFits(proposal).height + gap
    }
  }

  private func start(of view: LayoutSubview) -> Double { view[CfFillsColumns.self] ? 0 : start }

  private func proposal(for view: LayoutSubview, in width: CGFloat?) -> ProposedViewSize {
    ProposedViewSize(width: width.map { max(0, $0 - start(of: view)) }, height: nil)
  }
}
