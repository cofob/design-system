import CofobDesign
import SwiftUI

struct AttachmentListPage: View {
  @State private var opened = ""
  @State private var uploads = [
    CfAttachment("1", name: "Plan.zip", progress: 0.4),
    CfAttachment("2", name: "Minutes.docx", error: "There is no connection."),
  ]

  var body: some View {
    Examples {
      Example("Basic") {
        CfAttachmentList(
          [
            CfAttachment("1", name: "Route.pdf", size: 48_200),
            CfAttachment("2", name: "Ridge.webp", size: 2_100, thumbnail: .image(SampleImage.ridge)),
          ], onOpen: { opened = $0 })
        if !opened.isEmpty { Text("Opened: \(opened)").cfText() }
      }
      Example("Upload") {
        CfAttachmentList(
          uploads, label: "Files to send",
          labels: CfAttachmentLabels(remove: { "Do not send \($0)" }, retry: { "Upload \($0) again" }),
          onRemove: { id in uploads.removeAll { $0.id == id } },
          onRetry: { id in
            guard let index = uploads.firstIndex(where: { $0.id == id }) else { return }
            uploads[index].error = nil
            uploads[index].progress = 0
          })
      }
    }
  }
}
