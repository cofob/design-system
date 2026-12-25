#if os(iOS)
  import CofobDesign
  import SwiftUI
  import Testing
  import UIKit

  @testable import GalleryPages

  /// Compares each page of the gallery with an image in `Snapshots/iOS`.
  ///
  /// `TEST_RUNNER_RECORD_SNAPSHOTS=1 xcodebuild test …` and `scripts/convert-snapshots.py` write the images.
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

    /// The images are in Git, so a page has more than one only if another one can show a different problem.
    nonisolated static let variants =
      GalleryPage.all.map { Variant(page: $0.name, style: .cofob, setting: .light) }
      // Other parts of the OS.
      + [
        "Button", "ButtonGroup", "SegmentedControl", "Slider", "TextField", "NumberField", "Checkbox",
        "Radio",
        "Switch", "Select", "TagsInput", "ColorField",
      ].map { Variant(page: $0, style: .system, setting: .light) }
      // Colors that the control draws itself.
      + ["Button", "SegmentedControl", "Slider", "TextField", "Checkbox", "Radio", "Switch", "Listbox"]
      .map { Variant(page: $0, style: .cofob, setting: .dark) }
      // Another layout.
      + [
        "Heading", "Button", "TextField", "NumberField", "CheckboxGroup", "Combobox", "FieldLayout",
        "FieldRow",
        "FieldList",
        "FileUpload", "Listbox",
      ].map { Variant(page: $0, style: .cofob, setting: .largeText) }
      // The environment of the OS.
      + ["Button", "TextField", "Switch"].map { Variant(page: $0, style: .cofob, setting: .highContrast) }
      + ["Button", "Text"].map { Variant(page: $0, style: .cofob, setting: .boldText) }

    @Test(arguments: variants) func page(_ variant: Variant) async throws {
      let page = try #require(GalleryPage.all.first { $0.name == variant.page })
      let view = page.content()
        // The height that the page has in a scroll view.
        .fixedSize(horizontal: false, vertical: true)
        .cofobTheme(CofobTheme(style: variant.style))
        .environment(\.locale, Locale(identifier: "en_US"))
        .environment(\.timeZone, .gmt)
        .environment(\.legibilityWeight, variant.setting == .boldText ? .bold : .regular)
      let image = try #require(await render(view, setting: variant.setting).cgImage)
      try SnapshotImage(image).check(variant.description, platform: "iOS")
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
      // By default a page with a gradient has another color space.
      format.preferredRange = .standard
      return UIGraphicsImageRenderer(bounds: window.bounds, format: format).image {
        // drawHierarchy() gives an empty image in a test without an app.
        window.layer.render(in: $0.cgContext)
      }
    }
  }
#endif
