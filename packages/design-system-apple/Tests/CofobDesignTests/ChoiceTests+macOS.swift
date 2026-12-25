#if os(macOS)
  import AppKit
  import SwiftUI
  import Testing

  @testable import CofobDesign

  extension WindowTests {
    @MainActor
    struct ChoiceTests {
      @Observable final class Model {
        var view = "list"
        var tool: String? = "move"
        var tags: Set = ["bug"]
        var level = 40.0
        var number: Double? = 2
        var commits: [Double?] = []
        var isEditing = false
      }

      let model = Model()
      private let options = [
        CfOption("List", value: "list"), CfOption("Board", value: "board"),
        CfOption("Calendar", value: "calendar", isDisabled: true),
      ]

      private func open(_ style: CfStyle = .cofob, @ViewBuilder _ content: () -> some View) -> TestWindow {
        TestWindow(VStack { content() }.cofobTheme(CofobTheme(style: style)))
      }

      private func press(_ window: TestWindow, _ role: NSAccessibility.Role, _ label: String) throws {
        let element = try #require(window.element(role, label: label))
        _ = element.accessibilityPerformPress?()
        window.settle()
      }

      @Test func selectsASegment() throws {
        @Bindable var model = model
        let window = open { CfSegmentedControl("View", selection: $model.view, options: options) }
        defer { window.close() }
        _ = try #require(window.element(.group, label: "View"))
        try press(window, .button, "Board")
        #expect(model.view == "board")
        let calendar = try #require(window.element(.button, label: "Calendar"))
        #expect(calendar.isAccessibilityEnabled?() == false)
      }

      @Test func clearsTheOnlyOption() throws {
        @Bindable var model = model
        let window = open {
          CfToggleGroup(
            "Tool", selection: $model.tool,
            options: [
              CfOption("Move", value: "move", systemImage: "arrow.right"),
              CfOption("Rotate", value: "rotate", systemImage: "arrow.clockwise"),
            ], iconOnly: true)
        }
        defer { window.close() }
        try press(window, .checkBox, "Rotate")
        #expect(model.tool == "rotate")
        try press(window, .checkBox, "Rotate")
        #expect(model.tool == nil)
      }

      @Test func selectsSeveralOptions() throws {
        @Bindable var model = model
        let window = open {
          CfToggleGroup(
            "Tags", selection: $model.tags,
            options: [CfOption("Bugs", value: "bug"), CfOption("Docs", value: "docs")])
        }
        defer { window.close() }
        try press(window, .checkBox, "Docs")
        #expect(model.tags == ["bug", "docs"])
        try press(window, .checkBox, "Bugs")
        #expect(model.tags == ["docs"])
      }

      @Test(arguments: CfStyle.allCases) func changesASliderByAStep(_ style: CfStyle) throws {
        @Bindable var model = model
        let window = open(style) {
          CfSlider("Quality", value: $model.level, in: 10...100, step: 10, hint: "Hint") {
            "\($0.formatted())%"
          } onCommit: {
            model.commits.append($0)
          }
        }
        defer { window.close() }
        let slider = try #require(window.element(.slider, label: "Quality"))
        #expect(slider.accessibilityValueDescription?() == "40%")
        let hint = try #require(window.element(.staticText))
        #expect(hint.value(forKey: "accessibilityValue") as? String == "Hint")
        _ = slider.accessibilityPerformIncrement?()
        window.settle()
        #expect(model.level == 50)
        #expect(model.commits == [50])
      }

      @Test func stepsANumber() throws {
        @Bindable var model = model
        let window = open {
          CfNumberField("Guests", value: $model.number, min: 1, onCommit: { model.commits.append($0) })
        }
        defer { window.close() }
        try press(window, .button, "Increase Guests")
        #expect(model.number == 3)
        try press(window, .button, "Decrease Guests")
        try press(window, .button, "Decrease Guests")
        #expect(model.number == 1)
        #expect(model.commits == [3, 2, 1])
        let button = try #require(window.element(.button, label: "Decrease Guests"))
        #expect(button.isAccessibilityEnabled?() == false)
      }

      @Test(arguments: CfStyle.allCases) func namesANumberField(_ style: CfStyle) throws {
        @Bindable var model = model
        let window = open(style) {
          CfNumberField("Width", value: $model.number, unit: "mm", hint: "Hint", required: true)
        }
        defer { window.close() }
        let field = try #require(window.element(.textField, label: "Width, mm, required"))
        #expect(field.accessibilityHelp?() == "Hint")
      }

      private struct FocusedNumberField: View {
        @Bindable var model: Model
        let calculate: Bool
        @FocusState private var isFocused: Bool

        var body: some View {
          CfNumberField(
            "Size", value: $model.number, min: 0, max: 100, maximumFractionDigits: 2, calculate: calculate,
            onCommit: { model.commits.append($0) }
          )
          .focused($isFocused)
          // `onAppear` does not focus a stock text field that has `onHover` inside.
          .onChange(of: model.isEditing) { isFocused = true }
        }
      }

      private func type(_ text: String, calculate: Bool = false) {
        let window = open { FocusedNumberField(model: model, calculate: calculate) }
        defer { window.close() }
        model.isEditing = true
        window.settle()
        let editor = window.firstResponder as? NSTextView
        editor?.selectAll(nil)
        editor?.insertText(text, replacementRange: editor?.selectedRange() ?? NSRange())
        window.settle()
        window.makeFirstResponder(nil)
        window.settle()
      }

      @Test(arguments: [("7", 7.0), ("500", 100), ("2,5", 2.5), ("abc", 2)]) func finishesTypedText(
        _ text: String, _ expected: Double
      ) {
        type(text)
        #expect(model.number == expected)
        #expect(model.commits == (expected == 2 ? [] : [expected]))
      }

      @Test func calculatesTypedText() {
        type("96/7", calculate: true)
        #expect(model.number == 13.71)
      }

      @Test func clearsANumber() {
        type("")
        #expect(model.number == nil)
        #expect(model.commits == [nil])
      }
    }
  }
#endif
