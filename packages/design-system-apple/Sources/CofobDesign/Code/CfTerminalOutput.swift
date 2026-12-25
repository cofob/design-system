import SwiftUI

/// The style of terminal output that the escape sequences set.
struct CfTerminalStyle: Equatable {
  var foreground: CfTerminalColor?
  var background: CfTerminalColor?
  var isBold = false
  var isDim = false
  var isItalic = false
  var isUnderlined = false
  var isStruck = false
  var isInverse = false
  var isConcealed = false
}

enum CfTerminalColor: Hashable {
  /// One of the 16 colors of the theme.
  case palette(Int)
  case rgb(Int, Int, Int)

  /// A color of the table with 256 colors.
  init?(index: Int?) {
    switch index {
    case let index? where 0..<16 ~= index: self = .palette(index)
    case let index? where 16..<232 ~= index:
      let levels = [0, 95, 135, 175, 215, 255]
      let cube = index - 16
      self = .rgb(levels[cube / 36], levels[cube % 36 / 6], levels[cube % 6])
    case let index? where 232..<256 ~= index:
      let level = 8 + (index - 232) * 10
      self = .rgb(level, level, level)
    default: return nil
    }
  }

  init?(channels: [Int?]) {
    let channels = channels.compactMap(\.self).filter { 0..<256 ~= $0 }
    guard channels.count == 3 else { return nil }
    self = .rgb(channels[0], channels[1], channels[2])
  }

  func style(_ palette: [CfColor.Token]) -> AnyShapeStyle {
    switch self {
    case .palette(let index): AnyShapeStyle(.cf(palette[index]))
    case .rgb(let red, let green, let blue):
      AnyShapeStyle(Color(red: Double(red) / 255, green: Double(green) / 255, blue: Double(blue) / 255))
    }
  }
}

/// Splits terminal output into parts with styles and links. It removes the other escape sequences, and it does not move
/// a cursor.
struct CfTerminalOutput {
  struct Part: Equatable {
    var value: String
    let style: CfTerminalStyle
    let link: URL?
  }

  private(set) var parts: [Part] = []

  private let source: [Unicode.Scalar]
  private var style = CfTerminalStyle()
  private var link: URL?
  /// A search for the end of a string does not read again a part without an end.
  private var noEndBefore = [true: 0, false: 0]

  init(_ source: String) {
    self.source = Array(source.unicodeScalars)
    var index = 0
    while index < self.source.count {
      let control = self.source[index...].firstIndex {
        "\u{1B}\u{9B}\u{9D}\u{90}\u{98}\u{9E}\u{9F}".unicodeScalars.contains($0)
      }
      append(index..<(control ?? self.source.count))
      index = control.map { skipControl($0) } ?? self.source.count
    }
  }

  private mutating func append(_ range: Range<Int>) {
    var text = String.UnicodeScalarView()
    text.append(
      contentsOf: source[range].filter {
        "\t\n\r".unicodeScalars.contains($0) || $0.properties.generalCategory != .control
      })
    guard !text.isEmpty else { return }
    if let last = parts.last, last.style == style, last.link == link {
      parts[parts.count - 1].value += String(text)
    } else {
      parts.append(Part(value: String(text), style: style, link: link))
    }
  }

  private func scalar(_ index: Int) -> Unicode.Scalar? { index < source.count ? source[index] : nil }

  private func text(_ range: Range<Int>) -> String {
    var text = String.UnicodeScalarView()
    text.append(contentsOf: source[range])
    return String(text)
  }

  /// Reads the sequence at an index and returns the index after it.
  private mutating func skipControl(_ control: Int) -> Int {
    let marker = source[control]
    let isEscape = marker == "\u{1B}"
    let next = isEscape ? scalar(control + 1) : nil
    let body = isEscape ? control + 2 : control + 1
    if marker == "\u{9B}" || next == "[" {
      let (end, isComplete) = sequenceEnd(from: body, final: "@"..."~")
      if isComplete, source[end - 1] == "m" { applyGraphics(text(body..<(end - 1))) }
      return end
    }
    if marker == "\u{9D}" || next == "]" {
      guard let (content, end) = stringEnd(from: body, bell: true) else { return body }
      readLink(text(body..<content))
      return end
    }
    if !isEscape || next.map({ "P^_X".unicodeScalars.contains($0) }) == true {
      return stringEnd(from: body, bell: false)?.end ?? body
    }
    return sequenceEnd(from: control + 1, final: "0"..."~").end
  }

  private func sequenceEnd(from start: Int, final: ClosedRange<Unicode.Scalar>) -> (
    end: Int, isComplete: Bool
  ) {
    var index = min(start, source.count)
    while index < source.count {
      if final.contains(source[index]) { return (index + 1, true) }
      if !(" "..."?").contains(source[index]) { break }
      index += 1
    }
    return (index, false)
  }

  private mutating func stringEnd(from start: Int, bell: Bool) -> (content: Int, end: Int)? {
    guard start >= noEndBefore[bell]! else { return nil }
    var index = start
    while index < source.count {
      let scalar = source[index]
      if scalar == "\u{9C}" || bell && scalar == "\u{07}" { return (index, index + 1) }
      if scalar == "\u{1B}" {
        if self.scalar(index + 1) == "\\" { return (index, index + 2) }
        break
      }
      index += 1
    }
    noEndBefore[bell] = index
    return nil
  }

