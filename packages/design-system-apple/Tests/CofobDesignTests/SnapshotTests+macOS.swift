#if os(macOS)
  import AppKit
  import CofobDesign
  import SwiftUI
  import Testing

  @testable import GalleryPages

  extension WindowTests {
    /// Compares each page of the gallery with an image in `Snapshots/macOS`.
    ///
    /// - `RECORD_SNAPSHOTS=1 swift test --filter SnapshotTests` and `scripts/convert-snapshots.py` write the images.
    /// - `SNAPSHOT_OUTPUT=<folder>` writes images with twice the size there and compares nothing.
    @MainActor
    struct SnapshotTests {
      struct Variant: CustomStringConvertible, Sendable {
        let page: String
        var style = CfStyle.cofob
        var scheme = ColorScheme.light
        var density = CfDensity.compact
        var contrast = ColorSchemeContrast.standard
        var direction = LayoutDirection.leftToRight

        var description: String {
          var parts = [page, style.rawValue, scheme == .dark ? "dark" : "light"]
          if density != .compact { parts.append(density.rawValue) }
          if contrast == .increased { parts.append("contrast") }
          if direction == .rightToLeft { parts.append("rtl") }
          return parts.joined(separator: ".")
        }

        var appearance: NSAppearance? {
          NSAppearance(named: scheme == .dark ? .darkAqua : .aqua)
        }
      }

      nonisolated static let variants = GalleryPage.all.flatMap { page in
        [
          Variant(page: page.name), Variant(page: page.name, scheme: .dark),
          Variant(page: page.name, style: .system),
        ]
      }

      /// Pages with controls that the package draws, in the settings that change the drawing.
      nonisolated static let settings =
        [
          "Button", "Switch", "TextField", "IconButton", "ButtonGroup", "SegmentedControl", "ToggleGroup",
          "NumberField", "Checkbox", "RadioGroup", "FieldLayout", "FieldList",
        ].flatMap {
          page in
          [
            Variant(page: page, density: .comfortable),
            Variant(page: page, density: .dense),
            Variant(page: page, contrast: .increased),
            Variant(page: page, scheme: .dark, contrast: .increased),
            Variant(page: page, direction: .rightToLeft),
          ]
        } + [Variant(page: "BlueLine", direction: .rightToLeft)]

      @Test(arguments: variants + settings) func page(_ variant: Variant) throws {
        let page = try #require(GalleryPage.all.first { $0.name == variant.page })
        let view = page.content()
          .frame(width: Self.width(variant.page))
          .cofobTheme(CofobTheme(style: variant.style, density: variant.density))
          .environment(\.colorScheme, variant.scheme)
          .environment(\._colorSchemeContrast, variant.contrast)
          .environment(\.layoutDirection, variant.direction)
          .environment(\.locale, Locale(identifier: "en_US"))
          .environment(\.timeZone, .gmt)
          // An image must not show the middle of an animation.
          .transaction { $0.animation = nil }
        try check(view, appearance: variant.appearance, name: variant.description)
      }

      /// The layouts that change in a wide window need more width than the controls.
      private static func width(_ page: String) -> Double {
        ["Container", "Section", "Grid", "Split"].contains(page) ? 816 : 688
      }

      @Test func focusRing() throws {
        let view = HStack(spacing: 24) {
          ForEach(CfDensity.allCases, id: \.self) { density in
            Button("Focus") {}
              .buttonStyle(.cf(.secondary))
              .cfFocusRing(true, cornerRadius: 6)
              .environment(\.cofobTheme.density, density)
          }
        }
        .padding(16)
        .background(.cf(\.canvas))
        .cofobTheme()
        try check(view, appearance: NSAppearance(named: .aqua), name: "FocusRing")
      }

      private func check(_ view: some View, appearance: NSAppearance?, name: String) throws {
        if let output = ProcessInfo.processInfo.environment["SNAPSHOT_OUTPUT"] {
          try draw(view, appearance: appearance, scale: 2).png.write(
            to: URL(filePath: output).appending(path: "\(name).png"))
          return
        }
        try draw(view, appearance: appearance, scale: 1).check(name, platform: "macOS")
      }

      private func draw(_ view: some View, appearance: NSAppearance?, scale: Int) throws -> SnapshotImage {
        let host = NSHostingView(rootView: view)
        host.appearance = appearance
        // A text field gets its final size and position some turns of the run loop after the first layout.
        for _ in 0..<5 {
          host.frame.size = host.fittingSize
          host.layoutSubtreeIfNeeded()
          RunLoop.main.run(until: .now + 0.02)
        }
        let size = host.frame.size
        let image = try #require(
          NSBitmapImageRep(
            bitmapDataPlanes: nil, pixelsWide: Int(size.width) * scale, pixelsHigh: Int(size.height) * scale,
            bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
            bytesPerRow: 0, bitsPerPixel: 0))
        image.size = size
        host.cacheDisplay(in: host.bounds, to: image)
        return try SnapshotImage(try #require(image.retagging(with: .sRGB)?.cgImage))
      }
    }
  }
#endif
