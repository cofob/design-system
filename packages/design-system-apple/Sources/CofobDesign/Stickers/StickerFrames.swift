import ImageIO
import SwiftUI

/// Reads the frames of an animated picture one after the other. The memory has only the visible frame.
actor StickerFrames {
  nonisolated let count: Int
  private let source: CGImageSource

  init?(_ data: Data) {
    guard let source = CGImageSourceCreateWithData(data as CFData, nil), CGImageSourceGetCount(source) > 0
    else { return nil }
    self.source = source
    count = CGImageSourceGetCount(source)
  }

  /// - Parameter size: The longest side in pixels.
  func image(at index: Int, size: Int) -> CGImage? {
    let options: [CFString: Any] = [
      kCGImageSourceCreateThumbnailFromImageAlways: true,
      kCGImageSourceThumbnailMaxPixelSize: max(1, size),
      kCGImageSourceShouldCacheImmediately: true,
    ]
    return CGImageSourceCreateThumbnailAtIndex(source, index, options as CFDictionary)
  }

  /// The time that a frame is visible.
  func duration(at index: Int) -> Duration {
    let properties = CGImageSourceCopyPropertiesAtIndex(source, index, nil) as? [CFString: Any]
    let delays: [(CFString, CFString)] = [
      (kCGImagePropertyWebPDictionary, kCGImagePropertyWebPUnclampedDelayTime),
      (kCGImagePropertyPNGDictionary, kCGImagePropertyAPNGUnclampedDelayTime),
      (kCGImagePropertyGIFDictionary, kCGImagePropertyGIFUnclampedDelayTime),
    ]
    let seconds = delays.lazy.compactMap { format, key in
      (properties?[format] as? [CFString: Any])?[key] as? Double
    }.first
    // A frame without a time would use the whole processor.
    return .seconds(max(seconds ?? 0.1, 0.01))
  }
}
