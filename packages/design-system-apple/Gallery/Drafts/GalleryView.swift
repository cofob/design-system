import CofobDesign
import SwiftUI

/// The showroom app: the documentation with the live examples, the list of pages, and the theme.
///
/// The values also come from launch arguments: `-page Button -style system -colorMode dark -density compact`.
/// `-sidebar NO` starts without the list, and `-sidebar YES` with it. `-examples YES` shows only the examples of a page,
/// for the tests of the components. The UI tests use it, because each query reads the whole window.
struct GalleryView: View {
  @AppStorage("page") private var page = ""
  @AppStorage("style") private var style = CfStyle.cofob
  @AppStorage("colorMode") private var colorMode = CfColorMode.system
  @AppStorage("density") private var density = CfDensity.platformDefault

  @State private var place: Place?
  @State private var search = ""
  @FocusState private var isSearching: Bool
  @State private var columns: NavigationSplitViewVisibility =
    UserDefaults.standard.object(forKey: "sidebar") == nil
    ? .automatic : UserDefaults.standard.bool(forKey: "sidebar") ? .all : .detailOnly
  /// The example links do not open a browser.
  @State private var openedLink = ""

  private let showsOnlyExamples = UserDefaults.standard.bool(forKey: "examples")

  init() {
    let page = UserDefaults.standard.string(forKey: "page") ?? ""
    _place = State(initialValue: Place(id: page) ?? .first)
  }

  var body: some View {
    NavigationSplitView(columnVisibility: $columns) {
      GallerySidebar(place: $place, search: search)
        .searchable(text: $search, placement: .sidebar, prompt: "Search")
        .searchFocused($isSearching)
        .onSubmit(of: .search) { if let first = GallerySidebar.results(search).first { place = first } }
    } detail: {
      if let place {
        detail(place)
          .id(place)
          .background(.cf(\.canvas))
          .cfToasts()
          .navigationTitle(place.title)
          .navigationSubtitle(openedLink)
          .toolbar { GalleryThemeMenu(style: $style, colorMode: $colorMode, density: $density) }
      }
    }
    .focusedSceneValue(\.searchGallery) {
      columns = .all
      isSearching = true
    }
    .onChange(of: place) {
      guard let place else { return }
      openedLink = ""
      if !showsOnlyExamples { page = place.id }
    }
    .cofobTheme(CofobTheme(style: style, colorMode: colorMode, density: density))
  }

  @ViewBuilder private func detail(_ place: Place) -> some View {
    if case .component(let name) = place, showsOnlyExamples || Docs.shared == nil {
      if let page = GalleryPage.all.first(where: { $0.name == name }) {
        VStack(spacing: 0) {
          if !showsOnlyExamples {
            Text(
              "Run \(Text(verbatim: "npm run docs:native").cfCode()) and build the gallery again to see the documentation."
            )
            .cfText().padding(24).frame(maxWidth: .infinity, alignment: .leading)
          }
          examples(page)
        }
        .environment(
          \.openURL,
          OpenURLAction { url in
            openedLink = "Opened \(url.path())"
            return .handled
          })
      }
    } else if let docs = Docs.shared {
      documentation(docs, place)
        .environment(
          \.openURL,
          OpenURLAction { url in
            guard let place = Place(url: url) else { return .systemAction }
            self.place = place
            return .handled
          })
    }
  }

  @ViewBuilder private func documentation(_ docs: Docs, _ place: Place) -> some View {
    switch place {
    case .start: StartPage(docs: docs) { self.place = $0 }
    case .installation: blocks(docs.installation)
    case .rules: blocks(docs.rules)
    case .foundations: FoundationsPage(docs: docs)
    case .accessibility: blocks(docs.accessibility)
    case .examples: ExamplesPage(docs: docs)
    case .component(let name):
      if let component = docs.component(name) { ComponentPage(docs: docs, component: component) }
    }
  }

  private func blocks(_ blocks: [Docs.Block]) -> some View {
    DocsPage { CfProse(size: .full) { DocsBlocks(blocks: blocks) } }
  }

  @ViewBuilder private func examples(_ page: GalleryPage) -> some View {
    if page.isWindow {
      page.content().environment(\.isWindowPage, true)
    } else {
      ScrollView { page.content() }.accessibilityIdentifier("page")
    }
  }
}

extension FocusedValues {
  /// Puts the focus into the search field of the window.
  @Entry var searchGallery: (() -> Void)?
}

private struct GalleryThemeMenu: View {
  @Binding var style: CfStyle
  @Binding var colorMode: CfColorMode
  @Binding var density: CfDensity

  var body: some View {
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

/// The pages, or the results of the search.
private struct GallerySidebar: View {
  @Binding var place: Place?
  let search: String

  @State private var closed: Set<String> = []

  var body: some View {
    List(selection: $place) {
      if !search.isEmpty {
        ForEach(Self.results(search), id: \.self, content: result)
      } else if let docs = Docs.shared {
        ForEach(Place.documents(of: docs), id: \.self) { Text($0.title) }
        ForEach(docs.groups, id: \.title) { group in
          Section(group.title, isExpanded: isExpanded(group.title)) {
            ForEach(group.components.filter(\.isDone), id: \.name) {
              Text($0.name).tag(Place.component($0.name))
            }
          }
        }
      } else {
        ForEach(GalleryPage.all) { Text($0.name).tag(Place.component($0.name)) }
      }
    }
    .cfSidebarStyle()
    .overlay {
      if !search.isEmpty, Self.results(search).isEmpty { Text("No pages found").cfText(tone: .muted) }
    }
  }

  private func isExpanded(_ group: String) -> Binding<Bool> {
    Binding {
      !closed.contains(group)
    } set: {
      if $0 { closed.remove(group) } else { closed.insert(group) }
    }
  }

  @ViewBuilder private func result(_ place: Place) -> some View {
    let component = Docs.shared?.component(place.id)
    VStack(alignment: .leading, spacing: 2) {
      Text(place.title)
      if let component {
        Text(component.isDone ? component.description.plain : "Not available on \(platformName)")
          .cfFont(\.fontXs).foregroundStyle(.secondary).lineLimit(2)
      }
    }
    .tag(place)
  }

  /// The names that start with the text come first, then the other names, and then the descriptions.
  static func results(_ search: String) -> [Place] {
    guard let docs = Docs.shared else {
      return GalleryPage.all.map(\.name).filter { $0.localizedStandardContains(search) }.map(Place.component)
    }
    let documents = Place.documents(of: docs).filter { $0.title.localizedStandardContains(search) }
    let components = docs.components.compactMap { component -> (rank: Int, place: Place)? in
      let place = Place.component(component.name)
      if component.name.lowercased().hasPrefix(search.lowercased()) { return (0, place) }
      if component.name.localizedStandardContains(search) { return (1, place) }
      return component.description.plain.localizedStandardContains(search) ? (2, place) : nil
    }
    return documents + (0...2).flatMap { rank in components.filter { $0.rank == rank }.map(\.place) }
  }
}
