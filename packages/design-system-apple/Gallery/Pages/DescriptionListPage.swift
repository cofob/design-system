import CofobDesign
import SwiftUI

struct DescriptionListPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfDescriptionList {
          LabeledContent("Status", value: "Deployed")
          LabeledContent("Branch", value: "main")
        }
      }
      Example("Side by side") {
        CfDescriptionList(layout: .sideBySide(termWidth: 128)) {
          LabeledContent("Upload size", value: "5 MB")
          LabeledContent("Formats", value: "PNG, JPEG, WebP")
        }
      }
      Example("Numbers") {
        CfDescriptionList(layout: .spaced) {
          LabeledContent("Photos", value: "1,284")
          LabeledContent("Videos", value: "96")
          LabeledContent("Free space", value: "12.4 GB")
        }
      }
      Example("Columns") {
        CfDescriptionList(minColumnWidth: 128) {
          LabeledContent("Status", value: "Deployed")
          LabeledContent("Branch", value: "main")
          LabeledContent("Region", value: "Frankfurt")
          LabeledContent("Duration", value: "42 s")
        }
      }
      Example("Divided") {
        CfDescriptionList(divided: true) {
          LabeledContent("Started", value: "19 July, 09:00")
          LabeledContent("Duration", value: "42 seconds")
        }
      }
      Example("Details and total") {
        CfDescriptionList(layout: .sideBySide(), divided: true) {
          line("Keyboard", "Aluminum", "€189.00")
          line("Keycaps", "Walnut", "€95.00")
          line("Shipping", "Express", "€14.00")
          LabeledContent("Total", value: "€298.00").cfTotal()
        }
      }
      Example("Custom content") {
        CfDescriptionList {
          LabeledContent("Maintainers") {
            Text("Alex")
            Text("Sam")
          }
          LabeledContent("Repository") {
            Link("cofob/design-system", destination: .example).buttonStyle(.cfLink())
          }
        }
      }
      Example("In a card") {
        CfCard {
          CfDescriptionList(layout: .sideBySide(), divided: true) {
            LabeledContent("Plan") { CfBadge("Pro", tone: .accent) }
            LabeledContent("Renews", value: "1 August")
            LabeledContent("Price", value: "€12 per month")
          }
        }
      }
    }
  }

  private func line(_ term: LocalizedStringKey, _ detail: LocalizedStringKey, _ price: String) -> some View {
    LabeledContent {
      Text(price)
    } label: {
      Text(term)
      Text(detail)
    }
  }
}
