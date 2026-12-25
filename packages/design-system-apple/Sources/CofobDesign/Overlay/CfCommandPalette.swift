import SwiftUI

extension View {
  /// Finds pages and actions by their names.
  ///
  /// ```swift
  /// Button("Search") { isOpen = true }
  ///   .keyboardShortcut("k")
  ///   .cfCommandPalette(isPresented: $isOpen, groups: [CfCommandGroup("Pages", pages)])
  /// ```
  ///
  /// The field has the focus. Up and Down move through the commands, and Return runs one. Escape leaves a nested page
  /// and then closes the palette, and the focus returns.
  ///
  /// - Parameters:
  ///   - label: The name for assistive apps.
  ///   - prompt: The text in the empty field.
  ///   - emptyLabel: The text without results.
  ///   - backLabel: The name of the button that leaves a nested page.
  ///   - errorLabel: The text if `search` fails.
  ///   - search: Loads more groups while a person types on the first page. The palette does not filter them again and
  ///     cancels an older search.
  public func cfCommandPalette(
    _ label: LocalizedStringResource? = nil, isPresented: Binding<Bool>, groups: [CfCommandGroup] = [],
    prompt: LocalizedStringResource? = nil, emptyLabel: LocalizedStringResource? = nil,
    backLabel: LocalizedStringResource? = nil, errorLabel: LocalizedStringResource? = nil,
    search: ((String) async throws -> [CfCommandGroup])? = nil
  ) -> some View {
    sheet(isPresented: isPresented) {
      CfCommandPalette(
        label: label.map { Text($0) } ?? Text("Commands", bundle: .module),
        prompt: prompt.map { Text($0) } ?? Text("Search commands", bundle: .module),
        emptyLabel: emptyLabel.map { Text($0) } ?? Text("No results found", bundle: .module),
        backLabel: backLabel.map { Text($0) } ?? Text("Back", bundle: .module),
        errorLabel: errorLabel.map { Text($0) } ?? Text("Could not load the results.", bundle: .module),
        groups: groups, search: search)
    }
  }
}

struct CfCommandPalette: View {
  let label: Text
  let prompt: Text
  let emptyLabel: Text
  let backLabel: Text
  let errorLabel: Text
  let groups: [CfCommandGroup]
  let search: ((String) async throws -> [CfCommandGroup])?

  private enum SearchState { case idle, loading, failed }

