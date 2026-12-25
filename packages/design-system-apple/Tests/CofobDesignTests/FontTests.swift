import CoreText
import Testing

@testable import CofobDesign

@Test func registersTheFonts() {
  CofobFonts.register()
  for name in CofobFonts.names {
    #expect(CTFontCopyPostScriptName(CTFontCreateWithName(name as CFString, 14, nil)) as String == name)
  }
}
