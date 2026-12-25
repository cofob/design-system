import CofobDesign
import SwiftUI

struct SeparatorPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        VStack(alignment: .leading, spacing: 16) {
          Text("Account settings")
          Divider().cfSeparator()
          Text("Notification settings")
        }
      }
      Example("Vertical") {
        CfInline {
          Button("Undo") {}.buttonStyle(.cf(.ghost))
          Divider().cfSeparator().frame(height: 24)
          Button("Publish") {}.buttonStyle(.cf(.ghost))
        }
      }
      Example("Between links") {
        CfInline {
          Link("Privacy", destination: .example)
          Divider().cfSeparator().frame(height: 24)
          Link("Terms", destination: .example)
        }
        .buttonStyle(.cfLink())
      }
    }
  }
}
