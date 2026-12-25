import CofobDesign
import SwiftUI

/// A button that opens a dialog. The dialog closes with `dismiss`.
private struct DialogButton<Content: View>: View {
  let title: LocalizedStringKey
  @ViewBuilder let dialog: Content
  @State private var isOpen = false

  init(_ title: LocalizedStringKey, @ViewBuilder dialog: () -> Content) {
    self.title = title
    self.dialog = dialog()
  }

  var body: some View {
    Button(title) { isOpen = true }.sheet(isPresented: $isOpen) { dialog }
  }
}

private struct CloseButton: View {
  let title: LocalizedStringKey
  @Environment(\.dismiss) private var dismiss

  var body: some View { Button(title) { dismiss() } }
}

struct DialogPage: View {
  @State private var name = "Field notes"
  @State private var isRenaming = false
  @State private var showsDetails = false

  var body: some View {
    Examples {
      Example("Basic") {
        DialogButton("About this site") {
          CfDialog("About this site") { Text("Version 2.4, released on 14 July.") }
        }
        .buttonStyle(.cf(.secondary))
      }
      Example("With a footer") {
        DialogButton("Delete project") {
          CfDialog("Delete this project?", description: "You cannot undo this action.") {
            Text("All drafts and images in the project are removed.")
          } footer: {
            CloseButton(title: "Cancel").buttonStyle(.cf(.secondary))
            CloseButton(title: "Delete").buttonStyle(.cf(.danger))
          }
        }
        .buttonStyle(.cf(.secondary))
      }
      Example("With a form") {
        VStack(alignment: .leading, spacing: 12) {
          Text("Name: \(name)")
          Button("Rename") { isRenaming = true }
            .buttonStyle(.cf(.secondary))
            .sheet(isPresented: $isRenaming) { RenameDialog(name: $name) }
        }
      }
      Example("Sizes") {
        CfInline(gap: .sm) {
          DialogButton("Small") { CfDialog("Small", size: .sm) { Text("Version 2.4, released on 14 July.") } }
          DialogButton("Medium") { CfDialog("Medium") { Text("Version 2.4, released on 14 July.") } }
          DialogButton("Large") { CfDialog("Large", size: .lg) { Text("Version 2.4, released on 14 July.") } }
        }
        .buttonStyle(.cf(.secondary))
      }
      Example("Long content") {
        DialogButton("Releases") {
          CfDialog("Releases") {
            VStack(alignment: .leading, spacing: 12) {
              ForEach((1...24).reversed(), id: \.self) { Text("Version 2.\($0)") }
            }
          } footer: {
            CloseButton(title: "Done").buttonStyle(.cf())
          }
        }
        .buttonStyle(.cf(.secondary))
      }
      Example("Opened from a menu") {
        Menu("File actions") {
          Button("Copy link") {}
          Button("Show details") { showsDetails = true }
        }
        .menuStyle(.cf())
        .sheet(isPresented: $showsDetails) {
          CfDialog("File details", size: .sm) { Text("report.pdf, 1.2 MB") }
        }
      }
      Example("Button labels") {
        DialogButton("3") {
          CfDialog("Comments", closeLabel: "Close comments") { Text("Three comments are open.") }
        }
        .buttonStyle(.cf(.secondary))
        .accessibilityLabel("Open 3 comments")
      }
    }
  }
}

private struct RenameDialog: View {
  @Binding var name: String
  @State private var draft: String
  @Environment(\.dismiss) private var dismiss

  init(name: Binding<String>) {
    _name = name
    _draft = State(initialValue: name.wrappedValue)
  }

  var body: some View {
    CfDialog("Rename project", size: .sm) {
      CfTextField("Name", text: $draft, required: true).onSubmit(save)
    } footer: {
      Button("Cancel") { dismiss() }.buttonStyle(.cf(.secondary))
      Button("Save", action: save).buttonStyle(.cf()).disabled(draft.isEmpty)
    }
  }

  private func save() {
    guard !draft.isEmpty else { return }
    name = draft
    dismiss()
  }
}

struct ConfirmDialogPage: View {
  private struct TransferError: LocalizedError {
    var errorDescription: String? { "The new owner has no account." }
  }

  private enum Question { case publish, delete, restart, transfer, clear, archive }

  @State private var question: Question?
  @State private var isRestarting = false
  @State private var isArchived = false
  @State private var event: LocalizedStringKey = "Draft"

  var body: some View {
    Examples {
      Example("Basic") {
        VStack(alignment: .leading, spacing: 12) {
          Button("Publish") { question = .publish }
            .buttonStyle(.cf(.secondary))
            .cfConfirm("Publish this post?", isPresented: asks(.publish), confirm: "Publish") {
              event = "Published"
            }
          Text(event)
        }
      }
      Example("Danger") {
        Button("Delete project") { question = .delete }
          .buttonStyle(.cf(.secondary))
          .cfConfirm(
            "Delete this project?", isPresented: asks(.delete), confirm: "Delete project",
            cancel: "Keep project",
            role: .destructive, message: "You cannot undo this action.")
      }
      Example("Pending action") {
        Button("Restart server") { question = .restart }
          .buttonStyle(.cf(.secondary, loading: isRestarting))
          .cfConfirm(
            "Restart the server?", isPresented: asks(.restart), confirm: "Restart", isRunning: $isRestarting
          ) {
            try await Task.sleep(for: .seconds(1.5))
          }
      }
      Example("With an error") {
        Button("Transfer project") { question = .transfer }
          .buttonStyle(.cf(.secondary))
          .cfConfirm("Transfer this project?", isPresented: asks(.transfer), confirm: "Transfer") {
            throw TransferError()
          }
      }
      Example("Controlled") {
        VStack(alignment: .leading, spacing: 12) {
          Text(isArchived ? "Archived" : "Active")
          Button("Archive") { question = .archive }
            .buttonStyle(.cf(.secondary))
            .cfConfirm("Archive this note?", isPresented: asks(.archive), confirm: "Archive") {
              isArchived = true
            }
        }
      }
      Example("From code") { DiscardButton().cfConfirmations() }
      Example("Trigger label") {
        Button(String("3")) { question = .clear }
          .buttonStyle(.cf(.secondary))
          .accessibilityLabel("Clear 3 alerts")
          .cfConfirm("Clear 3 alerts?", isPresented: asks(.clear), confirm: "Clear")
      }
    }
  }

  private func asks(_ value: Question) -> Binding<Bool> {
    Binding {
      question == value
    } set: {
      question = $0 ? value : nil
    }
  }
}

private struct DiscardButton: View {
  @State private var status: LocalizedStringKey = "Draft saved"
  @Environment(\.cfConfirm) private var confirm

  var body: some View {
    VStack(alignment: .leading, spacing: 12) {
      Text(status)
      Button("Discard draft") {
        Task {
          let isConfirmed = await confirm("Discard the draft?", confirm: "Discard", role: .destructive)
          if isConfirmed { status = "Draft discarded" }
        }
      }
      .buttonStyle(.cf(.secondary))
    }
  }
}
