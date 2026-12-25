import CofobDesign
import SwiftUI

struct HeadingPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        Text("Release notes").cfHeading()
      }
      Example("Levels") {
        VStack(alignment: .leading, spacing: 8) {
          Text("Level 1").cfHeading(.h1)
          Text("Level 2").cfHeading(.h2)
          Text("Level 3").cfHeading(.h3)
          Text("Level 4").cfHeading(.h4)
          Text("Level 5").cfHeading(.h5)
          Text("Level 6").cfHeading(.h6)
        }
      }
      Example("Sizes") {
        VStack(alignment: .leading, spacing: 8) {
          Text("Small").cfHeading(size: .sm)
          Text("Medium").cfHeading(size: .md)
          Text("Large").cfHeading(size: .lg)
          Text("Extra large").cfHeading(size: .xl)
          Text("2x large").cfHeading(size: .xxl)
        }
      }
      Example("Number of lines") {
        Text("Moving a photo archive of twenty years from old disks to a new server")
          .cfHeading(.h2, size: .lg)
          .lineLimit(2)
          .frame(maxWidth: 320, alignment: .leading)
      }
    }
  }
}
