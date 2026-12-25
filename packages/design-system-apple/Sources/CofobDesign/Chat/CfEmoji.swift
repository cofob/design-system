import SwiftUI

/// An emoji of the OS, or a picture.
public enum CfEmoji: Hashable, Sendable {
  case text(String)
  case picture(CfStickerFile)
}

/// A text that is only a picture. It fits in the width.
struct DrawnText: View {
  let text: Text

  var body: some View {
    Canvas { context, size in
      let text = context.resolve(text)
      let width = text.measure(in: CGSize(width: 10_000, height: 10_000)).width
      let scale = min(1, size.width / max(width, 1))
      context.translateBy(x: size.width / 2, y: size.height / 2)
      context.scaleBy(x: scale, y: scale)
      context.draw(text, at: .zero)
    }
  }
}

/// An emoji in a square. The name is in the control around it.
struct EmojiView: View {
  let emoji: CfEmoji
  let size: Double

  var body: some View {
    Group {
      switch emoji {
      // The emoji font is a little wider than its size.
      case .text(let text): DrawnText(text: Text(verbatim: text).font(.system(size: size * 0.8)))
      case .picture(let file): StickerPicture(file: file, size: size)
      }
    }
    .frame(width: size, height: size)
    .accessibilityHidden(true)
  }
}
