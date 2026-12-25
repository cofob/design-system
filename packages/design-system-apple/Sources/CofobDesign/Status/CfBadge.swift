import SwiftUI

public enum CfBadgeVariant: String, Sendable, CaseIterable {
  case soft, solid, outline
}

/// A short state or property: `CfBadge("Published", tone: .success)`.
///
/// For a count at the corner of a button use `cfCountBadge(_:)`.
public struct CfBadge: View {
  let text: LocalizedStringResource
  let tone: CfTone
  let variant: CfBadgeVariant
  let size: CfControlSize

  @Environment(\.cfMetrics) private var metrics

  public init(
    _ text: LocalizedStringResource, tone: CfTone = .neutral, variant: CfBadgeVariant = .soft,
    size: CfControlSize = .md
  ) {
    self.text = text
    self.tone = tone
    self.variant = variant
    self.size = size
  }

  public var body: some View {
    Text(text)
      .modifier(CfPill(size: size, paddingBlock: size == .md ? metrics.space1 : nil))
      .foregroundStyle(.cf(textColor))
      .background(.cf(background), in: .capsule)
      .overlay { if variant == .outline { Capsule().strokeBorder(.cf(textColor)) } }
  }

  private var textColor: CfColor.Token {
    switch variant {
    case .soft, .outline: tone.softText
    case .solid: tone == .accent ? \.accentContrast : \.canvas
    }
  }

  private var background: CfColor.Token {
    switch variant {
    case .soft: tone.surface
    case .solid: tone.text
    case .outline: \.transparent
    }
  }
}

/// The text and the space of a badge or a tag.
struct CfPill: ViewModifier {
  let size: CfControlSize
  /// Another space than the one of the size.
  var paddingBlock: Double?

  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    content
      .cfFont(size == .lg ? \.fontSm : \.fontXs, weight: .semibold)
      .multilineTextAlignment(.center)
      .padding(.horizontal, padding.inline)
      .padding(.vertical, paddingBlock ?? padding.block)
  }

  private var padding: (inline: Double, block: Double) {
    switch size {
    case .sm: (metrics.space1_5, metrics.space0_5)
    case .md: (metrics.space2, metrics.space0_5)
    case .lg: (metrics.space3, metrics.space1_5)
    }
  }
}
