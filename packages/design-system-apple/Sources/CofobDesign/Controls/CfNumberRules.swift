import Foundation

/// The limits and the steps of a number field. Decimal arithmetic keeps 0.1 + 0.2 at 0.3.
struct CfNumberRules {
  var min: Double?
  var max: Double?
  /// `nil` steps by 1 and accepts all numbers between.
  var step: Double? = 1
  /// The value that valid steps are counted from when `min` is not set.
  var base: Double?
  /// Accepts numbers between two steps, so that a move adds to the number and does not align it.
  var isFree = false
  var maximumFractionDigits: Int?

  private var size: Decimal { step.flatMap { $0 > 0 ? Self.decimal($0) : nil } ?? 1 }
  private var origin: Decimal { Self.decimal(min ?? base ?? 0) }
  private var allowsAll: Bool { isFree || step == nil }

  /// Limits a number to `min` and to the highest value that is reachable by `step` below `max`.
  func clamp(_ value: Double) -> Double {
    if let min, let max, min > max { return value }
    if let min, value < min { return min }
    guard let max, value > max else { return value }
    if allowsAll { return max }
    let aligned = Self.double(alignDown(Self.decimal(max)))
    return aligned < min ?? -.infinity ? max : aligned
  }

  /// The valid step next to a number.
  func nearest(_ value: Double) -> Double {
    guard !allowsAll else { return clamp(value) }
    let down = Self.double(alignDown(Self.decimal(value)))
    let up = move(down, by: 1)
    return clamp(up - value <= value - down ? up : down)
  }

  /// Rounds a finished number to the allowed decimals and applies the limits.
  func settle(_ value: Double) -> Double {
    guard let maximumFractionDigits else { return clamp(value) }
    var number = Self.decimal(value)
    var rounded = Decimal()
    NSDecimalRound(&rounded, &number, maximumFractionDigits, .plain)
    return clamp(Self.double(rounded))
  }

  /// Moves a number by several steps. A move that is not free ends on a valid step.
  func move(_ value: Double?, by steps: Double) -> Double {
    let isUp = steps > 0
    let current = value ?? 0
    var next = Self.decimal(current)
    if allowsAll {
      next += Self.decimal(steps) * size
    } else {
      let count = Swift.max(1, Decimal(Int(abs(steps).rounded())))
      let aligned = alignDown(next)
      if aligned == next {
        next += isUp ? count * size : -count * size
      } else {
        next = isUp ? aligned + count * size : aligned - (count - 1) * size
      }
    }
    let settled = settle(Self.double(next))
    // A value beyond a limit must not jump against the requested direction.
    if value != nil, isUp ? settled < current : settled > current { return current }
    return settled
  }

  private func alignDown(_ value: Decimal) -> Decimal {
    var steps = (value - origin) / size
    var whole = Decimal()
    NSDecimalRound(&whole, &steps, 0, .down)
    return origin + whole * size
  }

  private static func decimal(_ value: Double) -> Decimal { Decimal(string: "\(value)") ?? Decimal(value) }

  private static func double(_ value: Decimal) -> Double { Double("\(value)") ?? 0 }

  /// Reads one number. A comma is a decimal point.
  static func number(_ text: String) -> Double? {
    let text = text.trimmingCharacters(in: .whitespaces)
      .replacingOccurrences(of: ",", with: ".").replacingOccurrences(of: "−", with: "-")
    guard text.wholeMatch(of: /[-+]?(\d+\.?\d*|\.\d+)/) != nil else { return nil }
    return Double(text).map { $0 + 0 }
  }

  /// Calculates text such as `1.5 / 2` or `(2 + 3) * 4`. A comma is a decimal point.
  static func calculate(_ text: String) -> Double? {
    guard text.count <= 200 else { return nil }
    var calculation = Calculation(text)
    guard let result = calculation.sum(), calculation.isFinished, result.isFinite else { return nil }
    // 15 digits remove binary rounding errors.
    return Double(String(format: "%.15g", result)).map { $0 + 0 }
  }

  private struct Calculation {
    private var tokens: ArraySlice<String>

    init(_ text: String) {
      let text = text.replacingOccurrences(of: ",", with: ".").replacingOccurrences(of: "−", with: "-")
        .replacingOccurrences(of: "×", with: "*").replacingOccurrences(of: "÷", with: "/")
      tokens = text.matches(of: /(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?|\S/).map { String($0.output) }[...]
    }

    var isFinished: Bool { tokens.isEmpty }

    mutating func sum() -> Double? {
      guard var value = product() else { return nil }
      while let sign = tokens.first, sign == "+" || sign == "-" {
        tokens.removeFirst()
        guard let next = product() else { return nil }
        value += sign == "+" ? next : -next
      }
      return value
    }

    private mutating func product() -> Double? {
      guard var value = factor() else { return nil }
      while let sign = tokens.first, sign == "*" || sign == "/" {
        tokens.removeFirst()
        guard let next = factor() else { return nil }
        value = sign == "*" ? value * next : value / next
      }
      return value
    }

    private mutating func factor() -> Double? {
      switch tokens.popFirst() {
      case "-": return factor().map { -$0 }
      case "+": return factor()
      case "(":
        let value = sum()
        return tokens.popFirst() == ")" ? value : nil
      case let token?: return Double(token.hasSuffix(".") ? token + "0" : token)
      case nil: return nil
      }
    }
  }
}
