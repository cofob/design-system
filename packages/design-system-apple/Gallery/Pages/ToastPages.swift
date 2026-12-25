import CofobDesign
import SwiftUI

/// The gallery has `cfToasts()` around all pages.
struct ToastProviderPage: View {
  private struct ImportError: LocalizedError {
    let errorDescription: String? = "The file is empty."
  }

  @Environment(CfToaster.self) private var toaster
  @State private var isArchived = false

  var body: some View {
    Examples {
      Example("Basic") {
        Button("Save changes") {
          toaster.show(CfToast("Changes saved", description: "The new version is live."))
        }
        .buttonStyle(.cf())
      }
      Example("Tones") {
        CfInline(gap: .sm) {
          Button("Success") { toaster.show(CfToast("Backup finished", tone: .success)) }
          Button("Warning") { toaster.show(CfToast("Storage is almost full", tone: .warning)) }
          Button("Danger") { toaster.show(CfToast("Backup failed", tone: .danger)) }
        }
        .buttonStyle(.cf(.secondary))
      }
      Example("With an action") {
        VStack(alignment: .leading, spacing: 8) {
          Text(isArchived ? "Archived" : "Active")
          Button("Archive note") {
            isArchived = true
            toaster.show(CfToast("Note archived", action: .init("Undo") { isArchived = false }))
          }
          .buttonStyle(.cf())
        }
      }
      Example("Running task") {
        CfInline(gap: .sm) {
          Button("Publish site") { publish() }.buttonStyle(.cf())
          Button("Import notes") { importNotes() }.buttonStyle(.cf(.secondary))
        }
      }
      Example("Update a toast") {
        Button("Upload photos") { upload() }.buttonStyle(.cf())
      }
      Example("Duration") {
        CfInline(gap: .sm) {
          Button("Copy link") { toaster.show(CfToast("Link copied", duration: .seconds(2))) }
            .buttonStyle(.cf())
          Button("Go offline") { toaster.show(CfToast("Offline", duration: .zero)) }
            .buttonStyle(.cf(.secondary))
        }
      }
    }
  }

  private func publish() {
    Task {
      await toaster.run(pending: "Publishing the site") {
        try await Task.sleep(for: .seconds(1.5))
        return 12
      } success: { pages in
        CfToast("\(pages) pages published", tone: .success)
      } failure: { _ in
        CfToast("The site was not published", tone: .danger)
      }
    }
  }

  private func importNotes() {
    Task {
      await toaster.run(pending: "Importing notes") {
        try await Task.sleep(for: .seconds(1.5))
        throw ImportError()
      } success: { (_: Void) in
        CfToast("Notes imported", tone: .success)
      } failure: { error in
        CfToast("Import failed", description: "\(error.localizedDescription)", tone: .danger)
      }
    }
  }

  private func upload() {
    Task {
      let id = toaster.show(CfToast("Uploading photos", description: "0 of 3", isPending: true))
      for count in 1...3 {
        try? await Task.sleep(for: .seconds(0.6))
        toaster.update(id) { $0.description = "\(count) of 3" }
      }
      toaster.update(id) {
        $0.title = "Photos uploaded"
        $0.description = nil
        $0.tone = .success
        $0.isPending = false
      }
    }
  }
}

struct ToastViewportPage: View {
  var body: some View {
    Examples {
      Example("Position") {
        Area(title: "Upload", toast: CfToast("Upload finished", tone: .success))
          .cfToasts(position: .topTrailing)
      }
      Example("Labels") {
        Area(title: "Check connection", toast: CfToast("Connection lost", tone: .danger, duration: .zero))
          .cfToasts(position: .top, label: "Connection messages", closeLabel: "Close message")
      }
    }
  }

  private struct Area: View {
    let title: LocalizedStringKey
    let toast: CfToast

    @Environment(CfToaster.self) private var toaster

    var body: some View {
      CfCard {
        Button(title) {
          // Each toast needs its own identifier.
          toaster.show(CfToast(toast.title, tone: toast.tone, duration: toast.duration))
        }
        .buttonStyle(.cf())
        .frame(maxWidth: .infinity, minHeight: 160, alignment: .bottomLeading)
      }
    }
  }
}
