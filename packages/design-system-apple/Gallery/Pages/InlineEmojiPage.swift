import CofobDesign
import SwiftUI

struct InlineEmojiPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        Text("The \(Text.cfEmoji(SampleImage.fox, label: "fox")) is in the garden.").cfText()
      }
      Example("Decorative") {
        Text("Fox \(Text.cfEmoji(SampleImage.fox, label: nil))").cfHeading(.h2)
      }
      Example("Text color") {
        HStack(spacing: 4) {
          Button("Support the project") {}.buttonStyle(.cfLink())
          CfInlineEmoji(SampleImage.heart.firstFrame, label: nil, tint: .cf(\.accent)).cfText()
        }
      }
    }
  }
}
