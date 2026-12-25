import SwiftUI
import Testing

@testable import CofobDesign

@MainActor
struct InlineTests {
  private func size(width: Double, justify: CfJustify = .start) -> CGSize {
    let view = InlineLayout(gap: 10, align: .center, justify: justify) {
      ForEach(0..<3) { _ in Color.clear.frame(width: 50, height: 20) }
    }
    let renderer = ImageRenderer(content: view.frame(width: width, alignment: .leading))
    renderer.scale = 1
    var size = CGSize.zero
    renderer.render { rendered, _ in size = rendered }
    return size
  }

  @Test func staysOnOneLine() { #expect(size(width: 170).height == 20) }
  @Test func continuesOnTheNextLine() { #expect(size(width: 160).height == 50) }
  @Test func givesEachWideViewItsOwnLine() { #expect(size(width: 40).height == 80) }
}
