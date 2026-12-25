import CofobDesign
import SwiftUI

struct CheckboxPage: View {
  private struct Folder: Identifiable {
    let id: String
    var isSelected: Bool
  }

  @State private var archived = false
  @State private var drafts = true
  @State private var privacy = false
  @State private var terms = false
  @State private var sizes = [false, true, false]
  @State private var confirmed = false
  @State private var folders = [
    Folder(id: "Inbox", isSelected: true), Folder(id: "Projects", isSelected: false),
  ]

  var body: some View {
    Examples {
      Example("Basic") {
        Toggle("Include archived notes", isOn: $archived).toggleStyle(.cfCheckbox())
      }
      Example("Description and default value") {
        Toggle(isOn: $drafts) {
          Text("Include drafts")
          Text("Show notes that are not published.")
        }
        .toggleStyle(.cfCheckbox())
      }
      Example("With an error") {
        Toggle("I accept the privacy policy", isOn: $privacy)
          .toggleStyle(.cfCheckbox(error: "Accept the policy to continue."))
      }
      Example("Link in the label") {
        Toggle(isOn: $terms) {
          Text("I accept the [terms of use](https://example.com/terms/)").cfText()
        }
        .toggleStyle(.cfCheckbox())
      }
      Example("Sizes") {
        CfInline(gap: .lg) {
          Toggle("Small", isOn: $sizes[0]).toggleStyle(.cfCheckbox(size: .sm))
          Toggle("Medium", isOn: $sizes[1]).toggleStyle(.cfCheckbox(size: .md))
          Toggle("Large", isOn: $sizes[2]).toggleStyle(.cfCheckbox(size: .lg))
        }
      }
      Example("Controlled") {
        Toggle("I saved the recovery codes", isOn: $confirmed).toggleStyle(.cfCheckbox())
        Button("Continue") {}.buttonStyle(.cf()).disabled(!confirmed)
      }
      Example("Select all") {
        VStack(alignment: .leading, spacing: 8) {
          Toggle("All folders", sources: $folders, isOn: \.isSelected)
          ForEach($folders) { $folder in Toggle(folder.id, isOn: $folder.isSelected) }
        }
        .toggleStyle(.cfCheckbox())
      }
      Example("Disabled") {
        CfInline(gap: .lg) {
          Toggle("Off", isOn: .constant(false))
          Toggle("On", isOn: .constant(true))
        }
        .toggleStyle(.cfCheckbox())
        .disabled(true)
      }
    }
  }
}
