import SwiftUI

/// The label, the control, and the message of a field. It announces a new error.
///
/// In `CfFieldLayout` the label is at the start of the line.
struct CfFieldScaffold<Label: View, Control: View, Footer: View>: View {
  let hint: LocalizedStringResource?
  let error: LocalizedStringResource?
  let showsFooter: Bool
  /// The control has the message as its hint. A stock slider of the Mac ignores a hint.
  let hidesMessage: Bool
  let labelHidden: Bool
  /// The control has more than one line, so the label needs more space.
  let isGroup: Bool
  /// The number of controls next to each other.
  let controlCount: Int
  @ViewBuilder let control: Control
  @ViewBuilder let label: Label
  /// Content after the message, such as a counter.
  @ViewBuilder let footer: Footer

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfFieldColumns) private var columns
  @Environment(\.cfHidesLabels) private var hidesLabels
  @Environment(\.cofobTheme) private var theme
  #if os(iOS)
    @ScaledMetric(relativeTo: .body) private var capHeight = 11.0
  #endif

  init(
    hint: LocalizedStringResource?, error: LocalizedStringResource?, showsFooter: Bool = false,
    hidesMessage: Bool = true, labelHidden: Bool = false, isGroup: Bool = false, controlCount: Int = 1,
    @ViewBuilder control: () -> Control, @ViewBuilder label: () -> Label,
    @ViewBuilder footer: () -> Footer = { EmptyView() }
  ) {
    self.hint = hint
    self.error = error
    self.showsFooter = showsFooter
    self.hidesMessage = hidesMessage
    self.labelHidden = labelHidden
    self.isGroup = isGroup
    self.controlCount = controlCount
    self.control = control()
    self.label = label()
    self.footer = footer()
  }

  var body: some View {
    Group {
      if let columns, !labelHidden, !(columns.isNarrow && controlCount > 2) {
        let isTrailing = theme.style == .system && CfPlatform.alignsLabelsToControls
        HStack(alignment: .firstTextBaseline, spacing: metrics.space3) {
          label
            .multilineTextAlignment(isTrailing ? .trailing : .leading)
            .frame(width: columns.labelWidth, alignment: isTrailing ? .trailing : .leading)
          VStack(alignment: .leading, spacing: metrics.space1_5) { controlAndMessage }
            #if os(iOS)
              .alignmentGuide(.firstTextBaseline) { control in
                // The baseline of a stock slider or date picker is its upper edge.
                let baseline = control[.firstTextBaseline]
                return baseline > capHeight + 1 && baseline < control.height
                  ? baseline : control[.cfControl] + capHeight / 2
              }
            #endif
            .frame(maxWidth: .infinity, alignment: .leading)
        }
      } else {
        VStack(alignment: .leading, spacing: isGroup ? metrics.space3 : metrics.space1_5) {
          if !labelHidden && !hidesLabels { label }
          controlAndMessage
        }
      }
    }
    .layoutValue(key: CfFillsColumns.self, value: true)
    .cfAnnounces(error)
  }

  @ViewBuilder private var controlAndMessage: some View {
    control
      // Only this field shows the error, and only this field has a label in the column.
      .environment(\.cfFormError, nil)
      .environment(\.cfFieldColumns, nil)
      .environment(\.cfHidesLabels, false)
      .alignmentGuide(.cfControl) { $0[VerticalAlignment.center] }
    if message != nil || showsFooter {
      HStack(alignment: .firstTextBaseline, spacing: metrics.space2) {
        if let message { CfFieldMessage(message, isError: error != nil).accessibilityHidden(hidesMessage) }
        if showsFooter { footer }
      }
    }
  }

  private var message: LocalizedStringResource? { error ?? hint }
}

extension EnvironmentValues {
  /// The visible labels are above the first row of a list. The controls keep their names.
  @Entry var cfHidesLabels = false
}

extension VerticalAlignment {
  private enum Control: AlignmentID {
    static func defaultValue(in context: ViewDimensions) -> CGFloat { context[VerticalAlignment.center] }
  }

  /// The middle of the control of a field, without its label and its message.
  static let cfControl = VerticalAlignment(Control.self)
}

/// The visible label of a field. The control has the same text as its name.
struct CfFieldLabel: View {
  let text: LocalizedStringResource
  var required = false

  var body: some View {
    Text(required ? "\(Text(text)) *" : "\(Text(text))")
      .cfFont(\.fontMd, weight: .semibold)
      .foregroundStyle(.cf(\.textStrong))
      .fixedSize(horizontal: false, vertical: true)
      .accessibilityHidden(true)
  }
}

extension View {
  /// The name and the description of a control for assistive apps.
  func cfFieldAccessibility(
    _ label: LocalizedStringResource, required: Bool = false, message: LocalizedStringResource?
  ) -> some View {
    accessibilityLabel(required ? Text("\(Text(label)), required", bundle: .module) : Text(label))
      .accessibilityHint(message.map { Text($0) } ?? Text(verbatim: ""))
  }

  /// The name of a group of controls. The controls keep their own names.
  func cfGroupAccessibility(_ label: LocalizedStringResource, required: Bool = false) -> some View {
    accessibilityElement(children: .contain)
      .accessibilityLabel(required ? Text("\(Text(label)), required", bundle: .module) : Text(label))
  }
}
