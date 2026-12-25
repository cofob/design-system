import CofobDesign
import SwiftUI
import notify

/// One page without bars. A UI test selects the page, the theme, and the position. Starts with `-remote YES`.
struct RemotePageView: View {
  @State private var remote = Remote()

  var body: some View {
    ScrollView {
      if let page = GalleryPage.all.first(where: { PageState.hash($0.name) == remote.state.page }) {
        page.content().id(remote.pageID)
      }
    }
    .scrollPosition($remote.position)
    .onScrollGeometryChange(for: [Double].self) {
      [$0.contentSize.height, $0.containerSize.height]
    } action: {
      remote.heights = $1
    }
    // Outside the safe area, so that no text is behind the clock.
    .padding(.vertical, 1)
    .background(.cf(\.canvas))
    .cfToasts()
    .cofobTheme(remote.theme)
    .onAppear { remote.start() }
  }
}

@MainActor
@Observable
private final class Remote {
  private(set) var state = PageState(page: "")
  var position = ScrollPosition(y: 0)
  @ObservationIgnored var heights = [0.0, 0.0]
  @ObservationIgnored private let shown = StateChannel(PageState.shown)

  /// The state of the examples starts again, but not after a scroll.
  private(set) var pageID = 0

  var theme: CofobTheme {
    CofobTheme(
      style: state.isSystem ? .system : .cofob, colorMode: state.isDark ? .dark : .light,
      density: [.comfortable, .compact, .dense][state.density])
  }

  func start() {
    UIView.setAnimationsEnabled(false)
    // The tests do not depend on the network. `-network YES` is for pictures of the pages.
    SampleImage.usesNetwork = UserDefaults.standard.bool(forKey: "network")
    let channel = StateChannel(PageState.show)
    var token: Int32 = 0
    notify_register_dispatch(PageState.show, &token, .main) { [weak self] _ in
      MainActor.assumeIsolated { self?.show(channel.state) }
    }
    show(channel.state)
  }

  private func show(_ new: PageState) {
    var transaction = Transaction()
    transaction.disablesAnimations = true
    withTransaction(transaction) {
      if new.offset == 0 { pageID += 1 }
      state = new
    }
    for case let scene as UIWindowScene in UIApplication.shared.connectedScenes {
      for window in scene.windows {
        if new.hasLargestText {
          window.traitOverrides.preferredContentSizeCategory = .accessibilityExtraExtraExtraLarge
        } else {
          // The audit changes the text size of the OS. An override would hide the change.
          window.traitOverrides.remove(UITraitPreferredContentSizeCategory.self)
        }
      }
    }
    Task {
      await settle()
      let end = max(0, heights[0] - heights[1])
      var answer = new
      answer.offset = min(Int(end.rounded(.up)), new.offset)
      withTransaction(transaction) { position.scrollTo(y: min(end, Double(new.offset))) }
      await settle()
      shown.send(answer)
    }
  }

  /// Waits until the size of the page is the same in three frames.
  private func settle() async {
    var same = 0
    var last = heights
    while same < 3 {
      try? await Task.sleep(for: .milliseconds(17))
      same = last == heights ? same + 1 : 0
      last = heights
    }
  }
}
