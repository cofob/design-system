import CofobDesign
import SwiftUI

/// A stock `Menu` with the button of the design system.
struct DropdownMenuPage: View {
  @State private var event: LocalizedStringKey = "Nothing selected"
  @State private var showsSize = true
  @State private var showsOwner = false
  @State private var density = "Compact"

  var body: some View {
    Examples {
      Example("Basic") {
        VStack(alignment: .leading, spacing: 12) {
          Menu("Note actions") {
            Button("Edit") { event = "Edit" }
            Button("Duplicate") { event = "Duplicate" }
          }
          .menuStyle(.cf())
          Text(event)
        }
      }
      Example("Links, disabled and destructive items") {
        Menu("Project actions") {
          Link("View history", destination: .example)
          Button("Restore") {}.disabled(true)
          Button("Delete", role: .destructive) {}
        }
        .menuStyle(.cf())
      }
      Example("Groups, icons, and shortcuts") {
        Menu("File") {
          Section("Edit") {
            Button("Rename", systemImage: "pencil") {}.keyboardShortcut("r")
            Button("Copy", systemImage: "doc.on.doc") {}.keyboardShortcut("c", modifiers: [.command, .shift])
          }
          Section("Export") { Button("Download", systemImage: "arrow.down.to.line") {} }
          Divider()
          Button("Delete", systemImage: "trash", role: .destructive) {}
        }
        .menuStyle(.cf())
      }
      Example("Checkboxes") {
        Menu("Columns") {
          Toggle("Size", isOn: $showsSize)
          Toggle("Owner", isOn: $showsOwner)
        }
        .menuStyle(.cf())
        #if os(iOS)
          .menuActionDismissBehavior(.disabled)
        #endif
      }
      Example("Radio buttons") {
        VStack(alignment: .leading, spacing: 12) {
          Text("Density: \(density)")
          Menu("View") {
            Picker("Density", selection: $density) {
              ForEach(["Compact", "Comfortable"], id: \.self) { Text($0) }
            }
            .pickerStyle(.inline)
          }
          .menuStyle(.cf())
        }
      }
      Example("Submenu") {
        Menu("Share") {
          Button("Copy link") {}
          Menu("Export") {
            Button(String("PDF")) {}
            Button(String("CSV")) {}
          }
          Button("Print") {}
        }
        .menuStyle(.cf())
      }
      Example("Sizes") {
        CfInline(gap: .sm) {
          Menu("Small") { views }.menuStyle(.cf(size: .sm))
          Menu("Medium") { views }.menuStyle(.cf())
          Menu("Large") { views }.menuStyle(.cf(size: .lg))
        }
      }
      Example("Icon button in a row") {
        CfList("Files") {
          ForEach(["report.pdf", "budget.csv"], id: \.self) { file in
            CfListRow(Text(verbatim: file)) {
              Menu("Actions for \(file)", systemImage: "ellipsis") {
                Button("Download") {}
                Button("Rename") {}
              }
              .menuStyle(.cfIcon(.ghost, size: .sm))
            }
          }
        }
      }
    }
  }

  @ViewBuilder private var views: some View {
    Button("List") {}
    Button("Board") {}
  }
}

/// The stock `contextMenu`. In a list or a table, use `contextMenu(forSelectionType:)` for the row below the pointer.
struct ContextMenuPage: View {
  private struct File: Identifiable {
    let id: String
    let isLocked: Bool
  }

  private let files = [File(id: "report.pdf", isLocked: false), File(id: "budget.csv", isLocked: true)]
  @State private var event: LocalizedStringKey = "Nothing selected"
  @State private var isPinned = true
  @State private var selection: String?

  var body: some View {
    Examples {
      Example("Basic") {
        Text(verbatim: "report.pdf")
          .modifier(Area())
          .contextMenu {
            Button("Rename") {}
            Button("Delete", role: .destructive) {}
          }
      }
      Example("Items for the clicked row") {
        VStack(alignment: .leading, spacing: 12) {
          Text(event)
          Table(files, selection: $selection) {
            TableColumn("Name") { CfTableTitle($0.id) }
            TableColumn("State") { Text($0.isLocked ? "Locked" : "") }
          }
          .cfTable("Files", rows: files.count)
          .contextMenu(forSelectionType: String.self) { ids in
            if let file = files.first(where: { ids.contains($0.id) }) {
              Button("Download \(file.id)") { event = "Download: \(file.id)" }
              Button("Delete", role: .destructive) { event = "Delete: \(file.id)" }.disabled(file.isLocked)
            }
          }
        }
      }
      Example("Groups, shortcuts, and a submenu") {
        Text("Shopping list")
          .modifier(Area())
          .contextMenu {
            Section {
              Button("Copy") {}.keyboardShortcut("c")
              Toggle("Pinned", isOn: $isPinned)
              Menu("Move to") {
                Button("Work") {}
                Button("Home") {}
              }
            }
            Section { Button("Delete", role: .destructive) {}.keyboardShortcut(.delete) }
          }
      }
    }
  }

  private struct Area: ViewModifier {
    func body(content: Content) -> some View {
      content
        .padding(16)
        .frame(maxWidth: 320, alignment: .leading)
        .background(.cf(\.surface), in: .rect(cornerRadius: 8))
        .contentShape(.rect)
    }
  }
}
