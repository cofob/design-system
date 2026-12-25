import SwiftUI

/// The texts of a `CfCombobox` for another language.
public struct CfComboboxLabels: Sendable {
  let clear: LocalizedStringResource
  let loading: LocalizedStringResource
  let loadError: LocalizedStringResource
  let noResults: LocalizedStringResource
  let results: @Sendable (Int) -> LocalizedStringResource
  let remove: @Sendable (String) -> LocalizedStringResource
  let added: @Sendable (String) -> LocalizedStringResource
  let removed: @Sendable (String) -> LocalizedStringResource

  /// - Parameters:
  ///   - loadError: The text after `loadOptions` fails.
  ///   - results: What VoiceOver says after a search.
  public init(
    clear: LocalizedStringResource? = nil,
    loading: LocalizedStringResource? = nil,
    loadError: LocalizedStringResource? = nil,
    noResults: LocalizedStringResource? = nil,
    results: (@Sendable (Int) -> LocalizedStringResource)? = nil,
    remove: (@Sendable (String) -> LocalizedStringResource)? = nil,
    added: (@Sendable (String) -> LocalizedStringResource)? = nil,
    removed: (@Sendable (String) -> LocalizedStringResource)? = nil
  ) {
    self.clear = clear ?? .init("Clear", bundle: .module)
    self.loading = loading ?? .init("Loading", bundle: .module)
    self.loadError = loadError ?? .init("Could not load the options.", bundle: .module)
    self.noResults = noResults ?? .init("No results found", bundle: .module)
    self.results = results ?? { .init("\($0) results", bundle: .module) }
    self.remove = remove ?? { .init("Remove \($0)", bundle: .module) }
    self.added = added ?? { .init("\($0) added", bundle: .module) }
    self.removed = removed ?? { .init("\($0) removed", bundle: .module) }
  }
}

/// A field that searches in its options and selects one or several.
///
/// The options open in a sheet on an iPhone and in a popover on an iPad and a Mac. For a few options use `CfSelect`.
public struct CfCombobox<Value: Hashable & Sendable>: View {
  public typealias Loader = @MainActor (String) async throws -> [CfOption<Value>]

  let label: LocalizedStringResource
  @Binding var selection: [Value]
  let multiple: Bool
  let groups: [CfOptionGroup<Value>]
  let loadOptions: Loader?
  let searchText: Binding<String>?
  let placeholder: LocalizedStringResource?
  let clearable: Bool
  let hint: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let required: Bool
  let labels: CfComboboxLabels

  /// Selects one option.
  ///
  /// - Parameters:
  ///   - options: The options. Use `groups` for options under titles.
  ///   - loadOptions: Loads the options for a search text, for example from a server. A new text cancels the last call.
  ///   - searchText: The text in the search field.
  ///   - placeholder: The text of a field without a selection and of its search field.
  ///   - clearable: Shows a button that removes the selection.
  public init(
    _ label: LocalizedStringResource,
    selection: Binding<Value?>,
    options: [CfOption<Value>] = [],
    groups: [CfOptionGroup<Value>] = [],
    loadOptions: Loader? = nil,
    searchText: Binding<String>? = nil,
    placeholder: LocalizedStringResource? = nil,
    clearable: Bool = false,
    hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil,
    required: Bool = false,
    labels: CfComboboxLabels = CfComboboxLabels()
  ) {
    self.init(
      label: label,
      selection: Binding {
        selection.wrappedValue.map { [$0] } ?? []
      } set: {
        selection.wrappedValue = $0.last
      }, multiple: false, options: options, groups: groups, loadOptions: loadOptions, searchText: searchText,
      placeholder: placeholder, clearable: clearable, hint: hint, error: error, required: required,
      labels: labels)
  }

  /// Selects several options. The array has the order in which they were selected.
  public init(
    _ label: LocalizedStringResource,
    selection: Binding<[Value]>,
    options: [CfOption<Value>] = [],
    groups: [CfOptionGroup<Value>] = [],
    loadOptions: Loader? = nil,
    searchText: Binding<String>? = nil,
    placeholder: LocalizedStringResource? = nil,
    clearable: Bool = false,
    hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil,
    required: Bool = false,
    labels: CfComboboxLabels = CfComboboxLabels()
  ) {
    self.init(
      label: label, selection: selection, multiple: true, options: options, groups: groups,
      loadOptions: loadOptions, searchText: searchText, placeholder: placeholder, clearable: clearable,
      hint: hint, error: error, required: required, labels: labels)
  }

