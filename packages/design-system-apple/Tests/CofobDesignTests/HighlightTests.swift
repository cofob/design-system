import SwiftUI
import Testing

@testable import CofobDesign

struct HighlightTests {
  private func parts(_ text: String, _ query: String, caseSensitive: Bool = false) -> [String] {
    Text.parts(of: text, matching: query, caseSensitive: caseSensitive)
      .map { $0.isMatch ? "[\($0.value)]" : $0.value }
  }

  @Test func marksEachMatch() {
    #expect(parts("Relay and relay", "relay") == ["[Relay]", " and ", "[relay]"])
  }
  @Test func respectsTheCase() {
    #expect(parts("Relay and relay", "relay", caseSensitive: true) == ["Relay and ", "[relay]"])
  }
  @Test func ignoresSpacesAroundTheQuery() { #expect(parts("a b", " b ") == ["a ", "[b]"]) }
  @Test func marksNothingForAnEmptyQuery() { #expect(parts("a b", " ") == ["a b"]) }
}
