#if os(macOS)
  import AppKit
  import CofobDesign
  import SwiftUI
  import Testing

  @testable import GalleryPages

  /// Compares each page of the gallery with an image in `Snapshots/macOS`.
  ///
  /// `RECORD_SNAPSHOTS=1 swift test --filter SnapshotTests` writes the images. A page that differs is written to the
  /// temporary folder.
  @MainActor
  struct SnapshotTests {
    struct Variant: CustomStringConvertible, Sendable {
      let page: String
      let style: CfStyle
      let scheme: ColorScheme

      var description: String { "\(page).\(style.rawValue).\(scheme == .dark ? "dark" : "light")" }
    }

    nonisolated static let variants = ["Button", "Switch", "TextField"].flatMap { page in
      CfStyle.allCases.flatMap { style in
        ColorScheme.allCases.map { Variant(page: page, style: style, scheme: $0) }
      }
    }

    @Test(arguments: variants) func page(_ variant: Variant) throws {
      let page = try #require(GalleryPage.all.first { $0.name == variant.page })
      let view = page.content
        .frame(width: 688)
        .cofobTheme(CofobTheme(style: variant.style, density: .compact))
        .environment(\.colorScheme, variant.scheme)
        .environment(\.locale, Locale(identifier: "en_US"))
      try compare(render(view, scheme: variant.scheme), name: variant.description)
    }

    private func render(_ view: some View, scheme: ColorScheme) throws -> NSBitmapImageRep {
      let host = NSHostingView(rootView: view)
      host.appearance = NSAppearance(named: scheme == .dark ? .darkAqua : .aqua)
      host.frame.size = host.fittingSize
      host.layoutSubtreeIfNeeded()
      let image = try #require(
        NSBitmapImageRep(
          bitmapDataPlanes: nil, pixelsWide: Int(host.frame.width) * 2,
          pixelsHigh: Int(host.frame.height) * 2,
          bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
          bytesPerRow: 0, bitsPerPixel: 0))
      image.size = host.frame.size
      host.cacheDisplay(in: host.bounds, to: image)
      return image
    }

    private func compare(_ image: NSBitmapImageRep, name: String) throws {
      let folder = URL(filePath: #filePath).deletingLastPathComponent().appending(path: "Snapshots/macOS")
      let reference = folder.appending(path: "\(name).png")
      let png = try #require(image.representation(using: .png, properties: [:]))
      if ProcessInfo.processInfo.environment["RECORD_SNAPSHOTS"] == "1" {
        try png.write(to: reference)
        return
      }
      let expected = try #require(NSBitmapImageRep(data: Data(contentsOf: reference)))
      let actual = try #require(NSBitmapImageRep(data: png))
      let share = differentPixels(expected, actual)
      if share > 0.001 {
        let output = FileManager.default.temporaryDirectory.appending(path: "\(name).png")
        try png.write(to: output)
        Issue.record("\(name): \(share * 100)% of the pixels differ. See \(output.path())")
      }
    }

    /// The share of the pixels that differ by more than 5% in a channel.
    private func differentPixels(_ first: NSBitmapImageRep, _ second: NSBitmapImageRep) -> Double {
      guard
        first.pixelsWide == second.pixelsWide, first.pixelsHigh == second.pixelsHigh,
        first.bytesPerRow == second.bytesPerRow, let a = first.bitmapData, let b = second.bitmapData
      else { return 1 }
      let samples = first.samplesPerPixel
      var count = 0
      for row in 0..<first.pixelsHigh {
        let start = row * first.bytesPerRow
        if memcmp(a + start, b + start, first.bytesPerRow) == 0 { continue }
        for column in 0..<first.pixelsWide {
          let offset = start + column * samples
          if (0..<samples).contains(where: { abs(Int(a[offset + $0]) - Int(b[offset + $0])) > 12 }) {
            count += 1
          }
        }
      }
      return Double(count) / Double(first.pixelsWide * first.pixelsHigh)
    }
  }
#endif
