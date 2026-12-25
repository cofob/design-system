import SwiftUI

/// An article or another page, for `CfPostCard`, `CfLatestPostCard`, and `CfSearchResultCard`.
public struct CfPost {
  let title: String
  let description: String?
  let published: String?
  let updated: String?
  let readingTime: String?
  let tags: [String]
  let image: CfResponsiveImage?

  /// - Parameters:
  ///   - published: The date as text.
  ///   - image: The card sets its size and does not show its caption.
  public init(
    title: String, description: String? = nil, published: String? = nil, updated: String? = nil,
    readingTime: String? = nil, tags: [String] = [], image: CfResponsiveImage? = nil
  ) {
    self.title = title
    self.description = description
    self.published = published
    self.updated = updated
    self.readingTime = readingTime
    self.tags = tags
    self.image = image
  }
}

/// An article in a list: `CfPostCard(post) { open(post) }`. The whole card is one link.
public struct CfPostCard: View {
  let post: CfPost
  let action: () -> Void

  @Environment(\.cfMetrics) private var metrics

  public init(_ post: CfPost, action: @escaping () -> Void) {
    self.post = post
    self.action = action
  }

  public var body: some View {
    Button(action: action) {
      CfMediaLayout(minColumnWidth: 256, isImageFirst: true) {
        VStack(alignment: .leading, spacing: metrics.space3) {
          CfPostMeta(post: post, separator: nil).cfFont(\.fontSm)
          CfPostTitle(text: Text(verbatim: post.title), size: \.font2xl)
          if let description = post.description { Text(verbatim: description).cfText(tone: .muted) }
          CfPostTags(tags: post.tags, query: "")
        }
        .padding(metrics.space4)
        .frame(maxWidth: .infinity, alignment: .leading)
        if let image = post.image { CfCoverImage(image: image) }
      }
    }
    .buttonStyle(CfPostButtonStyle(isRaised: true))
    .modifier(CfPostLink())
  }
}

/// A large link to the newest article.
public struct CfLatestPostCard: View {
  let post: CfPost
  let eyebrow: Text
  let action: () -> Void

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cofobTheme) private var theme

  /// - Parameter eyebrow: The short text above the title. The default is "Latest post".
  public init(_ post: CfPost, eyebrow: LocalizedStringResource? = nil, action: @escaping () -> Void) {
    self.post = post
    self.eyebrow = eyebrow.map { Text($0) } ?? Text("Latest post", bundle: .module)
    self.action = action
  }

  public var body: some View {
    Button(action: action) {
      CfMediaLayout(minColumnWidth: 288, isImageFirst: false) {
        VStack(alignment: .leading, spacing: metrics.space3) {
          VStack(alignment: .leading, spacing: metrics.space2) {
            eyebrow
              .textCase(.uppercase)
              .tracking(CfConstants.letterSpacingWide * metrics.fontXs.small)
              .cfFont(\.fontXs, weight: .bold)
              .foregroundStyle(.cf(\.accent))
              .accessibilityLabel(eyebrow)
            CfPostTitle(text: Text(verbatim: post.title), size: \.fontXl)
            if let description = post.description {
              Text(verbatim: description).cfText(.sm, tone: .muted).lineLimit(3)
            }
          }
          CfPostMeta(post: post).cfFont(\.fontXs)
          HStack(spacing: metrics.space1) {
            Text("Read article", bundle: .module)
            Image(systemName: "arrow.forward").imageScale(.small)
          }
          .cfFont(\.fontMd, weight: .semibold)
          .foregroundStyle(.cf(\.accent))
          // The whole card is the link.
          .accessibilityHidden(true)
        }
        .padding(metrics.space4)
        .frame(maxWidth: .infinity, alignment: .leading)
        if let image = post.image { CfCoverImage(image: image) }
      }
    }
    .buttonStyle(CfPostButtonStyle(isRaised: false))
    .modifier(CfPostLink())
  }
}

/// A result of a search. The words of the query have a mark.
public struct CfSearchResultCard: View {
  let result: CfPost
  let query: String
  let action: () -> Void

  @Environment(\.cfMetrics) private var metrics

  public init(_ result: CfPost, query: String = "", action: @escaping () -> Void) {
    self.result = result
    self.query = query
    self.action = action
  }

  public var body: some View {
    Button(action: action) {
      VStack(alignment: .leading, spacing: metrics.space2) {
        CfPostMeta(post: result).cfFont(\.fontXs)
        CfPostTitle(text: Text(result.title, highlighting: query), size: \.fontXl)
        if let description = result.description {
          Text(description, highlighting: query).cfText(.sm, tone: .muted)
        }
        CfPostTags(tags: result.tags, query: query)
      }
      .padding(metrics.space5)
      .frame(maxWidth: .infinity, alignment: .leading)
    }
    .buttonStyle(CfPostButtonStyle(isRaised: false))
    .modifier(CfPostLink())
  }
}

// MARK: Parts

extension EnvironmentValues {
  /// The pointer or a finger is on the card.
  @Entry fileprivate var cfIsPostActive = false
}

