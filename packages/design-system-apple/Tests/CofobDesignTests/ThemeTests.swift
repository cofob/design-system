import SwiftUI
import Testing

@testable import CofobDesign

struct ThemeTests {
  @Test func readsTheColorOfAnInteger() {
    let color: CfRGBA = 0x0369_A180
    #expect(color.red == 3 / 255.0)
    #expect(color.green == 105 / 255.0)
    #expect(color.blue == 161 / 255.0)
    #expect(color.opacity == 128 / 255.0)
  }

  @Test func choosesThePalette() {
    var environment = EnvironmentValues()
    environment.colorScheme = .light
    #expect(environment.cfPalette == .light)
    environment.colorScheme = .dark
    #expect(environment.cfPalette == .dark)
  }

  @Test func changesTheDensityOfOnePart() {
    var environment = EnvironmentValues()
    environment.cofobTheme = CofobTheme(style: .system, density: .comfortable)
    environment.cofobTheme.density = .compact
    #expect(environment.cfMetrics.controlHeightMd == CfMetrics.compact.controlHeightMd)
    #expect(environment.cofobTheme.style == .system)
  }

  /// WCAG 2.2 AA: 4.5:1 for text.
  @Test(arguments: [CfPalette.light, .dark, .highContrastLight, .highContrastDark])
  func hasEnoughContrast(_ palette: CfPalette) {
    let pairs: [(CfRGBA, CfRGBA)] = [
      (palette.accentContrast, palette.accent), (palette.accentContrast, palette.accentHover),
      (palette.accentSolidContrast, palette.accentSolid),
      (palette.accentSolidContrast, palette.accentSolidHover),
      (palette.dangerContrast, palette.dangerSolid), (palette.dangerContrast, palette.dangerSolidHover),
      (palette.textStrong, palette.surfaceRaised), (palette.textStrong, palette.surfaceMuted),
      (palette.accent, palette.canvas), (palette.accent, palette.accentSoft),
      (palette.text, palette.canvas), (palette.textMuted, palette.canvas), (palette.danger, palette.canvas),
      (palette.danger, palette.dangerSurface),
      (palette.textSubtle, palette.surfaceRaised),
    ]
    for (text, background) in pairs { #expect(contrast(text, background) >= 4.5) }
  }

  /// WCAG 2.2 AA: 3:1 for the parts of a control.
  @Test(arguments: [CfPalette.light, .dark])
  func hasAVisibleFocusRing(_ palette: CfPalette) {
    #expect(contrast(palette.focus, palette.canvas) >= 3)
  }

  private func contrast(_ first: CfRGBA, _ second: CfRGBA) -> Double {
    func luminance(_ color: CfRGBA) -> Double {
      func linear(_ value: Double) -> Double {
        value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4)
      }
      return 0.2126 * linear(color.red) + 0.7152 * linear(color.green) + 0.0722 * linear(color.blue)
    }
    let values = [luminance(first), luminance(second)].sorted()
    return (values[1] + 0.05) / (values[0] + 0.05)
  }
}
