import CofobDesign
import SwiftUI

/// The images of the examples.
@MainActor enum SampleImage {
  /// The tests turn it off, so that their images do not depend on the network.
  static var usesNetwork = true

  static var fox: URL? { sticker("ph-silver/084.647a049ccbc2.webp") }

  static var mouse: CfStickerFile {
    CfStickerFile(
      sticker("animated-chris/001.animated.051e3a5b9e37.webp"),
      firstFrame: sticker("animated-chris/001.first-frame.b3810a6e15e8.webp"))
  }

  static var heart: CfStickerFile {
    CfStickerFile(
      sticker("telegram-emoji/2764.animated.237f1de74f38.webp"),
      firstFrame: sticker("telegram-emoji/2764.first-frame.a9731b1d2017.webp"))
  }

  private static func sticker(_ path: String) -> URL? {
    usesNetwork ? URL(string: "https://sticks.cfb.wtf/\(path)") : nil
  }

  static let day = landscape(
    sky: Color(red: 0.49, green: 0.83, blue: 0.99), ground: Color(red: 0.09, green: 0.4, blue: 0.2), lake)
  static let night = landscape(
    sky: Color(red: 0.12, green: 0.16, blue: 0.23), ground: Color(red: 0.02, green: 0.18, blue: 0.09), lake)
  static let ridge = landscape(
    sky: Color(red: 0.99, green: 0.73, blue: 0.45), ground: Color(red: 0.28, green: 0.33, blue: 0.41),
    [CGPoint(x: 0, y: 9), CGPoint(x: 7, y: 2), CGPoint(x: 16, y: 9)])

  static let forest = landscape(
    sky: Color(red: 0.73, green: 0.97, blue: 0.82), ground: Color(red: 0.08, green: 0.5, blue: 0.24),
    [
      CGPoint(x: 1, y: 9), CGPoint(x: 4, y: 2), CGPoint(x: 7, y: 9), CGPoint(x: 9, y: 4),
      CGPoint(x: 12, y: 9),
      CGPoint(x: 14, y: 3), CGPoint(x: 16, y: 9),
    ])

  static let map = Image(size: CGSize(width: 1280, height: 640), opaque: true) { context in
    context.fill(
      Path(CGRect(x: 0, y: 0, width: 1280, height: 640)),
      with: .color(Color(red: 0.85, green: 0.98, blue: 0.62)))
    for road in [
      [CGPoint(x: 0, y: 480), CGPoint(x: 720, y: 240), CGPoint(x: 1280, y: 320)],
      [CGPoint(x: 560, y: 0), CGPoint(x: 720, y: 640)],
    ] {
      context.stroke(Path { $0.addLines(road) }, with: .color(.white), lineWidth: 80)
    }
  }

  private static let lake = [
    CGPoint(x: 0, y: 9), CGPoint(x: 5, y: 4), CGPoint(x: 9, y: 7), CGPoint(x: 12, y: 4), CGPoint(x: 16, y: 9),
  ]

  private static func landscape(sky: Color, ground: Color, _ points: [CGPoint]) -> Image {
    Image(size: CGSize(width: 1280, height: 720), opaque: true) { context in
      context.fill(Path(CGRect(x: 0, y: 0, width: 1280, height: 720)), with: .color(sky))
      var path = Path()
      path.addLines(points)
      path.closeSubpath()
      context.fill(path.applying(CGAffineTransform(scaleX: 80, y: 80)), with: .color(ground))
    }
  }
}

extension View {
  /// The height of an example that scrolls. On a touch device its rows are higher, and they grow with the text.
  func exampleHeight(_ height: Double, touch: Double) -> some View {
    modifier(ExampleHeight(height: height, touch: touch))
  }
}

private struct ExampleHeight: ViewModifier {
  let height: Double
  let touch: Double

  @ScaledMetric private var scale = 1.0

  func body(content: Content) -> some View {
    #if os(macOS)
      content.frame(height: height)
    #else
      content.frame(height: touch * scale)
    #endif
  }
}
