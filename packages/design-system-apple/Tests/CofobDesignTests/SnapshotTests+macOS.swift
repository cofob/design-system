#if os(macOS)
  import AppKit
  import SwiftUI
  import Testing

  @testable import CofobDesign
  @testable import GalleryPages

  extension WindowTests {
    /// Compares each page of the gallery with an image in `Snapshots/macOS`.
    ///
    /// - `RECORD_SNAPSHOTS=1 swift test --filter SnapshotTests` and `scripts/convert-snapshots.py` write the images.
    /// - `SNAPSHOT_PAGES=Button,Switch` limits the pages.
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

      private nonisolated static func isIncluded(_ variant: Variant) -> Bool {
        guard let pages = ProcessInfo.processInfo.environment["SNAPSHOT_PAGES"] else { return true }
        return pages.split(separator: ",").contains { $0 == variant.page }
      }

      /// The OS draws the parts of the first pages, and the selection of a sidebar is black in an image. The other pages
      /// have only buttons, and the content of their overlays has its own images.
      nonisolated private static let stockPages: Set = [
        "Sidebar", "Navbar", "MenuBar", "Drawer", "Popover", "Tooltip", "Dialog", "ConfirmDialog",
        "CommandPalette",
      ]

      nonisolated private static let pages =
        GalleryPage.all.map(\.name).filter { !stockPages.contains($0) }
        + ["DialogContent", "DrawerContent", "PopoverContent", "CommandPaletteContent", "ToastContent"]

      nonisolated static let variants = pages.flatMap { page in
        [Variant(page: page), Variant(page: page, scheme: .dark), Variant(page: page, style: .system)]
      }

      /// A page of the gallery, or the content of an overlay.
      @ViewBuilder private func content(_ name: String) throws -> some View {
        switch name {
        case "DialogContent":
          VStack(spacing: 24) {
            CfDialog("About this site", size: .sm) { Text("Version 2.4, released on 14 July.") }
            CfDialog("Delete this project?", description: "You cannot undo this action.") {
              Text("All drafts and images in the project are removed.")
            } footer: {
              Button("Cancel") {}.buttonStyle(.cf(.secondary))
              Button("Delete") {}.buttonStyle(.cf(.danger))
            }
          }
          .fixedSize()
        case "DrawerContent":
          CfPanel("Filters", description: "Choose which notes to show.") {
            Toggle("Drafts", isOn: .constant(true)).toggleStyle(.cfCheckbox())
          } actions: {
            Button("Close", systemImage: "xmark") {}.buttonStyle(.cfIcon(.ghost, size: .sm))
          } footer: {
            HStack { Button("Show results") {}.buttonStyle(.cf()) }.frame(
              maxWidth: .infinity, alignment: .trailing)
          }
          .frame(width: 300, height: 320)
        case "ToastContent": ToastSamples().frame(width: 384)
        case "PopoverContent": Text("Search now includes archived notes.").cfPopoverContent()
        case "CommandPaletteContent":
          CfCommandPalette(
            label: Text("Commands"), prompt: Text("Search commands"), emptyLabel: Text("No results found"),
            backLabel: Text("Back"), errorLabel: Text("Error"), groups: CommandPalettePage.details,
            search: nil)
        default: try #require(GalleryPage.all.first { $0.name == name }).content()
        }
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
        }
        + ["BlueLine", "Breadcrumbs", "CommandPaletteContent", "Disclosure", "List", "Tree"].map {
          Variant(page: $0, direction: .rightToLeft)
        }
        + ["CommandPaletteContent", "Kbd"].map { Variant(page: $0, contrast: .increased) }
        + ["List", "Tree"].map { Variant(page: $0, density: .dense) }

      @Test(arguments: (variants + settings).filter(isIncluded)) func page(_ variant: Variant) throws {
        SampleImage.usesNetwork = false
        let isOverlay = variant.page.hasSuffix("Content")
        let view = try content(variant.page)
          .cfToasts()
          // The height that the page has in a scroll view.
          .fixedSize(horizontal: false, vertical: true)
          .padding(isOverlay ? 24 : 0)
          .frame(maxWidth: .infinity)
          .background(.cf(\.canvas).opacity(isOverlay ? 1 : 0))
          .frame(width: Self.width(variant.page))
          .cofobTheme(CofobTheme(style: variant.style, density: variant.density))
          .environment(\.colorScheme, variant.scheme)
          .environment(\._colorSchemeContrast, variant.contrast)
          .environment(\.layoutDirection, variant.direction)
          .environment(\.locale, Locale(identifier: "en_US"))
          .environment(\.timeZone, .gmt)
          // An image must not show the middle of an animation.
          .transaction { $0.animation = nil }
          .environment(\.cfRepeats, false)
        Self.needsWindow = Self.stockLists.contains(variant.page)
        defer { Self.needsWindow = false }
        try check(view, appearance: variant.appearance, name: variant.description)
      }

      /// The rows of a stock list and the lines of a log exist only in a window.
      private static let stockLists: Set = [
        "ContextMenu", "Log", "Panel", "Splitter", "StatusIndicator", "Table", "TableCheckbox", "TableEmpty",
        "TableSelection",
        "TableSkeleton",
        "TableSortHeader", "Tree",
      ]
      private static var needsWindow = false

      /// A Mac without a trackpad has scroll bars that take space from the columns of a table.
      private static func useOverlayScrollers(in view: NSView) {
        (view as? NSScrollView)?.scrollerStyle = .overlay
        for view in view.subviews { useOverlayScrollers(in: view) }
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
          try draw(view, name: name, appearance: appearance, scale: 2).png.write(
            to: URL(filePath: output).appending(path: "\(name).png"))
          return
        }
        try draw(view, name: name, appearance: appearance, scale: 1).check(name, platform: "macOS")
      }

      /// The pages with two drawings.
      private static var drawnAgain: Set<String> = []

      /// A fault outside of this package: in about one page of 500, SwiftUI gives a text field the height of another
      /// font size, although its `intrinsicContentSize` is right. It differs between processes, and only a new view
      /// corrects it. The images cannot decide this, because a fault of our own controls must fail.
      private static func wrongField(in view: NSView) -> String? {
        if let field = view as? NSTextField, field.isEditable,
          abs(field.frame.height - field.intrinsicContentSize.height) > 0.5
        {
          return
            "\(type(of: field)) is \(field.frame.height) and not \(field.intrinsicContentSize.height) pt high"
        }
        return view.subviews.lazy.compactMap(wrongField).first
      }

      private func draw(
        _ view: some View, name: String, appearance: NSAppearance?, scale: Int, isSecond: Bool = false
      ) throws -> SnapshotImage {
        let host = NSHostingView(rootView: view)
        host.appearance = appearance
        let window = Self.needsWindow ? SnapshotWindow(host) : nil
        defer { window?.close() }
        // A text field gets its final size and position some turns of the run loop after the first layout.
        // A text area measures its text, so a page with many of them needs more turns.
        var turns = 0
        while turns < 5 || (host.frame.size != host.fittingSize && turns < 50) {
          turns += 1
          Self.useOverlayScrollers(in: host)
          host.frame.size = host.fittingSize
          // A stock list makes only the rows that are visible in the window.
          window?.setContentSize(host.frame.size)
          host.frame.origin = .zero
          host.layoutSubtreeIfNeeded()
          RunLoop.main.run(until: .now + 0.02)
        }
        if !isSecond, let field = Self.wrongField(in: host) {
          print("NOTE \(name) again: \(field)")
          Self.drawnAgain.insert(name)
          #expect(Self.drawnAgain.count <= 5, "Too many pages have a field with a wrong height.")
          return try draw(view, name: name, appearance: appearance, scale: scale, isSecond: true)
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

  /// A window outside of the screen. Its controls look active.
  private final class SnapshotWindow: NSWindow {
    override var isKeyWindow: Bool { true }
    override var isMainWindow: Bool { true }

    init(_ view: NSView) {
      super.init(
        contentRect: NSRect(x: -4000, y: -4000, width: 688, height: 900), styleMask: [.borderless],
        backing: .buffered, defer: false)
      isReleasedWhenClosed = false
      let content = NSView(frame: NSRect(x: 0, y: 0, width: 688, height: 900))
      view.frame = content.bounds
      content.addSubview(view)
      contentView = content
      orderBack(nil)
    }
  }
#endif
