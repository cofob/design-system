#if os(macOS)
  import AppKit
  import SwiftUI
  import Testing

  @testable import CofobDesign

  extension WindowTests {
    @MainActor
    struct FormTests {
      struct Row: Identifiable, Equatable {
        var id: Int
        var name = ""
      }

      @Observable final class Model {
        var isOn = false
        var parts = [true, false]
        var tags: Set = ["bug"]
        var plan: String?
        var name = "a b"
        var email = ""
        var errors: [String: LocalizedStringResource] = [:]
        var pending = false
        var submissions = 0
        var rows = [Row(id: 1, name: "one"), Row(id: 2, name: "two")]
      }

      let model = Model()

      private func open(_ style: CfStyle = .cofob, @ViewBuilder _ content: () -> some View) -> TestWindow {
        TestWindow(VStack { content() }.padding().cofobTheme(CofobTheme(style: style)))
      }

      private func press(_ window: TestWindow, _ role: NSAccessibility.Role, _ label: String) throws {
        let element = try #require(window.element(role, label: label))
        _ = element.accessibilityPerformPress?()
        window.settle()
      }

      private func value(_ element: AnyObject) -> String {
        "\(element.value(forKey: "accessibilityValue") ?? "")"
      }

      // MARK: Choices

      @Test(arguments: CfStyle.allCases) func changesACheckbox(_ style: CfStyle) throws {
        @Bindable var model = model
        let window = open(style) {
          Toggle("Terms", isOn: $model.isOn).toggleStyle(.cfCheckbox(error: "Accept the terms."))
        }
        defer { window.close() }
        let boxes = window.elements(.checkBox)
        #expect(boxes.count == 1)
        #expect(boxes.first?.accessibilityLabel?() == "Terms")
        #expect(boxes.first?.accessibilityHelp?() == "Accept the terms.")
        try press(window, .checkBox, "Terms")
        #expect(model.isOn)
        let box = try #require(window.element(.checkBox))
        #expect(value(box) == "1")
      }

      @Test(arguments: CfStyle.allCases) func hasAMixedCheckbox(_ style: CfStyle) throws {
        @Bindable var model = model
        let window = open(style) {
          Toggle("All", sources: $model.parts, isOn: \.self).toggleStyle(.cfCheckbox())
        }
        defer { window.close() }
        let box = try #require(window.element(.checkBox, label: "All"))
        #expect(value(box) == "2")
        try press(window, .checkBox, "All")
        #expect(model.parts == [true, true])
      }

      @Test(arguments: CfStyle.allCases) func selectsSeveralChoices(_ style: CfStyle) throws {
        @Bindable var model = model
        let window = open(style) {
          CfCheckboxGroup(
            "Tags", selection: $model.tags,
            options: [
              CfOption("Bugs", value: "bug"), CfOption("Docs", value: "docs"),
              CfOption("Old", value: "old", isDisabled: true),
            ])
        }
        defer { window.close() }
        _ = try #require(window.element(.group, label: "Tags"))
        try press(window, .checkBox, "Docs")
        #expect(model.tags == ["bug", "docs"])
        try press(window, .checkBox, "Bugs")
        #expect(model.tags == ["docs"])
        #expect(window.element(.checkBox, label: "Old")?.isAccessibilityEnabled?() == false)
      }

      @Test(arguments: CfStyle.allCases) func selectsOneChoice(_ style: CfStyle) throws {
        @Bindable var model = model
        let window = open(style) {
          CfRadioGroup(
            "Plan", selection: $model.plan,
            options: [CfOption("Free", value: "free"), CfOption("Old", value: "old", isDisabled: true)]
          ) {
            Text("Team").tag("team")
            Text("Other")
          }
        }
        defer { window.close() }
        _ = try #require(window.element(.group, label: "Plan"))
        let role = style == .cofob ? NSAccessibility.Role.button : .radioButton
        #expect(window.elements(role).count == 3)
        try press(window, role, "Free")
        #expect(model.plan == "free")
        try press(window, role, "Team")
        #expect(model.plan == "team")
        #expect(window.element(role, label: "Old")?.isAccessibilityEnabled?() == false)
      }

      @Test(arguments: CfStyle.allCases) func namesACheckboxWithALink(_ style: CfStyle) throws {
        @Bindable var model = model
        let window = open(style) {
          Toggle(isOn: $model.isOn) { Text("Accept the [terms](https://example.com)") }.toggleStyle(
            .cfCheckbox())
        }
        defer { window.close() }
        _ = try #require(window.element(.checkBox, label: "Accept the terms"))
        // A link without a name as a second element.
        #expect(window.elements(.link).isEmpty)
      }

      // MARK: Fields

      @Test func namesAField() throws {
        let window = open {
          CfField("Day", hint: "Hint", required: true) {
            DatePicker("Day", selection: .constant(.now), displayedComponents: .date)
          }
          CfFieldRow("Size", error: "Too large") {
            CfTextField("Width", text: .constant(""), labelHidden: true)
          }
        }
        defer { window.close() }
        _ = try #require(window.element(.group, label: "Day, required"))
        _ = try #require(window.element(.group, label: "Size"))
        _ = try #require(window.element(.textField, label: "Width"))
      }

      @Test func putsTheControlsInOneColumn() throws {
        @Bindable var model = model
        func start(_ width: Double) throws -> [Double] {
          let window = open {
            CfFieldLayout {
              CfTextField("Name", text: $model.name)
              Toggle("Terms", isOn: $model.isOn).toggleStyle(.cfCheckbox())
              CfFieldset("Contact") { CfTextField("Email", text: $model.email) }
            }
            .frame(width: width)
          }
          defer { window.close() }
          window.settle()
          let elements = [
            window.element(.textField, label: "Name"), window.element(.checkBox, label: "Terms"),
            window.element(.textField, label: "Email"),
          ]
          let layout = try #require(window.element(.group, label: "Contact"))
          let origin = Double(layout.accessibilityFrame?().minX ?? 0)
          return try elements.map { try Double(#require($0).accessibilityFrame?().minX ?? 0) - origin }
        }
        let wide = try start(420)
        #expect(wide[0] > 100)
        #expect(Set(wide).count == 1)
        let narrow = try start(220)
        #expect(narrow == [0, 0, 0])
      }

      // MARK: Form

      private struct TestForm: View {
        @Bindable var model: Model

        var body: some View {
          CfForm(errors: model.errors, summary: "Correct these fields", pending: model.pending) {
            model.submissions += 1
            var errors: [String: LocalizedStringResource] = [:]
            if model.name.contains(" ") { errors["name"] = "Remove the spaces." }
            if model.email.isEmpty { errors["email"] = "Enter an address." }
            model.errors = errors
          } content: { submit in
            CfTextField("Email", text: $model.email).cfFormField("email", value: model.email)
            CfTextField("Name", text: $model.name).cfFormField("name", value: model.name)
            Button("Save", action: submit).buttonStyle(.cf())
          }
        }
      }

      private func help(_ window: TestWindow, _ label: String) -> String {
        window.element(.textField, label: label)?.accessibilityHelp?() ?? ""
      }

      private func editor(_ window: TestWindow) -> NSTextView? { window.firstResponder as? NSTextView }

      @Test(arguments: CfStyle.allCases) func showsTheErrorsOfAForm(_ style: CfStyle) throws {
        let window = open(style) { TestForm(model: model) }
        defer { window.close() }
        #expect(window.element(.group, label: "Correct these fields") == nil)
        try press(window, .button, "Save")
        window.settle()
        #expect(help(window, "Email") == "Enter an address.")
        #expect(help(window, "Name") == "Remove the spaces.")
        _ = try #require(window.element(.group, label: "Correct these fields"))
        // The first field in the form gets the focus.
        #expect(editor(window)?.string == "")
        editor(window)?.insertText("a", replacementRange: NSRange(location: 0, length: 0))
        window.settle()
        #expect(model.email == "a")
        #expect(help(window, "Email") == "")
        #expect(help(window, "Name") == "Remove the spaces.")
        // An error in the summary moves the focus to its field.
        let link = try #require(
          window.element(.link, label: "Remove the spaces.")
            ?? window.element(.button, label: "Remove the spaces."))
        _ = link.accessibilityPerformPress?()
        window.settle()
        #expect(editor(window)?.string == "a b")
      }

      @Test func showsTheSameErrorAgain() throws {
        model.email = "a"
        let window = open { TestForm(model: model) }
        defer { window.close() }
        try press(window, .button, "Save")
        model.name = "c d"
        window.settle()
        #expect(help(window, "Name") == "")
        try press(window, .button, "Save")
        window.settle()
        #expect(help(window, "Name") == "Remove the spaces.")
        #expect(model.submissions == 2)
      }

      @Test func ignoresASubmitWhilePending() throws {
        model.pending = true
        let window = open { TestForm(model: model) }
        defer { window.close() }
        try press(window, .button, "Save")
        #expect(model.submissions == 0)
      }

      @Test func submitsWithEnter() throws {
        let window = open { TestForm(model: model) }
        defer { window.close() }
        try press(window, .button, "Save")
        editor(window)?.insertNewline(nil)
        window.settle()
        #expect(model.submissions == 2)
      }

      // MARK: Field list

      private struct TestList: View {
        @Bindable var model: Model

        var body: some View {
          CfFieldList("Links", items: $model.rows, max: 3) {
            Row(id: 9, name: "new")
          } row: { $row in
            CfTextField("Name", text: $row.name)
          }
        }
      }

      @Test(arguments: CfStyle.allCases) func addsARow(_ style: CfStyle) async throws {
        let window = open(style) { TestList(model: model) }
        defer { window.close() }
        _ = try #require(window.element(.group, label: "Row 2"))
        try press(window, .button, "Add")
        #expect(model.rows.map(\.id) == [1, 2, 9])
        #expect(await window.wait { editor(window)?.string == "new" })
        #expect(window.element(.button, label: "Add")?.isAccessibilityEnabled?() == false)
      }

      @Test func removesARow() throws {
        let window = open { TestList(model: model) }
        defer { window.close() }
        try press(window, .button, "Remove Row 1")
        #expect(model.rows == [Row(id: 2, name: "two")])
        try press(window, .button, "Remove Row 1")
        #expect(model.rows.isEmpty)
        #expect(window.element(.textField) == nil)
      }
    }
  }
#endif
