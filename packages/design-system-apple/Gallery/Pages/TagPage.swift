import CofobDesign
import SwiftUI

struct TagPage: View {
  @State private var topics = ["layout", "color", "motion"]
  @State private var tags = ["release"]
  @State private var value = ""

  var body: some View {
    Examples {
      Example("Basic") {
        CfTag("design")
      }
      Example("Tones") {
        CfInline(gap: .sm) {
          CfTag("design", tone: .neutral)
          CfTag("typography", tone: .accent)
          CfTag("documentation", tone: .info)
          CfTag("stable", tone: .success)
          CfTag("deprecated", tone: .warning)
          CfTag("security", tone: .danger)
        }
      }
      Example("Sizes") {
        CfInline(gap: .sm) {
          CfTag("Small", size: .sm)
          CfTag("Medium")
          CfTag("Large", size: .lg)
        }
      }
      Example("Removable") {
        CfInline(gap: .sm) {
          ForEach(topics, id: \.self) { topic in
            CfTag("\(topic)") { topics.removeAll { $0 == topic } }
          }
        }
      }
      Example("With an input") {
        VStack(alignment: .leading, spacing: 8) {
          CfTextField("Add a tag", text: $value, hint: "Press Enter to add it.").onSubmit(add)
          CfInline(gap: .sm) {
            ForEach(tags, id: \.self) { tag in
              CfTag("\(tag)", tone: .accent) { tags.removeAll { $0 == tag } }
            }
          }
        }
        .frame(maxWidth: 360)
      }
    }
  }

  private func add() {
    let tag = value.trimmingCharacters(in: .whitespaces)
    if !tag.isEmpty && !tags.contains(tag) { tags.append(tag) }
    value = ""
  }
}
