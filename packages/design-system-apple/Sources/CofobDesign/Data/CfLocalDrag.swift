import SwiftUI
import UniformTypeIdentifiers

/// The item that a person drags. It is only for the view that it comes from.
@MainActor enum CfLocalDrag {
  /// The view of the item.
  final class Source {}

  nonisolated static let type = UTType.data
  static var current: (source: ObjectIdentifier, id: AnyHashable)?

  /// The provider has no data for other apps.
  static func start(_ id: AnyHashable, from source: Source) -> NSItemProvider {
    current = (ObjectIdentifier(source), id)
    let provider = NSItemProvider()
    provider.registerDataRepresentation(forTypeIdentifier: type.identifier, visibility: .ownProcess) {
      $0(Data(), nil)
      return nil
    }
    return provider
  }
}

struct CfLocalDrop: DropDelegate {
  let source: CfLocalDrag.Source
  let isEnabled: Bool
  /// The item is at a point of the view, or it left the view.
  let move: (AnyHashable, CGPoint?) -> Void
  let drop: () -> Void

  private var id: AnyHashable? {
    guard isEnabled, let current = CfLocalDrag.current, current.source == ObjectIdentifier(source) else {
      return nil
    }
    return current.id
  }

  /// Files and texts of other apps also match the type, and a drag without a drop leaves its item here.
  func validateDrop(info: DropInfo) -> Bool {
    id != nil && !info.hasItemsConforming(to: [.fileURL, .url, .text, .image])
  }

  func dropUpdated(info: DropInfo) -> DropProposal? {
    if let id { move(id, info.location) }
    return DropProposal(operation: .move)
  }

  func dropExited(info: DropInfo) {
    if let id { move(id, nil) }
  }

  func performDrop(info: DropInfo) -> Bool {
    guard id != nil else { return false }
    drop()
    CfLocalDrag.current = nil
    return true
  }
}
