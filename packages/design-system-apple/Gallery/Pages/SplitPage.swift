import CofobDesign
import SwiftUI

struct SplitPage: View {
  var body: some View {
    Examples(maxWidth: .infinity) {
      Example("Basic") {
        CfSplit {
          VStack(alignment: .leading, spacing: 8) {
            Text("Profile").cfHeading(.h2, size: .lg)
            Text("Other users see your name and photo.").cfText()
          }
        } side: {
          VStack(alignment: .leading, spacing: 8) {
            Link("Profile", destination: .example)
            Link("Security", destination: .example)
            Link("Billing", destination: .example)
          }
          .buttonStyle(.cfLink())
        }
      }
      Example("Details at the end") {
        CfSplit(sidePosition: .end, sideWidth: 256) {
          Box("Two books and a notebook.")
        } side: {
          Text("Customer: Anna Berg").cfText()
          Text("Total: €48").cfText()
        }
      }
      Example("Hidden in a narrow window") {
        CfSplit(sidePosition: .end, narrowSide: .hidden) {
          Text("The old printer works again. It needed a new belt.").cfText()
        } side: {
          Text("Written by Ada in May").cfText(tone: .muted)
        }
      }
      Example("Gap") {
        CfSplit(gap: .sm) {
          Box("Messages")
        } side: {
          Box("Folders")
        }
      }
    }
  }
}
