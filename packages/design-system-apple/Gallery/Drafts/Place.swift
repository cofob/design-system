import Foundation

/// A page of the showroom app.
enum Place: Hashable {
  case start, installation, rules, foundations, accessibility, examples
  /// The page of a component, by its name.
  case component(String)

  /// The pages that are not for one component.
  static func documents(of docs: Docs) -> [Place] {
    let places = [Place.start, .installation, .rules, .foundations, .accessibility]
    return docs.examples.isEmpty ? places : places + [.examples]
  }

  /// Finds a page by its identifier.
  init?(id: String) {
    guard let docs = Docs.shared else {
      guard GalleryPage.all.contains(where: { $0.name == id }) else { return nil }
      self = .component(id)
      return
    }
    if let document = Self.documents(of: docs).first(where: { $0.id == id }) {
      self = document
    } else if docs.component(id) != nil {
      self = .component(id)
    } else {
      return nil
    }
  }

  static var first: Place { Docs.shared == nil ? .component(GalleryPage.all[0].name) : .start }

  var id: String {
    switch self {
    case .start: "start"
    case .installation: "installation"
    case .rules: "rules"
    case .foundations: "foundations"
    case .accessibility: "accessibility"
    case .examples: "examples"
    case .component(let name): name
    }
  }

  var title: String { if case .component(let name) = self { name } else { id.capitalized } }

  /// The address for a link in a text.
  var url: URL { URL(string: "gallery:\(id)") ?? URL(filePath: "/") }

  init?(url: URL) {
    guard url.scheme == "gallery" else { return nil }
    self.init(id: String(url.absoluteString.dropFirst("gallery:".count)))
  }
}
