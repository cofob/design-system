import CofobDesign
import SwiftUI

/// The column of a page.
struct DocsPage<Content: View>: View {
  @ViewBuilder let content: Content

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: metrics.space6) { content }
        .frame(maxWidth: 640, alignment: .leading)
        .padding(24)
        .frame(maxWidth: .infinity, alignment: .topLeading)
    }
    .accessibilityIdentifier("page")
  }
}

/// A title with its content.
private struct DocsSection<Content: View>: View {
  let title: String
  @ViewBuilder let content: Content

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    VStack(alignment: .leading, spacing: metrics.space3) {
      Text(title).cfHeading(.h2, size: .md)
      content
    }
  }
}

struct StartPage: View {
  let docs: Docs
  let open: (Place) -> Void

  var body: some View {
    DocsPage {
      docs.description.view.cfText()
      ForEach(docs.groups, id: \.title) { links($0.title, $0.components.filter(\.isDone)) }
      links("Not available on \(platformName)", docs.components.filter { !$0.isDone })
    }
  }

  @ViewBuilder private func links(_ title: String, _ components: [Docs.Component]) -> some View {
    if !components.isEmpty {
      DocsSection(title: title) {
        CfInline {
          ForEach(components, id: \.name) { component in
            Button(component.name) { open(.component(component.name)) }.buttonStyle(.cfLink())
          }
        }
      }
    }
  }
}

struct ExamplesPage: View {
  let docs: Docs

  var body: some View {
    DocsPage {
      ForEach(docs.examples, id: \.id) { app in
        DocsSection(title: app.title) {
          Text(app.description).cfText()
          Link("Source code", destination: app.url).buttonStyle(.cfLink())
        }
      }
    }
  }
}

/// The colors and the sizes of the theme. The values come from the package.
struct FoundationsPage: View {
  let docs: Docs

  @Environment(\.cfPalette) private var palette
  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    DocsPage {
      let colors = Self.values(of: palette, as: CfRGBA.self)
      ForEach(docs.foundations.colors, id: \.title) { group in
        DocsSection(title: group.title) {
          rows(group.tokens) { token in
            if let color = colors[token.name] { ColorSample(color: color) }
          } value: { token in
            colors[token.name].map(Self.text)
          }
        }
      }
      let fonts = Self.values(of: metrics, as: CfFontSize.self)
      let sizes = Self.values(of: metrics, as: Double.self)
      ForEach(docs.foundations.sizes, id: \.title) { group in
        DocsSection(title: group.title) {
          rows(group.tokens) { token in
            if let font = fonts[token.name] {
              Text(verbatim: "Ag").font(.system(size: font.large))
            } else if let size = sizes[token.name] {
              SizeSample(name: token.name, size: size)
            }
          } value: { token in
            fonts[token.name].map(Self.text) ?? sizes[token.name].map { Self.text($0, of: token.name) }
          }
        }
      }
    }
  }

  private func rows(
    _ tokens: [Docs.Token], @ViewBuilder sample: @escaping (Docs.Token) -> some View,
    value: @escaping (Docs.Token) -> String?
  ) -> some View {
    VStack(alignment: .leading, spacing: 0) {
      ForEach(tokens, id: \.name) { token in
        HStack(spacing: metrics.space3) {
          VStack(alignment: .leading, spacing: 2) {
            Text(verbatim: token.name).monospaced()
            if let use = token.use { Text(use).cfText(.sm, tone: .muted) }
          }
          .frame(maxWidth: .infinity, alignment: .leading)
          Text(verbatim: value(token) ?? "").monospacedDigit().foregroundStyle(.cf(\.textMuted))
          sample(token).frame(width: 96, alignment: .trailing).accessibilityHidden(true)
        }
        .padding(.vertical, metrics.space2)
        .accessibilityElement(children: .combine)
        CfSeparator()
      }
    }
    .cfText()
  }

  /// The tokens by their names.
  static func values<Value>(of tokens: some Any, as type: Value.Type) -> [String: Value] {
    let children = Mirror(reflecting: tokens).children.compactMap { child in
      child.label.flatMap { label in (child.value as? Value).map { (label, $0) } }
    }
    return Dictionary(uniqueKeysWithValues: children)
  }

  private static func text(_ color: CfRGBA) -> String {
    let channels = [color.red, color.green, color.blue] + (color.opacity < 1 ? [color.opacity] : [])
    return "#" + channels.map { String(format: "%02x", Int(($0 * 255).rounded())) }.joined()
  }

  private static func text(_ font: CfFontSize) -> String {
    font.small == font.large ? "\(number(font.small)) pt" : "\(number(font.small))–\(number(font.large)) pt"
  }

  private static func text(_ size: Double, of name: String) -> String {
    name.hasPrefix("lineHeight") ? number(size) : "\(number(size)) pt"
  }

  private static func number(_ value: Double) -> String {
    value.formatted(.number.precision(.fractionLength(0...2)).grouping(.never))
  }
}

private struct ColorSample: View {
  let color: CfRGBA

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusSm)
    shape.fill(Color(color)).overlay { shape.strokeBorder(.cf(\.border)) }.frame(width: 40, height: 24)
  }
}

private struct SizeSample: View {
  let name: String
  let size: Double

  var body: some View {
    if name.hasPrefix("radius") {
      RoundedRectangle(cornerRadius: min(size, 20)).fill(.cf(\.accent)).frame(width: 40, height: 40)
    } else if !name.hasPrefix("lineHeight") {
      Rectangle().fill(.cf(\.accent)).frame(width: size, height: 8)
    }
  }
}
