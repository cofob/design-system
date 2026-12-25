import SwiftUI

public enum CfTabActivation: String, Sendable, CaseIterable {
  /// The arrow keys select a tab.
  case automatic
  /// The arrow keys move the focus, and Space or Return selects the tab.
  case manual
}

/// A panel of `CfTabs`.
public struct CfTab<Value: Hashable & Sendable, Content: View>: View {
  let option: CfOption<Value>
  let content: Content

  public init(
    _ title: LocalizedStringResource, value: Value, systemImage: String? = nil, isDisabled: Bool = false,
    @ViewBuilder content: () -> Content
  ) {
    option = CfOption(title, value: value, systemImage: systemImage, isDisabled: isDisabled)
    self.content = content()
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: 0) { content }.containerValue(\.cfTab, option)
  }
}

extension ContainerValues {
  /// A `CfOption`, because the type of its value is not known here.
  @Entry fileprivate var cfTab: (any Sendable)?
}

/// Parts of a page that a person needs one at a time:
///
/// ```swift
/// CfTabs("Build report", selection: $tab) {
///   CfTab("Summary", value: "summary") { Text("The build took 42 seconds.") }
///   CfTab("Logs", value: "logs") { Text("No warnings in the last build.") }
/// }
/// ```
///
/// Only the selected panel exists, so keep its state above the tabs. For the main navigation of an app use the stock
/// `TabView`, and for the settings window of a Mac the stock `Settings`. Two tabs with the same binding change
/// together. With the style `system` horizontal tabs are a stock segmented control.
public struct CfTabs<Value: Hashable & Sendable, Content: View>: View {
  let label: LocalizedStringResource
  @Binding var selection: Value
  let orientation: Axis
  let activation: CfTabActivation
  let scrollable: Bool
  let fullHeight: Bool
  let content: Content

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - label: The name of the tabs for assistive apps.
  ///   - scrollable: The panel scrolls, and the tabs stay visible. Give the tabs a height.
  ///   - fullHeight: The panel fills the height without space around it, for a `CfPanel` or a `List`.
  public init(
    _ label: LocalizedStringResource, selection: Binding<Value>, orientation: Axis = .horizontal,
    activation: CfTabActivation = .automatic, scrollable: Bool = false, fullHeight: Bool = false,
    @ViewBuilder content: () -> Content
  ) {
    self.label = label
    _selection = selection
    self.orientation = orientation
    self.activation = activation
    self.scrollable = scrollable
    self.fullHeight = fullHeight
    self.content = content()
  }

  public var body: some View {
    Group(subviews: content) { tabs in
      let options = tabs.compactMap { $0.containerValues.cfTab as? CfOption<Value> }
      let selected = tabs.first { ($0.containerValues.cfTab as? CfOption<Value>)?.value == selection }
      if orientation == .horizontal {
        VStack(alignment: .leading, spacing: 0) {
          if theme.style == .system {
            CfSegmentedControl(label, selection: $selection, options: options, labelHidden: true)
          } else {
            CfTabStrip(label: label, selection: $selection, options: options, activation: activation)
          }
          panel(selected, space: metrics.space5)
        }
      } else {
        HStack(alignment: .top, spacing: fullHeight ? 0 : metrics.space5) {
          CfTabStrip(
            label: label, selection: $selection, options: options, orientation: .vertical,
            activation: activation
          )
          .fixedSize(horizontal: true, vertical: false)
          panel(selected, space: metrics.space2)
        }
      }
    }
  }

  @ViewBuilder private func panel(_ tab: Subview?, space: Double) -> some View {
    if fullHeight {
      tab.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    } else if scrollable {
      ScrollView {
        tab.padding(.vertical, space).frame(maxWidth: .infinity, alignment: .topLeading)
      }
    } else {
      tab.padding(.vertical, space).frame(maxWidth: .infinity, alignment: .topLeading)
    }
  }
}

/// The pages of one section, for example of a project: `CfTabNav("Project", selection: $page, options: pages)`.
///
/// The app shows the page below. The tabs scroll if they are wider than the window. For the main navigation of an app
/// use the stock `TabView`.
public struct CfTabNav<Value: Hashable & Sendable>: View {
  let label: LocalizedStringResource
  @Binding var selection: Value
  let options: [CfOption<Value>]

  public init(_ label: LocalizedStringResource, selection: Binding<Value>, options: [CfOption<Value>]) {
    self.label = label
    _selection = selection
    self.options = options
  }

  public var body: some View {
    CfTabStrip(label: label, selection: $selection, options: options)
  }
}