  @State private var query = ""
  @State private var page: CfCommand?
  @State private var found: [CfCommandGroup] = []
  @State private var searchState = SearchState.idle
  @State private var activeID: String?
  @FocusState private var isFocused: Bool
  @Environment(\.dismiss) private var dismiss
  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    VStack(spacing: 0) {
      field
      CfHairline()
      ScrollViewReader { proxy in
        ScrollView { list(visibleGroups, active: active) }
          .scrollBounceBehavior(.basedOnSize)
          .onChange(of: activeID) { if let activeID { proxy.scrollTo(activeID) } }
      }
    }
    .foregroundStyle(.cf(\.text))
    .cfPaletteFrame()
    .background(.cf(\.surfaceRaised))
    .cfOnEscape(back)
    .cfReturnsFocus()
    .accessibilityElement(children: .contain)
    .accessibilityLabel(label)
    .task(id: query) { await load() }
  }

  private var visibleGroups: [CfCommandGroup] {
    page.map { $0.groups.filtered(query) } ?? groups.filtered(query) + found
  }

  private var commands: [CfCommand] { visibleGroups.flatMap(\.commands).filter { !$0.isDisabled } }

  private var active: CfCommand? {
    let commands = commands
    return commands.first { $0.id == activeID } ?? commands.first
  }

  private var field: some View {
    HStack(spacing: metrics.space2) {
      if page != nil {
        Button(action: back) {
          Label {
            backLabel
          } icon: {
            Image(systemName: "chevron.backward")
          }
        }
        .buttonStyle(.cfIcon(.ghost, size: .sm))
      } else {
        Image(systemName: "magnifyingglass").foregroundStyle(.cf(\.textMuted)).accessibilityHidden(true)
      }
      TextField(text: $query, prompt: prompt.foregroundStyle(.cf(\.textMuted))) { label }
        .textFieldStyle(.plain)
        .labelsHidden()
        .autocorrectionDisabled()
        .focused($isFocused)
        .defaultFocus($isFocused, true)
        // iOS does not use the default focus.
        .onAppear { isFocused = true }
        // The action keeps old values of the body, so it reads the state.
        .onSubmit { runActive() }
        .onKeyPress(keys: [.upArrow, .downArrow]) { press in
          move(press.key == .downArrow ? 1 : -1)
          return .handled
        }
        .onChange(of: query) { activeID = nil }
      if searchState == .loading { CfSpinner() }
      if !CfPlatform.closesDialogsAtTheBottom {
        Button(action: { dismiss() }) {
          Label {
            Text("Close", bundle: .module)
          } icon: {
            Image(systemName: "xmark")
          }
        }
        .buttonStyle(.cfIcon(.ghost, size: .sm))
      }
    }
    .cfFont(\.fontLg)
    .padding(.horizontal, metrics.space4)
    .frame(minHeight: metrics.controlHeightLg + metrics.space2)
  }

  private func list(_ groups: [CfCommandGroup], active: CfCommand?) -> some View {
    LazyVStack(alignment: .leading, spacing: 0) {
      ForEach(groups) { group in
        Section {
          ForEach(group.commands) { command in
            CfCommandRow(command: command, isActive: command.id == active?.id) { run(command) }
              .onHover { if $0, !command.isDisabled { activeID = command.id } }
              .id(command.id)
          }
        } header: {
          Text(group.title)
            .cfFont(\.fontXs, weight: .semibold)
            .foregroundStyle(.cf(\.textMuted))
            .padding(.horizontal, metrics.space3)
            .padding(.vertical, metrics.space1_5)
            .accessibilityAddTraits(.isHeader)
        }
      }
      if searchState == .failed, page == nil {
        status(errorLabel)
      } else if groups.isEmpty {
        status(searchState == .loading ? Text("Loading", bundle: .module) : emptyLabel)
      }
    }
    .padding(metrics.space2)
  }

  private func status(_ text: Text) -> some View {
    text
      .cfFont(\.fontMd)
      .foregroundStyle(.cf(\.textMuted))
      .frame(maxWidth: .infinity)
      .padding(.vertical, metrics.space8)
  }

  private func runActive() { if let active { run(active) } }

  private func move(_ step: Int) {
    let commands = commands
    guard !commands.isEmpty else { return }
    let index = commands.firstIndex { $0.id == active?.id } ?? 0
    let command = commands[(index + step + commands.count) % commands.count]
    activeID = command.id
    // The focus stays in the field.
    AccessibilityNotification.Announcement(command.title).post()
  }

  private func run(_ command: CfCommand) {
    guard !command.isDisabled else { return }
    if command.groups.isEmpty {
      dismiss()
      command.action()
    } else {
      show(command)
    }
  }

  private func back() { if page == nil { dismiss() } else { show(nil) } }

  private func show(_ command: CfCommand?) {
    page = command
    query = ""
    activeID = nil
    isFocused = true
  }

  /// The task of an older query is canceled.
  private func load() async {
    guard let search, page == nil else { return }
    searchState = .loading
    do {
      try await Task.sleep(for: .milliseconds(query.isEmpty ? 0 : 150))
      found = try await search(query)
      try Task.checkCancellation()
      searchState = .idle
    } catch {
      guard !Task.isCancelled else { return }
      found = []
      searchState = .failed
    }
  }
}

private struct CfCommandRow: View {
  let command: CfCommand
  let isActive: Bool
  let action: () -> Void

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    Button(action: action) {
      HStack(spacing: metrics.space3) {
        if let image = command.systemImage {
          Image(systemName: image).foregroundStyle(.cf(\.textMuted)).frame(width: metrics.icon5)
        }
        VStack(alignment: .leading, spacing: metrics.space0_5) {
          Text(command.title).cfFont(\.fontMd, weight: .medium)
          if let description = command.description {
            Text(description).cfFont(\.fontSm).foregroundStyle(.cf(\.textMuted))
          }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        if let shortcut = command.shortcut { CfKbd(shortcut) }
        if !command.groups.isEmpty {
          Image(systemName: "chevron.forward").cfFont(\.fontXs, weight: .bold).foregroundStyle(
            .cf(\.textMuted))
        }
      }
      .foregroundStyle(.cf(isActive ? \.textStrong : \.text))
      .padding(.horizontal, metrics.space3)
      .padding(.vertical, metrics.space1_5)
      .frame(minHeight: max(metrics.controlHeightMd, metrics.targetSize))
      .background(.cf(\.accentSoft).opacity(isActive ? 1 : 0), in: .rect(cornerRadius: metrics.radiusMd))
      .contentShape(.rect)
      .accessibilityElement(children: .combine)
    }
    .buttonStyle(.plain)
    // The field keeps the focus.
    .focusable(false)
    .disabled(command.isDisabled)
    .opacity(command.isDisabled ? 0.55 : 1)
    .accessibilityAddTraits(isActive ? .isSelected : [])
  }
}
