import CofobDesign
import SwiftUI

struct CopyButtonPage: View {
  @State private var state = CfCopyState.idle

  var body: some View {
    Examples {
      Example("Basic") {
        CfCopyButton("npm install")
      }
      Example("Variants") {
        CfInline(gap: .sm) {
          CfCopyButton("primary", labels: CfCopyLabels(copy: "Primary"), variant: .primary)
          CfCopyButton("secondary", labels: CfCopyLabels(copy: "Secondary"), variant: .secondary)
          CfCopyButton("ghost", labels: CfCopyLabels(copy: "Ghost"), variant: .ghost)
          CfCopyButton("danger", labels: CfCopyLabels(copy: "Danger"), variant: .danger)
        }
      }
      Example("Sizes") {
        CfInline(gap: .sm) {
          CfCopyButton("small", labels: CfCopyLabels(copy: "Small"), size: .sm)
          CfCopyButton("medium", labels: CfCopyLabels(copy: "Medium"), size: .md)
          CfCopyButton("large", labels: CfCopyLabels(copy: "Large"), size: .lg)
        }
      }
      Example("Icon only") {
        CfInline(gap: .sm) {
          Text("8f3c2ab").monospaced()
          CfCopyButton(
            "8f3c2ab", labels: CfCopyLabels(copy: "Copy commit"), variant: .ghost, size: .sm, iconOnly: true)
        }
      }
      Example("Labels and messages") {
        CfCopyButton(
          "hello@example.com",
          labels: CfCopyLabels(
            copy: "Copy email", copied: "Email copied", error: "Not copied",
            copiedMessage: "Email address copied.", errorMessage: "Copy the address by hand."))
      }
      Example("Next to a field") {
        HStack(alignment: .bottom, spacing: 8) {
          CfTextField("Invite link", text: .constant("https://example.com/join/k3v9"))
          CfCopyButton("https://example.com/join/k3v9")
        }
      }
      Example("State and reset time") {
        VStack(alignment: .leading, spacing: 8) {
          CfCopyButton("K7QM-42PX", resetAfter: .seconds(5)) { state = $0 }
          Text("State: \(state.rawValue)").cfText()
        }
      }
    }
  }
}
