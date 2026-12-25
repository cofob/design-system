import CofobDesign
import SwiftUI
import UniformTypeIdentifiers

struct FileUploadPage: View {
  @State private var attachment: [URL] = []
  @State private var photos: [URL] = []
  @State private var logs: [URL] = []
  @State private var recordings = ["interview.mp3", "notes.txt", "video.mp4"].map {
    Self.file($0, Data("Content".utf8))
  }
  @State private var states: [String: CfFileState] = [
    "interview.mp3": .progress(0.6), "notes.txt": .progress(1),
    "video.mp4": .failed("The connection was lost."),
  ]
  @State private var images = [Self.file("logo.png", Self.logo)]
  @State private var contract = [Self.file("contract.txt", Data("Contract".utf8))]
  @State private var data: [URL] = []
  @State private var passport: [URL] = []
  @State private var receipt: [URL] = []
  @State private var backup: [URL] = []

  var body: some View {
    Examples(maxWidth: 420) {
      Example("Basic") {
        CfFileUpload("Attachment", files: $attachment)
      }
      Example("Several files with limits") {
        CfFileUpload(
          "Photos", files: $photos, types: [.image, .pdf], multiple: true, maxFiles: 3,
          maxSize: 5 * 1024 * 1024,
          hint: "Up to 3 images or PDF files, 5 MB each.")
      }
      Example("Controlled") {
        CfFileUpload("Logs", files: $logs, multiple: true)
        Text("Files: \(logs.count)")
      }
      Example("Upload states") {
        CfFileUpload(
          "Recordings", files: $recordings, multiple: true, state: { states[$0.lastPathComponent] },
          onRetry: { states[$0.lastPathComponent] = .progress(0.1) })
      }
      Example("Thumbnails") {
        CfFileUpload("Images", files: $images, types: [.image], multiple: true, thumbnails: true)
      }
      Example("Initial files") {
        CfFileUpload("Contract", files: $contract, labels: CfFileUploadLabels(remove: "Delete"))
      }
      Example("In a form") {
        CfFileUpload(
          "Data", files: $data, types: [.commaSeparatedText], prompt: "Choose a CSV file", required: true)
        Button("Import") {}.buttonStyle(.cf())
      }
      Example("With an error") {
        CfFileUpload("Passport", files: $passport, error: "Choose a scan of your passport.")
      }
      Example("Camera") {
        CfFileUpload("Receipt", files: $receipt, types: [.image], prompt: "Take or choose a photo")
      }
      Example("Disabled") {
        CfFileUpload("Backup", files: $backup, hint: "Uploads are off during maintenance.").disabled(true)
      }
    }
  }

  private static func file(_ name: String, _ data: Data) -> URL {
    let file = URL.temporaryDirectory.appending(path: name)
    try? data.write(to: file)
    return file
  }

  /// A blue square.
  private static var logo: Data {
    let context = CGContext(
      data: nil, width: 80, height: 80, bitsPerComponent: 8, bytesPerRow: 0,
      space: CGColorSpaceCreateDeviceRGB(),
      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
    context?.setFillColor(red: 0.05, green: 0.65, blue: 0.91, alpha: 1)
    context?.fill(CGRect(x: 0, y: 0, width: 80, height: 80))
    let data = NSMutableData()
    guard let image = context?.makeImage(),
      let destination = CGImageDestinationCreateWithData(data, UTType.png.identifier as CFString, 1, nil)
    else { return Data() }
    CGImageDestinationAddImage(destination, image, nil)
    CGImageDestinationFinalize(destination)
    return data as Data
  }
}
