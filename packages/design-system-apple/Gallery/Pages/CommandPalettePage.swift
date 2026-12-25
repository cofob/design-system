import CofobDesign
import SwiftUI

struct CommandPalettePage: View {
  private enum Palette { case basic, commands, status, shortcut, pages, people, failing }

  @State private var open: Palette?
  @State private var status = "To do"
  @State private var preference = "None"
  @State private var person = "None"
  @State private var page = "None"

  var body: some View {
    Examples {
      Example("Basic") {
        VStack(alignment: .leading, spacing: 12) {
          Button("Go to page") { open = .basic }
            .cfCommandPalette(isPresented: shows(.basic), groups: [CfCommandGroup("Pages", pages)])
          Text("Page: \(page)")
        }
      }
      Example("Command details") {
        Button("Open commands") { open = .commands }
          .cfCommandPalette(isPresented: shows(.commands), groups: Self.details)
      }
      Example("Run a command") {
        VStack(alignment: .leading, spacing: 12) {
          Button("Change status") { open = .status }
            .cfCommandPalette(
              isPresented: shows(.status),
              groups: [
                CfCommandGroup(
                  "Set status", ["To do", "Done"].map { name in CfCommand(name) { status = name } })
              ])
          Text("Status: \(status)")
        }
      }
      Example("Keyboard shortcut") {
        CfInline(gap: .sm) {
          Button("Search") { open = .shortcut }
            .keyboardShortcut("k")
            .cfCommandPalette(isPresented: shows(.shortcut), groups: [CfCommandGroup("Docs", pages)])
          CfKbd(KeyboardShortcut("k"))
        }
      }
      Example("Nested pages") {
        VStack(alignment: .leading, spacing: 12) {
          Button("Preferences") { open = .pages }
            .cfCommandPalette(
              isPresented: shows(.pages),
              groups: [
                CfCommandGroup(
                  "Display",
                  [
                    CfCommand(
                      "Theme",
                      groups: [
                        CfCommandGroup(
                          "Themes", ["Light", "Dark"].map { name in CfCommand(name) { preference = name } })
                      ]),
                    CfCommand("Compact view") { preference = "Compact view" },
                  ])
              ], backLabel: "All commands")
          Text("Preference: \(preference)")
        }
      }
      Example("Results from a server") {
        VStack(alignment: .leading, spacing: 12) {
          Button("Find people") { open = .people }
            .cfCommandPalette(
              "People", isPresented: shows(.people), prompt: "Name", emptyLabel: "No people found",
              search: people)
          Text("Person: \(person)")
        }
      }
      Example("Search error") {
        Button("Find teams") { open = .failing }
          .cfCommandPalette("Teams", isPresented: shows(.failing), errorLabel: "Could not load teams") { _ in
            throw URLError(.notConnectedToInternet)
          }
      }
    }
    .buttonStyle(.cf(.secondary))
  }

  private var pages: [CfCommand] {
    ["Components", "Installation"].map { name in CfCommand(name, systemImage: "doc.text") { page = name } }
  }

  /// The snapshot test shows them too.
  static let details = [
    CfCommandGroup(
      "Navigation", [CfCommand("Foundations", systemImage: "paintpalette", keywords: ["color", "theme"])]),
    CfCommandGroup(
      "Note",
      [
        CfCommand("New note", description: "Start an empty note", shortcut: KeyboardShortcut("n")),
        CfCommand("Archive", description: "Select a note first", isDisabled: true),
      ]),
  ]

  private func people(_ query: String) async throws -> [CfCommandGroup] {
    try await Task.sleep(for: .milliseconds(400))
    let names = ["Anna Berg", "Marta Costa", "Omar Haddad"].filter {
      query.isEmpty || $0.localizedStandardContains(query)
    }
    return names.isEmpty
      ? [] : [CfCommandGroup("People", names.map { name in CfCommand(name) { person = name } })]
  }

  private func shows(_ palette: Palette) -> Binding<Bool> {
    Binding {
      open == palette
    } set: {
      open = $0 ? palette : nil
    }
  }
}
