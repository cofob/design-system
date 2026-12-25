import SwiftUI

/// The title, the text, and the picture of a linked page:
///
/// ```swift
/// CfLinkPreview("Ten short walks", url: page, description: "Routes of one to two hours.", site: "walks.example")
/// ```
///
/// For a preview that the OS loads from the page use the stock `LPLinkView`.
public struct CfLinkPreview: View {
  let title: String
  let url: URL
  let description: String?
  let site: String?
  let picture: CfPicture?

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.dynamicTypeSize) private var typeSize

  /// - Parameter site: The name of the website.
  public init(
    _ title: String, url: URL, description: String? = nil, site: String? = nil, picture: CfPicture? = nil
  ) {
    self.title = title
    self.url = url
    self.description = description
    self.site = site
    self.picture = picture
  }

  public var body: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusLg)
    Link(destination: url) {
      VStack(alignment: .leading, spacing: 0) {
        if let picture {
          Color.clear.aspectRatio(2, contentMode: .fit)
            .overlay { PictureView(picture: picture, contentMode: .fill) }
            .background(.cf(\.surfaceMuted))
            .clipped()
            .accessibilityHidden(true)
        }
        VStack(alignment: .leading, spacing: metrics.space0_5) {
          Text(verbatim: title).cfFont(\.fontSm, weight: .semibold).foregroundStyle(.cf(\.textStrong))
          if let description {
            Text(verbatim: description).lineLimit(typeSize.isAccessibilitySize ? 5 : 2).cfFont(\.fontSm)
              .foregroundStyle(.cf(\.text))
          }
          if let site { Text(verbatim: site).cfFont(\.fontXs).foregroundStyle(.cf(\.textMuted)) }
        }
        .multilineTextAlignment(.leading)
        .padding(.horizontal, metrics.space3)
        .padding(.vertical, metrics.space2)
      }
      .frame(maxWidth: 448, alignment: .leading)
      .background(.cf(\.surface))
      .clipShape(shape)
      .overlay { shape.strokeBorder(.cf(\.border)) }
      .accessibilityElement(children: .combine)
    }
    .buttonStyle(CfMediaButtonStyle(cornerRadius: metrics.radiusLg))
    .focusEffectDisabled()
  }
}
