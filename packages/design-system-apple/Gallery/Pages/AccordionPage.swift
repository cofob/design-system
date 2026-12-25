import CofobDesign
import SwiftUI

struct AccordionPage: View {
  @State private var open: Set = ["shipping"]

  var body: some View {
    Examples {
      Example("Basic") {
        CfAccordion<String, _> {
          CfAccordionItem("Is there a free plan?", id: "cost") { Text("Yes. It includes one project.") }
          CfAccordionItem("Can I export my notes?", id: "export") { Text("Yes, as Markdown or HTML.") }
        }
      }
      Example("Multiple open items") {
        CfAccordion(open: ["added", "fixed"], multiple: true) {
          CfAccordionItem("Added", id: "added") { Text("Search in archived notes.") }
          CfAccordionItem("Fixed", id: "fixed") { Text("Focus order in the editor.") }
          CfAccordionItem("Removed", id: "removed") { Text("The old import page.") }
        }
      }
      Example("Controlled") {
        VStack(alignment: .leading, spacing: 12) {
          CfAccordion(selection: $open) {
            CfAccordionItem("Shipping", id: "shipping") { Text("Two to four days.") }
            CfAccordionItem("Returns", id: "returns") { Text("Free for 30 days.") }
          }
          Text("Open: \(open.isEmpty ? "none" : open.sorted().joined(separator: ", "))")
        }
      }
      Example("Rich content") {
        CfAccordion(open: ["search"]) {
          CfAccordionItem("Search", id: "search") {
            CfInline(gap: .xs, align: .baseline) {
              Text("Press")
              CfKbd("/")
              Text("to search.")
            }
          }
          CfAccordionItem("Contact", id: "contact") {
            Link("Send a message", destination: .example).buttonStyle(.cfLink())
          }
        }
      }
    }
  }
}
