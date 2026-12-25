#if os(macOS)
  import AppKit
  import SwiftUI
  import Testing

  @testable import CofobDesign

  extension WindowTests {
    @MainActor
    struct PaneTests {
      @Observable final class Model {
        var first = 100.0
        var last = 140.0
      }

      /// On a busy Mac the split view first gives each pane a third.
      @Test func givesThePanesTheirSizes() async {
        let model = Model()
        let window = TestWindow(
          HSplitView {
            Color.clear.cfPaneWidth(Bindable(model).first)
            Color.clear.frame(minWidth: 40, maxWidth: .infinity)
            Color.clear.cfPaneWidth(Bindable(model).last, in: 100...300)
          })
        defer { window.close() }
        func widths() -> [Double] {
          func find(_ view: NSView) -> NSSplitView? {
            view as? NSSplitView ?? view.subviews.lazy.compactMap(find).first
          }
          return window.contentView.flatMap(find)?.arrangedSubviews.map { Double($0.frame.width) } ?? []
        }
        #expect(await window.wait { widths().first == 100 && widths().last == 140 }, "\(widths())")
        try? await Task.sleep(for: .milliseconds(600))
        #expect(widths().first == 100 && widths().last == 140, "\(widths())")
        #expect(model.first == 100 && model.last == 140)

        model.first = 180
        #expect(await window.wait { widths().first == 180 }, "\(widths())")
      }
    }
  }
#endif
