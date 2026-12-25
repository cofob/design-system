#if os(iOS)
  import SwiftUI
  import Testing
  import UIKit

  @testable import CofobDesign

  @MainActor struct ToastTests {
    /// The keyboard and the home indicator make the safe area smaller.
    @Test func staysInTheSafeArea() async throws {
      let host = UIHostingController(
        rootView: Page().cfToasts(duration: .zero).transaction { $0.disablesAnimations = true })
      host.additionalSafeAreaInsets.bottom = 300
      let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 874))
      window.rootViewController = host
      window.isHidden = false
      defer { window.isHidden = true }
      try await Task.sleep(for: .seconds(1))
      window.layoutIfNeeded()
      let format = UIGraphicsImageRendererFormat()
      format.scale = 1
      let image = UIGraphicsImageRenderer(bounds: window.bounds, format: format).image {
        window.layer.render(in: $0.cgContext)
      }
      let rows = try textRows(#require(image.cgImage))
      let last = try #require(rows.last)
      #expect((450..<574).contains(last))
    }

    private struct Page: View {
      @Environment(CfToaster.self) private var toaster

      var body: some View {
        Color.white.onAppear { toaster.show(CfToast("Changes saved")) }
      }
    }

    /// The rows with dark pixels. The shadow is lighter.
    private func textRows(_ image: CGImage) throws -> [Int] {
      var bytes = [UInt8](repeating: 0, count: image.width * image.height)
      let context = try #require(
        CGContext(
          data: &bytes, width: image.width, height: image.height, bitsPerComponent: 8,
          bytesPerRow: image.width, space: CGColorSpaceCreateDeviceGray(),
          bitmapInfo: CGImageAlphaInfo.none.rawValue))
      context.draw(image, in: CGRect(x: 0, y: 0, width: image.width, height: image.height))
      return (0..<image.height).filter { row in
        bytes[(row * image.width)..<((row + 1) * image.width)].contains { $0 < 100 }
      }
    }
  }
#endif
