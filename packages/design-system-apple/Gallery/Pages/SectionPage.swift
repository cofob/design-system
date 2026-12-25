import CofobDesign
import SwiftUI

struct SectionPage: View {
  var body: some View {
    Examples(maxWidth: .infinity) {
      Example("Basic") {
        CfSection("Releases") {
          Text("Version 2.1 fixes keyboard focus in the menu.").cfText()
        }
      }
      Example("Header") {
        CfSection("Projects", eyebrow: "Work", description: "Open source tools and libraries.") {
          Text("Each project has a changelog.").cfText()
        }
      }
      Example("Title next to the content") {
        CfSection(
          "Shipping", description: "Orders from the last 30 days.", titleSize: .md, layout: .sideBySide
        ) {
          Text("We send an order on the next working day.").cfText()
          Text("A letter takes two days, and a parcel takes four.").cfText()
        }
      }
      Example("Surfaces") {
        VStack(spacing: 0) {
          CfSection(surface: .canvas) { Text("Canvas").cfText() }
          CfSection(surface: .subtle) { Text("Subtle").cfText() }
          CfSection(surface: .accent) { Text("Accent").cfText() }
        }
      }
      Example("Spacing") {
        VStack(spacing: 0) {
          CfSection(spacing: .sm, surface: .subtle) { Text("Small").cfText() }
          CfSection(spacing: .md, surface: .subtle) { Text("Medium").cfText() }
          CfSection(spacing: .lg, surface: .subtle) { Text("Large").cfText() }
        }
      }
    }
  }
}
