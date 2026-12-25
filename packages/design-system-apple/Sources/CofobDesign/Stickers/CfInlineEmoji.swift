import SwiftUI

/// A small picture in the size of the text around it. In a sentence use `Text.cfEmoji`.
public struct CfInlineEmoji: View {
  let url: URL?
  let label: String?
  let tint: CfColor?

  /// - Parameters:
  ///   - label: The text for assistive apps. They skip an emoji without a text.
  ///   - tint: The color of an emoji with one color, such as the color of the text.
  public init(_ url: URL?, label: String?, tint: CfColor? = nil) {
    self.url = url
    self.label = label
    self.tint = tint
  }

  public var body: some View {
    EmojiPicture(emoji: CfEmojiAttribute(file: CfStickerFile(url), tint: tint), label: label, size: nil)
  }
}

/// A small animated picture in the size of the text around it. In a sentence use `Text.cfEmoji`.
public struct CfAnimatedEmoji: View {
  let file: CfStickerFile
  let label: String?
  let playback: CfStickerPlayback
  let tint: CfColor?
  let size: Double?

  /// - Parameters:
  ///   - label: The text for assistive apps. They skip an emoji without a text.
  ///   - tint: The color of an emoji with one color, such as the color of the text.
  ///   - size: The width in points. By default it follows the font.
  public init(
    _ file: CfStickerFile, label: String?, playback: CfStickerPlayback = .auto,
    tint: CfColor? = nil, size: Double? = nil
  ) {
    self.file = file
    self.label = label
    self.playback = playback
    self.tint = tint
    self.size = size
  }

  public var body: some View {
    EmojiPicture(
      emoji: CfEmojiAttribute(file: file, tint: tint, playback: playback), label: label, size: size)
  }
}

extension Text {
  /// An emoji in a sentence. `cfText`, `cfHeading`, and `cfEmoji` draw it:
  ///
  /// ```swift
  /// Text("The \(Text.cfEmoji(fox, label: "fox")) is in the garden.").cfText()
  /// ```
  public static func cfEmoji(_ url: URL?, label: String?, tint: CfColor? = nil) -> Text {
    cfEmoji(CfStickerFile(url), label: label, tint: tint)
  }

  /// An animated emoji in a sentence. `cfText`, `cfHeading`, and `cfEmoji` draw it.
  public static func cfEmoji(
    _ file: CfStickerFile, label: String?, playback: CfStickerPlayback = .auto,
    tint: CfColor? = nil
  ) -> Text {
    emojiSpace
      .accessibilityLabel(Text(verbatim: label ?? ""))
      .customAttribute(CfEmojiAttribute(file: file, tint: tint, playback: playback))
  }

  /// A symbol of the OS follows the size and the baseline of each font.
  fileprivate static let emojiSpace = Text(Image(systemName: "square.fill")).foregroundStyle(.clear)
}

extension View {
  /// Draws the pictures of `Text.cfEmoji` in the texts of this view. Texts with `cfText` or `cfHeading` do not need it.
  public func cfEmoji() -> some View {
    overlayPreferenceValue(Text.LayoutKey.self) { layouts in
      GeometryReader { proxy in
        ForEach(PlacedEmoji.all(layouts, in: proxy)) { emoji in
          EmojiImage(emoji: emoji.attribute, size: emoji.frame.width)
            .position(x: emoji.frame.midX, y: emoji.frame.midY)
        }
      }
      .accessibilityHidden(true)
      .allowsHitTesting(false)
    }
    // A container with the same modifier must not draw them again.
    .transformPreference(Text.LayoutKey.self) { $0 = [] }
  }
}

struct CfEmojiAttribute: TextAttribute {
  let file: CfStickerFile
  var tint: CfColor?
  var playback = CfStickerPlayback.auto
}

private struct PlacedEmoji: Identifiable {
  let id: Int
  let attribute: CfEmojiAttribute
  let frame: CGRect

  static func all(_ layouts: Text.LayoutKey.Value, in proxy: GeometryProxy) -> [PlacedEmoji] {
    var result: [PlacedEmoji] = []
    for text in layouts {
      let origin = proxy[text.origin]
      for run in text.layout.joined() {
        guard let attribute = run[CfEmojiAttribute.self] else { continue }
        let frame = run.typographicBounds.rect.offsetBy(dx: origin.x, dy: origin.y)
        result.append(PlacedEmoji(id: result.count, attribute: attribute, frame: frame))
      }
    }
    return result
  }
}

private struct EmojiImage: View {
  let emoji: CfEmojiAttribute
  let size: Double

  var body: some View {
    StickerPicture(file: emoji.file, size: size, playback: emoji.playback, isTemplate: emoji.tint != nil)
      .foregroundStyle(emoji.tint ?? .cf(\.text))
  }
}

private struct EmojiPicture: View {
  let emoji: CfEmojiAttribute
  let label: String?
  let size: Double?

  var body: some View {
    Group {
      if let size {
        EmojiImage(emoji: emoji, size: size)
      } else {
        Text.emojiSpace.hidden().overlay {
          GeometryReader { proxy in
            EmojiImage(emoji: emoji, size: proxy.size.width)
              .position(x: proxy.size.width / 2, y: proxy.size.height / 2)
          }
        }
      }
    }
    .cfPicture(label)
  }
}
