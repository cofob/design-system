import CofobDesign
import SwiftUI

struct BlueLinePage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        Text("Notes on \(Text("web design").cfBlueLine())").cfHeading()
      }
      Example("Animated") {
        Text("Projects").cfBlueLine().cfHeading().cfAnimatesBlueLine()
      }
      Example("Rainbow") {
        Text("Colors").cfBlueLine(rainbow: true).cfHeading()
      }
    }
  }
}