/// The tabs with the line of the selected one.
struct CfTabStrip<Value: Hashable & Sendable>: View {
  let label: LocalizedStringResource
  @Binding var selection: Value
  let options: [CfOption<Value>]
  var orientation = Axis.horizontal
  var activation = CfTabActivation.automatic
  /// The small names of files in the bar of a code block.
  var isForFiles = false

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.layoutDirection) private var direction
  @FocusState private var isFocused: Bool
  /// The tab with the focus of the keyboard, if the activation is manual.
  @State private var cursor: Value?

  var body: some View {
    ScrollViewReader { scroll in
      Group {
        if orientation == .horizontal {
          ScrollView(.horizontal) {
            control { HStack(spacing: isForFiles ? metrics.space4 : metrics.space1) { tabs } }
          }
          .scrollIndicators(.hidden)
          .scrollBounceBehavior(.basedOnSize, axes: .horizontal)
          .fixedSize(horizontal: false, vertical: true)
        } else {
          control { VStack(alignment: .leading, spacing: metrics.space1) { tabs } }
        }
      }
      .onAppear { scroll.scrollTo(selection) }
      .onChange(of: cursor ?? selection) { _, value in scroll.scrollTo(value) }
    }
    .background(alignment: orientation == .horizontal ? .bottom : .trailing) {
      if !isForFiles { CfHairline(vertical: orientation == .vertical) }
    }
  }

  /// One focus stop with arrow keys, like the stock segmented control. It is inside of the scroll view, because a
  /// scroll view with these modifiers does not report the focus to assistive apps.
  private func control(@ViewBuilder _ content: () -> some View) -> some View {
    content()
      .focusable(isEnabled, interactions: .activate)
      .focused($isFocused)
      .focusEffectDisabled()
      .onKeyPress(keys: [.leftArrow, .rightArrow, .upArrow, .downArrow, .home, .end], action: move)
      .onKeyPress(keys: [.space, .return]) { _ in
        guard let cursor else { return .ignored }
        selection = cursor
        return .handled
      }
      .onChange(of: isFocused) { cursor = nil }
      .accessibilityElement(children: .contain)
      .accessibilityAddTraits(.isTabBar)
      .accessibilityLabel(Text(label))
  }

  private var tabs: some View {
    ForEach(options) { option in
      CfTabButton(
        option: option, isSelected: option.value == selection,
        isFocused: isFocused && option.value == cursor ?? selection, orientation: orientation,
        isFile: isForFiles
      ) {
        cursor = nil
        selection = option.value
      }
      .disabled(option.isDisabled)
      .id(option.value)
    }
  }

  private func move(_ press: KeyPress) -> KeyPress.Result {
    guard press.modifiers.isDisjoint(with: [.command, .option, .control]) else { return .ignored }
    let values = options.filter { !$0.isDisabled }.map(\.value)
    let forward: KeyEquivalent = direction == .rightToLeft ? .leftArrow : .rightArrow
    let index = values.firstIndex(of: cursor ?? selection)
    let next: Int
    switch press.key {
    case .home: next = 0
    case .end: next = values.count - 1
    case forward, .downArrow: next = index.map { ($0 + 1) % values.count } ?? 0
    default: next = index.map { ($0 + values.count - 1) % values.count } ?? values.count - 1
    }
    guard values.indices.contains(next) else { return .ignored }
    if activation == .manual { cursor = values[next] } else { selection = values[next] }
    return .handled
  }
}

private struct CfTabButton<Value: Hashable & Sendable>: View {
  let option: CfOption<Value>
  let isSelected: Bool
  let isFocused: Bool
  let orientation: Axis
  let isFile: Bool
  let select: () -> Void

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @State private var isHovered = false

  var body: some View {
    let isActive = isSelected || (isHovered && isEnabled)
    option.content
      .labelStyle(CfButtonLabelStyle(iconPlacement: .leading))
      .modifier(CfTabFont(isFile: isFile))
      .foregroundStyle(.cf(isActive ? \.textStrong : \.textMuted))
      .padding(.horizontal, isFile ? 0 : metrics.space4)
      .padding(.vertical, orientation == .horizontal ? metrics.space3 : metrics.space2)
      .frame(maxWidth: orientation == .vertical ? .infinity : nil, alignment: .leading)
      .overlay(alignment: orientation == .horizontal ? .bottom : .trailing) {
        if isSelected {
          Rectangle().fill(.cf(isFile ? \.accent : \.marker))
            .frame(
              width: orientation == .vertical ? 3 : nil,
              height: orientation == .horizontal ? (isFile ? 2 : 3) : nil)
        }
      }
      .overlay {
        if isFocused {
          RoundedRectangle(cornerRadius: metrics.radiusSm).strokeBorder(
            .cf(\.focus), lineWidth: metrics.focusWidth)
        }
      }
      .opacity(isEnabled ? 1 : 0.55)
      .cfTarget()
      .contentShape(.rect)
      .onHover { isHovered = $0 }
      .onTapGesture(perform: select)
      .accessibilityElement(children: .combine)
      .accessibilityAddTraits(isSelected ? [.isButton, .isSelected] : .isButton)
      .accessibilityAction(.default, select)
  }
}

private struct CfTabFont: ViewModifier {
  let isFile: Bool

  func body(content: Content) -> some View {
    if isFile {
      content.cfMonoFont(\.fontXs, weight: .semibold)
    } else {
      content.cfFont(\.fontMd, weight: .semibold)
    }
  }
}
