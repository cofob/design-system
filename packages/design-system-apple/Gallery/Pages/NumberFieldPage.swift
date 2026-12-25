import CofobDesign
import SwiftUI

struct NumberFieldPage: View {
  @State private var guests: Double? = 2
  @State private var port: Double? = 8080
  @State private var opacity: Double? = 0.5
  @State private var weight: Double? = 2.35
  @State private var one: Double? = 1
  @State private var copies: Double?
  @State private var angle: Double? = 45
  @State private var width: Double? = 210
  @State private var blur: Double? = 12
  @State private var column: Double? = 320
  @State private var sizes = [12.0, 16, 20]
  @State private var nights: Double? = 3
  @State private var amount: Double?
  @State private var notebooks: Double? = 1
  @State private var radius: Double? = 8
  @State private var history = [8.0]
  @State private var position: [Double?] = [1.25, -12.5, 0]

  var body: some View {
    Examples {
      Example("Basic") {
        CfNumberField("Guests", value: $guests)
      }
      Example("Range and hint") {
        CfNumberField("Port", value: $port, min: 1024, max: 65535, hint: "From 1024 to 65535.")
      }
      Example("Step") {
        VStack(spacing: 16) {
          CfNumberField("Opacity", value: $opacity, min: 0, max: 1, step: 0.1)
          CfNumberField("Weight, kg", value: $weight, min: 0, step: nil)
        }
      }
      Example("Sizes") {
        VStack(spacing: 16) {
          CfNumberField("Small", value: $one, size: .sm)
          CfNumberField("Medium", value: $one)
          CfNumberField("Large", value: $one, size: .lg)
        }
      }
      Example("Error and disabled") {
        VStack(spacing: 16) {
          CfNumberField("Copies", value: $copies, error: "Enter the number of copies.")
          CfNumberField("Seats", value: .constant(5)).disabled(true)
        }
      }
      Example("Unit") {
        VStack(spacing: 16) {
          CfNumberField("Angle", value: $angle, step: 15, unit: "°")
          CfNumberField("Width", value: $width, unit: "mm", showStepButtons: false) {
            Image(systemName: "arrow.left.and.right")
          }
        }
      }
      Example("Drag to change") {
        CfNumberField(
          "Blur", value: $blur, min: 0, unit: "px", hint: "Drag the label. Shift is faster.", scrub: true)
      }
      Example("Calculations") {
        CfNumberField(
          "Column width", value: $column, min: 0, maximumFractionDigits: 2, unit: "px",
          hint: "Type 960/7 and press Enter.", calculate: true)
      }
      Example("Different values") {
        VStack(alignment: .leading, spacing: 8) {
          CfNumberField(
            "Font size of 3 layers",
            value: Binding {
              sizes[0]
            } set: { size in
              if let size { sizes = sizes.map { _ in size } }
            }, min: 1, mixed: sizes.contains { $0 != sizes[0] }, mixedLabel: "Different sizes")
          Text("Layers: \(sizes.map { $0.formatted() }.joined(separator: ", "))").cfText()
        }
      }
      Example("Controlled") {
        VStack(alignment: .leading, spacing: 8) {
          CfNumberField("Nights", value: $nights, min: 1)
          Text("Total: €\(((nights ?? 0) * 80).formatted())").cfText()
        }
      }
      Example("In a form") {
        VStack(alignment: .leading, spacing: 16) {
          CfNumberField("Amount, €", value: $amount, min: 5, step: 5, required: true)
          Button("Donate") {}.buttonStyle(.cf())
        }
      }
      Example("In a table row") {
        HStack {
          Text("Notebook").cfText()
          Spacer()
          CfNumberField(
            "Notebook quantity", value: $notebooks, min: 0, size: .sm, labelHidden: true,
            decrementLabel: "Remove one notebook", incrementLabel: "Add one notebook"
          )
          .frame(width: 128)
        }
      }
      Example("Undo history") {
        VStack(alignment: .leading, spacing: 8) {
          CfNumberField(
            "Radius", value: $radius, min: 0, max: 60, unit: "px", scrub: true,
            onCommit: { history.append($0 ?? 0) })
          RoundedRectangle(cornerRadius: radius ?? 0).stroke(lineWidth: 2).frame(width: 120, height: 120)
          Button("Undo (\(history.count - 1))") {
            history.removeLast()
            radius = history.last
          }
          .buttonStyle(.cf(.secondary))
          .disabled(history.count == 1)
        }
      }
      Example("In a property panel") {
        HStack(spacing: 4) {
          ForEach(Array(["X", "Y", "Z"].enumerated()), id: \.offset) { index, axis in
            CfNumberField(
              "Position \(axis)", value: $position[index], step: 0.1, maximumFractionDigits: 3, unit: "m",
              size: .sm, labelHidden: true, showStepButtons: false, scrub: true, calculate: true
            ) {
              Text(verbatim: axis)
            }
          }
        }
        .frame(maxWidth: 256)
        .environment(\.cofobTheme.density, .dense)
      }
    }
  }
}
