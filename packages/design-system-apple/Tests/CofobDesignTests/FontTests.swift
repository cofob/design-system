import CoreText
import SwiftUI
import Testing

@testable import CofobDesign

struct FontTests {
  /// A weight without its own file would fall back to another one.
  @Test func registersAFileForEachWeight() {
    CofobFonts.register()
    for weight in CfFontWeight.allCases {
      let font = CTFontCreateWithName(weight.fontName as CFString, 14, nil)
      #expect(CTFontCopyPostScriptName(font) as String == weight.fontName)
    }
  }

  @Test func boldTextRaisesTheWeight() {
    #expect(CfFontWeight.normal.adjusted(for: .bold) == .semibold)
    #expect(CfFontWeight.semibold.adjusted(for: .bold) == .bold)
    #expect(CfFontWeight.normal.adjusted(for: .regular) == .normal)
  }
}
