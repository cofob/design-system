#if os(macOS)
  import AppKit
  import SwiftUI
  import Testing

  @testable import CofobDesign

  extension WindowTests {
    /// The keys of the overlays. The events go directly to the window of the test.
    @MainActor
    struct OverlayTests {
      @Observable final class Model {
        var isOpen = false
        var text = ""
        var events: [String] = []
      }

      @Observable final class Drawers {
        var history = true
        var cart = false
      }

      enum Key {
        case escape, enter, up, down

        var code: UInt16 {
          switch self {
          case .escape: 53
          case .enter: 36
          case .up: 126
          case .down: 125
          }
        }

        /// The arrow keys of a real keyboard have these flags.
        var flags: NSEvent.ModifierFlags { self == .up || self == .down ? [.numericPad, .function] : [] }

        var characters: String {
          switch self {
          case .escape: "\u{1B}"
          case .enter: "\r"
          case .up: "\u{F700}"
          case .down: "\u{F701}"
          }
        }
      }

      let model = Model()

      /// A text field that has the focus before the overlay opens.
      private struct Page<Content: View>: View {
        @Bindable var model: Model
        @ViewBuilder let content: Content

        var body: some View {
          VStack {
            TextField("Field", text: $model.text)
            content
          }
          .cofobTheme()
        }
      }

      private func open(@ViewBuilder _ content: () -> some View) async throws -> TestWindow {
        let window = TestWindow(Page(model: model) { content() })
        let field = try #require(Self.field(in: window))
        window.becomeKey()
        window.makeFirstResponder(field)
        #expect(Self.hasFocus(field))
        model.isOpen = true
        return window
      }

      private static func field(in window: NSWindow) -> NSTextField? {
        func search(_ view: NSView) -> NSTextField? {
          if let field = view as? NSTextField, field.isEditable { return field }
          return view.subviews.lazy.compactMap(search).first
        }
        return window.contentView.flatMap(search)
      }

      private static func hasFocus(_ field: NSTextField) -> Bool { field.currentEditor() != nil }

      private func press(_ key: Key, in window: NSWindow) {
        let event = NSEvent.keyEvent(
          with: .keyDown, location: .zero, modifierFlags: key.flags,
          timestamp: ProcessInfo.processInfo.systemUptime,
          windowNumber: window.windowNumber, context: nil, characters: key.characters,
          charactersIgnoringModifiers: key.characters, isARepeat: false, keyCode: key.code)!
        if !window.performKeyEquivalent(with: event) { window.sendEvent(event) }
      }

      /// The sheet at the end of its animation. Before that, an alert ignores Return on some machines.
      private func sheet(of window: TestWindow, after last: NSWindow? = nil) async throws -> NSWindow {
        #expect(
          await window.wait { window.attachedSheet?.isVisible == true && window.attachedSheet !== last })
        let sheet = try #require(window.attachedSheet)
        sheet.becomeKey()
        try await Task.sleep(for: .seconds(1))
        return sheet
      }

      /// What the window and its sheet are doing, for a failed test.
      private func state(_ window: TestWindow) -> Comment {
        let sheet = window.attachedSheet as? NSPanel
        return """
          events \(model.events), open \(model.isOpen), app is active \(NSApplication.shared.isActive), \
          sheet \(sheet.map { "\(type(of: $0))" } ?? "none"), is key \(sheet?.isKeyWindow == true), \
          button \(sheet?.defaultButtonCell?.title ?? "none"), \
          focus \(sheet?.firstResponder.map { "\(type(of: $0))" } ?? "none")
          """
      }

      /// The OS gives no key window to an app in the background, and only a key window can have the focus.
      private func sheetFieldHasFocus(_ window: TestWindow) async -> Bool {
        guard await window.wait({ window.attachedSheet != nil }) else { return false }
        window.attachedSheet?.becomeKey()
        return await window.wait { window.attachedSheet.flatMap(Self.field).map(Self.hasFocus) == true }
      }

      /// Escape closes the sheet, and the field has the focus again.
      private func closesWithEscape(_ window: TestWindow) async throws {
        #expect(await window.wait { window.attachedSheet != nil })
        press(.escape, in: try #require(window.attachedSheet))
        #expect(await window.wait { window.attachedSheet == nil && !model.isOpen })
        window.becomeKey()
        let field = try #require(Self.field(in: window))
        #expect(await window.wait { Self.hasFocus(field) }, "\(String(describing: window.firstResponder))")
      }

      @Test func closesADialogWithEscape() async throws {
        let window = try await open {
          Text("Page").sheet(isPresented: Bindable(model).isOpen) { CfDialog("Title") { Text("Text") } }
        }
        defer { window.close() }
        try await closesWithEscape(window)
      }

      @Test func closesADialogWithAFocusedFieldWithEscape() async throws {
        let window = try await open {
          Text("Page").sheet(isPresented: Bindable(model).isOpen) { CfDialog("Title") { FocusedField() } }
        }
        defer { window.close() }
        #expect(await sheetFieldHasFocus(window))
        try await closesWithEscape(window)
      }

      private struct FocusedField: View {
        @State private var text = ""
        @FocusState private var isFocused: Bool

        var body: some View {
          TextField("Name", text: $text).focused($isFocused).onAppear { isFocused = true }
        }
      }

      @Test func closesAConfirmationWithEscape() async throws {
        let window = try await open {
          Text("Page").cfConfirm("Publish?", isPresented: Bindable(model).isOpen, confirm: "Publish") {
            model.events.append("published")
          }
        }
        defer { window.close() }
        try await closesWithEscape(window)
        #expect(model.events.isEmpty)
      }

      @Test func closesADrawerWithEscape() async throws {
        let window = try await open {
          Text("Page").cfDrawer("Filters", isPresented: Bindable(model).isOpen) { Text("Text") }
        }
        defer { window.close() }
        #expect(await window.wait { window.element(.button, label: "Close") != nil })
        press(.escape, in: window)
        #expect(await window.wait { !model.isOpen })
        #expect(Self.hasFocus(try #require(Self.field(in: window))))
      }

      /// Several stock inspectors inside of each other can lay out the window without end.
      @Test func showsOneOfSeveralDrawers() async throws {
        let drawers = Bindable(Drawers())
        let window = TestWindow(
          Text("Page")
            .cfDrawer("History", isPresented: drawers.history) { Text("Text") }
            .cfDrawer("Cart", isPresented: drawers.cart) { Text("Text") }
            .cofobTheme())
        defer { window.close() }
        #expect(await window.wait { window.element(.group, label: "History") != nil })
        drawers.wrappedValue.cart = true
        #expect(await window.wait { window.element(.group, label: "Cart") != nil })
        #expect(await window.wait { !drawers.wrappedValue.history && drawers.wrappedValue.cart })
        #expect(window.element(.group, label: "History") == nil)
        press(.escape, in: window)
        #expect(await window.wait { !drawers.wrappedValue.cart })
      }

      @Test func closesAPopoverWithEscape() async throws {
        let window = try await open {
          Text("Page").popover(isPresented: Bindable(model).isOpen) { Text("Text").cfPopoverContent() }
        }
        defer { window.close() }
        #expect(await window.wait { window.childWindows?.isEmpty == false })
        press(.escape, in: try #require(window.childWindows?.first))
        #expect(await window.wait { !model.isOpen })
        #expect(Self.hasFocus(try #require(Self.field(in: window))))
      }

      @Test func confirmsWithReturn() async throws {
        let window = try await open {
          Text("Page").cfConfirm("Publish?", isPresented: Bindable(model).isOpen, confirm: "Publish") {
            model.events.append("published")
          }
        }
        defer { window.close() }
        press(.enter, in: try await sheet(of: window))
        #expect(await window.wait { model.events == ["published"] }, state(window))
      }

      /// The question opens again with the text of the error.
      @Test func asksAgainAfterAnError() async throws {
        let window = try await open {
          Text("Page").cfConfirm("Send?", isPresented: Bindable(model).isOpen, confirm: "Send") {
            model.events.append("sent")
            if model.events.count == 1 { throw CocoaError(.fileNoSuchFile) }
          }
        }
        defer { window.close() }
        let first = try await sheet(of: window)
        press(.enter, in: first)
        press(.enter, in: try await sheet(of: window, after: first))
        #expect(await window.wait { model.events == ["sent", "sent"] && !model.isOpen }, state(window))
      }

      private struct AskingView: View {
        let model: Model
        @Environment(\.cfConfirm) private var confirm

        var body: some View {
          Text("Page").task(id: model.isOpen) {
            guard model.isOpen else { return }
            model.events.append("\(await confirm("Discard?", confirm: "Discard"))")
          }
        }
      }

      @Test(arguments: [(Key.escape, "false"), (.enter, "true")])
      func asksFromCode(_ key: Key, answer: String) async throws {
        let window = try await open { AskingView(model: model).cfConfirmations() }
        defer { window.close() }
        press(key, in: try await sheet(of: window))
        #expect(await window.wait { model.events == [answer] }, state(window))
      }

      private var groups: [CfCommandGroup] {
        [
          CfCommandGroup(
            "First", [CfCommand("A") { model.events.append("A") }, CfCommand("Off", isDisabled: true)]),
          CfCommandGroup(
            "Second",
            [
              CfCommand(
                "B", groups: [CfCommandGroup("Nested", [CfCommand("C") { model.events.append("C") }])])
            ]),
        ]
      }

      @Test func closesTheCommandPaletteWithEscape() async throws {
        let window = try await open {
          Text("Page").cfCommandPalette(isPresented: Bindable(model).isOpen, groups: groups)
        }
        defer { window.close() }
        try await closesWithEscape(window)
      }

      /// Down skips the command that is off, and Return opens the nested page and then runs its command.
      @Test func runsACommandWithTheKeyboard() async throws {
        let window = try await open {
          Text("Page").cfCommandPalette(isPresented: Bindable(model).isOpen, groups: groups)
        }
        defer { window.close() }
        #expect(await sheetFieldHasFocus(window))
        let sheet = try #require(window.attachedSheet)
        press(.down, in: sheet)
        try await Task.sleep(for: .milliseconds(100))
        press(.enter, in: sheet)
        try await Task.sleep(for: .milliseconds(200))
        #expect(model.events.isEmpty)
        press(.enter, in: sheet)
        #expect(await window.wait { model.events == ["C"] && window.attachedSheet == nil })
      }

      /// A key of a person goes first to the field and not to the buttons. The field must not close the sheet.
      @Test func leavesANestedPageWithEscape() async throws {
        let window = try await open {
          Text("Page").cfCommandPalette(isPresented: Bindable(model).isOpen, groups: groups)
        }
        defer { window.close() }
        #expect(await sheetFieldHasFocus(window))
        let sheet = try #require(window.attachedSheet)
        func escape() {
          sheet.sendEvent(
            NSEvent.keyEvent(
              with: .keyDown, location: .zero, modifierFlags: [],
              timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: sheet.windowNumber,
              context: nil, characters: "\u{1B}", charactersIgnoringModifiers: "\u{1B}", isARepeat: false,
              keyCode: 53)!)
        }
        press(.down, in: sheet)
        try await Task.sleep(for: .milliseconds(100))
        press(.enter, in: sheet)
        try await Task.sleep(for: .milliseconds(300))
        escape()
        try await Task.sleep(for: .milliseconds(300))
        #expect(model.isOpen)
        escape()
        #expect(await window.wait { !model.isOpen && window.attachedSheet == nil })
      }
    }
  }

  struct CommandTests {
    @Test func findsWordsInTitlesDescriptionsAndKeywords() {
      let command = CfCommand("New note", description: "Start an empty note", keywords: ["create"])
      #expect(command.matches(""))
      #expect(command.matches("NOTE new"))
      #expect(command.matches("empty crea"))
      #expect(!command.matches("note old"))
    }

    @Test func removesGroupsWithoutCommands() {
      let groups = [CfCommandGroup("A", [CfCommand("One")]), CfCommandGroup("B", [CfCommand("Two")])]
      #expect(groups.filtered("tw").map(\.title) == ["B"])
    }
  }
#endif
