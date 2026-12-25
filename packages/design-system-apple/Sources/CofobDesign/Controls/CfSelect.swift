import SwiftUI

/// A field that selects one of a few options with the menu of the OS.
///
/// On an iPhone more than 12 options open as a list in a sheet. For a search in the options use `CfCombobox`.
public struct CfSelect<Value: Hashable & Sendable>: View {
  let label: LocalizedStringResource
  @Binding var selection: Value?
  let groups: [CfOptionGroup<Value>]
  let placeholder: LocalizedStringResource?
  let size: CfControlSize
  let hint: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let required: Bool

  /// - Parameter placeholder: The text of a field without a selection.
  public init(
    _ label: LocalizedStringResource,
    selection: Binding<Value?>,
    options: [CfOption<Value>],
    placeholder: LocalizedStringResource? = nil,
    size: CfControlSize = .md,
    hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil,
    required: Bool = false
  ) {
    self.init(
      label, selection: selection, groups: [CfOptionGroup(options: options)], placeholder: placeholder,
      size: size, hint: hint, error: error, required: required)
  }

  /// Options under titles.
  public init(
    _ label: LocalizedStringResource,
    selection: Binding<Value?>,
    groups: [CfOptionGroup<Value>],
    placeholder: LocalizedStringResource? = nil,
    size: CfControlSize = .md,
    hint: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil,
    required: Bool = false
  ) {
    self.label = label
    _selection = selection
    self.groups = groups
    self.placeholder = placeholder
    self.size = size
    self.hint = hint
    _error = CfFieldError(error)
    self.required = required
  }

  @Environment(\.cofobTheme) private var theme
  @Environment(\.horizontalSizeClass) private var sizeClass
  @State private var isOpen = false

  public var body: some View {
    CfFieldScaffold(hint: hint, error: error) {
      Group {
        if sizeClass == .compact && groups.map(\.options.count).reduce(0, +) > 12 {
          CfFieldButton(size: size, isInvalid: $error, systemImage: symbol) {
            isOpen = true
          } label: {
            value
          }
          .sheet(isPresented: $isOpen) { sheet }
        } else {
          menu
        }
      }
      .cfFieldAccessibility(label, required: required, message: error ?? hint)
      .accessibilityValue(value)
    } label: {
      CfFieldLabel(text: label, required: required)
    }
  }

  private let symbol = "chevron.up.chevron.down"

  private var selected: CfOption<Value>? {
    groups.lazy.flatMap(\.options).first { $0.value == selection }
  }

  private var value: Text {
    if let selected { return Text(selected.label) }
    // The space keeps the height of an empty field.
    return Text(verbatim: placeholder.map { String(localized: $0) } ?? " ").foregroundStyle(.cf(\.textSubtle))
  }

  @ViewBuilder private var menu: some View {
    let menu = Menu {
      ForEach(groups) { group in
        Section {
          // A Picker cannot disable one of its options.
          ForEach(group.options) { option in
            Toggle(
              isOn: Binding {
                selection == option.value
              } set: { _ in
                selection = option.value
              }
            ) {
              option.content
              if let description = option.description { Text(description) }
            }
            .disabled(option.isDisabled)
          }
        } header: {
          if let label = group.label { Text(label) }
        }
      }
    } label: {
      CfFieldButtonLabel(systemImage: symbol) { value }
    }
    .menuStyle(.button)
    .menuIndicator(.hidden)
    switch theme.style {
    case .cofob:
      menu.buttonStyle(CfFieldButtonStyle(size: size, isInvalid: $error)).focusEffectDisabled()
    case .system:
      menu
        .buttonStyle(.bordered)
        .tint(.secondary)
        .foregroundStyle(.cf(\.text))
        .cfFont(size.font)
        .controlSize(CfPlatform.controlSize(size, density: theme.density))
        .cfTarget()
    }
  }

  private var sheet: some View {
    CfOptionSheet(title: label, isPresented: $isOpen) {
      CfOptionList(groups: groups) {
        $0 == selection
      } pick: {
        selection = $0.value
        isOpen = false
      }
    }
  }
}

/// A list of options in a sheet or a popover with a title and a button that closes it.
struct CfOptionSheet<Content: View>: View {
  let title: LocalizedStringResource
  @Binding var isPresented: Bool
  @ViewBuilder let content: Content

  var body: some View {
    NavigationStack {
      List { content }
        .listStyle(.plain)
        .scrollContentBackground(.hidden)
        .background(.cf(\.surfaceRaised))
        .navigationTitle(Text(title))
        .toolbar {
          ToolbarItem(placement: .confirmationAction) {
            Button {
              isPresented = false
            } label: {
              Text("Done", bundle: .module)
            }
          }
        }
        #if os(iOS)
          .navigationBarTitleDisplayMode(.inline)
        #endif
    }
    .presentationDetents([.medium, .large])
  }
}
