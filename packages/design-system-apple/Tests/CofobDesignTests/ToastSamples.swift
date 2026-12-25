import SwiftUI

@testable import CofobDesign

/// The toasts of the snapshot tests.
struct ToastSamples: View {
  var body: some View {
    let toasts = [
      CfToast("Changes saved", description: "The new version is live."),
      CfToast("Backup finished", tone: .success), CfToast("Storage is almost full", tone: .warning),
      CfToast("Backup failed", tone: .danger), CfToast("Note archived", action: .init("Undo") {}),
      CfToast("Uploading photos", description: "1 of 3", isPending: true),
    ]
    VStack(spacing: 16) {
      ForEach(toasts) {
        CfToastView(item: CfToaster.Item(toast: $0), duration: .zero, closeLabel: nil, dismiss: {})
      }
    }
    .padding(24)
  }
}
