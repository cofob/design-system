import CofobDesign
import SwiftUI

struct ChatThreadPage: View {
  @State private var answered = ""
  @State private var selected: Set = ["1"]

  var body: some View {
    Examples {
      Example("Basic") {
        CfChatThread(
          [
            CfChatMessage("1", author: "Mira", text: "The build is green again.", time: "09:41"),
            CfChatMessage("2", author: "Mira", text: "Can you review the notes?", time: "09:42"),
            CfChatMessage(
              "3", author: "Jonas", text: "Yes, I will do it before lunch.", time: "09:44", isOwn: true),
          ], label: "Release discussion")
      }
      Example("Avatars") {
        CfChatThread(
          [CfChatMessage("1", author: "Fox", text: "I am at the gate.", avatar: .image(SampleImage.day))],
          label: "Garden chat")
      }
      Example("Links") {
        CfChatThread(
          [
            CfChatMessage(
              "1", author: "Mira", text: "The report is ready.\n" + link("July report", "reports/july/")),
            CfChatMessage("2", author: "Jonas", text: link("https://example.com/", ""), isOwn: true),
          ], label: "Reports")
      }
      Example("Rich content") {
        CfChatThread([CfChatMessage("1", author: "Jonas", text: "")], label: "Tips") { _ in
          HStack(spacing: 4) {
            Text("Press")
            CfKbd("/")
            Text("to search.")
          }
          .cfText()
        }
      }
      Example("Quote, link, and reactions") { ThreadWithParts() }
      Example("Dates") {
        CfChatThread(
          [
            CfChatMessage(
              "1", author: "Mira", text: "The build is green again.", date: date("2026-07-19T16:20:00Z")),
            CfChatMessage(
              "2", author: "Mira", text: "I will release it now.", date: date("2026-07-20T07:05:00Z")),
            CfChatMessage(
              "3", author: "Jonas", text: "Good.", date: date("2026-07-20T07:12:00Z"), isOwn: true),
          ], label: "Release dates",
          labels: CfChatThreadLabels(day: { $0 > date("2026-07-20T00:00:00Z") ? "Today" : nil })
        )
        .environment(\.timeZone, TimeZone(identifier: "Europe/Berlin")!)
        .environment(\.locale, Locale(identifier: "en_GB"))
      }
      Example("Typing") {
        CfChatThread(
          [CfChatMessage("1", author: "Jonas", text: "When do we meet?", isOwn: true)], label: "Meeting",
          typing: ["Mira", "Ada"])
      }
      Example("Send status") { ThreadWithStatus() }
      Example("Message actions") {
        CfChatThread(
          [
            CfChatMessage("1", author: "Mira", text: "The meeting is at ten."),
            CfChatMessage("2", author: "Jonas", text: "I will be there.", isOwn: true),
          ], label: "Team"
        ) { _ in
        } actions: { message in
          Button("Answer", systemImage: "arrowshape.turn.up.left") {
            answered = String(message.text.characters)
          }
        }
        if !answered.isEmpty { Text("Answer to: \(answered)").cfText() }
      }
      Example("Scrollable") { ScrollableThread() }
      Example("With a composer") { ThreadWithComposer() }
      Example("In a panel") { ThreadInPanel() }
      Example("Translated") { TranslatedThread() }
      Example("Message types") {
        CfChatThread(
          [
            CfChatMessage("joined", author: "Ada", text: "Ada joined the group", variant: .event),
            CfChatMessage("photo", author: "Ada", text: "", variant: .plain),
            CfChatMessage(
              "plan", author: "Jonas", text: "We start at eleven.", date: date("2026-07-19T09:41:00Z"),
              isOwn: true, status: .read, isEdited: true),
          ], label: "Walk"
        ) { message in
          if message.id == "photo" {
            SampleImage.ridge.resizable().scaledToFit().frame(width: 160).clipShape(.rect(cornerRadius: 8))
              .accessibilityLabel("A ridge at sunset")
          }
        }
        .environment(\.timeZone, .gmt)
      }
      Example("Without names") {
        CfChatThread(
          [
            CfChatMessage("1", author: "Ada", text: "Are you at home?"),
            CfChatMessage("2", author: "Jonas", text: "In ten minutes.", isOwn: true),
          ], label: "Ada", authors: .none)
      }
      Example("New messages") {
        CfChatThread(
          (1...12).map {
            CfChatMessage("\($0)", author: $0 % 3 == 1 ? "Noor" : "Ada", text: "Message \($0)")
          }, label: "Garden", unreadFrom: "6", maxHeight: 256)
      }
      Example("Selected messages") {
        CfChatThread(
          [
            CfChatMessage("1", author: "Ada", text: "The door code is 4711."),
            CfChatMessage("2", author: "Jonas", text: "Thank you.", isOwn: true),
          ], label: "House", selection: $selected)
        Text("\(selected.count) selected").cfText()
      }
      Example("Long conversation") { LongThread() }
    }
  }
}

private func date(_ text: String) -> Date { (try? Date(text, strategy: .iso8601)) ?? .distantPast }

private func link(_ text: String, _ path: String) -> AttributedString {
  var link = AttributedString(text)
  link.link = URL.example.appending(path: path)
  return link
}

