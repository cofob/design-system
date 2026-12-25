#if os(macOS)
  import AppKit
  import SwiftUI
  import Testing

  @testable import CofobDesign

  extension WindowTests {
    /// VoiceOver says nothing useful about an element without a role.
    @MainActor
    struct RoleTests {
      @Test(arguments: CfStyle.allCases) func givesAMeterARole(_ style: CfStyle) throws {
        let window = TestWindow(
          CfMeter("Backups", value: 120, in: 0...500, valueLabel: "120 of 500 GB")
            .cofobTheme(CofobTheme(style: style)))
        defer { window.close() }
        #expect(window.element(.unknown) == nil)
        let meter = try #require(window.element(.progressIndicator, label: "Backups") as? NSObject)
        let text = meter.perform(NSSelectorFromString("accessibilityValueDescription"))
        #expect(text?.takeUnretainedValue() as? String == "120 of 500 GB")
      }

      @Test func givesATrendARole() {
        let window = TestWindow(
          CfStat("Build time", value: "42 s", trend: CfTrend("8%", direction: .down, tone: .success)))
        defer { window.close() }
        #expect(window.element(.unknown) == nil)
        #expect(window.element(.staticText, label: "Down, favorable") != nil)
      }

      /// The name "List" would only repeat the role.
      @Test func hasNoNameForAListWithoutALabel() {
        let window = TestWindow(CfList { CfListRow("Photos") })
        defer { window.close() }
        #expect(window.element(.init(rawValue: "AXOpaqueProviderGroup")) != nil)
        #expect(window.element(.init(rawValue: "AXOpaqueProviderGroup"), label: "List") == nil)
      }

      /// The element with the focus must be in the tree, also if the tabs scroll to the side.
      @Test(arguments: [false, true]) func namesTabs(_ scrolls: Bool) {
        @State var value = "a"
        let window = TestWindow(
          CfTabs("Reports", selection: $value) {
            CfTab("Traffic", value: "a") { Text("One") }
            CfTab("Errors", value: "b") { Text("Two") }
          }
          .frame(width: scrolls ? 60 : 400))
        defer { window.close() }
        #expect(window.element(.unknown) == nil)
        #expect(window.elements(.scrollArea, label: "Reports").isEmpty)
      }
    }
  }
#endif
