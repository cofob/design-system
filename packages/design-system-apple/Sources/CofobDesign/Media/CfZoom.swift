import SwiftUI

/// The scale and the position of a picture that fills a view.
struct CfZoom: Equatable {
  static let largest = 6.0

  private(set) var scale = 1.0
  private(set) var offset = CGSize.zero

  var isActive: Bool { scale > 1 }

  /// - Parameter anchor: The point that stays at its place, as a part of the size.
  mutating func zoom(by factor: Double, at anchor: UnitPoint = .center, in size: CGSize) {
    let next = min(max(scale * factor, 1), Self.largest)
    let change = next / scale
    let x = (anchor.x - 0.5) * size.width
    let y = (anchor.y - 0.5) * size.height
    scale = next
    offset = CGSize(
      width: x - (x - offset.width) * change, height: y - (y - offset.height) * change)
    clamp(to: size)
  }

  mutating func move(by translation: CGSize, in size: CGSize) {
    offset.width += translation.width
    offset.height += translation.height
    clamp(to: size)
  }

  /// The picture always covers the view.
  private mutating func clamp(to size: CGSize) {
    let x = size.width * (scale - 1) / 2
    let y = size.height * (scale - 1) / 2
    offset.width = min(max(offset.width, -x), x)
    offset.height = min(max(offset.height, -y), y)
  }
}