private struct CfPostLink: ViewModifier {
  func body(content: Content) -> some View {
    content
      .focusEffectDisabled()
      .accessibilityRemoveTraits(.isButton)
      .accessibilityAddTraits(.isLink)
  }
}

private struct CfPostButtonStyle: ButtonStyle {
  /// The card of a list is larger and has a stronger border.
  let isRaised: Bool

  func makeBody(configuration: Configuration) -> some View {
    CfPostButton(isRaised: isRaised, configuration: configuration)
  }
}

private struct CfPostButton: View {
  let isRaised: Bool
  let configuration: ButtonStyleConfiguration

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isFocused) private var isFocused
  @State private var isHovered = false

  var body: some View {
    let radius = isRaised ? metrics.radiusXl : metrics.radiusLg
    let isActive = isHovered || configuration.isPressed
    let color: CfColor.Token =
      isRaised ? (isActive ? \.surfaceMuted : \.surfaceRaised) : isActive ? \.surface : \.surfaceMuted
    configuration.label
      .multilineTextAlignment(.leading)
      .frame(minHeight: metrics.targetSize)
      .environment(\.cfIsPostActive, isActive)
      .background(.cf(color))
      .clipShape(.rect(cornerRadius: radius))
      .overlay {
        RoundedRectangle(cornerRadius: radius)
          .strokeBorder(.cf(isActive ? \.borderStrong : \.border), lineWidth: isRaised ? 2 : 1)
      }
      .contentShape(.rect(cornerRadius: radius))
      .cfFocusRing(isFocused, cornerRadius: radius)
      .cfAnimation(.cfFast, value: isActive)
      .onHover { isHovered = $0 }
  }
}

private struct CfPostTitle: View {
  let text: Text
  let size: KeyPath<CfMetrics, CfFontSize> & Sendable

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfPalette) private var palette
  @Environment(\.cfIsPostActive) private var isActive

  var body: some View {
    text
      .underline(isActive, color: Color(palette.marker))
      .cfFont(size, weight: .semibold)
      .lineHeight(.multiple(factor: metrics.lineHeightSnug))
      .foregroundStyle(.cf(\.textStrong))
      .modifier(CfTextMarks())
      .accessibilityAddTraits(.isHeader)
  }
}

private struct CfPostMeta: View {
  let post: CfPost
  var separator: String? = "·"

  var body: some View {
    if !parts.isEmpty {
      CfInline(gap: .sm) {
        ForEach(parts.indices, id: \.self) { index in
          if index > 0, let separator { Text(verbatim: separator).accessibilityHidden(true) }
          parts[index]
        }
      }
      .foregroundStyle(.cf(\.textMuted))
    }
  }

  private var parts: [Text] {
    [
      post.published.map { Text("Published \($0)", bundle: .module) },
      post.updated.map { Text("Updated \($0)", bundle: .module) },
      post.readingTime.map { Text(verbatim: $0) },
    ].compactMap(\.self)
  }
}

private struct CfPostTags: View {
  let tags: [String]
  let query: String

  var body: some View {
    if !tags.isEmpty {
      CfInline(gap: .sm) {
        ForEach(tags, id: \.self) { tag in
          Text(tag, highlighting: query)
            .modifier(CfTextMarks())
            .modifier(CfTagFace(tone: .neutral, size: .md))
        }
      }
    }
  }
}

/// The image is next to the text when there is space for two columns, or above or below it.
private struct CfMediaLayout: Layout {
  let minColumnWidth: Double
  let isImageFirst: Bool

  private struct Places {
    var size: CGSize
    var text: CGRect
    var image: CGRect
  }

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let width = proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? minColumnWidth
    return places(width: width, height: nil, subviews).size
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    let places = places(width: bounds.width, height: bounds.height, subviews)
    for (view, frame) in zip(subviews, [places.text, places.image]) {
      view.place(
        at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY),
        proposal: ProposedViewSize(frame.size))
    }
  }

  private func places(width: Double, height: Double?, _ subviews: Subviews) -> Places {
    let hasImage = subviews.count > 1
    let hasColumns = hasImage && width >= 2 * minColumnWidth
    let column = hasColumns ? width / 2 : width
    let text = subviews[0].sizeThatFits(ProposedViewSize(width: column, height: nil)).height
    guard hasImage else {
      return Places(
        size: CGSize(width: width, height: text), text: CGRect(x: 0, y: 0, width: width, height: text),
        image: .zero)
    }
    if hasColumns {
      let height = height ?? max(192, text)
      // The text of the first card is in the middle of the picture.
      let y = isImageFirst ? (height - text) / 2 : 0
      return Places(
        size: CGSize(width: width, height: height),
        text: CGRect(x: isImageFirst ? column : 0, y: y, width: column, height: text),
        image: CGRect(x: isImageFirst ? 0 : column, y: 0, width: column, height: height))
    }
    let image = max(192, subviews[1].sizeThatFits(ProposedViewSize(width: width, height: nil)).height)
    return Places(
      size: CGSize(width: width, height: text + image),
      text: CGRect(x: 0, y: isImageFirst ? image : 0, width: width, height: text),
      image: CGRect(x: 0, y: isImageFirst ? 0 : text, width: width, height: image))
  }
}
