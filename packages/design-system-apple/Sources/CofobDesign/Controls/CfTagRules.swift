import Foundation

/// The texts of a `CfTagsInput` for another language.
public struct CfTagsLabels: Sendable {
  let remove: @Sendable (String) -> LocalizedStringResource
  let added: @Sendable (String) -> LocalizedStringResource
  let removed: @Sendable (String) -> LocalizedStringResource
  let duplicate: @Sendable (String) -> LocalizedStringResource
  let max: @Sendable (Int) -> LocalizedStringResource

  public init(
    remove: (@Sendable (String) -> LocalizedStringResource)? = nil,
    added: (@Sendable (String) -> LocalizedStringResource)? = nil,
    removed: (@Sendable (String) -> LocalizedStringResource)? = nil,
    duplicate: (@Sendable (String) -> LocalizedStringResource)? = nil,
    max: (@Sendable (Int) -> LocalizedStringResource)? = nil
  ) {
    self.remove = remove ?? { .init("Remove \($0)", bundle: .module) }
    self.added = added ?? { .init("\($0) added", bundle: .module) }
    self.removed = removed ?? { .init("\($0) removed", bundle: .module) }
    self.duplicate = duplicate ?? { .init("\($0) is already added", bundle: .module) }
    self.max = max ?? { .init("Add no more than \($0).", bundle: .module) }
  }
}

/// Splits a text into values and checks them.
struct CfTagRules {
  let max: Int?
  let validate: (String) -> LocalizedStringResource?
  let labels: CfTagsLabels

  struct Result {
    var values: [String]
    /// Values that are not valid or do not fit. They stay in the field.
    var rest: String
    var error: LocalizedStringResource?
    var added: [String] = []
    var duplicates: [String] = []
  }

  static let separators = CharacterSet(charactersIn: ",\t\r\n")

  func add(_ text: String, to current: [String]) -> Result {
    var result = Result(values: current, rest: "")
    var rejected: [String] = []
    for part in text.components(separatedBy: Self.separators) {
      let value = part.trimmingCharacters(in: .whitespaces)
      if value.isEmpty { continue }
      if result.values.contains(value) {
        result.duplicates.append(value)
        continue
      }
      let isFull = max.map { result.values.count >= $0 } ?? false
      if let problem = isFull ? labels.max(max ?? 0) : validate(value) {
        result.error = result.error ?? problem
        rejected.append(value)
      } else {
        result.values.append(value)
        result.added.append(value)
      }
    }
    result.rest = rejected.joined(separator: ", ")
    return result
  }

  /// A busy app gets several typed characters in one change, so only a longer change is a paste.
  static func isPaste(from old: String, to new: String) -> Bool { new.count > old.count + 5 }

  /// The values before the last comma of typed text, or nil without a comma. A pasted list is complete.
  func entry(_ text: String, isPasted: Bool, to current: [String]) -> Result? {
    guard let last = text.lastIndex(where: { $0.unicodeScalars.contains(where: Self.separators.contains) })
    else {
      return nil
    }
    if isPasted { return add(text, to: current) }
    var result = add(String(text[..<last]), to: current)
    let typed = text[text.index(after: last)...].drop(while: \.isWhitespace)
    result.rest = [result.rest, String(typed)].filter { !$0.isEmpty }.joined(separator: ", ")
    return result
  }
}
