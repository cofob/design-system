import CofobDesign
import SwiftUI

struct ColorFieldPage: View {
  @State private var accent = "#0ea5e9"
  @State private var sizes = ["#16a34a", "#ca8a04", "#dc2626"]
  @State private var border = ""
  @State private var text = "#d4d4d8"
  @State private var background = "#fafafa"
  @State private var color = "#7c3aed"
  @State private var saved = "#7c3aed"
  @State private var brand = ""
  @State private var visitors = "#0284c7"

  var body: some View {
    Examples(maxWidth: 360) {
      Example("Basic") {
        CfColorField("Accent", value: $accent)
      }
      Example("Sizes") {
        CfColorField("Small", value: $sizes[0], size: .sm)
        CfColorField("Medium", value: $sizes[1], size: .md)
        CfColorField("Large", value: $sizes[2], size: .lg)
      }
      Example("Hint, error, and disabled") {
        CfColorField("Border", value: $border, hint: "Leave it empty for no border.")
        CfColorField("Text", value: $text, error: "The contrast with the background is too low.")
        CfColorField("Background", value: $background).disabled(true)
      }
      Example("Controlled") {
        CfColorField("Label color", value: $color, onCommit: { saved = $0 })
        Text("Current: \(color). Saved: \(saved)")
      }
      Example("In a form") {
        CfColorField("Brand color", value: $brand, required: true)
        Button("Save") {}.buttonStyle(.cf())
      }
      Example("In a row") {
        HStack(spacing: 16) {
          Text("Visitors")
          CfColorField(
            "Visitors", value: $visitors, size: .sm, labelHidden: true, pickerLabel: "Choose a color")
        }
      }
    }
  }
}
