import CofobDesign
import SwiftUI

struct SliderPage: View {
  @State private var volume = 40.0
  @State private var quality = 80.0
  @State private var fontSize = 16.0
  @State private var balance = 0.0
  @State private var opacity = 80.0
  @State private var brightness = 30.0
  @State private var saved = 30.0

  var body: some View {
    Examples {
      Example("Basic") {
        CfSlider("Volume", value: $volume)
      }
      Example("Range and format") {
        CfSlider(
          "Image quality", value: $quality, in: 10...100, step: 10,
          hint: "A lower quality makes smaller files."
        ) { "\($0.formatted())%" }
      }
      Example("Controlled") {
        VStack(alignment: .leading, spacing: 16) {
          CfSlider("Font size", value: $fontSize, in: 12...24)
          Text("Field notes").font(.system(size: fontSize))
        }
      }
      Example("Without the value") {
        CfSlider("Balance", value: $balance, in: -1...1, step: 0.1, showValue: false)
          .frame(maxWidth: 240)
      }
      Example("In one line") {
        CfSlider("Opacity", value: $opacity, layout: .inline)
      }
      Example("Disabled") {
        CfSlider("Brightness", value: .constant(60)).disabled(true)
      }
      Example("End of a change") {
        VStack(alignment: .leading, spacing: 8) {
          CfSlider("Screen brightness", value: $brightness, onCommit: { saved = $0 })
          Text("Saved: \(saved.formatted())").cfText()
        }
      }
    }
  }
}
