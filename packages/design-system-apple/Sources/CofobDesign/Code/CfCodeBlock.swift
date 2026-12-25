import SwiftUI

/// A file of a `CfCodeBlock`.
public struct CfCodeFile: Sendable {
  let name: String
  let code: String
  let language: String?
  let highlightLines: Set<Int>

  /// - Parameter highlightLines: The numbers of the marked lines, from 1.
  public init(_ name: String, code: String, language: String? = nil, highlightLines: Set<Int> = []) {
    self.name = name
    self.code = code
    self.language = language
    self.highlightLines = highlightLines
  }
}

/// Code with a copy button. Long lines scroll to the side.
///
/// ```swift
/// CfCodeBlock("server:\n  port: 8080", language: "yaml", highlightLines: [2])
/// ```
///
/// The package has a highlighter only for commands, `cfTokenizeBash`. For a part of a sentence use `Text.cfCode()`.
public struct CfCodeBlock: View {
  let files: [CfCodeFile]
  let title: String?
  /// Several files have a tab for each one.
  let hasTabs: Bool
  let showLanguage: Bool
  let lineNumbers: Bool
  let copyable: Bool
  let copyLabels: CfCopyLabels
  let copyResetAfter: Duration
  let highlight: CfCodeHighlighter?

  @Environment(\.dynamicTypeSize) private var textSize
  @State private var selected = 0

  /// - Parameters:
  ///   - title: For example the name of a file. It is shown in place of the language.
  ///   - highlightLines: The numbers of the marked lines, from 1.
  ///   - highlight: Splits the code into tokens with colors.
  public init(
    _ code: String, language: String? = nil, title: String? = nil, showLanguage: Bool? = nil,
    lineNumbers: Bool = false, highlightLines: Set<Int> = [], copyable: Bool = true,
    copyLabels: CfCopyLabels = CfCopyLabels(), copyResetAfter: Duration = .seconds(1.8),
    highlight: CfCodeHighlighter? = nil
  ) {
    files = [CfCodeFile(title ?? "", code: code, language: language, highlightLines: highlightLines)]
    self.title = title
    hasTabs = false
    self.showLanguage = showLanguage ?? (title == nil)
    self.lineNumbers = lineNumbers
    self.copyable = copyable
    self.copyLabels = copyLabels
    self.copyResetAfter = copyResetAfter
    self.highlight = highlight
  }

  public init(
    files: [CfCodeFile], lineNumbers: Bool = false, copyable: Bool = true,
    copyLabels: CfCopyLabels = CfCopyLabels(), copyResetAfter: Duration = .seconds(1.8),
    highlight: CfCodeHighlighter? = nil
  ) {
    self.files = files
    title = nil
    hasTabs = true
    showLanguage = false
    self.lineNumbers = lineNumbers
    self.copyable = copyable
    self.copyLabels = copyLabels
    self.copyResetAfter = copyResetAfter
    self.highlight = highlight
  }

  public var body: some View {
    if let file = files.indices.contains(selected) ? files[selected] : files.first {
      let language = showLanguage ? file.language : nil
      CfCodeFrame(hasHeader: hasTabs || copyable || title != nil || language != nil) {
        if hasTabs {
          CfTabStrip(
            label: LocalizedStringResource("Files", bundle: .module), selection: $selected,
            options: files.indices.map { CfOption("\(files[$0].name)", value: $0) }, isForFiles: true)
        } else if let title {
          Text(verbatim: title).foregroundStyle(.cf(\.textStrong))
        } else if let language {
          Text(verbatim: language.uppercased()).tracking(0.4).accessibilityLabel(Text(verbatim: language))
        }
      } copy: {
        if copyable {
          CfCopyButton(
            file.code, labels: copyLabels, variant: .ghost, size: .sm,
            // Large text needs the width for the name.
            iconOnly: textSize.isAccessibilitySize, resetAfter: copyResetAfter)
        }
      } content: {
        CfCodeLines(
          code: file.code, tokens: highlight?(file.code, file.language), hasNumbers: lineNumbers,
          marked: file.highlightLines
        )
        .id(selected)
      }
      .cfArea(hasTabs ? nil : title.map { Text(verbatim: $0) } ?? Text("Code", bundle: .module))
    }
  }
}

/// A command and its output, for `CfTerminalCodeBlock`.
public struct CfTerminalEntry: Sendable {
  let command: String
  let output: String?

  /// - Parameter output: It can have ANSI colors and links.
  public init(_ command: String, output: String? = nil) {
    self.command = command
    self.output = output
  }
}

