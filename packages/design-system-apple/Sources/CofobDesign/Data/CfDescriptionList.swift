import SwiftUI

public enum CfDescriptionLayout: Sendable, Hashable {
  /// The value is below its term.
  case stacked
  /// The value is next to its term. `termWidth` is 192 pt by default.
  case sideBySide(termWidth: Double? = nil)
  /// The value is at the other end of the line, for numbers.
  case spaced
}

/// The properties of one object. Each one is a `LabeledContent`:
///
/// ```swift
/// CfDescriptionList {
///   LabeledContent("Status", value: "Deployed")
///   LabeledContent("Total", value: "€298.00").cfTotal()
/// }
/// ```
///
/// The second text of a label is a detail of the term. Several values are several views. In a stock `Form` use
/// `LabeledContent` without this list.
public struct CfDescriptionList<Content: View>: View {
  let layout: CfDescriptionLayout
  let divided: Bool
  let minColumnWidth: Double?
  let content: Content

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - divided: Lines between the items.
  ///   - minColumnWidth: Shows several columns if the list is wide enough.
  public init(
    layout: CfDescriptionLayout = .stacked, divided: Bool = false, minColumnWidth: Double? = nil,
    @ViewBuilder content: () -> Content
  ) {
    self.layout = layout
    self.divided = divided
    self.minColumnWidth = minColumnWidth
    self.content = content()
  }

  public var body: some View {
    let items = content.labeledContentStyle(CfDescriptionStyle(layout: layout))
    if divided {
      VStack(alignment: .leading, spacing: 0) {
        Group(subviews: items) { items in
          ForEach(items) { item in
            if item.id != items.first?.id { Divider().cfSeparator().padding(.vertical, metrics.space3) }
            item
          }
        }
      }
    } else if let minColumnWidth {
      GridLayout(columns: nil, minColumnWidth: minColumnWidth, gap: metrics.space4, align: .start) { items }
    } else {
      VStack(alignment: .leading, spacing: layout == .stacked ? metrics.space4 : metrics.space3) { items }
    }
  }
}

extension View {
  /// The last item of a list with numbers, such as the total of an invoice.
  public func cfTotal() -> some View { environment(\.cfIsTotal, true) }
}

extension EnvironmentValues {
  @Entry fileprivate var cfIsTotal = false
}

private struct CfDescriptionStyle: LabeledContentStyle {
  let layout: CfDescriptionLayout

  func makeBody(configuration: Configuration) -> some View {
    CfDescriptionItem(layout: layout, configuration: configuration)
  }
}

private struct CfDescriptionItem: View {
  let layout: CfDescriptionLayout
  let configuration: LabeledContentStyleConfiguration

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfIsTotal) private var isTotal

  var body: some View {
    Group {
      switch layout {
      case .stacked:
        VStack(alignment: .leading, spacing: metrics.space0_5) {
          term
          value
        }
      case .sideBySide(let width):
        CfTermLayout(termWidth: width ?? 192 * metrics.densityScale, gap: metrics.space4) {
          term
          value
        }
      case .spaced:
        HStack(alignment: .firstTextBaseline, spacing: metrics.space4) {
          term
          Spacer(minLength: 0)
          value.monospacedDigit().multilineTextAlignment(.trailing)
        }
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .accessibilityElement(children: .contain)
  }

  private var term: some View {
    // The second text of the label.
    HStack(alignment: .firstTextBaseline, spacing: metrics.space2) {
      Group(subviews: configuration.label) { parts in
        parts.first?.cfFont(\.fontSm, weight: isTotal ? .semibold : .medium)
        ForEach(parts.dropFirst()) { $0.cfFont(\.fontSm) }
      }
    }
    .foregroundStyle(.cf(isTotal ? \.textStrong : \.textMuted))
  }

  private var value: some View {
    VStack(alignment: layout == .spaced ? .trailing : .leading, spacing: metrics.space0_5) {
      configuration.content
    }
    .cfFont(\.fontMd, weight: isTotal ? .semibold : .normal)
    .foregroundStyle(.cf(\.textStrong))
    .tint(CfColor(token: \.accent))
  }
}

/// A term with a fixed width and its value. The value moves below the term if it has less space than the term.
private struct CfTermLayout: Layout {
  let termWidth: Double
  let gap: Double

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let width = proposal.width.flatMap { $0.isFinite ? $0 : nil }
    guard let width, subviews.count == 2 else {
      let sizes = subviews.map { $0.sizeThatFits(.unspecified) }
      return CGSize(
        width: termWidth + gap + (sizes.last?.width ?? 0), height: sizes.map(\.height).max() ?? 0)
    }
    let frames = frames(subviews, width: width)
    return CGSize(width: width, height: frames.map(\.maxY).max() ?? 0)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    for (view, frame) in zip(subviews, frames(subviews, width: bounds.width)) {
      view.place(
        at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY),
        proposal: ProposedViewSize(width: frame.width, height: nil))
    }
  }

  private func frames(_ views: Subviews, width: Double) -> [CGRect] {
    guard views.count == 2 else { return [] }
    let isNarrow = width - termWidth - gap < (termWidth + gap) * 0.8
    let columns = isNarrow ? (width, width) : (termWidth, width - termWidth - gap)
    let term = views[0].dimensions(in: ProposedViewSize(width: columns.0, height: nil))
    let value = views[1].dimensions(in: ProposedViewSize(width: columns.1, height: nil))
    if isNarrow {
      return [
        CGRect(x: 0, y: 0, width: width, height: term.height),
        CGRect(x: 0, y: term.height, width: width, height: value.height),
      ]
    }
    let baseline = max(term[.firstTextBaseline], value[.firstTextBaseline])
    return [
      CGRect(x: 0, y: baseline - term[.firstTextBaseline], width: columns.0, height: term.height),
      CGRect(
        x: termWidth + gap, y: baseline - value[.firstTextBaseline], width: columns.1, height: value.height),
    ]
  }
}
