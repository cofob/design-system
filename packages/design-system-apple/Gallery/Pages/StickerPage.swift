import CofobDesign
import SwiftUI

struct StickerPage: View {
  var body: some View {
    Examples {
      Example("Basic") { CfSticker("New") }
      Example("Tones") {
        CfInline {
          CfSticker("Draft", tone: .neutral)
          CfSticker("Featured")
          CfSticker("Beta", tone: .info)
          CfSticker("Shipped", tone: .success)
          CfSticker("Unstable", tone: .warning)
          CfSticker("Removed", tone: .danger)
        }
      }
      Example("Rotation") {
        CfInline {
          ForEach([-6, -3, 0, 3, 6], id: \.self) { CfSticker("\($0)", rotation: Double($0)) }
        }
      }
      Example("Image") {
        CfSticker {
          CfAnimatedSticker(CfStickerFile(SampleImage.fox), label: "A smiling fox", playback: .static)
        }
      }
    }
  }
}