/// The commands of a terminal and their output. Each command has a copy button.
///
/// ```swift
/// CfTerminalCodeBlock([CfTerminalEntry("npm ci", output: "added 214 packages in 6s")])
/// ```
public struct CfTerminalCodeBlock: View {
  let entries: [CfTerminalEntry]
  let label: Text
  let prompt: String
  let outputLabel: Text
  let copyable: Bool
  let copyLabels: CfCopyLabels
  let copyResetAfter: Duration

  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - label: The name of the terminal, or what the commands do. The default is "Terminal".
  ///   - prompt: The text before each command. The copied text does not have it.
  ///   - outputLabel: The name of an output for assistive apps. Its number follows it.
  public init(
    _ entries: [CfTerminalEntry], label: LocalizedStringResource? = nil, prompt: String = "$",
    outputLabel: LocalizedStringResource? = nil, copyable: Bool = true,
    copyLabels: CfCopyLabels = CfCopyLabels(), copyResetAfter: Duration = .seconds(1.8)
  ) {
    self.entries = entries
    self.label = label.map { Text($0) } ?? Text("Terminal", bundle: .module)
    self.prompt = prompt
    self.outputLabel = outputLabel.map { Text($0) } ?? Text("Command output", bundle: .module)
    self.copyable = copyable
    var labels = copyLabels
    labels.copy = labels.copy ?? LocalizedStringResource("Copy command", bundle: .module)
    self.copyLabels = labels
    self.copyResetAfter = copyResetAfter
  }

  public var body: some View {
    CfCodeFrame(hasHeader: true) {
      label.padding(.vertical, metrics.space1_5)
    } copy: {
      EmptyView()
    } content: {
      VStack(alignment: .leading, spacing: 0) {
        ForEach(entries.indices, id: \.self) { index in
          if index > 0 { CfHairline() }
          command(entries[index].command)
          if let output = entries[index].output { self.output(output, number: index + 1) }
        }
      }
    }
    .cfArea(label)
  }

  private func command(_ command: String) -> some View {
    HStack(alignment: .firstTextBaseline, spacing: metrics.space2) {
      Text(verbatim: prompt).fontWeight(.bold).foregroundStyle(.cf(\.accent)).accessibilityHidden(true)
      Text(code: command, tokens: cfTokenizeBash(command))
        .foregroundStyle(.cf(\.textStrong))
        .textSelection(.enabled)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.vertical, metrics.space3)
      if copyable {
        CfCopyButton(
          command, labels: copyLabels, variant: .ghost, size: .sm, iconOnly: true, resetAfter: copyResetAfter)
      }
    }
    .modifier(CfCodeFont())
    .padding(.leading, metrics.space4)
    .padding(.trailing, metrics.space2)
    .background(.cf(\.surfaceMuted).opacity(0.54))
  }

  private func output(_ output: String, number: Int) -> some View {
    CfSideScroll {
      Text(terminalOutput: output)
        .modifier(CfLinkedCodeFont())
        .modifier(CfTextMarks())
        .foregroundStyle(.cf(\.textMuted))
        .tint(CfColor(token: \.accent))
        .textSelection(.enabled)
        .fixedSize()
        .padding(.horizontal, metrics.space4)
        .padding(.vertical, metrics.space3)
    }
    .background(.cf(\.canvas))
    .overlay(alignment: .top) {
      Path.line([.zero, CGPoint(x: 4000, y: 0)])
        .stroke(.cf(\.border), style: StrokeStyle(lineWidth: 1, dash: [3, 3]))
        .frame(height: 1)
        .clipped()
        // The frame of the group would have the width of the line.
        .accessibilityHidden(true)
    }
    .cfArea(Text("\(outputLabel) \(number)"))
  }
}

// MARK: Parts

/// The frame and the bar of the code blocks.
struct CfCodeFrame<Header: View, Copy: View, Content: View>: View {
  let hasHeader: Bool
  @ViewBuilder let header: Header
  @ViewBuilder let copy: Copy
  @ViewBuilder let content: Content

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusLg)
    VStack(spacing: 0) {
      if hasHeader {
        HStack(spacing: metrics.space3) {
          ZStack { header }
            .cfMonoFont(\.fontXs, weight: .semibold)
            // The text around the block can have a line height of its own.
            .lineHeight(nil)
            .foregroundStyle(.cf(\.textMuted))
            .frame(maxWidth: .infinity, alignment: .leading)
          copy
        }
        .padding(.leading, metrics.space4)
        .padding(.trailing, metrics.space2)
        .frame(minHeight: metrics.controlHeightMd)
        .background(.cf(\.surfaceMuted).opacity(0.72))
        CfHairline()
      }
      // Code has the same direction in all languages.
      content.environment(\.layoutDirection, .leftToRight)
    }
    .background(.cf(\.surface))
    .clipShape(shape)
    .overlay { shape.strokeBorder(.cf(\.border)) }
    .modifier(CfProseSpace(top: 1.5, isWide: true))
  }
}

