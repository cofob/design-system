import SwiftUI

/// The look of a part that opens and closes:
/// `DisclosureGroup("System requirements") {}.disclosureGroupStyle(.cf())`.
///
/// In the `system` style only the arrow of the Mac opens the part, like in other apps.
public struct CfDisclosureStyle: DisclosureGroupStyle {
  let animates: Bool

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics

  public func makeBody(configuration: Configuration) -> some View {
    switch theme.style {
    case .cofob:
      CfDisclosureBody(animates: animates, configuration: configuration)
    case .system:
      DisclosureGroup(isExpanded: configuration.$isExpanded) {
        configuration.content
          .foregroundStyle(.cf(\.textMuted))
          .frame(maxWidth: .infinity, alignment: .leading)
          .padding(.vertical, metrics.space1)
      } label: {
        configuration.label.cfFont(\.fontMd, weight: .medium).foregroundStyle(.cf(\.textStrong))
          .cfTarget()
      }
      .disclosureGroupStyle(.automatic)
      .transaction { if !animates { $0.animation = nil } }
    }
  }
}

extension DisclosureGroupStyle where Self == CfDisclosureStyle {
  public static func cf(animates: Bool = true) -> CfDisclosureStyle { CfDisclosureStyle(animates: animates) }
}

private struct CfDisclosureBody: View {
  let animates: Bool
  let configuration: DisclosureGroupStyleConfiguration

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfIsInAccordion) private var isInAccordion

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      if !isInAccordion { line }
      Button {
        configuration.isExpanded.toggle()
      } label: {
        HStack(spacing: metrics.space4) {
          configuration.label.frame(maxWidth: .infinity, alignment: .leading)
          Image(systemName: "chevron.down")
            .cfFont(\.fontXs, weight: .bold)
            .rotationEffect(.degrees(configuration.isExpanded ? 180 : 0))
            .accessibilityHidden(true)
        }
      }
      .buttonStyle(CfDisclosureButtonStyle())
      .accessibilityValue(
        configuration.isExpanded ? Text("Expanded", bundle: .module) : Text("Collapsed", bundle: .module))
      // The content is not in the tree while it is closed. The clip shape hides it while it opens.
      VStack(alignment: .leading, spacing: 0) {
        if configuration.isExpanded {
          configuration.content
            .foregroundStyle(.cf(\.textMuted))
            .tint(CfColor(token: \.accent))
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.bottom, metrics.space4)
            .transition(.opacity)
        }
      }
      // Leaves space for a focus ring.
      .padding(.horizontal, 8)
      .clipped()
      .padding(.horizontal, -8)
      line
    }
    .cfAnimation(.cfNormal, value: configuration.isExpanded)
    .transaction { if !animates { $0.animation = nil } }
  }

  private var line: some View { Rectangle().fill(.cf(\.border)).frame(height: 1) }
}

private struct CfDisclosureButtonStyle: ButtonStyle {
  func makeBody(configuration: Configuration) -> some View { CfDisclosureButton(label: configuration.label) }
}

private struct CfDisclosureButton: View {
  let label: ButtonStyleConfiguration.Label

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.isFocused) private var isFocused

  var body: some View {
    label
      .cfFont(\.fontMd, weight: .semibold)
      .foregroundStyle(.cf(\.textStrong))
      .multilineTextAlignment(.leading)
      .padding(.vertical, metrics.space4)
      .cfFocusRing(isFocused, cornerRadius: metrics.radiusXs)
      .opacity(isEnabled ? 1 : 0.55)
      // With two elements in its label, a button does not report the focus to assistive apps.
      .accessibilityElement(children: .combine)
      .cfTarget()
      .contentShape(.rect)
      .focusEffectDisabled()
  }
}

extension EnvironmentValues {
  @Entry fileprivate var cfIsInAccordion = false
  @Entry fileprivate var cfAccordion: CfAccordionState?
}

private struct CfAccordionState {
  let open: Set<AnyHashable>
  let set: (AnyHashable, Bool) -> Void
}

/// Several parts that open and close. Without `multiple`, one part closes when another one opens.
public struct CfAccordion<Value: Hashable & Sendable, Content: View>: View {
  let selection: Binding<Set<Value>>?
  let multiple: Bool
  let content: Content

  @State private var ownSelection: Set<Value>
  @Environment(\.cofobTheme) private var theme

  /// - Parameter open: The `id` of the parts that are open at first.
  public init(open: Set<Value> = [], multiple: Bool = false, @ViewBuilder content: () -> Content) {
    selection = nil
    _ownSelection = State(initialValue: open)
    self.multiple = multiple
    self.content = content()
  }

  /// - Parameter selection: The `id` of the open parts.
  public init(selection: Binding<Set<Value>>, multiple: Bool = false, @ViewBuilder content: () -> Content) {
    self.selection = selection
    _ownSelection = State(initialValue: [])
    self.multiple = multiple
    self.content = content()
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Rectangle().fill(.cf(\.border)).frame(height: 1)
      content
    }
    .environment(\.cfIsInAccordion, true)
    .environment(\.cfAccordion, state)
  }

  private var state: CfAccordionState {
    let binding = selection ?? $ownSelection
    return CfAccordionState(open: Set(binding.wrappedValue.map(AnyHashable.init))) { id, isOpen in
      guard let id = id.base as? Value else { return }
      if !isOpen {
        binding.wrappedValue.remove(id)
      } else if multiple {
        binding.wrappedValue.insert(id)
      } else {
        binding.wrappedValue = [id]
      }
    }
  }
}

/// A part of a `CfAccordion`.
public struct CfAccordionItem<Value: Hashable & Sendable, Label: View, Content: View>: View {
  let id: Value
  let label: Label
  let content: Content

  @Environment(\.cfAccordion) private var accordion
  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics

  public init(id: Value, @ViewBuilder content: () -> Content, @ViewBuilder label: () -> Label) {
    self.id = id
    self.label = label()
    self.content = content()
  }

  public init(_ label: LocalizedStringResource, id: Value, @ViewBuilder content: () -> Content)
  where Label == Text {
    self.init(id: id, content: content) { Text(label) }
  }

  public var body: some View {
    let group = DisclosureGroup(
      isExpanded: Binding {
        accordion?.open.contains(id) ?? false
      } set: {
        accordion?.set(id, $0)
      }
    ) {
      content
    } label: {
      label
    }
    .disclosureGroupStyle(.cf())
    if theme.style == .cofob {
      group
    } else {
      group.padding(.vertical, metrics.space2)
      Divider()
    }
  }
}
