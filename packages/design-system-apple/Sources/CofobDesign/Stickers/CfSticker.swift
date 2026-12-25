import SwiftUI

/// A short label or a picture that looks like a sticker on the page: `CfSticker("New")`.
public struct CfSticker<Picture: View>: View {
  let text: LocalizedStringResource?
  let tone: CfTone
  let rotation: Double
  let picture: Picture

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.horizontalSizeClass) private var width

  /// - Parameters:
  ///   - rotation: The angle in degrees, from -6 to 6.
  ///   - picture: A picture such as `CfAnimatedSticker`, `Image`, or `AsyncImage`.
  public init(rotation: Double = -3, @ViewBuilder picture: () -> Picture) {
    text = nil
    tone = .neutral
    self.rotation = rotation
    self.picture = picture()
  }

  public var body: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusMd)
    Group {
      if let text {
        Text(text)
          .cfFont(\.fontSm, weight: .semibold)
          .foregroundStyle(.cf(tone == .neutral ? \.text : tone.text))
          .padding(.horizontal, metrics.space2)
          .padding(.vertical, metrics.space1)
          .background { shape.fill(.cf(tone.surface)).cfShadow(.xs) }
          .overlay { shape.strokeBorder(.cf(tone == .accent ? \.infoBorder : tone.border)) }
      } else {
        let size = Self.size(metrics, width)
        picture.frame(width: size, height: size).clipShape(shape)
      }
    }
    .rotationEffect(.degrees(rotation))
  }

  /// The side of a large sticker.
  static func size(_ metrics: CfMetrics, _ width: UserInterfaceSizeClass?) -> Double {
    (width == .compact ? 128 : 160) * metrics.densityScale
  }
}

extension CfSticker where Picture == EmptyView {
  /// - Parameter rotation: The angle in degrees, from -6 to 6.
  public init(_ text: LocalizedStringResource, tone: CfTone = .accent, rotation: Double = -3) {
    self.text = text
    self.tone = tone
    self.rotation = rotation
    picture = EmptyView()
  }
}
