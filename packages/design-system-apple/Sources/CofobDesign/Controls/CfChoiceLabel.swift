import SwiftUI

/// A mark, such as the box of a checkbox, on the first line of its label. The second text of the label is the
/// description.
struct CfChoiceLabel<Label: View, Mark: View>: View {
  let size: CfControlSize
  let label: Label
  /// Gets the factor for the size of the mark.
  let mark: (Double) -> Mark

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.labelsVisibility) private var labelsVisibility
  @ScaledMetric(relativeTo: .body) private var textScale = 1.0

  init(size: CfControlSize, label: Label, @ViewBuilder mark: @escaping (Double) -> Mark) {
    self.size = size
    self.label = label
    self.mark = mark
  }

  var body: some View {
    if labelsVisibility == .hidden {
      mark(scale)
        .opacity(isEnabled ? 1 : 0.52)
        .cfTarget()
        .contentShape(.rect)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel { _ in label }
    } else {
      labeledMark
    }
  }

  private var labeledMark: some View {
    // Centers the mark on the first line.
    let baselineOffset = metrics.icon4_5 * 0.28 * factor * textScale
    return HStack(alignment: .firstTextBaseline, spacing: metrics.space2) {
      mark(scale).alignmentGuide(.firstTextBaseline) { $0[VerticalAlignment.center] + baselineOffset }
      VStack(alignment: .leading, spacing: metrics.space0_5) {
        Group(subviews: label) { parts in
          parts.first
          ForEach(parts.dropFirst()) { part in
            part.cfFont(\.fontSm).foregroundStyle(.cf(\.textMuted))
          }
        }
      }
      .cfFont(size.font)
      .foregroundStyle(.cf(\.text))
      .tint(CfColor(token: \.accent))
    }
    .alignmentGuide(.cfControl) { $0[.firstTextBaseline] - baselineOffset }
    .frame(minHeight: metrics.targetSize)
    .compositingGroup()
    .opacity(isEnabled ? 1 : 0.52)
    .cfTarget()
    .contentShape(.rect)
  }

  /// A larger mark leaves too little width for the label.
  private var scale: Double { factor * min(textScale, 1.5) }

  private var factor: Double {
    switch size {
    case .sm: 0.875
    case .md: 1
    case .lg: 1.25
    }
  }
}

/// The box of a checkbox or the circle of a radio button.
struct CfChoiceMark: View {
  enum Shape { case checkbox, radio }
  enum State { case off, on, mixed }

  let shape: Shape
  let state: State
  let scale: Double
  let isFocused: Bool

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfIsInvalid) private var isInvalid

  var body: some View {
    let side = metrics.icon4_5 * scale
    let radius = shape == .checkbox ? metrics.radiusXs : side / 2
    Group {
      switch theme.style {
      case .cofob: drawing(side: side, radius: radius)
      case .system:
        Image(systemName: symbol)
          .resizable()
          .fontWeight(.regular)
          .foregroundStyle(.cf(state != .off ? \.accentSolid : isInvalid ? \.danger : \.textMuted))
          .frame(width: side, height: side)
      }
    }
    .cfFocusRing(isFocused, cornerRadius: radius)
    .cfAnimation(.cfNormal, value: state)
  }

  private var symbol: String {
    switch (shape, state) {
    case (.checkbox, .off): "square"
    case (.checkbox, .on): "checkmark.square.fill"
    case (.checkbox, .mixed): "minus.square.fill"
    case (.radio, .off): "circle"
    case (.radio, _): "largecircle.fill.circle"
    }
  }

  private func drawing(side: Double, radius: Double) -> some View {
    let outline = RoundedRectangle(cornerRadius: radius, style: .circular)
    let isFilled = shape == .checkbox && state != .off
    return
      outline
      .fill(.cf(isFilled ? \.accent : \.surfaceRaised))
      .strokeBorder(.cf(state != .off ? \.accent : isInvalid ? \.danger : \.borderStrong))
      .overlay {
        switch shape {
        case .checkbox:
          Group {
            if state == .mixed {
              Rectangle().frame(width: side * 0.49, height: 2)
            } else {
              Checkmark().stroke(lineWidth: 2).frame(width: side * 0.5, height: side * 0.36)
            }
          }
          .foregroundStyle(.cf(\.accentContrast))
          .opacity(state == .off ? 0 : 1)
          .scaleEffect(state == .off ? 0.6 : 1)
        case .radio:
          Circle()
            .fill(.cf(\.accent))
            .frame(width: side * 0.45, height: side * 0.45)
            .opacity(state == .off ? 0 : 1)
            .scaleEffect(state == .off ? 0.5 : 1)
        }
      }
      .frame(width: side, height: side)
  }
}

/// It points to the same side in right-to-left layouts.
private struct Checkmark: Shape {
  var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }

  func path(in rect: CGRect) -> Path {
    Path { path in
      path.move(to: CGPoint(x: rect.minX, y: rect.midY))
      path.addLine(to: CGPoint(x: rect.minX + rect.width * 0.36, y: rect.maxY))
      path.addLine(to: CGPoint(x: rect.maxX, y: rect.minY))
    }
  }
}
