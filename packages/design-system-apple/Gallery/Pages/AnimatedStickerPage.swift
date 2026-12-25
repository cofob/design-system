import CofobDesign
import SwiftUI

struct AnimatedStickerPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfAnimatedSticker(SampleImage.mouse, label: "A mouse straightens its tie")
      }
      Example("First frame only") {
        CfAnimatedSticker(SampleImage.mouse, label: "A mouse", playback: .static)
      }
      Example("Placeholder") {
        // Visible until the files are there.
        CfAnimatedSticker(CfStickerFile(nil), label: "A mouse", placeholder: Image(systemName: "photo"))
          .foregroundStyle(.cf(\.textMuted))
      }
    }
  }
}