private struct ThreadWithParts: View {
  var body: some View {
    CfChatThread(
      [
        CfChatMessage(
          "route", author: "Ada", text: "Here is the route.", date: date("2026-07-19T09:41:00Z")),
        CfChatMessage("answer", author: "Jonas", text: "", date: date("2026-07-19T09:42:00Z"), isOwn: true),
      ], label: "Route"
    ) { message in
      if message.id == "route" {
        CfLinkPreview(
          "Ten short walks", url: .example, description: "Routes that start at a station.",
          site: "walks.example")
        CfReactions([CfReaction("thumbs-up", "Thumbs up", .text("👍"), count: 3)])
      } else {
        CfMessageQuote("Ada", text: "Here is the route.")
        Text("Thank you!").cfText()
      }
    }
    .environment(\.timeZone, .gmt)
  }
}

private struct ThreadWithStatus: View {
  @State private var messages = [
    CfChatMessage(
      "1", author: "Jonas", text: "I am on the train.", time: "09:41", isOwn: true, status: .sent),
    CfChatMessage("2", author: "Jonas", text: "I will be late.", time: "09:44", isOwn: true, status: .failed),
  ]

  var body: some View {
    CfChatThread(messages, label: "Travel").onRetry { _ in
      Task {
        messages[1].status = .sending
        try? await Task.sleep(for: .seconds(1))
        messages[1].status = .sent
      }
    }
  }
}

private struct ScrollableThread: View {
  @State private var messages = [
    "The tests run.", "Two tests fail.", "I look at the log.", "The port is in use.", "I changed the port.",
    "All tests pass.",
  ].enumerated().map { CfChatMessage("\($0)", author: "Mira", text: $1) }
  @State private var first = 0

  var body: some View {
    CfChatThread(messages, label: "Test run", maxHeight: 256)
    CfInline(gap: .sm) {
      Button("Load older messages") {
        messages =
          (1...3).map { CfChatMessage("\(first - 4 + $0)", author: "Mira", text: "An older message.") }
          + messages
        first -= 3
      }
      Button("Receive a message") {
        messages.append(
          CfChatMessage("\(messages.count + first)", author: "Mira", text: "The next run starts."))
      }
    }
    .buttonStyle(.cf(.secondary))
  }
}

private struct ThreadWithComposer: View {
  @State private var messages = [
    CfChatMessage("1", author: "Mira", text: "Hello. What is the order number?")
  ]
  @State private var draft = ""
  @State private var typing: [String] = []

  var body: some View {
    CfChatThread(messages, label: "Support", typing: typing)
    CfMessageComposer("Message to support", text: $draft) { text in
      add(text, by: "Jonas")
      typing = ["Mira"]
      Task {
        try? await Task.sleep(for: .seconds(1.5))
        typing = []
        add("Thank you. I will check it.", by: "Mira")
      }
      return true
    }
  }

  private func add(_ text: String, by author: String) {
    messages.append(
      CfChatMessage("\(messages.count + 1)", author: author, text: text, isOwn: author == "Jonas"))
  }
}

private struct ThreadInPanel: View {
  @State private var messages = [
    CfChatMessage("1", author: "Mira", text: "The tests run."),
    CfChatMessage("2", author: "Mira", text: "Two tests fail."),
    CfChatMessage("3", author: "Jonas", text: "The port is in use.", isOwn: true),
    CfChatMessage("4", author: "Mira", text: "All tests pass."),
  ]
  @State private var draft = ""

  var body: some View {
    CfPanel("Tests", scrollable: false, padded: false) {
      CfChatThread(messages, label: "Messages in tests", maxHeight: nil)
    } footer: {
      CfMessageComposer("Message to tests", text: $draft) { text in
        messages.append(CfChatMessage("\(messages.count + 1)", author: "Jonas", text: text, isOwn: true))
        return true
      }
    }
    .frame(height: 400)
    .clipShape(.rect(cornerRadius: 8))
    .overlay { RoundedRectangle(cornerRadius: 8).strokeBorder(.cf(\.border)).allowsHitTesting(false) }
  }
}

private struct TranslatedThread: View {
  @State private var status = CfChatMessageStatus.failed

  var body: some View {
    CfChatThread(
      [
        CfChatMessage(
          "1", author: "Jonas", text: "Ich komme später.", date: date("2026-07-20T07:12:00Z"), isOwn: true,
          status: status)
      ], label: "Reise", typing: ["Mira"],
      labels: CfChatThreadLabels(
        status: { $0 == .failed ? "Nicht gesendet" : "Gesendet" }, retry: "Erneut senden",
        newMessages: "Neue Nachrichten", typing: { "\($0.formatted()) schreibt" })
    )
    .onRetry { _ in status = .sent }
    .environment(\.timeZone, TimeZone(identifier: "Europe/Berlin")!)
    .environment(\.locale, Locale(identifier: "de"))
  }
}

private struct LongThread: View {
  private static let messages = (1...10_000).map {
    CfChatMessage("\($0)", author: $0 % 5 == 1 ? "Jonas" : "Ada", text: "Message \($0)", isOwn: $0 % 5 == 1)
  }

  var body: some View {
    CfChatThread(Self.messages, label: "Project", maxHeight: 320, focusableMessages: true)
  }
}
