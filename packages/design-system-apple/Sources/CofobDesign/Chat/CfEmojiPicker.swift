import SwiftUI

/// An emoji or a sticker of a `CfEmojiPicker`.
public struct CfEmojiPickerItem: Identifiable, Hashable, Sendable {
  public let id: String
  public let label: String
  public let emoji: CfEmoji
  let keywords: String

  /// - Parameters:
  ///   - label: The name for assistive apps and for the search.
  ///   - keywords: More words for the search.
  public init(_ id: String, _ label: String, _ emoji: CfEmoji, keywords: String = "") {
    self.id = id
    self.label = label
    self.emoji = emoji
    self.keywords = keywords
  }
}

/// A group of a `CfEmojiPicker`.
public struct CfEmojiPickerGroup: Identifiable {
  public let id: String
  public let label: String
  public let items: [CfEmojiPickerItem]
  let source: Link<Text>?

  /// - Parameter source: A link next to the title, such as the page of the author.
  public init(_ id: String, _ label: String, _ items: [CfEmojiPickerItem], source: Link<Text>? = nil) {
    self.id = id
    self.label = label
    self.items = items
    self.source = source
  }
}

/// Emoji or stickers in groups, with a search. It makes only the visible ones.
///
/// ```swift
/// .popover(isPresented: $isOpen) {
///   CfEmojiPicker(groups) { emoji in add(emoji) }.cfPopoverContent()
/// }
/// ```
///
/// For a text field, the keyboard of iOS and the menu Edit of a Mac already have all emoji.
public struct CfEmojiPicker: View {
  let groups: [CfEmojiPickerGroup]
  let size: CfControlSize
  let searchLabel: LocalizedStringResource
  let emptyLabel: LocalizedStringResource
  let onSelect: (CfEmojiPickerItem) -> Void

  @State private var query = ""
  @ScaledMetric(relativeTo: .body) private var scale = 1.0
  @State private var height = 256.0
  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - size: `lg` for stickers.
  ///   - emptyLabel: The text for a search without results.
  public init(
    _ groups: [CfEmojiPickerGroup], size: CfControlSize = .md, searchLabel: LocalizedStringResource? = nil,
    emptyLabel: LocalizedStringResource? = nil, onSelect: @escaping (CfEmojiPickerItem) -> Void
  ) {
    self.groups = groups
    self.size = size
    self.searchLabel = searchLabel ?? LocalizedStringResource("Search", bundle: .cfModule)
    self.emptyLabel = emptyLabel ?? LocalizedStringResource("Nothing found", bundle: .cfModule)
    self.onSelect = onSelect
  }

  public var body: some View {
    let found = Self.filter(groups, by: query)
    VStack(spacing: metrics.space2) {
      CfSearchField(searchLabel, text: $query, prompt: searchLabel, size: .sm).environment(
        \.cfHidesLabels, true)
      if found.isEmpty {
        Text(emptyLabel).cfText(.sm, tone: .muted).padding(metrics.space3).cfAnnounces(emptyLabel)
      } else {
        ScrollView {
          grid(found).onGeometryChange(for: Double.self) {
            $0.size.height
          } action: {
            height = $0
          }
        }
        .scrollBounceBehavior(.basedOnSize)
        .frame(height: min(height, 256))
      }
    }
    .frame(maxWidth: .infinity)
  }

  /// Some emoji must fit in one line with the largest text.
  private var emojiScale: Double { min(max(scale, 1), 2) }

  private var cell: Double {
    size == .lg
      ? 72 * metrics.densityScale * emojiScale
      : max(metrics.controlHeightMd * emojiScale, metrics.targetSize)
  }

  private func grid(_ groups: [CfEmojiPickerGroup]) -> some View {
    LazyVGrid(columns: [GridItem(.adaptive(minimum: cell), spacing: 0)], alignment: .leading, spacing: 0) {
      ForEach(groups) { group in
        Section {
          ForEach(group.items) { item in
            Button {
              onSelect(item)
            } label: {
              EmojiView(
                emoji: item.emoji, size: size == .lg ? cell - 2 * metrics.space1 : metrics.icon7 * emojiScale
              )
              .frame(maxWidth: .infinity, minHeight: cell)
            }
            .buttonStyle(CfMediaButtonStyle(cornerRadius: metrics.radiusMd))
            .focusEffectDisabled()
            .accessibilityLabel(Text(verbatim: item.label))
            .help(Text(verbatim: item.label))
          }
        } header: {
          HStack {
            Text(verbatim: group.label).cfFont(\.fontSm, weight: .medium).foregroundStyle(.cf(\.textMuted))
              .accessibilityAddTraits(.isHeader)
            Spacer()
            if let source = group.source { source.buttonStyle(.cfLink()).cfFont(\.fontSm) }
          }
          .padding(.horizontal, metrics.space2)
          .padding(.vertical, metrics.space1)
        }
      }
    }
  }

  /// The items that have all words in the name or the keywords.
  static func filter(_ groups: [CfEmojiPickerGroup], by query: String) -> [CfEmojiPickerGroup] {
    let words = query.split(whereSeparator: \.isWhitespace)
    return groups.compactMap { group in
      let items = group.items.filter { item in
        words.allSatisfy { "\(item.label) \(item.keywords)".localizedStandardContains($0) }
      }
      return items.isEmpty ? nil : CfEmojiPickerGroup(group.id, group.label, items, source: group.source)
    }
  }
}
