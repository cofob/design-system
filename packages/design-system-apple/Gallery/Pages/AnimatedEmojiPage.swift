import CofobDesign
import SwiftUI

struct AnimatedEmojiPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        Text("Thank you \(Text.cfEmoji(SampleImage.heart, label: "heart"))").cfText()
      }
      Example("Text color") {
        Button {
        } label: {
          Text("Support the project \(Text.cfEmoji(SampleImage.heart, label: nil, tint: .cf(\.accent)))")
            .cfEmoji()
        }
        .buttonStyle(.cfLink())
      }
      Example("Decorative") {
        Text("Favorites \(Text.cfEmoji(SampleImage.heart, label: nil, tint: .cf(\.textStrong)))")
          .cfHeading(.h2)
      }
      Example("First frame only") {
        Text(
          "12 likes \(Text.cfEmoji(SampleImage.heart, label: "heart", playback: .static, tint: .cf(\.text)))"
        )
        .cfText()
      }
      Example("Size") {
        CfAnimatedEmoji(SampleImage.heart, label: "heart", tint: .cf(\.text), size: 48)
      }
    }
  }
}
