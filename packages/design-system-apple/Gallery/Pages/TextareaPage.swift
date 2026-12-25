import CofobDesign
import SwiftUI

struct TextareaPage: View {
  @State private var comment = ""
  @State private var notes = "Fixes keyboard focus in the menu."
  @State private var reason = ""
  @State private var message = ""
  @State private var summary = ""
  @State private var recipients = "mira@example.com"
  @State private var sizes = ["", "", ""]

  var body: some View {
    Examples(maxWidth: 360) {
      Example("Basic") {
        CfTextarea("Comment", text: $comment)
      }
      Example("Hint and rows") {
        CfTextarea("Release notes", text: $notes, rows: 6, hint: "Markdown is supported.")
      }
      Example("With an error") {
        CfTextarea("Reason", text: $reason, error: "Describe the problem.")
      }
      Example("Grows with the text") {
        CfTextarea("Message", text: $message, prompt: "Write a message", rows: 2, maxRows: 6)
      }
      Example("Character counter") {
        CfTextarea(
          "Summary", text: $summary, maxLength: 160, showCount: true, countLabel: "Summary characters left")
      }
      Example("Controlled") {
        CfTextarea("Recipients", text: $recipients, rows: 2, hint: "One address on each line.")
        Text("Recipients: \(recipients.split(separator: "\n").count)")
      }
      Example("Sizes") {
        CfTextarea("Small", text: $sizes[0], size: .sm, rows: 2)
        CfTextarea("Medium", text: $sizes[1], size: .md, rows: 2)
        CfTextarea("Large", text: $sizes[2], size: .lg, rows: 2)
      }
      Example("Disabled") {
        CfTextarea("Note", text: .constant("The archive is read-only."), rows: 2).disabled(true)
      }
    }
  }
}
