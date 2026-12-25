import SwiftUI

public enum CfSliderLayout: String, Sendable, CaseIterable {
  case stacked, inline
}

/// A slider with a label and its value. The slider is the stock one in both styles.
public struct CfSlider: View {
  let label: LocalizedStringResource
  @Binding var value: Double
  let range: ClosedRange<Double>
  let step: Double
  let layout: CfSliderLayout
  let showValue: Bool
  let hint: LocalizedStringResource?
  let format: (Double) -> String
  let onCommit: (Double) -> Void

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfPalette) private var palette
  @Environment(\.cfFieldColumns) private var columns
  @Environment(\.layoutDirection) private var layoutDirection

  /// - Parameters:
  ///   - format: The text of the value. Assistive apps say it too.
  ///   - onCommit: Runs at the end of a change.
  public init(
    _ label: LocalizedStringResource, value: Binding<Double>, in range: ClosedRange<Double> = 0...100,
    step: Double = 1, layout: CfSliderLayout = .stacked, showValue: Bool = true,
    hint: LocalizedStringResource? = nil, format: @escaping (Double) -> String = { $0.formatted() },
    onCommit: @escaping (Double) -> Void = { _ in }
  ) {
    self.label = label
    _value = value
    self.range = range
    self.step = step
    self.layout = layout
    self.showValue = showValue
    self.hint = hint
    self.format = format
    self.onCommit = onCommit
  }

  public var body: some View {
    let isInline = layout == .inline || columns != nil
    // `CfFieldLayout` shows the label in its column.
    CfFieldScaffold(
      hint: hint, error: nil, hidesMessage: false, labelHidden: isInline && columns == nil
    ) {
      if isInline {
        HStack(spacing: metrics.space3) {
          if columns == nil { CfFieldLabel(text: label) }
          slider
          if showValue { valueText.frame(minWidth: 4 * metrics.space2, alignment: .trailing) }
        }
      } else {
        slider
      }
    } label: {
      HStack(alignment: .firstTextBaseline, spacing: metrics.space3) {
        CfFieldLabel(text: label)
        if !isInline {
          Spacer(minLength: 0)
          if showValue { valueText }
        }
      }
    }
  }

  private var valueText: some View {
    Text(verbatim: format(value))
      .cfFont(\.fontMd)
      .monospacedDigit()
      .foregroundStyle(.cf(\.textMuted))
      .accessibilityHidden(true)
  }

  private var slider: some View {
    // With `step` the stock slider draws a tick for each step.
    Slider(
      value: Binding {
        value
      } set: {
        change(rules.nearest($0))
      }, in: range
    ) {
      Text(label)
    } onEditingChanged: { isEditing in
      if !isEditing { onCommit(value) }
    }
    .onKeyPress(
      keys: [.leftArrow, .rightArrow, .upArrow, .downArrow, .home, .end], phases: [.down, .repeat],
      action: move
    )
    .labelsHidden()
    .tint(Color(theme.style == .cofob ? palette.accent : palette.accentSolid))
    .controlSize(CfPlatform.controlSize(.md, density: theme.density))
    .accessibilityValue(Text(verbatim: format(value)))
    .accessibilityAdjustableAction { direction in
      change(rules.move(value, by: direction == .increment ? 1 : -1))
      onCommit(value)
    }
    .cfTarget()
  }

  private var rules: CfNumberRules {
    CfNumberRules(min: range.lowerBound, max: range.upperBound, step: step)
  }

  private func change(_ newValue: Double) {
    if newValue != value { value = newValue }
  }

  private func move(_ press: KeyPress) -> KeyPress.Result {
    guard press.modifiers.isDisjoint(with: [.command, .control, .option]) else { return .ignored }
    let forward: KeyEquivalent = layoutDirection == .rightToLeft ? .leftArrow : .rightArrow
    switch press.key {
    case .home: change(range.lowerBound)
    case .end: change(rules.clamp(range.upperBound))
    case forward, .upArrow: change(rules.move(value, by: 1))
    default: change(rules.move(value, by: -1))
    }
    onCommit(value)
    return .handled
  }
}
