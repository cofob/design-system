import CofobDesign
import SwiftUI

struct FieldRowPage: View {
  @State private var width: Double? = 80
  @State private var height: Double? = 200
  @State private var seed = "4821"
  @State private var first = Date(timeIntervalSince1970: 1_785_585_600)
  @State private var last = Date(timeIntervalSince1970: 1_786_276_800)
  @State private var folder = "Photos"
  @State private var position = ["0", "1.5", "4"]
  @State private var read = true
  @State private var write = false

  var body: some View {
    Examples(maxWidth: 440) {
      Example("Basic") {
        CfFieldRow("Size in centimeters") {
          CfNumberField("Width", value: $width, labelHidden: true)
          CfNumberField("Height", value: $height, labelHidden: true)
        }
      }
      Example("Button at the end") {
        CfFieldRow("Seed") {
          CfTextField("Seed", text: $seed, labelHidden: true)
        } action: {
          Button("New seed", systemImage: "arrow.counterclockwise") {
            seed = "\(Int.random(in: 1000...9999))"
          }
          .buttonStyle(.cfIcon(.ghost))
        }
      }
      Example("Hint and error") {
        CfFieldRow("Trip", hint: "First and last day.") {
          DatePicker("First day", selection: $first, displayedComponents: .date)
          DatePicker("Last day", selection: $last, displayedComponents: .date)
        }
        .labelsHidden()
        CfFieldRow("Stay", error: "The last day is before the first day.") {
          DatePicker("Arrival", selection: $last, displayedComponents: .date)
          DatePicker("Departure", selection: $first, displayedComponents: .date)
        }
        .labelsHidden()
      }
      Example("In a field layout") {
        CfFieldLayout {
          CfTextField("Folder", text: $folder)
          CfFieldRow("Position") {
            CfTextField("Position X", text: $position[0], labelHidden: true)
            CfTextField("Position Y", text: $position[1], labelHidden: true)
            CfTextField("Position Z", text: $position[2], labelHidden: true)
          }
          CfFieldRow("Access") {
            Toggle("Read", isOn: $read)
            Toggle("Write", isOn: $write)
          }
          .toggleStyle(.cfCheckbox())
        }
      }
    }
  }
}
