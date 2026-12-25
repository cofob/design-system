import CofobDesign
import SwiftUI

struct BreadcrumbsPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfBreadcrumbs {
          Link("Home", destination: .example)
          Link("Guides", destination: .example.appending(path: "guides"))
          Text("Keyboard navigation")
        }
      }
      Example("Label") {
        CfBreadcrumbs(label: "Folder path") {
          Link("Files", destination: .example.appending(path: "files"))
          Text("Photos")
        }
      }
    }
  }
}