/// The font of code, with the same height for each line.
struct CfCodeFont: ViewModifier {
  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    content.cfMonoFont(\.fontSm).lineHeight(.multiple(factor: metrics.lineHeightNormal + 0.1))
  }
}

/// The lines of `CfCodeFont` for a text with links. SwiftUI does not count `lineHeight(_:)` in the frame of a link, so
/// VoiceOver, which clicks there, would miss a link that is not in the first line.
private struct CfLinkedCodeFont: ViewModifier {
  @Environment(\.self) private var environment

  func body(content: Content) -> some View {
    let metrics = environment.cfMetrics
    let size = CfPlatform.scaled(
      CfPlatform.size(metrics.fontSm, in: environment), relativeTo: .body, in: environment)
    // The height of a line of the monospaced font is 1.193 of its size.
    let spacing = (metrics.lineHeightNormal + 0.1 - 1.193) * size
    content.cfMonoFont(\.fontSm).lineSpacing(spacing).padding(.vertical, spacing / 2)
  }
}

private struct CfCodeLines: View {
  let code: String
  let tokens: [CfCodeToken]?
  let hasNumbers: Bool
  let marked: Set<Int>

  @Environment(\.cfMetrics) private var metrics
  @State private var height = 0.0

  var body: some View {
    let count = code.count { $0.isNewline } + 1
    CfSideScroll {
      HStack(alignment: .top, spacing: metrics.space4) {
        if hasNumbers {
          Text(verbatim: (1...count).map { String($0) }.joined(separator: "\n"))
            .multilineTextAlignment(.trailing)
            .foregroundStyle(.cf(\.textMuted))
            .frame(minWidth: metrics.space6, alignment: .trailing)
            .accessibilityHidden(true)
        }
        Text(code: code, tokens: tokens)
          .foregroundStyle(.cf(\.text))
          .textSelection(.enabled)
      }
      .fixedSize()
      .onGeometryChange(for: Double.self) {
        $0.size.height
      } action: {
        height = $0
      }
      .padding(metrics.space4)
    }
    .background(alignment: .topLeading) {
      let line = height / Double(count)
      ForEach(marked.filter { 1...count ~= $0 }.sorted(), id: \.self) { number in
        Rectangle().fill(.cf(\.accentSoft))
          .overlay(alignment: .leading) { Rectangle().fill(.cf(\.accent)).frame(width: 3) }
          .frame(height: line)
          .offset(y: metrics.space4 + Double(number - 1) * line)
      }
    }
    .modifier(CfCodeFont())
    .background(.cf(\.surfaceMuted).opacity(0.54))
  }
}

/// Scrolls to the side, also with the arrow keys if the content is wider than the view.
struct CfSideScroll<Content: View>: View {
  @ViewBuilder let content: Content

  @FocusState private var isFocused: Bool
  @State private var position = ScrollPosition(edge: .leading)
  @State private var scroll = CfSideOffset(x: 0, end: 0)
  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    ScrollView(.horizontal) { content }
      .scrollPosition($position)
      .scrollBounceBehavior(.basedOnSize, axes: .horizontal)
      .onScrollGeometryChange(for: CfSideOffset.self) {
        CfSideOffset(x: $0.contentOffset.x, end: $0.contentSize.width - $0.containerSize.width)
      } action: {
        scroll = $1
      }
      .overlay {
        // A stop for the Tab key also without a long line, like on the web. The Mac does not find a view that becomes
        // focusable later.
        RoundedRectangle(cornerRadius: metrics.radiusXs)
          .strokeBorder(.cf(\.focus), lineWidth: metrics.focusWidth)
          .opacity(isFocused ? 1 : 0)
          .focusable()
          .focused($isFocused)
          .focusEffectDisabled()
          .onKeyPress(keys: [.leftArrow, .rightArrow], phases: [.down, .repeat]) { press in
            let step = press.key == .rightArrow ? 48.0 : -48
            withAnimation(.cfFast) { position.scrollTo(x: min(scroll.end, max(0, scroll.x + step))) }
            return .handled
          }
          .accessibilityHidden(true)
          // A finger scrolls the code below.
          .allowsHitTesting(false)
      }
  }
}

struct CfSideOffset: Equatable {
  let x: Double
  let end: Double
}
