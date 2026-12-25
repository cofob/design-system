import SwiftUI

/// The space between the parts of a layout.
public enum CfGap: String, Sendable, CaseIterable {
  case none, xs, sm, md, lg, xl
}

public enum CfInlineAlign: String, Sendable, CaseIterable {
  case start, center, end, baseline, stretch
}

public enum CfJustify: String, Sendable, CaseIterable {
  case start, center, end, between
}

/// Views in a row that continue on the next line. For one line use `HStack`.
public struct CfInline<Content: View>: View {
  let gap: CfGap
  let align: CfInlineAlign
  let justify: CfJustify
  let content: Content

  @Environment(\.cfMetrics) private var metrics

  public init(
    gap: CfGap = .md, align: CfInlineAlign = .center, justify: CfJustify = .start,
    @ViewBuilder content: () -> Content
  ) {
    self.gap = gap
    self.align = align
    self.justify = justify
    self.content = content()
  }

  public var body: some View {
    InlineLayout(gap: space, align: align, justify: justify) { content }
  }

  private var space: Double {
    switch gap {
    case .none: 0
    case .xs: metrics.space1
    case .sm: metrics.space2
    case .md: metrics.space3
    case .lg: metrics.space6
    case .xl: metrics.space10
    }
  }
}

struct InlineLayout: Layout {
  let gap: Double
  let align: CfInlineAlign
  let justify: CfJustify

  struct Line {
    var items: [(view: LayoutSubview, size: CGSize)] = []
    var width = 0.0
    var ascent = 0.0
    var height = 0.0
  }

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let lines = lines(subviews, width: proposal.width ?? .infinity)
    let content = lines.map(\.width).max() ?? 0
    let width =
      justify == .start ? content : max(content, proposal.width.map { $0.isFinite ? $0 : content } ?? 0)
    return CGSize(
      width: width, height: lines.map(\.height).reduce(0, +) + gap * Double(max(0, lines.count - 1)))
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    var y = bounds.minY
    for line in lines(subviews, width: bounds.width) {
      let free = max(0, bounds.width - line.width)
      var x = bounds.minX
      var space = gap
      switch justify {
      case .start: break
      case .center: x += free / 2
      case .end: x += free
      case .between: if line.items.count > 1 { space += free / Double(line.items.count - 1) }
      }
      for (view, size) in line.items {
        let height = align == .stretch ? line.height : size.height
        let item = ProposedViewSize(width: size.width, height: height)
        let offset =
          switch align {
          case .start, .stretch: 0.0
          case .center: (line.height - size.height) / 2
          case .end: line.height - size.height
          case .baseline: line.ascent - view.dimensions(in: item)[.firstTextBaseline]
          }
        view.place(at: CGPoint(x: x, y: y + offset), proposal: item)
        x += size.width + space
      }
      y += line.height + gap
    }
  }

  private func lines(_ subviews: Subviews, width: Double) -> [Line] {
    var lines: [Line] = []
    var descent = 0.0
    for view in subviews {
      var size = view.sizeThatFits(.unspecified)
      if size.width > width { size = view.sizeThatFits(ProposedViewSize(width: width, height: nil)) }
      // Half a point covers the rounding of the parent.
      if lines.isEmpty || lines[lines.count - 1].width + gap + size.width > width + 0.5 {
        lines.append(Line())
        descent = 0
      }
      var line = lines[lines.count - 1]
      line.width += (line.items.isEmpty ? 0 : gap) + size.width
      line.items.append((view, size))
      if align == .baseline {
        let ascent = view.dimensions(in: ProposedViewSize(size))[.firstTextBaseline]
        line.ascent = max(line.ascent, ascent)
        descent = max(descent, size.height - ascent)
        line.height = line.ascent + descent
      } else {
        line.height = max(line.height, size.height)
      }
      lines[lines.count - 1] = line
    }
    return lines
  }
}
