#if os(macOS)
  import AppKit
  import SwiftUI
  import Testing

  @testable import CofobDesign

  extension WindowTests {
    @MainActor
    struct ButtonTests {
      @Observable final class Model {
        var presses = 0
        var isOn = false
        var mode = CfColorMode.system
        var states: [CfCopyState] = []
        var clipboard: String?
      }

      let model = Model()

      private func open(_ style: CfStyle = .cofob, @ViewBuilder _ content: () -> some View) -> TestWindow {
        TestWindow(VStack { content() }.cofobTheme(CofobTheme(style: style)))
      }

      @Test(arguments: CfStyle.allCases) func namesAnIconButton(_ style: CfStyle) throws {
        let window = open(style) {
          Button("Add item", systemImage: "plus") { model.presses += 1 }.buttonStyle(.cfIcon())
        }
        defer { window.close() }
        let button = try #require(window.element(.button, label: "Add item"))
        _ = button.accessibilityPerformPress?()
        #expect(model.presses == 1)
      }

      @Test func ignoresPressesOfALoadingIconButton() throws {
        let window = open {
          Button("Refresh", systemImage: "arrow.clockwise") { model.presses += 1 }
            .buttonStyle(.cfIcon(loading: true))
        }
        defer { window.close() }
        let button = try #require(window.element(.button, label: "Refresh"))
        _ = button.accessibilityPerformPress?()
        #expect(model.presses == 0)
        #expect(button.isAccessibilityEnabled?() == false)
      }

      @Test(arguments: CfIconSize.allCases) func isASquare(_ size: CfIconSize) {
        var environment = EnvironmentValues()
        environment.cofobTheme = CofobTheme()
        let button = Button("Add", systemImage: "plus") {}.buttonStyle(.cfIcon(size: size)).cofobTheme()
        let actual = NSHostingView(rootView: button).fittingSize
        let height = size.height(environment.cfMetrics)
        #expect(actual == CGSize(width: height, height: height))
      }

      @Test func addsTheCountToTheName() throws {
        let window = open {
          Button("Inbox", systemImage: "tray") {}.buttonStyle(.cfIcon()).cfCountBadge(120)
          Button("Messages", systemImage: "message") {}.buttonStyle(.cfIcon()).cfDotBadge()
          Button("Empty", systemImage: "bell") {}.buttonStyle(.cfIcon()).cfCountBadge(0)
        }
        defer { window.close() }
        _ = try #require(window.element(.button, label: "Inbox, 99+"))
        _ = try #require(window.element(.button, label: "Messages, New"))
        _ = try #require(window.element(.button, label: "Empty"))
      }

      @Test(arguments: CfStyle.allCases) func keepsAToggleButtonOn(_ style: CfStyle) throws {
        @Bindable var model = model
        let window = open(style) {
          Toggle("Pin", systemImage: "pin", isOn: $model.isOn).toggleStyle(.cfButton(iconOnly: true))
        }
        defer { window.close() }
        let toggle = try #require(window.element(.checkBox, label: "Pin"))
        _ = toggle.accessibilityPerformPress?()
        window.settle()
        #expect(model.isOn)
      }

      @Test(arguments: [false, true]) func namesAButtonGroup(_ attached: Bool) throws {
        let window = open {
          CfButtonGroup("History", attached: attached) {
            Button("Undo") {}
            Button("Redo") {}
          }
          .buttonStyle(.cf(.secondary))
        }
        defer { window.close() }
        _ = try #require(window.element(.group, label: "History"))
        _ = try #require(window.element(.button, label: "Redo"))
      }

      /// The test decides when the time of the message is over.
      @Test(arguments: [true, false]) func copies(_ succeeds: Bool) async throws {
        let (ends, end) = AsyncStream.makeStream(of: Void.self)
        let window = open {
          CfCopyButton("npm install", resetAfter: .milliseconds(300)) { model.states.append($0) }
            .environment(
              \.cfClipboard,
              CfClipboard { text in
                model.clipboard = text
                return succeeds
              }
            )
            .environment(
              \.cfSleep,
              CfSleep { duration in
                #expect(duration == .milliseconds(300))
                for await _ in ends { return }
                throw CancellationError()
              })
        }
        defer { window.close() }
        _ = try #require(window.element(.button, label: "Copy")).accessibilityPerformPress?()
        window.settle()
        #expect(model.clipboard == "npm install")
        let changed = succeeds ? CfCopyState.copied : .error
        #expect(await window.wait { model.states == [changed] })
        _ = try #require(window.element(.button, label: succeeds ? "Copied" : "Try again"))
        end.yield()
        #expect(await window.wait { model.states == [changed, .idle] })
        #expect(window.element(.button, label: "Copy") != nil)
      }

      @Test(arguments: CfCodeCopy.allCases) func copiesACode(_ copyable: CfCodeCopy) throws {
        let window = open {
          CfCode("4f1c2ab", copyable: copyable, copyValue: "4f1c2ab9d07e")
            .environment(
              \.cfClipboard,
              CfClipboard { text in
                model.clipboard = text
                return true
              })
        }
        defer { window.close() }
        let button = try #require(window.element(.button))
        #expect(button.accessibilityLabel?() == (copyable == .click ? "4f1c2ab, Copy" : "Copy"))
        _ = button.accessibilityPerformPress?()
        #expect(model.clipboard == "4f1c2ab9d07e")
      }

      @Test func changesTheColorMode() throws {
        @Bindable var model = model
        let window = open { CfThemeToggle($model.mode) }
        defer { window.close() }
        for mode in [CfColorMode.light, .dark, .system] {
          _ = try #require(window.element(.button, label: "Theme")).accessibilityPerformPress?()
          window.settle()
          #expect(model.mode == mode)
        }
      }

      @Test(arguments: CfStyle.allCases) func namesASpinner(_ style: CfStyle) throws {
        let window = open(style) { ProgressView("Loading comments").progressViewStyle(.cfSpinner()) }
        defer { window.close() }
        _ = try #require(window.element(.busyIndicator, label: "Loading comments"))
      }

      @Test func marksAHeading() throws {
        let window = open { Text("Releases").cfHeading(.h2) }
        defer { window.close() }
        _ = try #require(window.element(NSAccessibility.Role(rawValue: "AXHeading"), label: "Releases"))
      }

      @Test func keepsTheRoleOfALink() throws {
        let url = try #require(URL(string: "https://example.com"))
        let window = open { Link("Docs", destination: url).buttonStyle(.cfLink()) }
        defer { window.close() }
        _ = try #require(window.element(.link, label: "Docs"))
      }
    }
  }
#endif
