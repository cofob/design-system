import CofobDesign
import SwiftUI

/// The page of one component. Add a line for each new page.
struct GalleryPage: Identifiable {
  let name: String
  let content: AnyView

  var id: String { name }

  init(_ name: String, @ViewBuilder content: () -> some View) {
    self.name = name
    self.content = AnyView(content())
  }

  @MainActor static let all = [
    GalleryPage("Button") { ButtonPage() },
    GalleryPage("Switch") { SwitchPage() },
    GalleryPage("TextField") { TextFieldPage() },
  ]
}

/// One example with its title.
struct Example<Content: View>: View {
  let title: LocalizedStringKey
  let content: Content

  init(_ title: LocalizedStringKey, @ViewBuilder content: () -> Content) {
    self.title = title
    self.content = content()
  }

  var body: some View {
    VStack(alignment: .leading, spacing: 12) {
      Text(title)
        .cfFont(\.fontLg, weight: .semibold)
        .foregroundStyle(.cf(\.textStrong))
        .accessibilityAddTraits(.isHeader)
      content
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

/// The examples of a page, one below the other.
struct Examples<Content: View>: View {
  var maxWidth = 640.0
  @ViewBuilder let content: Content

  var body: some View {
    VStack(alignment: .leading, spacing: 32) { content }
      .frame(maxWidth: maxWidth, alignment: .leading)
      .padding(24)
      .frame(maxWidth: .infinity, alignment: .topLeading)
      .background(.cf(\.canvas))
  }
}