  private init(
    label: LocalizedStringResource, selection: Binding<[Value]>, multiple: Bool, options: [CfOption<Value>],
    groups: [CfOptionGroup<Value>], loadOptions: Loader?, searchText: Binding<String>?,
    placeholder: LocalizedStringResource?, clearable: Bool, hint: LocalizedStringResource?,
    error: LocalizedStringResource?, required: Bool, labels: CfComboboxLabels
  ) {
    self.label = label
    _selection = selection
    self.multiple = multiple
    self.groups = (options.isEmpty ? [] : [CfOptionGroup(options: options)]) + groups
    self.loadOptions = loadOptions
    self.searchText = searchText
    self.placeholder = placeholder
    self.clearable = clearable
    self.hint = hint
    _error = CfFieldError(error)
    self.required = required
    self.labels = labels
  }

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.horizontalSizeClass) private var sizeClass
  /// The space of the arrow at the end.
  @ScaledMetric(relativeTo: .body) private var symbolWidth = 16.0
  @State private var isOpen = false
  @State private var ownSearchText = ""
  /// The selected options, because a new search removes them from the loaded ones.
  @State private var known: [Value: CfOption<Value>] = [:]

  public var body: some View {
    CfFieldScaffold(hint: hint, error: error) {
      if multiple && !selection.isEmpty { chips } else { field }
    } label: {
      CfFieldLabel(text: label, required: required).onTapGesture { isOpen = true }
    }
    .cfOptionPopover(isPresented: $isOpen, isSheet: sizeClass == .compact) {
      CfComboboxPopover(
        title: label, isPresented: $isOpen, searchText: searchText ?? $ownSearchText, groups: groups,
        loadOptions: loadOptions, placeholder: placeholder, labels: labels,
        isSelected: { selection.contains($0) }, pick: pick)
    }
    .onChange(of: isOpen) {
      // The next search starts with an empty field.
      if !isOpen { ownSearchText = "" }
    }
  }

  private var showsClear: Bool { clearable && !selection.isEmpty }

  private var field: some View {
    CfFieldButton(size: .md, isInvalid: $error, systemImage: "chevron.down") {
      isOpen = true
    } label: {
      value.padding(.trailing, showsClear ? metrics.targetSize : 0)
    }
    .cfFieldAccessibility(label, required: required, message: error ?? hint)
    .accessibilityValue(value)
    // The clear button has its own area.
    .contentShape(
      .accessibility, FieldShape(end: showsClear ? metrics.targetSize + metrics.space3 + symbolWidth : 0)
    )
    .overlay(alignment: .trailing) {
      if showsClear {
        clearButton
          .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
          .padding(.trailing, metrics.space3 + symbolWidth)
      }
    }
  }

  private var value: Text {
    if let selected = selection.last { return Text(verbatim: name(selected)) }
    // The space keeps the height of an empty field.
    return Text(verbatim: placeholder.map { String(localized: $0) } ?? " ").foregroundStyle(.cf(\.textSubtle))
  }

  private var chips: some View {
    HStack(spacing: 0) {
      CfChipLayout(gap: metrics.space1) {
        ForEach(selection, id: \.self) { value in
          CfChip(label: name(value), removeLabel: labels.remove(name(value))) { remove(value) }
        }
        Button {
          isOpen = true
        } label: {
          Color.clear.contentShape(.rect)
        }
        .buttonStyle(.plain)
        .frame(height: metrics.targetSize)
        .cfFieldAccessibility(label, required: required, message: error ?? hint)
        .accessibilityValue(Text(selection.count, format: .number))
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      if showsClear { clearButton }
      Image(systemName: "chevron.down").imageScale(.small).foregroundStyle(.cf(\.textMuted))
        .accessibilityHidden(true)
    }
    .modifier(ChipsFace(isInvalid: $error) { isOpen = true })
  }

  private var clearButton: some View {
    CfFieldAction(label: Text(labels.clear), systemImage: "xmark", isLast: false) { selection = [] }
  }

  private func name(_ value: Value) -> String {
    let option = known[value] ?? groups.lazy.flatMap(\.options).first { $0.value == value }
    return option.map { String(localized: $0.label) } ?? "\(value)"
  }

  private func pick(_ option: CfOption<Value>) {
    known[option.value] = option
    if !multiple {
      selection = [option.value]
      isOpen = false
    } else if selection.contains(option.value) {
      remove(option.value)
    } else {
      selection.append(option.value)
      announce(labels.added(name(option.value)))
    }
  }

  private func remove(_ value: Value) {
    selection.removeAll { $0 == value }
    announce(labels.removed(name(value)))
  }

  private func announce(_ text: LocalizedStringResource) {
    AccessibilityNotification.Announcement(String(localized: text)).post()
  }
}

/// The field without a part at its end.
private struct FieldShape: Shape {
  let end: Double

