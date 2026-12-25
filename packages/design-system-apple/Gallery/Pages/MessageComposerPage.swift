import CofobDesign
import SwiftUI

struct MessageComposerPage: View {
  var body: some View {
    Examples {
      Example("Basic") { BasicComposer() }
      Example("Pending and error") { ComposerWithError() }
      Example("Controlled") { ControlledComposer() }
      Example("More buttons") { ComposerWithButton() }
      Example("Suggestions") { ComposerWithSuggestions() }
      Example("Attachments") { ComposerWithTags() }
      Example("States") { ComposerStates() }
      Example("Translated") {
        ComposerWithDraft { draft in
          CfMessageComposer("Nachricht", text: draft, prompt: "Nachricht schreiben", sendLabel: "Senden") {
            _ in
            true
          }
        }
      }
      Example("Answer to a message") { ComposerWithQuote() }
      Example("Pasted and dropped files") { ComposerWithFiles() }
      Example("Formatting") {
        ComposerWithDraft("We start at **eleven**.") { draft in
          CfMessageComposer("Formatted message", text: draft, formatting: true) { _ in true }
        }
      }
    }
  }
}

/// Keeps the text of a composer.
private struct ComposerWithDraft<Content: View>: View {
  @State private var draft: String
  private let content: (Binding<String>) -> Content

  init(_ draft: String = "", @ViewBuilder content: @escaping (Binding<String>) -> Content) {
    _draft = State(initialValue: draft)
    self.content = content
  }

  var body: some View { content($draft) }
}

private struct BasicComposer: View {
  @State private var draft = ""
  @State private var sent = "nothing"

  var body: some View {
    CfMessageComposer(text: $draft) { text in
      sent = text
      return true
    }
    Text("Sent: \(sent)").cfText()
  }
}

private struct ComposerWithError: View {
  @State private var draft = "I will be late."
  @State private var attempts = 0
  @State private var error: LocalizedStringResource?

  var body: some View {
    CfMessageComposer("Reply", text: $draft, error: error) { _ in
      error = nil
      try? await Task.sleep(for: .seconds(1))
      attempts += 1
      if attempts == 1 { error = "The message was not sent. Send it again." }
      return attempts > 1
    }
  }
}

private struct ControlledComposer: View {
  @State private var draft = "Thank you!"

  var body: some View {
    CfMessageComposer("Answer", text: $draft) { _ in true }
      .onChange(of: draft) { draft = String(draft.prefix(200)) }
    CfInline(gap: .sm) {
      Button("Use a template") { draft = "I will check it." }.buttonStyle(.cf(.secondary, size: .sm))
      Text("\(draft.count) of 200").cfText()
    }
  }
}

private struct ComposerWithButton: View {
  @State private var draft = ""

  var body: some View {
    CfMessageComposer("Comment", text: $draft) { _ in
      true
    } actions: {
      Button("Add a smile", systemImage: "face.smiling") { draft += "🙂" }
    }
  }
}

private struct ComposerWithSuggestions: View {
  @State private var draft = ""

  private nonisolated static let people = [
    CfMessageSuggestion("ada", "Ada Green", description: "Design", text: "@Ada"),
    CfMessageSuggestion("bo", "Bo Lind", description: "Support", text: "@Bo"),
    CfMessageSuggestion("mira", "Mira Rao", description: "Development", text: "@Mira"),
  ]

  var body: some View {
    CfMessageComposer(
      text: $draft, prompt: "Write @ to name a person",
      suggestions: [
        CfMessageSuggestions("@", "People") { word in
          Self.people.filter { word.isEmpty || $0.label.lowercased().hasPrefix(word.lowercased()) }
        }
      ]
    ) { _ in
      true
    } actions: {
      Button("Name a person", systemImage: "at") { draft += "@" }
    }
  }
}

private struct ComposerWithTags: View {
  @State private var draft = ""
  @State private var files: [String] = []

  var body: some View {
    if !files.isEmpty { CfInline(gap: .sm) { ForEach(files, id: \.self) { CfTag("\($0)") } } }
    CfMessageComposer("Message with files", text: $draft, allowsEmpty: !files.isEmpty) { _ in
      files = []
      return true
    } actions: {
      Button("Attach a photo", systemImage: "paperclip") { files.append("photo-\(files.count + 1).jpg") }
    }
  }
}

private struct ComposerStates: View {
  var body: some View {
    CfMessageComposer("Message to Mira", text: .constant("I will be late."), isPending: true) { _ in true }
    CfMessageComposer("Message to a closed chat", text: .constant(""), prompt: "This chat is closed") { _ in
      true
    }
    .disabled(true)
  }
}

private struct ComposerWithQuote: View {
  @State private var draft = ""
  @State private var hasQuote = true

  var body: some View {
    CfMessageComposer("Answer", text: $draft) { _ in
      hasQuote = false
      return true
    } header: {
      if hasQuote { CfMessageQuote("Ada", text: "Can you bring the map?", onRemove: { hasQuote = false }) }
    }
  }
}

private struct ComposerWithFiles: View {
  @State private var draft = ""
  @State private var files = [CfAttachment("1", name: "Route.pdf", size: 48_200)]

  var body: some View {
    CfMessageComposer("Message with files", text: $draft, allowsEmpty: !files.isEmpty) { _ in
      files = []
      return true
    } header: {
      if !files.isEmpty { CfAttachmentList(files, onRemove: { id in files.removeAll { $0.id == id } }) }
    }
    .onFiles { urls in files += urls.map { CfAttachment($0.path, name: $0.lastPathComponent) } }
  }
}
