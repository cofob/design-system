import CofobDesign
import SwiftUI

struct MessageQuotePage: View {
  @State private var status = ""

  var body: some View {
    Examples {
      Example("Basic") { CfMessageQuote("Ada", text: "Can you bring the map?") }
      Example("Link") {
        CfMessageQuote("Pinned message", text: "The meeting point is the north gate.", onOpen: {})
      }
      Example("Buttons") {
        CfMessageQuote(
          "Ada", text: "Photo", removeLabel: "Cancel the answer", onOpen: { status = "Opened" },
          onRemove: { status = "Removed" }
        ) {
          SampleImage.ridge.resizable().scaledToFill()
        }
        if !status.isEmpty { Text(status).cfText() }
      }
    }
  }
}
