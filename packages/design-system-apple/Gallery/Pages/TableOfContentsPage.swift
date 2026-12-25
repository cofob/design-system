import CofobDesign
import SwiftUI

struct TableOfContentsPage: View {
  @State private var basic: String?
  @State private var nested: String?
  @State private var initial: String? = "summary"
  @State private var section: String?

  var body: some View {
    Examples {
      Example("Basic") {
        CfGrid(columns: 2) {
          CfTableOfContents(
            items: [
              CfTableOfContentsItem("Install", id: "install"),
              CfTableOfContentsItem("Configure", id: "configure"),
            ], activeId: $basic)
          VStack(alignment: .leading, spacing: 16) {
            part("Install", "Add the package.")
            part("Configure", "Set the theme.")
          }
        }
      }
      Example("Subsections and title") {
        CfGrid(columns: 2) {
          CfTableOfContents(
            "Contents",
            items: [
              CfTableOfContentsItem(
                "Theme", id: "theme",
                children: [
                  CfTableOfContentsItem("Colors", id: "colors"),
                  CfTableOfContentsItem("Dark mode", id: "dark-mode"),
                ]),
              CfTableOfContentsItem("Release", id: "release"),
            ], activeId: $nested)
          VStack(alignment: .leading, spacing: 16) {
            Text("Theme").cfHeading(.h3, size: .md)
            part("Colors", "Use the color tokens.", level: .h4)
            part("Dark mode", "It follows the system.", level: .h4)
            part("Release", "Build and publish.")
          }
        }
      }
      Example("Initial section") {
        CfGrid(columns: 2) {
          CfTableOfContents(
            "Report",
            items: [
              CfTableOfContentsItem("Summary", id: "summary"),
              CfTableOfContentsItem("Results", id: "results"),
            ], activeId: $initial)
          VStack(alignment: .leading, spacing: 16) {
            part("Summary", "Pages load faster.")
            part("Results", "The median is 0.8 s.")
          }
        }
      }
      Example("Controlled, in a scroll area") {
        CfGrid(columns: 2) {
          VStack(alignment: .leading, spacing: 8) {
            CfTableOfContents(
              "Terms",
              items: [
                CfTableOfContentsItem("Delivery", id: "delivery"),
                CfTableOfContentsItem("Returns", id: "returns"),
                CfTableOfContentsItem("Warranty", id: "warranty"),
              ], activeId: $section)
            Text("Section: \(section ?? "none")")
          }
          ScrollView {
            VStack(alignment: .leading, spacing: 80) {
              part("Delivery", "Orders leave the next day.").cfSection("delivery")
              part("Returns", "You have 30 days.").cfSection("returns")
              part("Warranty", "It lasts two years.").cfSection("warranty")
            }
            .frame(maxWidth: .infinity, alignment: .leading)
          }
          .cfSections(activeId: $section)
          .frame(height: 192)
          .accessibilityLabel("Terms")
        }
      }
    }
  }

  private func part(
    _ title: LocalizedStringKey, _ text: LocalizedStringKey, level: AccessibilityHeadingLevel = .h3
  ) -> some View {
    VStack(alignment: .leading, spacing: 8) {
      Text(title).cfHeading(level, size: level == .h3 ? .md : .sm)
      Text(text).cfText()
    }
  }
}
