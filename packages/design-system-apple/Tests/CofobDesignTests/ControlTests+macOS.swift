#if os(macOS)
  import AppKit
  import SwiftUI
  import Testing

  @testable import CofobDesign

  extension WindowTests {
    /// The accessibility and the actions of the controls. The keys are in the UI tests of the gallery.
    @MainActor
    struct ControlTests {
      @Observable final class Model {
        var presses = 0
        var isOn = false
        var text = ""
      }

      let model = Model()

      private func open(_ style: CfStyle, @ViewBuilder _ content: () -> some View) -> TestWindow {
        TestWindow(VStack { content() }.cofobTheme(CofobTheme(style: style)))
      }

      @Test(arguments: CfStyle.allCases) func pressesAButton(_ style: CfStyle) throws {
        let window = open(style) { Button("Save") { model.presses += 1 }.buttonStyle(.cf()) }
        defer { window.close() }
        let button = try #require(window.element(.button, label: "Save"))
        #expect(button.isAccessibilityEnabled?() == true)
        _ = button.accessibilityPerformPress?()
        #expect(model.presses == 1)
      }

      @Test(arguments: CfStyle.allCases) func ignoresPressesWhileLoading(_ style: CfStyle) throws {
        let window = open(style) {
          Button("Save", systemImage: "star") { model.presses += 1 }.buttonStyle(.cf(loading: true))
        }
        defer { window.close() }
        let button = try #require(window.element(.button, label: "Save"))
        #expect(button.value(forKey: "accessibilityValue") as? String == "Loading")
        #expect(button.isAccessibilityEnabled?() == false)
        _ = button.accessibilityPerformPress?()
        #expect(model.presses == 0)
      }

      @Test(arguments: CfStyle.allCases) func disablesAButton(_ style: CfStyle) throws {
        let window = open(style) { Button("Save") { model.presses += 1 }.buttonStyle(.cf()).disabled(true) }
        defer { window.close() }
        let button = try #require(window.element(.button, label: "Save"))
        #expect(button.isAccessibilityEnabled?() == false)
      }

      @Test(arguments: CfStyle.allCases) func changesASwitch(_ style: CfStyle) throws {
        @Bindable var model = model
        let window = open(style) {
          Toggle("Backup", isOn: $model.isOn).toggleStyle(.cfSwitch(error: "Connect a disk."))
        }
        defer { window.close() }
        let toggle = try #require(window.element(.checkBox, subrole: style == .cofob ? .toggle : .switch))
        #expect(toggle.accessibilityHelp?() == "Connect a disk.")
        #expect(window.elements(.checkBox).count == 1)
        _ = toggle.accessibilityPerformPress?()
        window.settle()
        #expect(model.isOn)
      }

      @Test(arguments: CfStyle.allCases) func describesATextField(_ style: CfStyle) throws {
        @Bindable var model = model
        let window = open(style) {
          CfTextField("Email", text: $model.text, hint: "For replies.", required: true)
          CfTextField("Website", text: $model.text, hint: "Hint", error: "Enter a full URL.")
        }
        defer { window.close() }
        let email = try #require(window.element(.textField, label: "Email, required"))
        #expect(email.accessibilityHelp?() == "For replies.")
        let website = try #require(window.element(.textField, label: "Website"))
        #expect(website.accessibilityHelp?() == "Enter a full URL.")
      }

      private struct FocusedField: View {
        @Bindable var model: Model
        @FocusState private var isFocused: Bool

        var body: some View {
          CfTextField("Name", text: $model.text)
            .focused($isFocused)
            .onAppear { isFocused = true }
        }
      }

      @Test(arguments: CfStyle.allCases) func takesTheFocusFromOutside(_ style: CfStyle) {
        let window = open(style) { FocusedField(model: model) }
        defer { window.close() }
        let editor = window.firstResponder as? NSTextView
        editor?.insertText("Ada", replacementRange: NSRange(location: NSNotFound, length: 0))
        #expect(model.text == "Ada")
      }

      @Test func cutsLongText() {
        @Bindable var model = model
        let window = open(.cofob) { CfTextField("Title", text: $model.text, maxLength: 3) }
        defer { window.close() }
        model.text = "abcdef"
        window.settle()
        #expect(model.text == "abc")
      }

      @Test(arguments: CfDensity.allCases) func hasTheHeightOfTheTokens(_ density: CfDensity) {
        var environment = EnvironmentValues()
        environment.cofobTheme.density = density
        let metrics = environment.cfMetrics
        for (size, height) in [
          (CfControlSize.sm, metrics.controlHeightSm), (.md, metrics.controlHeightMd),
          (.lg, metrics.controlHeightLg),
        ] {
          let button = Button("Save") {}.buttonStyle(.cf(size: size)).cofobTheme(CofobTheme(density: density))
          let actual = Double(NSHostingView(rootView: button).fittingSize.height)
          #expect(actual == height)
        }
      }
    }
  }
#endif
