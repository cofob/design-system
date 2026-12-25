import SwiftUI

/// Any number of choices from a list.
public struct CfCheckboxGroup<Value: Hashable & Sendable, Content: View>: View {
  let label: LocalizedStringResource
  @Binding var selection: Set<Value>
  let options: [CfOption<Value>]
  let size: CfControlSize
  let axis: Axis
  let minColumnWidth: Double?
  let description: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let labelHidden: Bool
  let content: Content

  /// - Parameters:
  ///   - minColumnWidth: The smallest width of a column. Vertical options then fill as many columns as there is
  ///     space for.
  ///   - content: Other controls after the options.
  public init(
    _ label: LocalizedStringResource, selection: Binding<Set<Value>>, options: [CfOption<Value>],
    size: CfControlSize = .md, axis: Axis = .vertical, minColumnWidth: Double? = nil,
    description: LocalizedStringResource? = nil, error: LocalizedStringResource? = nil,
    labelHidden: Bool = false, @ViewBuilder content: () -> Content = { EmptyView() }
  ) {
    self.label = label
    _selection = selection
    self.options = options
    self.size = size
    self.axis = axis
    self.minColumnWidth = minColumnWidth
    self.description = description
    _error = CfFieldError(error)
    self.labelHidden = labelHidden
    self.content = content()
  }

  public var body: some View {
    CfChoiceGroup(label: label, description: description, error: error, labelHidden: labelHidden) {
      CfChoiceStack(axis: axis, minColumnWidth: minColumnWidth) {
        ForEach(options) { option in
          Toggle(isOn: isOn(option.value)) { option.choiceLabel }
            .toggleStyle(.cfCheckbox(size: size))
            .disabled(option.isDisabled)
        }
        content
      }
    }
    .environment(\.cfIsInvalid, $error)
  }

  private func isOn(_ value: Value) -> Binding<Bool> {
    Binding {
      selection.contains(value)
    } set: { isOn in
      if isOn { selection.insert(value) } else { selection.remove(value) }
    }
  }
}

/// The label, the description, the choices, and the error of a group.
struct CfChoiceGroup<Content: View>: View {
  let label: LocalizedStringResource
  let description: LocalizedStringResource?
  let error: LocalizedStringResource?
  let labelHidden: Bool
  @ViewBuilder let content: Content

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    CfFieldScaffold(hint: nil, error: error, hidesMessage: false, labelHidden: labelHidden, isGroup: true) {
      VStack(alignment: .leading, spacing: metrics.space2) {
        if let description { CfFieldMessage(description, isError: false) }
        content
      }
    } label: {
      CfFieldLabel(text: label)
    }
    .cfGroupAccessibility(label)
  }
}

/// The choices below each other, in columns, or in lines.
struct CfChoiceStack<Content: View>: View {
  let axis: Axis
  var minColumnWidth: Double?
  @ViewBuilder let content: Content

  @Environment(\.cfMetrics) private var metrics
  @ScaledMetric(relativeTo: .body) private var textScale = 1.0

  var body: some View {
    if axis == .horizontal {
      InlineLayout(gap: metrics.space5, lineGap: metrics.space3, align: .start, justify: .start) { content }
    } else if let minColumnWidth {
      GridLayout(
        columns: nil, minColumnWidth: minColumnWidth * max(1, textScale), gap: metrics.space5,
        rowGap: metrics.space2,
        align: .start
      ) { content }
    } else {
      VStack(alignment: .leading, spacing: metrics.space2) { content }
    }
  }
}
