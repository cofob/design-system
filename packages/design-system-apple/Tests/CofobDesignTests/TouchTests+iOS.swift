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

    private func environment(_ density: CfDensity, _ width: UserInterfaceSizeClass) -> EnvironmentValues {
      var values = EnvironmentValues()
      values.cofobTheme.density = density
      values.horizontalSizeClass = width
      return values
    }
  }
#endif
