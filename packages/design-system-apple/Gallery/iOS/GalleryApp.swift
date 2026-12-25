import SwiftUI

@main
struct GalleryApp: App {
  private let isTest = UserDefaults.standard.bool(forKey: "remote")

  var body: some Scene {
    WindowGroup {
      if isTest { RemotePageView() } else { GalleryView() }
    }
    .commands { GalleryCommands() }
  }
}
