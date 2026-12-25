import SwiftUI

/// A person, a command, or an emoji for the word at the cursor.
public struct CfMessageSuggestion: Identifiable, Hashable, Sendable {
  public let id: String
  public let label: String
  public let description: String?
  let text: String?

  /// - Parameter text: The text for the message. By default it is the sign and the label.
  public init(_ id: String, _ label: String, description: String? = nil, text: String? = nil) {
    self.id = id
    self.label = label
    self.description = description
    self.text = text
  }
}

/// A list that opens while a person types a word that starts with a sign.
public struct CfMessageSuggestions: Sendable {
  let sign: Character
  let label: LocalizedStringResource
  let search: @Sendable (String) async -> [CfMessageSuggestion]

  /// - Parameters:
  ///   - sign: Such as `@` for people.
  ///   - label: The name of the list for assistive apps.
  ///   - search: Gets the word without the sign.
  public init(
    _ sign: Character, _ label: LocalizedStringResource,
    search: @escaping @Sendable (String) async -> [CfMessageSuggestion]
  ) {
    self.sign = sign
    self.label = label
    self.search = search
  }
}

/// The word before the cursor.
struct CfSuggestionQuery: Equatable {
  let sign: Character
  let word: String
  let range: Range<String.Index>

  init?(_ text: String, cursor: String.Index, signs: [Character]) {
    let start = text[..<cursor].lastIndex(where: \.isWhitespace).map(text.index(after:)) ?? text.startIndex
    guard let sign = text[start..<cursor].first, signs.contains(sign) else { return nil }
    self.sign = sign
    word = String(text[start..<cursor].dropFirst())
    range = start..<cursor
  }
}

/// The open list above the field. The field keeps the focus.
struct SuggestionList: View {
  let label: LocalizedStringResource
  let items: [CfMessageSuggestion]
  let active: Int
  let choose: (CfMessageSuggestion) -> Void

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusLg)
    ViewThatFits(in: .vertical) {
      list
      ScrollView { list }
    }
    .frame(maxHeight: 256)
    .fixedSize(horizontal: false, vertical: true)
    .frame(minWidth: 192, maxWidth: 384, alignment: .leading)
    .background { shape.fill(.cf(\.surfaceRaised)).cfShadow(.md) }
    .overlay { shape.strokeBorder(.cf(\.border)).allowsHitTesting(false) }
    .cfArea(Text(label))
  }

  private var list: some View {
    VStack(alignment: .leading, spacing: 0) {
      ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
        Button {
          choose(item)
        } label: {
          VStack(alignment: .leading, spacing: 0) {
            Text(verbatim: item.label).cfFont(\.fontSm, weight: .medium).foregroundStyle(.cf(\.textStrong))
            if let description = item.description {
              Text(verbatim: description).cfFont(\.fontXs).foregroundStyle(.cf(\.textMuted))
            }
          }
          .padding(.horizontal, metrics.space3)
          .padding(.vertical, metrics.space1)
          .frame(maxWidth: .infinity, alignment: .leading)
          .cfTarget()
          .background(.cf(index == active ? \.accentSoft : \.transparent))
          .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .focusable(false)
        .accessibilityAddTraits(index == active ? .isSelected : [])
      }
    }
    .padding(.vertical, metrics.space1)
  }
}
