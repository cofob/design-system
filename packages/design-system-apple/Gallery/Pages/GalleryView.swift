import CofobDesign
import SwiftUI

/// The list of pages and the switches for the theme.
///
/// The values also come from launch arguments: `-page Button -style system -colorMode dark -density compact`.
/// `-sidebar NO` starts without the list, and `-sidebar YES` with it. The UI tests use it, because each query reads the whole window.
struct GalleryView: View {
  @AppStorage("page") private var page = GalleryPage.all[0].name
  @AppStorage("style") private var style = CfStyle.cofob
  @AppStorage("colorMode") private var colorMode = CfColorMode.system
  @AppStorage("density") private var density = CfDensity.platformDefault

  @State private var columns: NavigationSplitViewVisibility =
    UserDefaults.standard.object(forKey: "sidebar") == nil
    ? .automatic : UserDefaults.standard.bool(forKey: "sidebar") ? .all : .detailOnly

  /// The example links do not open a browser.
  @State private var openedLink = ""

  var body: some View {
    NavigationSplitView(columnVisibility: $columns) {
      List(GalleryPage.all, selection: Binding($page)) { Text($0.name) }.cfSidebarStyle()
    } detail: {
      if let selected = GalleryPage.all.first(where: { $0.name == page }) {
        page(selected)
          .background(.cf(\.canvas))
          .cfToasts()
          .navigationTitle(selected.name)
          .navigationSubtitle(openedLink)
          .toolbar { themeMenu }
      }
    }
    .environment(
      \.openURL,
      OpenURLAction { url in
        openedLink = "Opened \(url.path())"
        return .handled
      }
    )
    .cofobTheme(CofobTheme(style: style, colorMode: colorMode, density: density))
  }

  @ViewBuilder private func page(_ page: GalleryPage) -> some View {
    if page.isWindow {
      page.content().environment(\.isWindowPage, true)
    } else {
      ScrollView { page.content() }.accessibilityIdentifier("page")
    }
  }

  private var themeMenu: some View {
    Menu("Theme", systemImage: "paintpalette") {
      picker("Style", selection: $style)
      picker("Color mode", selection: $colorMode)
      picker("Density", selection: $density)
    }
  }

  private func picker<Value: CaseIterable & Hashable & RawRepresentable<String>>(
    _ title: LocalizedStringKey, selection: Binding<Value>
  ) -> some View {
    Picker(title, selection: selection) {
      ForEach(Array(Value.allCases), id: \.self) { Text($0.rawValue) }
    }
  }
}
