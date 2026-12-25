import CofobDesign
import SwiftUI

struct LinkPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        Text("Read the [installation guide](https://example.com/installation/).").cfText()
      }
      Example("Alone") {
        Link("WCAG 2.2", destination: URL(string: "https://www.w3.org/TR/WCAG22/")!)
          .buttonStyle(.cfLink())
      }
      Example("Underline") {
        CfInline(gap: .lg) {
          Link("Blog", destination: .example).buttonStyle(.cfLink(underline: .always))
          Link("Projects", destination: .example).buttonStyle(.cfLink(underline: .hover))
          Link("About", destination: .example).buttonStyle(.cfLink(underline: .none))
        }
      }
      Example("Quiet") {
        CfInline(gap: .xs, align: .baseline) {
          Text("Written by")
          Link("Mira", destination: .example).buttonStyle(.cfLink(quiet: true))
        }
        .cfText(tone: .muted)
      }
    }
  }
}
