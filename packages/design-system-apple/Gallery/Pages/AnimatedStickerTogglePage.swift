import CofobDesign
import SwiftUI

struct AnimatedStickerTogglePage: View {
  @State private var isOn = true

  var body: some View {
    Examples {
      Example("Basic") { CfAnimatedStickerToggle() }
      Example("Label and description") {
        CfAnimatedStickerToggle("Play stickers", description: "Turn this off to show the first frame.")
      }
      Example("Sizes") {
        CfInline {
          CfAnimatedStickerToggle("Small", size: .sm)
          CfAnimatedStickerToggle("Medium", size: .md)
          CfAnimatedStickerToggle("Large", size: .lg)
        }
      }
      Example("With a sticker") {
        VStack(spacing: 16) {
          CfAnimatedSticker(SampleImage.mouse, label: "A mouse straightens its tie")
          CfAnimatedStickerToggle("Animate the mouse")
        }
        .frame(maxWidth: .infinity)
      }
      Example("Controlled") {
        CfAnimatedStickerToggle("Sticker motion", isOn: $isOn)
        Text(isOn ? "On" : "Off").cfText()
      }
    }
  }
}