  func path(in rect: CGRect) -> Path {
    Path(CGRect(x: rect.minX, y: rect.minY, width: rect.width - end, height: rect.height))
  }

  var layoutDirectionBehavior: LayoutDirectionBehavior { .mirrors }
}

/// The field around the selected values.
private struct ChipsFace: ViewModifier {
  let isInvalid: Bool
  let action: () -> Void

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    switch theme.style {
    case .cofob:
      content
        .padding(.leading, metrics.space1 - metrics.space3)
        .cfFieldFace(size: .md, isInvalid: isInvalid, isFocused: false, action: action)
    case .system:
      content
        .padding(.horizontal, metrics.space2)
        .background(.fill.quaternary, in: .rect(cornerRadius: metrics.radiusMd))
        .contentShape(.rect)
        .onTapGesture(perform: action)
    }
  }
}

/// The search field and the options.
private struct CfComboboxPopover<Value: Hashable & Sendable>: View {
  let title: LocalizedStringResource
  @Binding var isPresented: Bool
  @Binding var searchText: String
  let groups: [CfOptionGroup<Value>]
  let loadOptions: CfCombobox<Value>.Loader?
  let placeholder: LocalizedStringResource?
  let labels: CfComboboxLabels
  let isSelected: (Value) -> Bool
  let pick: (CfOption<Value>) -> Void

  private enum Loading: Equatable { case active, done, failed }

  @State private var loaded: [CfOption<Value>] = []
  @State private var loading = Loading.active
  @FocusState private var isSearching: Bool

  var body: some View {
    CfOptionSheet(title: title, isPresented: $isPresented) {
      #if os(macOS)
        search
      #endif
      if let message {
        Text(message).cfFont(\.fontSm).foregroundStyle(.cf(\.textMuted)).listRowSeparator(.hidden)
      }
      CfOptionList(groups: visible, selected: isSelected, pick: pick)
    }
    #if os(iOS)
      .searchable(
        text: $searchText, placement: .navigationBarDrawer(displayMode: .always),
        prompt: Text(placeholder ?? title)
      )
      .searchFocused($isSearching)
      // The button that closes the sheet stays during a search.
      .searchPresentationToolbarBehavior(.avoidHidingContent)
    #endif
    .onAppear { isSearching = true }
    .onSubmit(of: .search) { pickFirst() }
    .task(id: searchText) { await load() }
    .onChange(of: announcement) {
      if !searchText.isEmpty, let announcement {
        AccessibilityNotification.Announcement(announcement).post()
      }
    }
  }

  private var search: some View {
    CfSearchField(title, text: $searchText, prompt: placeholder) { _ in pickFirst() }.focused($isSearching)
  }

  private var visible: [CfOptionGroup<Value>] {
    if loadOptions != nil { return loaded.isEmpty ? [] : [CfOptionGroup(options: loaded)] }
    guard !searchText.isEmpty else { return groups }
    return groups.compactMap { group in
      let options = group.options.filter {
        String(localized: $0.label).localizedStandardContains(searchText)
      }
      return options.isEmpty ? nil : CfOptionGroup(label: group.label, options: options)
    }
  }

  private var message: LocalizedStringResource? {
    if loadOptions != nil {
      switch loading {
      case .active: return labels.loading
      case .failed: return labels.loadError
      case .done: break
      }
    }
    return visible.isEmpty ? labels.noResults : nil
  }

  private var announcement: String? {
    if loadOptions != nil && loading == .active { return nil }
    return String(localized: message ?? labels.results(visible.map(\.options.count).reduce(0, +)))
  }

  private func pickFirst() {
    guard !searchText.isEmpty else { return }
    if let first = visible.lazy.flatMap(\.options).first(where: { !$0.isDisabled }) { pick(first) }
  }

  private func load() async {
    guard let loadOptions else { return }
    loading = .active
    // Waits for a pause in typing.
    guard (try? await Task.sleep(for: .milliseconds(250))) != nil else { return }
    do {
      let options = try await loadOptions(searchText)
      guard !Task.isCancelled else { return }
      loaded = options
      loading = .done
    } catch {
      guard !Task.isCancelled else { return }
      loaded = []
      loading = .failed
    }
  }
}

extension View {
  fileprivate func cfOptionPopover(
    isPresented: Binding<Bool>, isSheet: Bool, @ViewBuilder content: @escaping () -> some View
  ) -> some View {
    #if os(macOS)
      let edge: Edge? = .bottom
    #else
      // The OS selects the side with enough space.
      let edge: Edge? = nil
    #endif
    return popover(isPresented: isPresented, arrowEdge: edge) {
      content()
        .frame(minWidth: isSheet ? nil : 320, minHeight: isSheet ? nil : 360)
        .presentationCompactAdaptation(.sheet)
    }
  }
}
