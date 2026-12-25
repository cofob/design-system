import SwiftUI

/// The images of the examples.
@MainActor enum SampleImage {
  /// The tests turn it off, so that their images do not depend on the network.
  static var usesNetwork = true

  static var fox: URL? {
    usesNetwork ? URL(string: "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp") : nil
  }

  static let day = landscape(
    sky: Color(red: 0.49, green: 0.83, blue: 0.99), ground: Color(red: 0.09, green: 0.4, blue: 0.2), lake)
  static let night = landscape(
    sky: Color(red: 0.12, green: 0.16, blue: 0.23), ground: Color(red: 0.02, green: 0.18, blue: 0.09), lake)
  static let ridge = landscape(
    sky: Color(red: 0.99, green: 0.73, blue: 0.45), ground: Color(red: 0.28, green: 0.33, blue: 0.41),
    [CGPoint(x: 0, y: 9), CGPoint(x: 7, y: 2), CGPoint(x: 16, y: 9)])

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
