#if os(iOS)
  import SwiftUI
  import Testing
  import UIKit

  @testable import CofobDesign

  @MainActor
  struct ChatScrollTests {
    @MainActor @Observable final class Model {
      var messages: [CfChatMessage]
      var showing: String?
      var olderCalls = 0
      /// The rows that SwiftUI made.
      @ObservationIgnored var made: Set<String> = []

      init(_ numbers: ClosedRange<Int>) { messages = Self.messages(numbers) }

      static func messages(_ numbers: ClosedRange<Int>) -> [CfChatMessage] {
        numbers.map {
          CfChatMessage("\($0)", author: $0.isMultiple(of: 5) ? "Bo" : "Ada", text: "Message \($0)")
        }
      }
    }

    private struct Thread: View {
      @Bindable var model: Model
      var unreadFrom: String?

      var body: some View {
        CfChatThread(model.messages, unreadFrom: unreadFrom, maxHeight: nil, showing: $model.showing) {
          let _ = model.made.insert($0.id)
          Color.clear.frame(width: 1, height: 1).accessibilityIdentifier($0.id)
        }
        .onLoadOlder { model.olderCalls += 1 }
        // Animations do not end in a test without an app.
        .transaction { $0.animation = nil }
      }
    }

    private struct Host {
      let window: UIWindow
      let scrollView: UIScrollView

      var below: Double {
        scrollView.contentSize.height - scrollView.bounds.maxY + scrollView.adjustedContentInset.bottom
      }
    }

    private func host(_ model: Model, unreadFrom: String? = nil) async throws -> Host {
      let controller = UIHostingController(rootView: Thread(model: model, unreadFrom: unreadFrom))
      controller.safeAreaRegions = []
      let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 600))
      window.rootViewController = controller
      window.isHidden = false
      await wait(window)
      func find(_ view: UIView) -> UIScrollView? {
        view as? UIScrollView ?? view.subviews.lazy.compactMap(find).first
      }
      return Host(window: window, scrollView: try #require(find(window)))
    }

    private func wait(_ window: UIWindow, turns: Int = 30) async {
      for _ in 0..<turns {
        window.layoutIfNeeded()
        try? await Task.sleep(for: .milliseconds(20))
      }
    }

    @Test func makesOnlyTheVisibleMessages() async throws {
      let model = Model(1...10_000)
      let host = try await host(model)
      #expect((1...300).contains(model.made.count), "\(model.made.count)")
      #expect(model.made.contains("10000"))
      #expect(abs(host.below) < 2, "\(host.below)")
      #expect(model.olderCalls == 0)
    }

    @Test func staysAtTheEnd() async throws {
      let model = Model(1...50)
      let host = try await host(model)
      model.messages += Model.messages(51...53)
      await wait(host.window)
      #expect(abs(host.below) < 2, "\(host.below)")
    }

    @Test func newMessagesDoNotMoveAReader() async throws {
      let model = Model(1...100)
      let host = try await host(model)
      model.showing = "50"
      await wait(host.window)
      let top = host.scrollView.contentOffset.y
      #expect(host.below > 1000)
      model.messages += Model.messages(101...103)
      await wait(host.window)
      #expect(abs(host.scrollView.contentOffset.y - top) < 2, "\(host.scrollView.contentOffset.y) \(top)")
    }

    @Test func olderMessagesDoNotMoveAReader() async throws {
      let model = Model(100...200)
      let host = try await host(model)
      model.showing = "105"
      await wait(host.window)
      #expect(model.olderCalls == 1)
      let below = host.below
      model.messages = Model.messages(80...99) + model.messages
      await wait(host.window)
      // The 20 new messages are 1240 points high. The heights of the rows that do not exist are estimates.
      #expect(abs(host.below - below) < 120, "\(host.below) \(below)")
    }

    @Test func opensAtTheFirstNewMessage() async throws {
      let model = Model(1...1000)
      let host = try await host(model, unreadFrom: "500")
      #expect(model.made.contains("500"))
      #expect(model.made.count < 300)
      #expect(host.below > 1000)
    }

    @Test func showsAMessage() async throws {
      let model = Model(1...1000)
      let host = try await host(model)
      model.showing = "300"
      await wait(host.window, turns: 60)
      #expect(model.made.contains("300"))
      #expect(model.showing == nil)
      #expect(host.below > 1000)
    }
  }
#endif
