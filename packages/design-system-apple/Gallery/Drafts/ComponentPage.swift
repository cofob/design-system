import CofobDesign
import SwiftUI

#if os(macOS)
  let platformName = "macOS"
#elseif os(iOS)
  let platformName = "iOS and iPadOS"
#endif

extension EnvironmentValues {
  /// The code of the examples on the page, by their titles.
  @Entry var exampleCode: [String: [Docs.Code]] = [:]
}

/// The documentation of one component with its live examples.
struct ComponentPage: View {
  let docs: Docs
  let component: Docs.Component

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    let page = component.isDone ? GalleryPage.all.first { $0.name == component.page } : nil
    ScrollView {
      VStack(alignment: .leading, spacing: 0) {
        column { ComponentIntroduction(component: component) }
        if let page {
          column { title("Examples") }
          examples(page)
        }
        column {
          if let api = component.api {
            title("API")
            DocsCode(code: api)
          }
          CfInline {
            if let site = URL(string: "\(docs.site)/components/\(component.slug)/") {
              Link("Page on the site", destination: site)
            }
            if let source = component.source { Link("Source code of the examples", destination: source) }
          }
          .buttonStyle(.cfLink())
        }
      }
    }
    .accessibilityIdentifier("page")
  }

  /// The links of the examples do not open a browser.
  @ViewBuilder private func examples(_ page: GalleryPage) -> some View {
    let code = Dictionary(component.examples.map { ($0.title, $0.code) }) { first, _ in first }
    Group {
      if page.isWindow {
        page.content()
          .environment(\.isWindowPage, true)
          .frame(height: 560)
          .clipped()
          .border(.cf(\.border))
          .padding(24)
      } else {
        page.content()
      }
    }
    .environment(\.exampleCode, code)
    .environment(\.openURL, OpenURLAction { _ in .handled })
  }

  private func title(_ text: String) -> some View { Text(text).cfHeading(.h2, size: .md) }

  private func column(@ViewBuilder content: () -> some View) -> some View {
    VStack(alignment: .leading, spacing: metrics.space4) { content() }
      .frame(maxWidth: 640, alignment: .leading)
      .padding(.horizontal, 24)
      .padding(.vertical, metrics.space3)
      .frame(maxWidth: .infinity, alignment: .topLeading)
  }
}

private struct ComponentIntroduction: View {
  let component: Docs.Component

  var body: some View {
    CfProse(size: .full) {
      component.description.view
      let state = component.state
      switch state?.state {
      case .done: about
      case .planned:
        Text("Not in the package yet.").bold()
        about
      case Docs.State.Progress.none?:
        Text("\(Text("Not available on \(platformName).").bold()) \((state?.reason ?? []).view)")
      case nil: EmptyView()
      }
    }
  }

  @ViewBuilder private var about: some View {
    if let use = component.use { use.view }
    if let instead = component.instead {
      Text("Instead, use:")
      CfProseList {
        ForEach(instead, id: \.component) { other in
          let name = Docs.Span(text: other.component, code: nil, component: other.component, url: nil)
          Text("\(name.view) for \(other.content.view)")
        }
      }
    }
    if let note = component.state?.note { note.view }
    let names = (component.state?.names ?? []).filter { $0 != component.name }
    if !names.isEmpty {
      Text(
        "Name in the package: \(names.enumerated().reduce(Text(verbatim: "")) { Text("\($0)\($1.offset > 0 ? ", " : "")\(Text(verbatim: $1.element).cfCode())") })"
      )
    }
  }
}

/// The code of an example, closed at first.
struct ExampleCode: View {
  let code: [Docs.Code]

  @State private var isExpanded = false
  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    VStack(alignment: .leading, spacing: metrics.space2) {
      Button {
        isExpanded.toggle()
      } label: {
        Label {
          Text("Code")
        } icon: {
          Image(systemName: "chevron.right").rotationEffect(.degrees(isExpanded ? 90 : 0))
        }
      }
      .buttonStyle(.cf(.ghost, size: .sm))
      .accessibilityValue(isExpanded ? "Expanded" : "Collapsed")
      if isExpanded { ForEach(code.indices, id: \.self) { DocsCode(code: code[$0]) } }
    }
  }
}
