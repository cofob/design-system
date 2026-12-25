import CofobDesign
import SwiftUI

struct ContainerPage: View {
  var body: some View {
    Examples(maxWidth: .infinity) {
      Example("Basic") {
        VStack(alignment: .leading, spacing: 8) {
          Text("Projects").cfHeading()
          Text("Open source tools and libraries.").cfText()
        }
        .cfContainer()
      }
      Example("Sizes") {
        VStack(spacing: 8) {
          Box("Narrow").cfContainer(.narrow)
          Box("Default").cfContainer()
          Box("Wide").cfContainer(.wide)
          Box("Full").cfContainer(.full)
        }
      }
    }
  }
}
