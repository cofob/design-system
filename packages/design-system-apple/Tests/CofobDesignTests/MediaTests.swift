import SwiftUI
import Testing

@testable import CofobDesign

struct ZoomTests {
  private let size = CGSize(width: 200, height: 100)

  @Test func zoomKeepsThePointUnderTheFingers() {
    var zoom = CfZoom()
    zoom.zoom(by: 2, at: UnitPoint(x: 0.75, y: 0.5), in: size)
    #expect(zoom.scale == 2)
    // The point is 50 pt from the center, so at the double size it moves by 50 pt.
    #expect(zoom.offset == CGSize(width: -50, height: 0))
  }

  @Test func scaleHasLimits() {
    var zoom = CfZoom()
    zoom.zoom(by: 100, in: size)
    #expect(zoom.scale == CfZoom.largest)
    zoom.zoom(by: 0.001, in: size)
    #expect(zoom == CfZoom())
  }

  @Test func pictureCoversTheView() {
    var zoom = CfZoom()
    zoom.zoom(by: 2, in: size)
    zoom.move(by: CGSize(width: 1000, height: -1000), in: size)
    #expect(zoom.offset == CGSize(width: 100, height: -50))
  }

  @Test func pictureWithoutZoomDoesNotMove() {
    var zoom = CfZoom()
    zoom.move(by: CGSize(width: 10, height: 10), in: size)
    #expect(zoom == CfZoom())
  }
}

struct StickerTests {
  /// Three frames in red, blue, and green for 40, 120, and 80 ms.
  private static let webp = Data(
    base64Encoded:
      "UklGRrQAAABXRUJQVlA4WAoAAAACAAAADwAADwAAQU5JTQYAAAAAAAAAAABBTk1GKAAAAAAAAAAAAA8AAA8AACgAAAJWUDhMDwAAAC8PwAMABxD9j/4HIqL/AQBBTk1GKAAAAAAAAAAAAA8AAA8AAHgAAABWUDhMDwAAAC8PwAMABxDR//4HIqL/AQBBTk1GKAAAAAAAAAAAAA8AAA8AAFAAAABWUDhMDwAAAC8PwAMAB9D/iP4HIqL/AQA="
  )!

  @Test func readsAnimatedWebP() async throws {
    let frames = try #require(StickerFrames(Self.webp))
    #expect(frames.count == 3)
    #expect(await frames.duration(at: 0) == .milliseconds(40))
    #expect(await frames.duration(at: 1) == .milliseconds(120))
    for (index, color) in [[255, 0, 0], [0, 0, 255], [0, 255, 0]].enumerated() {
      let image = try #require(await frames.image(at: index, size: 8))
      #expect(image.width == 8)
      #expect(try pixel(image) == color)
    }
  }

  @Test func refusesOtherData() {
    #expect(StickerFrames(Data("no picture".utf8)) == nil)
  }

  @Test func webLoaderRefusesHTTP() async {
    await #expect(throws: URLError.self) {
      try await CfStickerLoader.web.load(URL(string: "http://example.com/sticker.webp")!)
    }
  }

  private func pixel(_ image: CGImage) throws -> [Int] {
    var bytes = [UInt8](repeating: 0, count: 4)
    let space = try #require(CGColorSpace(name: CGColorSpace.sRGB))
    try bytes.withUnsafeMutableBytes { buffer in
      let context = try #require(
        CGContext(
          data: buffer.baseAddress, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 4, space: space,
          bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue))
      context.draw(image, in: CGRect(x: 0, y: 0, width: 1, height: 1))
    }
    return bytes.prefix(3).map(Int.init)
  }
}
