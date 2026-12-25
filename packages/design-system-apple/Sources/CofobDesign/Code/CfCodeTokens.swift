import SwiftUI

/// What a part of the code is. It selects the color.
public enum CfCodeTokenKind: Sendable {
  case plain, keyword, function, command, option, string, variable, constant, number, `operator`, comment
}

/// A part of the code with one color.
public struct CfCodeToken: Equatable, Sendable {
  public var value: String
  public let kind: CfCodeTokenKind

  public init(_ value: String, _ kind: CfCodeTokenKind = .plain) {
    self.value = value
    self.kind = kind
  }
}

/// Splits code into tokens for its colors. `nil` shows the code without colors.
public typealias CfCodeHighlighter = (_ code: String, _ language: String?) -> [CfCodeToken]?

extension Text {
  /// The code with the colors of the theme, or plain code if the tokens are not the same text.
  init(code: String, tokens: [CfCodeToken]?) {
    guard let tokens, tokens.map(\.value).joined() == code else {
      self.init(verbatim: code)
      return
    }
    self = tokens.reduce(Text(verbatim: "")) { Text("\($0)\($1.text)") }
  }
}

extension CfCodeToken {
  fileprivate var text: Text {
    let text = Text(verbatim: value)
    return switch kind {
    case .plain: text
    case .keyword: text.foregroundStyle(.cf(\.syntaxKeyword))
    case .operator: text.foregroundStyle(.cf(\.syntaxKeyword)).fontWeight(.semibold)
    case .function: text.foregroundStyle(.cf(\.syntaxFunction))
    case .command: text.foregroundStyle(.cf(\.syntaxFunction)).fontWeight(.semibold)
    case .option, .number, .constant: text.foregroundStyle(.cf(\.syntaxConstant))
    case .string: text.foregroundStyle(.cf(\.syntaxString))
    case .variable: text.foregroundStyle(.cf(\.syntaxVariable))
    case .comment: text.foregroundStyle(.cf(\.syntaxComment)).italic()
    }
  }
}

/// Splits a Bash command into tokens for its colors. The tokens together are the same text.
public func cfTokenizeBash(_ source: String) -> [CfCodeToken] {
  var tokenizer = BashTokenizer(source: Array(source))
  return tokenizer.read()
}

private struct BashTokenizer {
  let source: [Character]
  private var tokens: [CfCodeToken] = []
  private var index = 0
  private var expectsCommand = true

  private static let operators = [
    "2>>", "2>&", "&>>", "<<<", "&&", "||", ";;", ">>", ">&", "<<", "<&", "&>", "2>", "|", ";", ">", "<", "&",
    "(", ")",
  ]
  private static let commandOperators: Set = ["&&", "||", "|", ";", ";;", "&", "("]
  private static let commandPrefixes: Set = ["command", "env", "exec", "sudo", "time", "xargs"]

  init(source: [Character]) { self.source = source }

  mutating func read() -> [CfCodeToken] {
    while index < source.count { next() }
    return tokens
  }

  private func character(_ index: Int) -> Character? { source.indices.contains(index) ? source[index] : nil }

  private mutating func next() {
    let character = source[index]
    let previous = self.character(index - 1)
    if character.isWhitespace {
      let end = end(from: index) { !$0.isWhitespace }
      if source[index..<end].contains(where: \.isNewline) { expectsCommand = true }
      add(.plain, to: end)
    } else if isLineContinuation(index) {
      add(.plain, to: index + 2)
    } else if character == "#", previous.map({ $0.isWhitespace || ";|&()".contains($0) }) ?? true {
      add(.comment, to: end(from: index) { $0.isNewline })
    } else if character == "\"" || character == "'" {
      if !continuesAssignment { expectsCommand = false }
      add(.string, to: quotedEnd(character))
    } else if character == "$" {
      if !continuesAssignment { expectsCommand = false }
      add(.variable, to: variableEnd)
    } else if let sign = Self.operators.first(where: { source[index...].starts(with: $0) }) {
      if Self.commandOperators.contains(sign) { expectsCommand = true }
      add(.operator, to: index + sign.count)
    } else {
      word()
    }
  }

  private mutating func word() {
    let end = wordEnd
    let value = String(source[index..<end])
    if Self.isAssignment(value) {
      add(.variable, to: end)
    } else if value.hasPrefix("-") {
      add(.option, to: end)
    } else if expectsCommand {
      expectsCommand = Self.commandPrefixes.contains(value)
      add(.command, to: end)
    } else {
      add(value.wholeMatch(of: /\d+(\.\d+)?/) != nil ? .number : .plain, to: end)
    }
  }

  private mutating func add(_ kind: CfCodeTokenKind, to end: Int) {
    let value = String(source[index..<end])
    if tokens.last?.kind == kind {
      tokens[tokens.count - 1].value += value
    } else {
      tokens.append(CfCodeToken(value, kind))
    }
    index = end
  }

  private static func isAssignment(_ value: String) -> Bool {
    value.prefixMatch(of: /[A-Za-z_][A-Za-z0-9_]*=/) != nil
  }

  private var continuesAssignment: Bool {
    tokens.last.map { $0.kind == .variable && Self.isAssignment($0.value) } ?? false
  }

  private func isLineContinuation(_ index: Int) -> Bool {
    source[index] == "\\" && character(index + 1)?.isNewline == true
  }

  private func end(from start: Int, stop: (Character) -> Bool) -> Int {
    source[start...].firstIndex(where: stop) ?? source.count
  }

  private func quotedEnd(_ quote: Character) -> Int {
    var end = index + 1
    while end < source.count {
      if source[end] == "\\", quote == "\"" {
        end += 2
      } else if source[end] == quote {
        return end + 1
      } else {
        end += 1
      }
    }
    return source.count
  }

  private var variableEnd: Int {
    guard let open = character(index + 1) else { return index + 1 }
    guard open == "{" || open == "(" else {
      if open.isASCII, open.isLetter || open == "_" {
        return end(from: index + 1) { !($0.isASCII && ($0.isLetter || $0.isNumber) || $0 == "_") }
      }
      if open.isASCII, open.isNumber { return end(from: index + 1) { !($0.isASCII && $0.isNumber) } }
      return "?#@*!$-".contains(open) ? index + 2 : index + 1
    }
    let close: Character = open == "{" ? "}" : ")"
    var depth = 1
    var end = index + 2
    while end < source.count, depth > 0 {
      if source[end] == open { depth += 1 }
      if source[end] == close { depth -= 1 }
      end += 1
    }
    return end
  }

  private var wordEnd: Int {
    var end = index
    while end < source.count, !source[end].isWhitespace, !"\"'$;|&()<>".contains(source[end]) {
      if source[end] != "\\" {
        end += 1
      } else if isLineContinuation(end) {
        break
      } else {
        end = min(end + 2, source.count)
      }
    }
    return end
  }
}
