#if os(iOS)
  import SwiftUI
  import Testing
  import UIKit

  @testable import CofobDesign

  @MainActor
  struct TagsInputTests {
    @MainActor @Observable final class Model { var values: [String] = [] }

    private struct Field: View {
      @Bindable var model: Model

      var body: some View { CfTagsInput("Topics", values: $model.values) }
    }

    private func host(_ model: Model) async throws -> (window: UIWindow, field: UITextField) {
      let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 200))
      window.rootViewController = UIHostingController(rootView: Field(model: model))
      window.isHidden = false
      try await Task.sleep(for: .milliseconds(300))
      func find(_ view: UIView) -> UITextField? {
        view as? UITextField ?? view.subviews.lazy.compactMap(find).first
      }
      return (window, try #require(find(window)))
    }

    /// Without an app, UIKit does not send the event of the keyboard.
    private func type(_ text: String, in field: UITextField) {
      field.insertText(text)
      for target in field.allTargets {
        for action in field.actions(forTarget: target, forControlEvent: .editingChanged) ?? [] {
          _ = (target as NSObject).perform(Selector(action), with: field)
        }
      }
    }

    /// The app has no time between the characters, so SwiftUI sees one change.
    @Test func typedTextOfABusyAppIsNoPaste() async throws {
      let model = Model()
      let (window, field) = try await host(model)
      for character in "Music,Foo" { type(String(character), in: field) }
      try await Task.sleep(for: .milliseconds(300))
      #expect(model.values == ["Music"])
      #expect(field.text == "Foo")
      type("d", in: field)
      type(",", in: field)
      try await Task.sleep(for: .milliseconds(300))
      #expect(model.values == ["Music", "Food"])
      window.isHidden = true
    }

    @Test func pastedListIsComplete() async throws {
      let model = Model()
      let (window, field) = try await host(model)
      type("Music,Food", in: field)
      try await Task.sleep(for: .milliseconds(300))
      #expect(model.values == ["Music", "Food"])
      #expect(field.text == "")
      window.isHidden = true
    }
  }
#endif
