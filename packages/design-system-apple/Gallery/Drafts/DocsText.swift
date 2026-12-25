import CofobDesign
import SwiftUI

extension Docs.Span {
  var view: Text {
    if code == true { return Text(verbatim: text).cfCode() }
    var string = AttributedString(text)
    string.link = component.flatMap { Place(id: $0)?.url } ?? url.flatMap(URL.init)
    return Text(string)
  }
}

extension [Docs.Span] {
  var view: Text { reduce(Text(verbatim: "")) { Text("\($0)\($1.view)") } }
}

extension Docs.Code {
  /// The parts for `CfCodeBlock` with their colors.
  var tokens: [CfCodeToken] {
    let kinds: [CfCodeTokenKind] = [.comment, .constant, .function, .keyword, .string]
    let units = Array(text.utf16)
    var tokens: [CfCodeToken] = []
    var last = 0
    func add(_ end: Int, _ kind: CfCodeTokenKind) {
      if end > last { tokens.append(CfCodeToken(String(decoding: units[last..<end], as: UTF16.self), kind)) }
      last = end
    }
    for index in stride(from: 0, to: colors.count - 2, by: 3) {
      add(colors[index], .plain)
      add(colors[index + 1], kinds[colors[index + 2]])
    }
    add(units.count, .plain)
    return tokens
  }
}

/// Code with the colors from the documentation.
struct DocsCode: View {
  let code: Docs.Code

  var body: some View { CfCodeBlock(code.text, language: code.language) { _, _ in code.tokens } }
}

/// The blocks of a page. They must be in a `CfProse`.
struct DocsBlocks: View {
  let blocks: [Docs.Block]

  var body: some View {
    ForEach(blocks.indices, id: \.self) { index in
      let block = blocks[index]
      switch block.kind {
      case .heading: CfProseHeading((block.content ?? []).view)
      case .paragraph: (block.content ?? []).view
      case .list: DocsList(items: block.items ?? [])
      case .code: if let code = block.code { DocsCode(code: code).cfProseBlock() }
      }
    }
  }
}

private struct DocsList: View {
  let items: [Docs.Item]

  var body: some View {
    CfProseList {
      ForEach(items.indices, id: \.self) { index in
        let item = items[index]
        CfProseItem {
          item.content.view
          if let items = item.items { AnyView(DocsList(items: items)) }
        }
      }
    }
  }
}
