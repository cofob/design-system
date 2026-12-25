import CofobDesign
import SwiftUI

struct HighlightPage: View {
  @State private var query = "log"

  var body: some View {
    Examples {
      Example("Basic") {
        Text("Back up the database before you move the backup server.", highlighting: "back").cfText()
      }
      Example("With a search field") {
        VStack(alignment: .leading, spacing: 16) {
          CfTextField("Find in the text", text: $query)
          Text(
            "The relay writes its log to standard output. Set a log level to get fewer lines.",
            highlighting: query
          )
          .cfText()
        }
      }
      Example("Case-sensitive") {
        Text("IT works, and it is fast.", highlighting: "IT", caseSensitive: true).cfText()
      }
    }
  }
}