  private mutating func readLink(_ payload: String) {
    let parts = payload.split(separator: ";", maxSplits: 2, omittingEmptySubsequences: false)
    guard parts.count == 3, parts[0] == "8" else { return }
    let address = String(parts[2])
    let isSafe = address.wholeMatch(of: /(?i)(https?:|mailto:)[^\x00-\x20\x7F]*/) != nil
    link = isSafe ? URL(string: address) : nil
  }

  private mutating func applyGraphics(_ parameters: String) {
    // Other sequences, for example `CSI > 4 ; 2 m`, end with the same character.
    guard parameters.allSatisfy({ $0.isASCII && $0.isNumber || $0 == ":" || $0 == ";" }) else { return }
    let groups = parameters.split(separator: ";", omittingEmptySubsequences: false)
    var index = 0
    while index < groups.count {
      let group = groups[index]
      if group.contains(":") {
        applyParts(
          group.split(separator: ":", omittingEmptySubsequences: false).map {
            Int($0) ?? ($0.isEmpty ? nil : -1)
          })
      } else if let code = group.isEmpty ? 0 : Int(group) {
        let numbers = groups[(index + 1)...].map { Int($0) }
        if [38, 48, 58].contains(code), numbers.first == 5 {
          set(code, CfTerminalColor(index: numbers.dropFirst().first ?? nil))
          index += 2
        } else if [38, 48, 58].contains(code), numbers.first == 2 {
          set(code, CfTerminalColor(channels: Array(numbers.dropFirst().prefix(3))))
          index += 4
        } else {
          apply(code)
        }
      }
      index += 1
    }
  }

  /// `4:3` is a curly underline, and `38:2::1:2:3` a color.
  private mutating func applyParts(_ parts: [Int?]) {
    let numbers = Array(parts.dropFirst())
    switch parts.first.map({ $0 ?? 0 }) {
    case 4: if let kind = numbers.first ?? nil, 0...5 ~= kind { style.isUnderlined = kind != 0 }
    case let code? where [38, 48, 58].contains(code):
      if numbers.first == 5 { set(code, CfTerminalColor(index: numbers.dropFirst().first ?? nil)) }
      if numbers.first == 2, numbers.count >= 4 { set(code, CfTerminalColor(channels: numbers.suffix(3))) }
    case let code?: apply(code)
    default: break
    }
  }

  private mutating func set(_ code: Int, _ color: CfTerminalColor?) {
    guard let color else { return }
    if code == 38 { style.foreground = color }
    if code == 48 { style.background = color }
  }

  private mutating func apply(_ code: Int) {
    switch code {
    case 0: style = CfTerminalStyle()
    case 1: style.isBold = true
    case 2: style.isDim = true
    case 3: style.isItalic = true
    case 4, 21: style.isUnderlined = true
    case 7: style.isInverse = true
    case 8: style.isConcealed = true
    case 9: style.isStruck = true
    case 22: (style.isBold, style.isDim) = (false, false)
    case 23: style.isItalic = false
    case 24: style.isUnderlined = false
    case 27: style.isInverse = false
    case 28: style.isConcealed = false
    case 29: style.isStruck = false
    case 30...37: style.foreground = .palette(code - 30)
    case 39: style.foreground = nil
    case 40...47: style.background = .palette(code - 40)
    case 49: style.background = nil
    case 90...97: style.foreground = .palette(code - 82)
    case 100...107: style.background = .palette(code - 92)
    default: break
    }
  }
}

extension Text {
  /// Terminal output with the colors of the theme.
  init(terminalOutput: String) {
    self = CfTerminalOutput(terminalOutput).parts.reduce(Text(verbatim: "")) { Text("\($0)\($1.text)") }
  }
}

extension CfTerminalOutput.Part {
  fileprivate var text: Text {
    var foreground = style.foreground?.style(CfTerminalColor.foregrounds)
    var background = style.background
    var string = AttributedString(value)
    string.link = link
    if style.isInverse {
      foreground = style.background?.style(CfTerminalColor.backgrounds) ?? AnyShapeStyle(.cf(\.canvas))
      background = style.foreground ?? .palette(7)
    }
    var text = Text(string)
    if style.isConcealed {
      foreground = AnyShapeStyle(.clear)
    } else if style.isDim {
      foreground = AnyShapeStyle((foreground ?? AnyShapeStyle(.cf(\.textMuted))).opacity(0.82))
    }
    if let foreground { text = text.foregroundStyle(foreground) }
    if style.isBold { text = text.bold() }
    if style.isItalic { text = text.italic() }
    if style.isUnderlined || link != nil { text = text.underline() }
    if style.isStruck { text = text.strikethrough() }
    if let background { text = text.customAttribute(CfTextMark(kind: .terminal(background))) }
    return text
  }
}

extension CfTerminalColor {
  fileprivate static let foregrounds: [CfColor.Token] = [
    \.terminalForeground0, \.terminalForeground1, \.terminalForeground2, \.terminalForeground3,
    \.terminalForeground4, \.terminalForeground5, \.terminalForeground6, \.terminalForeground7,
    \.terminalForeground8, \.terminalForeground9, \.terminalForeground10, \.terminalForeground11,
    \.terminalForeground12, \.terminalForeground13, \.terminalForeground14, \.terminalForeground15,
  ]
  static let backgrounds: [CfColor.Token] = [
    \.terminalBackground0, \.terminalBackground1, \.terminalBackground2, \.terminalBackground3,
    \.terminalBackground4, \.terminalBackground5, \.terminalBackground6, \.terminalBackground7,
    \.terminalBackground8, \.terminalBackground9, \.terminalBackground10, \.terminalBackground11,
    \.terminalBackground12, \.terminalBackground13, \.terminalBackground14, \.terminalBackground15,
  ]
}
