import CofobDesign
import SwiftUI

struct StatusBarPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfStatusBar("Document") {
          Text("Page 3 of 12")
          Text("1,840 words")
        }
      }
      Example("Items at the end") {
        CfStatusBar("File") {
          Label("Saved", systemImage: "checkmark.circle.fill").foregroundStyle(.cf(\.success))
          Text("Markdown")
          Text(verbatim: "UTF-8")
          Text("2 spaces")
        } end: {
          Text("Line 24")
        }
      }
    }
  }
}
