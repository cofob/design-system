import SwiftUI

/// A button in the toolbar of a `CfRichTextEditor`.
public struct CfRichTextTool: Sendable {
  enum Kind: Sendable {
    case undo, redo, link
    case format(CfRichTextFormat)
    case block(CfRichTextBlock.Kind)
    case headings([Int])
    case button(
      LocalizedStringResource, systemImage: String, action: @MainActor @Sendable (CfRichTextState) -> Void)
  }

  let kind: Kind

  public static let undo = CfRichTextTool(kind: .undo)
  public static let redo = CfRichTextTool(kind: .redo)
  public static let bold = CfRichTextTool(kind: .format(.bold))
  public static let italic = CfRichTextTool(kind: .format(.italic))
  public static let code = CfRichTextTool(kind: .format(.code))
  public static let link = CfRichTextTool(kind: .link)
  public static let bulletList = CfRichTextTool(kind: .block(.bulletItem))
  public static let orderedList = CfRichTextTool(kind: .block(.orderedItem))
  public static let headings = headings(1...6)

  /// A menu with the text style of the line.
  public static func headings(_ levels: ClosedRange<Int>) -> CfRichTextTool {
    CfRichTextTool(kind: .headings(Array(levels.clamped(to: 1...6))))
  }

  /// Another button: `.button("Insert date", systemImage: "calendar") { $0.insert(date) }`.
  public static func button(
    _ label: LocalizedStringResource, systemImage: String,
    action: @escaping @MainActor @Sendable (CfRichTextState) -> Void
  ) -> CfRichTextTool {
    CfRichTextTool(kind: .button(label, systemImage: systemImage, action: action))
  }

  public static let all: [CfRichTextTool] = [
    .undo, .redo, .headings, .bold, .italic, .code, .link, .bulletList, .orderedList,
  ]
}

struct CfRichTextToolbar: View {
  let state: CfRichTextState
  let tools: [CfRichTextTool]
  let labels: CfRichTextLabels
  let editLink: () -> Void

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cofobTheme) private var theme

  var body: some View {
    InlineLayout(gap: metrics.space0_5, align: .center, justify: .start) {
      ForEach(tools.indices, id: \.self) { index in tool(tools[index].kind) }
    }
    .accessibilityElement(children: .contain)
    .accessibilityLabel(labels.toolbar)
  }

  @ViewBuilder private func tool(_ kind: CfRichTextTool.Kind) -> some View {
    switch kind {
    case .undo: button(labels.undo, "arrow.uturn.backward") { state.undo() }.disabled(!state.canUndo)
    case .redo: button(labels.redo, "arrow.uturn.forward") { state.redo() }.disabled(!state.canRedo)
    case .link: toggle(labels.link, "link", isOn: state.link != nil, action: editLink)
    case .format(let format):
      switch format {
      case .bold: toggle(labels.bold, "bold", isOn: state.isActive(.bold)) { state.toggle(.bold) }
      case .italic: toggle(labels.italic, "italic", isOn: state.isActive(.italic)) { state.toggle(.italic) }
      case .code:
        toggle(labels.code, "chevron.left.forwardslash.chevron.right", isOn: state.isActive(.code)) {
          state.toggle(.code)
        }
      }
    case .block(let block):
      toggle(
        block == .orderedItem ? labels.orderedList : labels.bulletList,
        block == .orderedItem ? "list.number" : "list.bullet", isOn: state.kind == block
      ) { state.toggleKind(block) }
    case .headings(let levels): CfRichTextHeadings(state: state, levels: levels, labels: labels)
    case .button(let label, let systemImage, let action):
      button(Text(label), systemImage) { action(state) }
    }
  }

  @ViewBuilder private func button(_ label: Text, _ systemImage: String, action: @escaping () -> Void)
    -> some View
  {
    let button = Button(action: action) {
      Label {
        label
      } icon: {
        Image(systemName: systemImage)
      }
    }
    .help(label)
    switch theme.style {
    case .cofob: button.buttonStyle(.cfIcon(.ghost, size: .sm, tone: .neutral))
    case .system: button.labelStyle(.iconOnly).cfToolbarButton(true).cfTarget()
    }
  }

  private func toggle(
    _ label: Text, _ systemImage: String, isOn: Bool, action: @escaping () -> Void
  ) -> some View {
    Toggle(isOn: Binding(get: { isOn }, set: { _ in action() })) {
      Label {
        label
      } icon: {
        Image(systemName: systemImage)
      }
    }
    .toggleStyle(CfToggleButtonStyle(size: .sm, iconOnly: true, look: .plain))
    .help(label)
  }
}

private struct CfRichTextHeadings: View {
  let state: CfRichTextState
  let levels: [Int]
  let labels: CfRichTextLabels

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cofobTheme) private var theme

  var body: some View {
    let level: Int? = if case .heading(let level) = state.kind { level } else { nil }
    let name = level.map(labels.headingLevel) ?? labels.paragraph
    let menu = Menu {
      Picker(selection: Binding(get: { level ?? 0 }, set: choose)) {
        labels.paragraph.tag(0)
        ForEach(levels, id: \.self) { labels.headingLevel($0).tag($0) }
      } label: {
        labels.heading
      }
      .pickerStyle(.inline)
      .labelsHidden()
    } label: {
      switch theme.style {
      case .cofob:
        HStack(spacing: metrics.space1) {
          name
          Spacer(minLength: 0)
          Image(systemName: "chevron.down").cfFont(\.fontXs, weight: .semibold)
            // Otherwise the menu is in the tree two times.
            .accessibilityHidden(true)
        }
      case .system: name
      }
    }
    .menuStyle(.button)
    Group {
      switch theme.style {
      case .cofob: menu.buttonStyle(CofobHeadingsStyle()).menuIndicator(.hidden).focusEffectDisabled()
      case .system: menu.cfToolbarButton(true).cfTarget()
      }
    }
    .fixedSize()
    .accessibilityLabel(labels.heading)
    .accessibilityValue(name)
  }

  private func choose(_ level: Int) { state.kind = level == 0 ? .paragraph : .heading(level) }
}

private struct CofobHeadingsStyle: ButtonStyle {
  @Environment(\.cfMetrics) private var metrics

  func makeBody(configuration: Configuration) -> some View {
    CfButtonFace(
      colors: CfButtonColors(text: \.textMuted, background: \.transparent, hover: \.surfaceMuted),
      height: metrics.controlHeightSm,
      // The name changes, and the buttons after it must not move.
      width: metrics.controlHeightMd * 2.9, padding: metrics.space2, isPressed: configuration.isPressed,
      label: configuration.label.cfFont(\.fontSm, weight: .medium))
  }
}
