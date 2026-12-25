import CofobDesign
import SwiftUI

/// A row with a name for the examples of the table.
struct NamedRow: Identifiable, Hashable {
  let id: String
  var value = ""

  init(_ id: String, _ value: String = "") {
    self.id = id
    self.value = value
  }
}

struct TableSelectionPage: View {
  private let files = ["notes.md", "photo.jpg", "report.pdf"].map { NamedRow($0) }
  @State private var branches = ["search", "table", "upload"].map { NamedRow($0) }
  @State private var selectedFiles: Set = ["photo.jpg"]
  @State private var selectedBranches: Set<String> = []

  var body: some View {
    Examples {
      Example("Basic") {
        Table(files, selection: $selectedFiles) {
          TableColumn("Name") { CfTableTitle($0.id) }
        }
        .cfTable("Files", rows: files.count)
      }
      Example("Actions for selected rows") {
        VStack(alignment: .leading, spacing: 12) {
          CfInline(gap: .sm) {
            Button("Delete") {
              branches.removeAll { selectedBranches.contains($0.id) }
              selectedBranches = []
            }
            .buttonStyle(.cf(.danger, size: .sm))
            .disabled(selectedBranches.isEmpty)
            Text("\(selectedBranches.count) selected")
          }
          Table(branches, selection: $selectedBranches) {
            TableColumn("Name") { CfTableTitle($0.id) }
          }
          .cfTable("Branches", rows: branches.count)
        }
      }
    }
  }
}

struct TableCheckboxPage: View {
  private let members = ["Ada", "Grace", "Linus"].map { NamedRow($0) }
  private let backups = ["Monday", "Tuesday"].map { NamedRow($0) }
  @State private var selectedMembers: Set<String> = []
  @State private var selectedBackups: Set = ["Monday"]
  @State private var submitted = ""

  /// The only column of an iPhone has the whole width.
  @Environment(\.horizontalSizeClass) private var width

  var body: some View {
    Examples {
      Example("Basic") {
        VStack(alignment: .leading, spacing: 8) {
          CfTableCheckbox("Select all members", all: ["Ada", "Grace"], selection: $selectedMembers)
          Table(members) {
            TableColumn("Selected") { member in
              CfTableCheckbox("Select \(member.id)", id: member.id, selection: $selectedMembers) {
                CfTableTitle(member.id)
              }
              .disabled(member.id == "Linus")
            }
            .width(width == .compact ? nil : 72)
            TableColumn("Name") { CfTableTitle($0.id) }
          }
          .cfTable("Members", rows: members.count)
        }
      }
      Example("In a form") {
        CfForm(onSubmit: { submitted = selectedBackups.sorted().joined(separator: ", ") }) { submit in
          Table(backups) {
            TableColumn("Selected") { backup in
              CfTableCheckbox("Select \(backup.id)", id: backup.id, selection: $selectedBackups) {
                CfTableTitle(backup.id)
              }
            }
            .width(width == .compact ? nil : 72)
            TableColumn("Name") { CfTableTitle($0.id) }
          }
          .cfTable("Backups", rows: backups.count)
          Button("Download", action: submit).buttonStyle(.cf())
          Text(submitted)
        }
      }
    }
  }
}

struct TableSkeletonPage: View {
  private let placeholders = [NamedRow("Invoice 1", "€00"), NamedRow("Invoice 2", "€00")]
  private let invoices = [NamedRow("June", "€16"), NamedRow("July", "€18")]
  @State private var isLoading = true

  var body: some View {
    Examples {
      Example("Basic") {
        table([
          NamedRow("notes.md", "12 KB"), NamedRow("photo.jpg", "840 KB"), NamedRow("report.pdf", "310 KB"),
        ])
        .cfTable("Files", rows: 3)
        .cfTableSkeleton(true)
      }
      Example("Loading and data") {
        VStack(alignment: .leading, spacing: 12) {
          table(isLoading ? placeholders : invoices)
            .cfTable("Invoices", rows: 2)
            .cfTableSkeleton(isLoading, label: "Loading invoices")
          Button(isLoading ? "Show data" : "Show loading") { isLoading.toggle() }
            .buttonStyle(.cf(.secondary, size: .sm))
        }
      }
    }
  }

  private func table(_ rows: [NamedRow]) -> some View {
    Table(rows) {
      TableColumn("Name") { row in CfTableTitle(row.id) { LabeledContent("Value", value: row.value) } }
      TableColumn("Value") { row in Text(row.value).monospacedDigit() }.alignment(.trailing)
    }
  }
}

struct TableEmptyPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        table.cfTable("Files").cfTableEmpty(true) { Text("No files") }.exampleHeight(128, touch: 128)
      }
      Example("With an action") {
        table.cfTable("Users")
          .cfTableEmpty(true) {
            ContentUnavailableView {
              Text("No users")
            } description: {
              Text("Users that you invite appear here.")
            } actions: {
              Button("Invite user") {}.buttonStyle(.cf())
            }
          }
          .exampleHeight(256, touch: 280)
      }
    }
  }

  private var table: some View {
    Table([NamedRow]()) {
      TableColumn("Name", value: \.id)
      TableColumn("Size", value: \.value).alignment(.trailing)
    }
  }
}
