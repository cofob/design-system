#if os(iOS)
  import CofobDesign
  import SwiftUI
  import Testing
  import UIKit

  @testable import GalleryPages

  /// Compares each page of the gallery with an image in `Snapshots/iOS`.
  ///
  /// `TEST_RUNNER_RECORD_SNAPSHOTS=1 xcodebuild test …` writes the images. A page that differs is added to the result.
  /// An iPad has another pixel scale, so its images differ.
  @MainActor
  @Suite(.enabled(if: UIDevice.current.userInterfaceIdiom == .phone))
  struct SnapshotTests {
    enum Setting: String, CaseIterable {
      case light, dark, highContrast, boldText, largeText
    }

    struct Variant: CustomStringConvertible, Sendable {
      let page: String
      let style: CfStyle
      let setting: Setting

      var description: String { "\(page).\(style.rawValue).\(setting.rawValue)" }
    }

    nonisolated static let variants = GalleryPage.all.map(\.name).flatMap { page in
      Setting.allCases.map { Variant(page: page, style: .cofob, setting: $0) }
        + [.light, .dark].map { Variant(page: page, style: .system, setting: $0) }
    }

    @Test(arguments: variants) func page(_ variant: Variant) async throws {
      let page = try #require(GalleryPage.all.first { $0.name == variant.page })
      let view = page.content()
        // The height that the page has in a scroll view.
        .fixedSize(horizontal: false, vertical: true)
        .cofobTheme(CofobTheme(style: variant.style))
        .environment(\.locale, Locale(identifier: "en_US"))
        .environment(\.timeZone, .gmt)
        .environment(\.legibilityWeight, variant.setting == .boldText ? .bold : .regular)
      try await compare(render(view, setting: variant.setting), name: variant.description)
    }

    /// The whole page in the width of an iPhone.
    private func render(_ view: some View, setting: Setting) async -> UIImage {
      let host = UIHostingController(rootView: view)
      host.safeAreaRegions = []
      let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 874))
      window.traitOverrides.horizontalSizeClass = .compact
      window.traitOverrides.userInterfaceStyle = setting == .dark ? .dark : .light
      window.traitOverrides.accessibilityContrast = setting == .highContrast ? .high : .normal
      window.traitOverrides.preferredContentSizeCategory =
        setting == .largeText ? .accessibilityExtraExtraExtraLarge : .large
      window.rootViewController = host
      window.isHidden = false
      window.layoutIfNeeded()
      window.frame.size.height = host.sizeThatFits(in: CGSize(width: 402, height: CGFloat.infinity)).height
      // A stock text field has its final position some turns of the run loop after the first layout.
      for _ in 0..<5 {
        try? await Task.sleep(for: .milliseconds(20))
        window.layoutIfNeeded()
      }
      let format = UIGraphicsImageRendererFormat()
      format.scale = 1
      return UIGraphicsImageRenderer(bounds: window.bounds, format: format).image {
        // drawHierarchy() gives an empty image in a test without an app.
        window.layer.render(in: $0.cgContext)
      }
    }

    private func compare(_ image: UIImage, name: String) throws {
      let folder = URL(filePath: #filePath).deletingLastPathComponent().appending(path: "Snapshots/iOS")
      let reference = folder.appending(path: "\(name).png")
      let png = try #require(image.pngData())
      if ProcessInfo.processInfo.environment["RECORD_SNAPSHOTS"] == "1" {
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        try png.write(to: reference)
        return
      }
      let expected = try pixels(Data(contentsOf: reference))
      let actual = try pixels(png)
      try #require(
        expected.width == actual.width && expected.bytes.count == actual.bytes.count, "\(name): size")
      // A pixel differs if a channel differs by more than 5%.
      let count = stride(from: 0, to: actual.bytes.count, by: 4).count { offset in
        (0..<4).contains { abs(Int(expected.bytes[offset + $0]) - Int(actual.bytes[offset + $0])) > 12 }
      }
      let share = Double(count * 4) / Double(actual.bytes.count)
      if share > 0.001 {
        Attachment.record(Array(png), named: "\(name).png")
        Issue.record("\(name): \(share * 100)% of the pixels differ.")
      }
    }

    private func pixels(_ png: Data) throws -> (width: Int, bytes: [UInt8]) {
      let image = try #require(UIImage(data: png)?.cgImage)
      var bytes = [UInt8](repeating: 0, count: image.width * image.height * 4)
      let context = try #require(
        CGContext(
          data: &bytes, width: image.width, height: image.height, bitsPerComponent: 8,
          bytesPerRow: image.width * 4, space: CGColorSpaceCreateDeviceRGB(),
          bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue))
      context.draw(image, in: CGRect(x: 0, y: 0, width: image.width, height: image.height))
      return (image.width, bytes)
    }
  }
#endif
