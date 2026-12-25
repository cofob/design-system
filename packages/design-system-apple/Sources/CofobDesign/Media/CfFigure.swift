import SwiftUI

/// A picture, a code, or a table with a caption:
///
/// ```swift
/// CfFigure("The lake in July.", number: "1", credit: "Photo: Ada Lovelace") {
///   CfResponsiveImage(Image("Lake"), label: "A lake between two hills")
/// }
/// ```
public struct CfFigure<Content: View>: View {
  let caption: LocalizedStringResource?
  let label: Text
  let number: String?
  let credit: LocalizedStringResource?
  let captionEdge: VerticalEdge
  let content: Content

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - label: The word before the number, "Figure" by default.
  public init(
    _ caption: LocalizedStringResource? = nil, label: LocalizedStringResource? = nil, number: String? = nil,
    credit: LocalizedStringResource? = nil, captionEdge: VerticalEdge = .bottom,
    @ViewBuilder content: () -> Content
  ) {
    self.caption = caption
    self.label = label.map { Text($0) } ?? Text("Figure", bundle: .module)
    self.number = number
    self.credit = credit
    self.captionEdge = captionEdge
    self.content = content()
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: metrics.space2) {
      if captionEdge == .top { captionText }
      content
      if captionEdge == .bottom { captionText }
    }
    .accessibilityElement(children: .contain)
  }

  @ViewBuilder private var captionText: some View {
    if caption != nil || number != nil || credit != nil {
      VStack(alignment: .leading, spacing: 0) {
        if let number {
          let start = Text("\(label) \(number).").foregroundStyle(.cf(\.textStrong)).fontWeight(.semibold)
          if let caption { Text("\(start) \(Text(caption))") } else { start }
        } else if let caption {
          Text(caption)
        }
        if let credit { Text(credit).cfFont(\.fontXs) }
      }
      .cfText(.sm, tone: .muted)
      .accessibilityElement(children: .combine)
    }
  }
}
