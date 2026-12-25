import SwiftUI

/// An image in the width of its parent:
///
/// ```swift
/// CfResponsiveImage(Image("Ridge"), label: "A ridge at sunset", caption: "The ridge from the south.")
/// CfResponsiveImage(url: photo, size: CGSize(width: 1280, height: 720), label: "A ridge at sunset")
/// ```
///
/// An asset catalog has the images for each scale and for the dark color scheme.
public struct CfResponsiveImage: View {
  let source: Source
  let label: LocalizedStringResource?
  let caption: LocalizedStringResource?
  let aspectRatio: Double?
  let contentMode: ContentMode

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.colorScheme) private var scheme

  enum Source {
    case image(Image, dark: Image?)
    case url(URL?, dark: URL?, size: CGSize)
  }

  /// - Parameters:
  ///   - dark: The image for the dark color scheme.
  ///   - label: The text for assistive apps. They skip an image without a text.
  ///   - aspectRatio: The width divided by the height. By default it is the one of the image.
  ///   - contentMode: `fill` cuts the image at the edges, `fit` shows all of it.
  public init(
    _ image: Image, dark: Image? = nil, label: LocalizedStringResource?,
    caption: LocalizedStringResource? = nil, aspectRatio: Double? = nil, contentMode: ContentMode = .fill
  ) {
    source = .image(image, dark: dark)
    self.label = label
    self.caption = caption
    self.aspectRatio = aspectRatio
    self.contentMode = contentMode
  }

  /// - Parameter size: The size of the image in pixels, so that the page does not move when the image loads.
  public init(
    url: URL?, dark: URL? = nil, size: CGSize, label: LocalizedStringResource?,
    caption: LocalizedStringResource? = nil, aspectRatio: Double? = nil, contentMode: ContentMode = .fill
  ) {
    source = .url(url, dark: dark, size: size)
    self.label = label
    self.caption = caption
    self.aspectRatio = aspectRatio
    self.contentMode = contentMode
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: metrics.space2) {
      frame
        .background(.cf(\.surfaceMuted))
        .clipShape(.rect(cornerRadius: metrics.radiusLg))
        .accessibilityElement()
        .accessibilityLabel(label.map { Text($0) } ?? Text(verbatim: ""))
        .accessibilityAddTraits(.isImage)
        .accessibilityHidden(label == nil)
      if let caption { Text(caption).cfText(.sm, tone: .muted) }
    }
  }

  @ViewBuilder private var frame: some View {
    switch source {
    case .image(let image, let dark):
      let image = (scheme == .dark ? dark : nil) ?? image
      if let aspectRatio {
        box(aspectRatio) { scaled(image) }
      } else {
        image.resizable().scaledToFit().fixedSize(horizontal: false, vertical: true).frame(
          maxWidth: .infinity)
      }
    case .url(let url, let dark, let size):
      box(aspectRatio ?? size.width / size.height) {
        AsyncImage(url: (scheme == .dark ? dark : nil) ?? url) { phase in
          if let image = phase.image {
            scaled(image)
          } else if phase.error != nil {
            Image(systemName: "photo").cfFont(\.font2xl).foregroundStyle(.cf(\.textMuted))
          }
        }
      }
    }
  }

  private func scaled(_ image: Image) -> some View { image.resizable().aspectRatio(contentMode: contentMode) }

  /// The content does not change the size.
  private func box(_ ratio: Double, @ViewBuilder content: () -> some View) -> some View {
    Color.clear.aspectRatio(ratio, contentMode: .fit).frame(maxWidth: .infinity).overlay(content: content)
  }
}

/// An image without its frame. It fills the space that it gets, and has its own height without one.
struct CfCoverImage: View {
  let image: CfResponsiveImage

  @Environment(\.colorScheme) private var scheme

  var body: some View {
    Group {
      switch image.source {
      case .image(let light, let dark): ((scheme == .dark ? dark : nil) ?? light).resizable().scaledToFill()
      case .url(let url, let dark, let size):
        Color.clear.aspectRatio(size.width / size.height, contentMode: .fill).overlay {
          AsyncImage(url: (scheme == .dark ? dark : nil) ?? url) {
            $0.resizable().scaledToFill()
          } placeholder: {
            Color.clear
          }
        }
      }
    }
    .frame(minWidth: 0, maxWidth: .infinity, minHeight: 0, maxHeight: .infinity)
    .background(.cf(\.surfaceMuted))
    .clipped()
    .accessibilityElement()
    .accessibilityLabel(image.label.map { Text($0) } ?? Text(verbatim: ""))
    .accessibilityAddTraits(.isImage)
    .accessibilityHidden(image.label == nil)
  }
}
