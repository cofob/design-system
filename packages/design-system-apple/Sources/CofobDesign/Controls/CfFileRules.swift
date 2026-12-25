import CoreTransferable
import SwiftUI
import UniformTypeIdentifiers

/// The state of the upload of a file.
public enum CfFileState: Equatable, Sendable {
  /// From 0 to 1. A file with 1 is complete.
  case progress(Double)
  case failed(LocalizedStringResource)
}

/// The texts of a `CfFileUpload` for another language.
public struct CfFileUploadLabels: Sendable {
  let files: LocalizedStringResource
  let remove: LocalizedStringResource
  let retry: LocalizedStringResource
  let uploaded: LocalizedStringResource
  let limit: LocalizedStringResource
  let rejected: @Sendable (Int) -> LocalizedStringResource

  /// - Parameters:
  ///   - files: The name of the list for assistive apps.
  ///   - limit: The message for more than `maxFiles`.
  ///   - rejected: The message for files of another type or size.
  public init(
    files: LocalizedStringResource? = nil,
    remove: LocalizedStringResource? = nil,
    retry: LocalizedStringResource? = nil,
    uploaded: LocalizedStringResource? = nil,
    limit: LocalizedStringResource? = nil,
    rejected: (@Sendable (Int) -> LocalizedStringResource)? = nil
  ) {
    self.files = files ?? .init("Selected files", bundle: .module)
    self.remove = remove ?? .init("Remove", bundle: .module)
    self.retry = retry ?? .init("Retry", bundle: .module)
    self.uploaded = uploaded ?? .init("Uploaded", bundle: .module)
    self.limit = limit ?? .init("Some files exceed the upload limit.", bundle: .module)
    self.rejected = rejected ?? { .init("\($0) files were not accepted.", bundle: .module) }
  }
}

/// The files that a `CfFileUpload` accepts.
struct CfFileRules {
  let types: [UTType]
  let multiple: Bool
  let maxFiles: Int?
  let maxSize: Int?
  let labels: CfFileUploadLabels

  func accepts(_ file: URL) -> Bool {
    let type = UTType(filenameExtension: file.pathExtension) ?? .data
    return types.contains { type.conforms(to: $0) } && Self.size(of: file) <= maxSize ?? .max
  }

  func add(_ incoming: [URL], to files: [URL]) -> (files: [URL], message: LocalizedStringResource?) {
    let accepted = incoming.filter(accepts)
    let rejected = incoming.count - accepted.count
    let requested = multiple ? files + accepted : Array(accepted.prefix(1))
    let next = accepted.isEmpty ? files : Array(requested.prefix(multiple ? maxFiles ?? .max : 1))
    if rejected > 0 { return (next, labels.rejected(rejected)) }
    let isOver = !accepted.isEmpty && (next.count < requested.count || (!multiple && accepted.count > 1))
    return (next, isOver ? labels.limit : nil)
  }

  static func size(of file: URL) -> Int { (try? file.resourceValues(forKeys: [.fileSizeKey]).fileSize) ?? 0 }
}

/// A file that the app can read without a time limit.
struct CfPickedFile: Transferable {
  let url: URL

  static var transferRepresentation: some TransferRepresentation {
    FileRepresentation(importedContentType: .item) { CfPickedFile(url: try copy($0.file)) }
  }

  /// Copies a file into a new folder of the temporary directory, so that it keeps its name.
  static func copy(_ file: URL) throws -> URL {
    let isScoped = file.startAccessingSecurityScopedResource()
    defer { if isScoped { file.stopAccessingSecurityScopedResource() } }
    let folder = URL.temporaryDirectory.appending(path: UUID().uuidString)
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    let copy = folder.appending(path: file.lastPathComponent)
    try FileManager.default.copyItem(at: file, to: copy)
    return copy
  }
}

/// A file from the clipboard. A text is not a file.
struct CfPastedFile: Transferable {
  let url: URL

  static var transferRepresentation: some TransferRepresentation {
    FileRepresentation(importedContentType: .image) { CfPastedFile(url: try CfPickedFile.copy($0.file)) }
    FileRepresentation(importedContentType: .audiovisualContent) {
      CfPastedFile(url: try CfPickedFile.copy($0.file))
    }
    FileRepresentation(importedContentType: .pdf) { CfPastedFile(url: try CfPickedFile.copy($0.file)) }
    FileRepresentation(importedContentType: .archive) { CfPastedFile(url: try CfPickedFile.copy($0.file)) }
  }
}
