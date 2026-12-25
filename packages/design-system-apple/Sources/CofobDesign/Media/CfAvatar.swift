import SwiftUI

/// The photo of a person, or the initials: `CfAvatar("Grace Hopper", url: photo)`.
///
/// Next to the visible name use `accessibilityHidden(true)`. For a badge use `cfCountBadge(_:)` and `cfDotBadge(_:)`.
public struct CfAvatar: View {
  let name: String
  let image: Image?
  let url: URL?
  let label: LocalizedStringResource?
  let size: CfControlSize

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - url: The address of the photo. The initials are visible until it loads.
  ///   - label: The text for assistive apps. The default is the name.
  public init(
    _ name: String, url: URL? = nil, label: LocalizedStringResource? = nil, size: CfControlSize = .md
  ) {
    self.init(name, image: nil, url: url, label: label, size: size)
  }

  public init(_ name: String, image: Image, label: LocalizedStringResource? = nil, size: CfControlSize = .md)
  {
    self.init(name, image: image, url: nil, label: label, size: size)
  }

  private init(_ name: String, image: Image?, url: URL?, label: LocalizedStringResource?, size: CfControlSize)
  {
    self.name = name
    self.image = image
    self.url = url
    self.label = label
    self.size = size
  }

  public var body: some View {
    ZStack {
      if let image {
        photo(image)
      } else if let url {
        AsyncImage(url: url) { phase in
          if let image = phase.image { photo(image) } else { initials }
        }
      } else {
        initials
      }
    }
    .frame(width: side, height: side)
    .background(.cf(\.accentSoft))
    .clipShape(.circle)
    .preference(key: CfIsRound.self, value: true)
    .accessibilityElement()
    .accessibilityLabel(label.map { Text($0) } ?? Text(verbatim: name))
    .accessibilityAddTraits(.isImage)
  }

  private func photo(_ image: Image) -> some View { image.resizable().scaledToFill() }

  private var initials: some View {
    Text(verbatim: Self.initials(of: name))
      .cfFont(font, weight: .bold)
      .foregroundStyle(.cf(\.accent))
      .lineLimit(1)
      .minimumScaleFactor(0.5)
      .padding(2)
      // The size of the circle is fixed.
      .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
  }

  private var side: Double {
    switch size {
    case .sm: metrics.space8
    case .md: metrics.space10
    case .lg: metrics.space12
    }
  }

  private var font: KeyPath<CfMetrics, CfFontSize> & Sendable {
    switch size {
    case .sm: \.fontXs
    case .md: \.fontSm
    case .lg: \.fontMd
    }
  }

  /// The first characters of the first two words.
  static func initials(of name: String) -> String {
    let words = name.split(whereSeparator: \.isWhitespace).prefix(2)
    return words.isEmpty ? "?" : words.compactMap(\.first).map(String.init).joined()
  }
}
