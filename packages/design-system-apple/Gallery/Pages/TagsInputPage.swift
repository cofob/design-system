import CofobDesign
import SwiftUI

struct TagsInputPage: View {
  @State private var topics = ["Design", "Code"]
  @State private var skills = ["TypeScript"]
  @State private var people: [String] = []
  @State private var hashtags = ["travel", "food"]
  @State private var ingredients = ["Flour", "Water"]
  @State private var keywords: [String] = []
  @State private var languages = ["English", "Estonian"]
  @State private var genres = ["Krimi"]

  var body: some View {
    Examples(maxWidth: 420) {
      Example("Basic") {
        CfTagsInput("Topics", values: $topics, prompt: "Add a topic")
      }
      Example("In a form") {
        CfTagsInput("Skills", values: $skills, hint: "Separate the skills with commas.", required: true)
        CfButtonGroup("Form") {
          Button("Save") {}.buttonStyle(.cf())
          Button("Reset") { skills = ["TypeScript"] }.buttonStyle(.cf(.secondary))
        }
      }
      Example("Validation") {
        CfTagsInput("Invite people", values: $people) {
          $0.contains("@") ? nil : "\($0) is not an email address."
        }
        #if os(iOS)
          .keyboardType(.emailAddress)
          .textInputAutocapitalization(.never)
        #endif
      }
      Example("Maximum") {
        CfTagsInput("Hashtags", values: $hashtags, max: 3, hint: "Up to 3.")
      }
      Example("Controlled") {
        CfTagsInput("Ingredients", values: $ingredients)
        Text("Ingredients: \(ingredients.count)")
      }
      Example("States") {
        CfTagsInput("Keywords", values: $keywords, error: "Add at least one keyword.")
        CfTagsInput("Languages", values: $languages).disabled(true)
      }
      Example("Translated") {
        CfTagsInput(
          "Genres", values: $genres, max: 3,
          labels: CfTagsLabels(
            remove: { "\($0) entfernen" }, added: { "\($0) hinzugefügt" }, removed: { "\($0) entfernt" },
            duplicate: { "\($0) ist schon vorhanden" }, max: { "Höchstens \($0)." })
        )
        .environment(\.locale, Locale(identifier: "de"))
      }
    }
  }
}
