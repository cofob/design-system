import CofobDesign
import SwiftUI

@main
struct GalleryApp: App {
  var body: some Scene {
    Window("Gallery", id: "gallery") { GalleryView() }
      .defaultSize(width: 960, height: 900)
      .commands { GalleryCommands() }
  }
}
