import CofobDesign
import SwiftUI

struct FieldLayoutPage: View {
  @State private var name = "Kitchen"
  @State private var room = "Living"
  @State private var windows: Double? = 2
  @State private var heating = true
  @State private var date = Date(timeIntervalSince1970: 1_785_585_600)
  @State private var address = "guide"
  @State private var email = "ada@"
  @State private var language = "English"
  @State private var summary = ""
  @State private var rules = false
  @State private var channel = "stable"
  @State private var company = ""
  @State private var street = ""
  @State private var city = ""
  @State private var width: Double? = 320
  @State private var height: Double? = 80
  @State private var align = "Start"
  @State private var opacity = 80.0
  @State private var shadow = 5.0
  @State private var visible = true
  @State private var locked = false

  var body: some View {
    Examples(maxWidth: 440) {
      Example("Basic") {
        CfFieldLayout {
          CfTextField("Name", text: $name)
          CfField("Room type") { picker("Room type", $room, ["Living", "Storage"]) }
          CfNumberField("Windows", value: $windows, min: 0)
          Toggle("Heating", isOn: $heating).toggleStyle(.cfSwitch())
        }
      }
      Example("Label width") {
        CfFieldLayout(labelWidth: 80) {
          CfField("Date") { DatePicker("Date", selection: $date, displayedComponents: .date) }
          CfField("Time") { DatePicker("Time", selection: $date, displayedComponents: .hourAndMinute) }
        }
      }
      Example("Hints and errors") {
        CfFieldLayout {
          CfTextField("Address", text: $address, hint: "Part of the URL.")
          CfTextField("Email", text: $email, error: "Enter an email address.")
          CfField("Language", hint: "The language of the text.") {
            picker("Language", $language, ["German", "English"])
          }
          CfTextField(
            "Summary", text: $summary, hint: "For search results.", maxLength: 160, showCount: true)
          CfRadioGroup(
            "Channel", selection: $channel,
            options: [CfOption("Stable", value: "stable"), CfOption("Beta", value: "beta")])
          Toggle("I read the rules", isOn: $rules)
            .toggleStyle(.cfCheckbox(error: "Read the rules first."))
        }
      }
      Example("In a form") {
        CfForm(onSubmit: {}) { submit in
          CfFieldLayout {
            CfTextField("Company", text: $company, required: true)
            CfFieldset("Invoice address") {
              CfTextField("Street", text: $street)
              CfTextField("City", text: $city)
            }
            Button("Save", action: submit).buttonStyle(.cf())
          }
        }
      }
      Example("Property panel") {
        Box(padding: 12) {
          CfFieldLayout {
            CfFieldRow("Size") {
              CfNumberField("Width", value: $width, size: .sm, labelHidden: true)
              CfNumberField("Height", value: $height, size: .sm, labelHidden: true)
            }
            CfField("Align") { picker("Align", $align, ["Start", "End"]) }
            CfSlider("Opacity", value: $opacity)
            CfSlider("Shadow", value: $shadow)
            CfFieldRow("State") {
              Toggle("Visible", isOn: $visible)
              Toggle("Locked", isOn: $locked)
            }
            .toggleStyle(.cfCheckbox(size: .sm))
          }
        }
        .frame(width: 320)
        .environment(\.cofobTheme.density, .dense)
      }
    }
  }

  private func picker(_ title: LocalizedStringKey, _ selection: Binding<String>, _ values: [String])
    -> some View
  {
    Picker(title, selection: selection) { ForEach(values, id: \.self) { Text($0) } }
  }
}
