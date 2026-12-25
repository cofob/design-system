import CoreGraphics
import Foundation
import ImageIO
import Testing
import UniformTypeIdentifiers

/// An image of the snapshot tests.
///
/// The images are WebP files without loss in `Snapshots/<platform>`. The OS reads them but does not write them, so
/// `RECORD_SNAPSHOTS=1` writes PNG files to `.build/snapshots`, and `scripts/convert-snapshots.py` converts them.
struct SnapshotImage {
  let image: CGImage
  /// Four bytes for each pixel in sRGB.
  let pixels: [UInt8]

  init(_ image: CGImage) throws {
    self.image = image
    var pixels = [UInt8](repeating: 0, count: image.width * image.height * 4)
    try pixels.withUnsafeMutableBytes { buffer in
      let context = try #require(
        CGContext(
          data: buffer.baseAddress, width: image.width, height: image.height, bitsPerComponent: 8,
          bytesPerRow: image.width * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!,
          bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue))
      context.draw(image, in: CGRect(x: 0, y: 0, width: image.width, height: image.height))
    }
    self.pixels = pixels
  }

  init(contentsOf file: URL) throws {
    let source = try #require(CGImageSourceCreateWithURL(file as CFURL, nil), "\(file.lastPathComponent)")
    try self.init(try #require(CGImageSourceCreateImageAtIndex(source, 0, nil), "\(file.lastPathComponent)"))
  }

  var png: Data {
    get throws {
      let data = NSMutableData()
      let type = UTType.png.identifier as CFString
      let destination = try #require(CGImageDestinationCreateWithData(data, type, 1, nil))
      CGImageDestinationAddImage(destination, image, nil)
      try #require(CGImageDestinationFinalize(destination))
      return data as Data
    }
  }

  /// The share of the pixels that differ by more than 5% in a channel.
  func difference(to other: SnapshotImage) -> Double {
    guard image.width == other.image.width, image.height == other.image.height else { return 1 }
    if pixels == other.pixels { return 0 }
    let count = stride(from: 0, to: pixels.count, by: 4).count { offset in
      (offset..<offset + 4).contains { abs(Int(pixels[$0]) - Int(other.pixels[$0])) > 12 }
    }
    return Double(count) / Double(image.width * image.height)
  }

  /// Compares the image with its file, or writes a new one.
  func check(_ name: String, platform: String) throws {
    let tests = URL(filePath: #filePath).deletingLastPathComponent()
    if ProcessInfo.processInfo.environment["RECORD_SNAPSHOTS"] == "1" {
      let folder = tests.appending(path: "../../.build/snapshots/\(platform)").standardized
      try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
      try png.write(to: folder.appending(path: "\(name).png"))
      return
    }
    // An image that did not change since the PNG files is still one.
    let files = ["webp", "png"].map { tests.appending(path: "Snapshots/\(platform)/\(name).\($0)") }
    let file = try #require(
      files.first { FileManager.default.fileExists(atPath: $0.path()) }, "\(name): no image")
    let share = try difference(to: SnapshotImage(contentsOf: file))
    if share > 0.001 {
      Attachment.record(Array(try png), named: "\(name).png")
      Issue.record("\(name): \(share * 100)% of the pixels differ. The new image is in the test result.")
    }
  }
}

struct SnapshotImageTests {
  /// A few pixels of another color must not pass.
  @Test func findsAChangedColor() throws {
    func image(_ color: CGColor) throws -> SnapshotImage {
      let context = try #require(
        CGContext(
          data: nil, width: 100, height: 100, bitsPerComponent: 8, bytesPerRow: 0,
          space: CGColorSpace(name: CGColorSpace.sRGB)!,
          bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue))
      context.setFillColor(color)
      context.fill(CGRect(x: 10, y: 10, width: 4, height: 4))
      return try SnapshotImage(try #require(context.makeImage()))
    }
    let first = try image(CGColor(srgbRed: 0, green: 0.4, blue: 0.6, alpha: 1))
    let second = try image(CGColor(srgbRed: 0, green: 0.5, blue: 0.6, alpha: 1))
    #expect(first.difference(to: first) == 0)
    #expect(first.difference(to: second) > 0.001)
  }
}
