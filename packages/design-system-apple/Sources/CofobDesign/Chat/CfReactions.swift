import SwiftUI

/// A reaction of `CfReactions`.
public struct CfReaction: Identifiable, Hashable, Sendable {
  public let id: String
  public let label: String
  public let emoji: CfEmoji
  public var count: Int
  public var isSelected: Bool
  public let people: String?

  /// - Parameters:
  ///   - label: The name for assistive apps, such as "Thumbs up".
  ///   - count: The number of people with this person.
  ///   - isSelected: This person has the reaction.
  ///   - people: The names of the people, as a tooltip and as a hint for assistive apps.
  public init(
    _ id: String, _ label: String, _ emoji: CfEmoji, count: Int, isSelected: Bool = false,
    people: String? = nil
  ) {
    self.id = id
    self.label = label
    self.emoji = emoji
    self.count = count
    self.isSelected = isSelected
    self.people = people
  }
}

/// Emoji with the number of people who chose them:
///
/// ```swift
/// CfReactions([CfReaction("party", "Party", .text("🎉"), count: 1)]) { id in toggle(id) }
/// ```
public struct CfReactions<Trailing: View>: View {
  let items: [CfReaction]
  let label: LocalizedStringResource?
  let onToggle: ((String) -> Void)?
  let trailing: Trailing

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - label: The name of the list for assistive apps, "Reactions" by default.
  ///   - onToggle: Adds or removes the reaction of this person. Without it there are no buttons.
  ///   - trailing: For example, a button that opens a `CfEmojiPicker`.
  public init(
    _ items: [CfReaction], label: LocalizedStringResource? = nil, onToggle: ((String) -> Void)? = nil,
    @ViewBuilder trailing: () -> Trailing = { EmptyView() }
  ) {
    self.items = items
    self.label = label
    self.onToggle = onToggle
    self.trailing = trailing()
  }

  public var body: some View {
    // The targets of a touch device are higher than the chips, so they have no more space between the lines.
    InlineLayout(
      gap: metrics.space1, lineGap: onToggle == nil || CfPlatform.hasPointer ? nil : 0, align: .center,
      justify: .start
    ) {
      ForEach(items) { item in
        if let onToggle {
          Button {
            onToggle(item.id)
          } label: {
            ReactionFace(item: item)
          }
          .buttonStyle(ReactionButtonStyle())
          .focusEffectDisabled()
          .accessibilityLabel(Text(verbatim: item.label))
          .accessibilityValue(Text(item.count, format: .number))
          .accessibilityAddTraits(item.isSelected ? [.isToggle, .isSelected] : .isToggle)
          .modifier(People(names: item.people))
        } else {
          ReactionFace(item: item)
            .accessibilityElement()
            .accessibilityLabel(Text(verbatim: item.label))
            .accessibilityValue(Text(item.count, format: .number))
            .modifier(People(names: item.people))
        }
      }
      trailing
    }
    .cfArea(label.map { Text($0) } ?? Text("Reactions", bundle: .module))
  }
}

private struct People: ViewModifier {
  let names: String?

  func body(content: Content) -> some View {
    if let names { content.help(Text(verbatim: names)) } else { content }
  }
}

private struct ReactionFace: View {
  let item: CfReaction

  @Environment(\.cfMetrics) private var metrics
  @ScaledMetric(relativeTo: .body) private var scale = 1.0

  var body: some View {
    HStack(spacing: metrics.space1) {
      EmojiView(emoji: item.emoji, size: metrics.icon5 * scale)
      Text(item.count, format: .number)
        .monospacedDigit()
        .cfFont(\.fontSm, weight: item.isSelected ? .semibold : .normal)
        .foregroundStyle(.cf(item.isSelected ? \.accent : \.text))
    }
    .padding(.horizontal, metrics.space2)
    .frame(minHeight: metrics.controlHeightXs)
    .background(.cf(item.isSelected ? \.accentSoft : \.surfaceMuted), in: .capsule)
    .overlay { Capsule().strokeBorder(.cf(item.isSelected ? \.accent : \.border)) }
  }
}

private struct ReactionButtonStyle: ButtonStyle {
  func makeBody(configuration: Configuration) -> some View { ReactionButton(configuration: configuration) }
}

private struct ReactionButton: View {
  let configuration: ButtonStyleConfiguration

  @Environment(\.isFocused) private var isFocused

  var body: some View {
    configuration.label
      .opacity(configuration.isPressed ? 0.7 : 1)
      .cfFocusRing(isFocused, cornerRadius: 999)
      .cfTarget()
      .contentShape(.rect)
  }
}
