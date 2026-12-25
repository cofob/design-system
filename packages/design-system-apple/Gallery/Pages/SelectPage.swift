import CofobDesign
import SwiftUI

struct SelectPage: View {
  @State private var region: String? = "eu"
  @State private var role: String?
  @State private var font: String? = "manrope"
  @State private var plan: String? = "free"
  @State private var sizes: [String?] = ["10", "10", "10"]
  @State private var order: String? = "newest"
  @State private var month: Int? = 1

  private let rows = [CfOption("10 rows", value: "10")]

  var body: some View {
    Examples(maxWidth: 360) {
      Example("Basic") {
        CfSelect(
          "Region", selection: $region,
          options: [
            CfOption("Europe", value: "eu"), CfOption("North America", value: "us"),
            CfOption("Asia Pacific", value: "ap"),
          ])
      }
      Example("Placeholder and hint") {
        CfSelect(
          "Role", selection: $role,
          options: [CfOption("Editor", value: "editor"), CfOption("Viewer", value: "viewer")],
          placeholder: "Choose a role", hint: "You can change it later.", required: true)
      }
      Example("Groups") {
        CfSelect(
          "Font", selection: $font,
          groups: [
            CfOptionGroup(
              "Sans serif",
              options: [CfOption("Manrope", value: "manrope"), CfOption("Inter", value: "inter")]),
            CfOptionGroup("Monospace", options: [CfOption("IBM Plex Mono", value: "plex-mono")]),
          ])
      }
      Example("With an error") {
        CfSelect(
          "Plan", selection: $plan,
          options: [CfOption("Free", value: "free"), CfOption("Team", value: "team")],
          error: "This plan does not include private notes.")
      }
      Example("Sizes") {
        CfSelect("Small", selection: $sizes[0], options: rows, size: .sm)
        CfSelect("Medium", selection: $sizes[1], options: rows, size: .md)
        CfSelect("Large", selection: $sizes[2], options: rows, size: .lg)
      }
      Example("Controlled") {
        CfSelect(
          "Order", selection: $order,
          options: [CfOption("Newest first", value: "newest"), CfOption("Oldest first", value: "oldest")])
        Text("Order: \(order ?? "none")")
      }
      Example("Many options") {
        CfSelect("Week", selection: $month, options: (1...52).map { CfOption("Week \($0)", value: $0) })
      }
    }
  }
}
