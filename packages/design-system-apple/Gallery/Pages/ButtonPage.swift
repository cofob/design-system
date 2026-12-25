import CofobDesign
import SwiftUI

struct ButtonPage: View {
  @State private var isUploading = false
  @State private var email = ""

  var body: some View {
    Examples {
      Example("Basic") {
        Button("Save changes") { print("Saved") }.buttonStyle(.cf())
      }
      Example("Variants") {
        CfInline(gap: .sm) {
          Button("Publish") {}.buttonStyle(.cf(.primary))
          Button("Preview") {}.buttonStyle(.cf(.secondary))
          Button("Cancel") {}.buttonStyle(.cf(.ghost))
          Button("Delete") {}.buttonStyle(.cf(.danger))
        }
      }
      Example("Sizes") {
        CfInline(gap: .sm) {
          Button("Small") {}.buttonStyle(.cf(size: .sm))
          Button("Medium") {}.buttonStyle(.cf(size: .md))
          Button("Large") {}.buttonStyle(.cf(size: .lg))
        }
      }
      Example("Icons") {
        CfInline(gap: .sm) {
          Button("Save", systemImage: "square.and.arrow.down") {}.buttonStyle(.cf())
          Button {
          } label: {
            Label("Next", systemImage: "arrow.right").labelStyle(.cfEndIcon)
          }
          .buttonStyle(.cf(.secondary))
          Button {
          } label: {
            Label("Star", systemImage: "star.fill")
            Text("12").monospacedDigit()
          }
          .buttonStyle(.cf(.secondary))
        }
      }
      Example("Link") {
        CfInline(gap: .sm) {
          Link("Prices", destination: .example).buttonStyle(.cf())
          Link("Archive", destination: .example).buttonStyle(.cf(.secondary)).disabled(true)
        }
      }
      Example("Disabled") {
        CfInline(gap: .sm) {
          Button("Publish") {}.buttonStyle(.cf(.primary))
          Button("Archive") {}.buttonStyle(.cf(.secondary))
        }
        .disabled(true)
      }
      Example("Loading") {
        CfInline(gap: .sm) {
          Button("Publish") {}.buttonStyle(.cf(loading: true))
          Button("Preview", systemImage: "eye") {}.buttonStyle(.cf(.secondary, loading: true))
        }
      }
      Example("Loading after a press") {
        Button("Upload") {
          isUploading = true
          Task {
            try? await Task.sleep(for: .seconds(2))
            isUploading = false
          }
        }
        .buttonStyle(.cf(loading: isUploading))
      }
      Example("In a form") {
        VStack(alignment: .leading, spacing: 16) {
          CfTextField("Email", text: $email, required: true)
          Button("Subscribe") {}.buttonStyle(.cf(fullWidth: true)).keyboardShortcut(.defaultAction)
        }
        .frame(maxWidth: 360)
      }
    }
  }
}
