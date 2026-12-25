import Foundation

/// The texts of the documentation. `npm run docs:native` makes them, and `tools/native-docs` describes the format.
struct Docs: Decodable, Sendable {
  let description: [Span]
  let site: String
  let installation, rules, accessibility: [Block]
  let foundations: Foundations
  let examples: [ExampleApp]
  let groups: [Group]

  /// Nothing without `docs.json`.
  static let shared: Docs? = Bundle.main.url(forResource: "docs", withExtension: "json").map { file in
    do { return try Docs(file: file) } catch {
      fatalError("docs.json does not have the format of the gallery: \(error)")
    }
  }

  init(file: URL) throws { self = try JSONDecoder().decode(Docs.self, from: Data(contentsOf: file)) }

  var components: [Component] { groups.flatMap(\.components) }

  func component(_ name: String) -> Component? { components.first { $0.name == name } }

  struct Span: Decodable, Sendable {
    let text: String
    let code: Bool?
    /// The name of a component. The text is a link to its page.
    let component: String?
    let url: String?
  }

  struct Block: Decodable, Sendable {
    enum Kind: String, Decodable { case heading, paragraph, list, code }

    let kind: Kind
    let content: [Span]?
    let items: [Item]?
    let code: Code?
  }

  struct Item: Decodable, Sendable {
    let content: [Span]
    let items: [Item]?
  }

  struct Code: Decodable, Sendable {
    let language, text: String
    /// The start, the end, and the color of each part.
    let colors: [Int]
  }

  struct Foundations: Decodable, Sendable {
    let colors, sizes: [TokenGroup]
  }

  struct TokenGroup: Decodable, Sendable {
    let title: String
    let tokens: [Token]
  }

  struct Token: Decodable, Sendable {
    let name: String
    let use: String?
  }

  struct ExampleApp: Decodable, Sendable {
    let id, title, description: String
    let url: URL
  }

  struct Group: Decodable, Sendable {
    let title: String
    let components: [Component]
  }

  struct Component: Decodable, Sendable {
    let name, slug: String
    let description: [Span]
    let use: [Span]?
    let instead: [Alternative]?
    let states: [State]
    let page: String?
    let source: URL?
    let examples: [Example]
    let api: Code?

    /// The state on this OS.
    var state: State? {
      #if os(macOS)
        states.first { $0.platform == "macos" }
      #else
        states.first { $0.platform == "ios" }
      #endif
    }

    var isDone: Bool { state?.state == .done }
  }

  struct Alternative: Decodable, Sendable {
    let component: String
    let content: [Span]
  }

  struct State: Decodable, Sendable {
    enum Progress: String, Decodable { case done, planned, none }

    let platform: String
    let state: Progress
    let names: [String]?
    let note, reason: [Span]?
  }

  struct Example: Decodable, Sendable {
    let title: String
    let code: [Code]
  }
}

extension [Docs.Span] {
  var plain: String { map(\.text).joined() }
}
