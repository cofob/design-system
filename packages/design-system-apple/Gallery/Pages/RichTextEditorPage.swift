import CofobDesign
import CofobMarkdown
import SwiftUI

struct RichTextEditorPage: View {
  @State private var note = CfRichTextState()
  @State private var plan = CfRichTextState(
    CfRichText(
      markdown: """
        ## Release plan

        - Write the **notes**
        - Publish the package

        See the [guide](https://example.com/guide).
        """))
  @State private var answer = CfRichTextState(CfRichText(markdown: "Use the **latest** version."))
  @State private var report = CfRichTextState()
  @State private var reportError: LocalizedStringResource?
  @State private var status = ""
  @State private var comment = CfRichTextState()
  @State private var article = CfRichTextState()
  @State private var journal = CfRichTextState()
  @State private var message = CfRichTextState()
  @State private var issue = CfRichTextState()
  @State private var terms = CfRichTextState(CfRichText(markdown: "Read the **terms** before you start."))
  @State private var summary = CfRichTextState(CfRichText(markdown: "Locked by the **owner**."))
  @State private var small = CfRichTextState(CfRichText("Text"))
  @State private var medium = CfRichTextState(CfRichText("Text"))
  @State private var large = CfRichTextState(CfRichText("Text"))
  @State private var log = CfRichTextState()
  @State private var contacts = CfRichTextState(
    CfRichText(markdown: "[Chat](irc://irc.example.com/help)"), linkProtocols: ["https", "irc"])
  @State private var german = CfRichTextState()

  var body: some View {
    Examples {
      Example("Basic") { CfRichTextEditor("Note", state: note, prompt: "Write a note") }
      Example("Markdown value") {
        VStack(spacing: 16) {
          CfRichTextEditor("Plan", state: plan)
          CfCodeBlock(plan.value.markdown, language: "markdown", copyable: false)
        }
      }
      Example("HTML output") {
        VStack(spacing: 16) {
          CfRichTextEditor("Answer", state: answer)
          CfCodeBlock(answer.value.html, language: "html", copyable: false)
        }
      }
      Example("In a form") {
        VStack(alignment: .leading, spacing: 16) {
          CfRichTextEditor(
            "Report", state: report, hint: "Describe the problem in at least 20 characters.",
            error: reportError,
            required: true, maxLength: 500)
          HStack {
            Button("Send") {
              let count = report.text.count
              reportError = count < 20 ? "The report is too short." : nil
              status = count < 20 ? "" : "Sent \(count) characters"
            }
            .buttonStyle(.cf())
            Button("Reset") { report.value = CfRichText() }.buttonStyle(.cf(.secondary))
          }
          if !status.isEmpty { Text(status) }
        }
      }
      Example("Limited formats") {
        CfRichTextEditor(
          "Comment", state: comment, toolbar: [.bold, .italic, .code, .link, .bulletList], size: .sm,
          maxLength: 280)
      }
      Example("Toolbar items") {
        CfRichTextEditor(
          "Article", state: article,
          toolbar: [.headings(2...3), .bold, .italic, .link, .bulletList, .orderedList, .undo, .redo])
      }
      Example("Custom toolbar button") {
        CfRichTextEditor(
          "Journal", state: journal,
          toolbar: [
            .bold, .italic,
            .button("Insert date", systemImage: "calendar") {
              $0.insert(Date.now.formatted(.iso8601.year().month().day()))
            },
          ])
      }
      Example("Without a toolbar") {
        CfRichTextEditor("Message", state: message, toolbar: [], hint: "Keyboard shortcuts work.")
      }
      Example("Commands") {
        VStack(alignment: .leading, spacing: 16) {
          CfRichTextEditor("Issue", state: issue)
          HStack {
            Button("Insert template") {
              issue.insert(
                CfRichText(markdown: "## Steps\n\nOpen the page.\n\n## Result\n\nThe page is empty."))
            }
            Button("Clear") { issue.value = CfRichText() }
          }
          .buttonStyle(.cf(.secondary))
        }
      }
      Example("Read-only") { CfRichTextEditor("Terms", state: terms, readOnly: true) }
      Example("Disabled") { CfRichTextEditor("Summary", state: summary).disabled(true) }
      Example("Sizes") {
        VStack(spacing: 16) {
          CfRichTextEditor("Small", state: small, toolbar: [.bold, .italic, .link], size: .sm)
          CfRichTextEditor("Medium", state: medium, toolbar: [.bold, .italic, .link])
          CfRichTextEditor("Large", state: large, toolbar: [.bold, .italic, .link], size: .lg)
        }
      }
      Example("Height") { CfRichTextEditor("Change log", state: log, minHeight: 80, maxHeight: 192) }
      Example("Link protocols") { CfRichTextEditor("Contacts", state: contacts) }
      Example("Translated labels") {
        CfRichTextEditor(
          "Nachricht", state: german, toolbar: [.bold, .italic, .link],
          labels: CfRichTextLabels(
            toolbar: "Formatierung", bold: "Fett", italic: "Kursiv", link: "Link", apply: "Anwenden",
            remove: "Entfernen", open: "Öffnen", invalidUrl: "Gib eine gültige URL ein."))
      }
    }
  }
}
