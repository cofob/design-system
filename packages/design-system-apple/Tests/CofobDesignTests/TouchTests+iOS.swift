#if os(iOS)
  import SwiftUI
  import Testing

  @testable import CofobDesign

  struct TouchTests {
    @Test(arguments: CfDensity.allCases) func has44PointTargets(_ density: CfDensity) {
      #expect(CfPlatform.targetSize(in: environment(density, .compact)) == 44)
      #expect(CfPlatform.targetSize(in: environment(density, .regular)) == 44)
    }

    @Test func has28PointTargetsOnlyOnRequest() {
      func size(_ density: CfDensity, _ width: UserInterfaceSizeClass) -> Double {
        var values = environment(density, width)
        values.cfDenseTargets = true
        return CfPlatform.targetSize(in: values)
      }
      #expect(size(.dense, .regular) == 28)
      #expect(size(.dense, .compact) == 44)
      #expect(size(.compact, .regular) == 44)
    }

    @Test func hasHigherControlsForDenseThanTheMac() {
      let metrics = environment(.dense, .compact).cfMetrics
      #expect([metrics.controlHeightSm, metrics.controlHeightMd, metrics.controlHeightLg] == [28, 32, 36])
      #expect(metrics.fontMd == CfMetrics.dense.fontMd)
    }

    @Test func hasLargerTitlesInAWideLayout() {
      let title = CfMetrics.comfortable.font3xl
      #expect(CfPlatform.size(title, in: environment(.comfortable, .compact)) == 30)
      #expect(CfPlatform.size(title, in: environment(.comfortable, .regular)) == 40)
    }

    @Test func makesTheFontBolderForBoldText() {
      #expect(CfFontWeight.allCases.map { $0.adjusted(for: .bold) } == [.semibold, .semibold, .bold, .bold])
      #expect(CfFontWeight.allCases.map { $0.adjusted(for: .regular) } == CfFontWeight.allCases)
    }

    @MainActor @Test(arguments: [CfButtonVariant.primary, .danger])
    func keepsTheTextOfAStockButtonWhite(_ variant: CfButtonVariant) throws {
      func picture(_ color: Color?) throws -> Data {
        let button = Button("Save") {}.buttonStyle(.cf(variant)).cofobTheme(CofobTheme(style: .system))
        let renderer = ImageRenderer(
          content: Group { if let color { button.foregroundStyle(color) } else { button } })
        let image = try #require(renderer.cgImage)
        return try #require(image.dataProvider?.data as Data?)
      }
      #expect(try picture(.black) == picture(nil))
    }

    private func environment(_ density: CfDensity, _ width: UserInterfaceSizeClass) -> EnvironmentValues {
      var values = EnvironmentValues()
      values.cofobTheme.density = density
      values.horizontalSizeClass = width
      return values
    }
  }
#endif
