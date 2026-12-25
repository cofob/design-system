import CofobDesign
import SwiftUI

struct SwitchPage: View {
  @State private var notifications = false
  @State private var backup = true
  @State private var failedBackup = false
  @State private var online = true
  @State private var published = false
  @State private var isSaving = false
  @State private var sizes = [false, true, false]

  var body: some View {
    Examples {
      Example("Basic") {
        Toggle("Build notifications", isOn: $notifications).toggleStyle(.cfSwitch())
      }
      Example("Description and default value") {
        Toggle(isOn: $backup) {
          Text("Daily backup")
          Text("Runs at 03:00.")
        }
        .toggleStyle(.cfSwitch())
      }
      Example("With an error") {
        Toggle("Daily backup", isOn: $failedBackup)
          .toggleStyle(.cfSwitch(error: "The backup did not start. Connect a disk."))
      }
      Example("Controlled") {
        Toggle("Show online status", isOn: $online).toggleStyle(.cfSwitch())
        Text(online ? "Visible to your team" : "Hidden")
      }
      Example("Save on change") {
        Toggle(isSaving ? "Saving" : "Published", isOn: $published)
          .toggleStyle(.cfSwitch())
          .disabled(isSaving)
          .onChange(of: published) {
            isSaving = true
            Task {
              try? await Task.sleep(for: .seconds(1))
              isSaving = false
            }
          }
      }
      Example("Sizes") {
        HStack(spacing: 24) {
          Toggle("Small", isOn: $sizes[0]).toggleStyle(.cfSwitch(size: .sm))
          Toggle("Medium", isOn: $sizes[1]).toggleStyle(.cfSwitch(size: .md))
          Toggle("Large", isOn: $sizes[2]).toggleStyle(.cfSwitch(size: .lg))
        }
      }
      Example("Disabled") {
        HStack(spacing: 24) {
          Toggle("Off", isOn: .constant(false)).toggleStyle(.cfSwitch())
          Toggle("On", isOn: .constant(true)).toggleStyle(.cfSwitch())
        }
        .disabled(true)
      }
    }
  }
}
