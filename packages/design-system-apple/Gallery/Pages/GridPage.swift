import CofobDesign
import SwiftUI

struct GridPage: View {
  var body: some View {
    Examples(maxWidth: .infinity) {
      Example("Basic") {
        CfGrid(columns: 3, minColumnWidth: 160) {
          Box("Drafts")
          Box("Published")
          Box("Archived")
        }
      }
      Example("Column width") {
        CfGrid(minColumnWidth: 128) {
          Box("January")
          Box("February")
          Box("March")
          Box("April")
        }
      }
      Example("List") {
        CfGrid(columns: 2, gap: .sm) {
          Box("CSS")
          Box("React")
          Box("Svelte")
          Box("Stickers")
        }
      }
      Example("Alignment") {
        CfGrid(columns: 2, align: .center) {
          Box {
            Text("Version 2.1").cfHeading(.h3, size: .sm)
            Text("Fixes keyboard focus in the menu and adds a file upload.").cfText()
          }
          Button("Read more") {}.buttonStyle(.cf(.secondary))
        }
      }
    }
  }
}
