import SwiftUI

public enum CfStepState: String, Sendable, CaseIterable {
  case complete, current, upcoming, error
}

/// A step of `CfStepper`.
public struct CfStep<ID: Hashable & Sendable>: Identifiable, Sendable {
  public let id: ID
  let label: LocalizedStringResource
  let description: LocalizedStringResource?
  let state: CfStepState?
  let isDisabled: Bool

  /// - Parameter state: The default follows from the position of the current step.
  public init(
    _ label: LocalizedStringResource, id: ID, description: LocalizedStringResource? = nil,
    state: CfStepState? = nil, isDisabled: Bool = false
  ) {
    self.label = label
    self.id = id
    self.description = description
    self.state = state
    self.isDisabled = isDisabled
  }
}

/// Steps in a fixed order, such as a checkout:
///
/// ```swift
/// CfStepper("Checkout", current: step, steps: [CfStep("Address", id: "address"), CfStep("Payment", id: "payment")])
///   .onSelect { step = $0 }
/// ```
///
/// Large text makes the steps vertical. For a number with two buttons use `CfNumberField`.
public struct CfStepper<ID: Hashable & Sendable>: View {
  let label: LocalizedStringResource?
  let current: ID
  let steps: [CfStep<ID>]
  let orientation: Axis
  let completeLabel: LocalizedStringResource?
  let errorLabel: LocalizedStringResource?
  var select: ((ID) -> Void)?

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.dynamicTypeSize) private var textSize

  /// - Parameters:
  ///   - label: The name of the group for assistive apps.
  ///   - completeLabel: The text of a complete step for assistive apps.
  ///   - errorLabel: The text of a failed step for assistive apps.
  public init(
    _ label: LocalizedStringResource? = nil, current: ID, steps: [CfStep<ID>],
    orientation: Axis = .horizontal,
    completeLabel: LocalizedStringResource? = nil, errorLabel: LocalizedStringResource? = nil
  ) {
    self.label = label
    self.current = current
    self.steps = steps
    self.orientation = orientation
    self.completeLabel = completeLabel
    self.errorLabel = errorLabel
  }

  /// Makes the steps buttons.
  public func onSelect(_ action: @escaping (ID) -> Void) -> CfStepper {
    var stepper = self
    stepper.select = action
    return stepper
  }

  public var body: some View {
    let isVertical = orientation == .vertical || textSize.isAccessibilitySize
    let layout =
      isVertical
      ? AnyLayout(VStackLayout(alignment: .leading, spacing: metrics.space3))
      : AnyLayout(HStackLayout(alignment: .top, spacing: 0))
    layout {
      ForEach(Array(steps.enumerated()), id: \.element.id) { index, step in
        let state = Self.state(of: index, in: steps, current: current)
        let face = CfStepFace(
          step: step, number: index + 1, state: state, isVertical: isVertical,
          isLast: index == steps.count - 1)
        Group {
          if let select {
            Button {
              select(step.id)
            } label: {
              face
            }
            .buttonStyle(CfStepButtonStyle())
            .focusEffectDisabled()
            .disabled(step.isDisabled)
          } else {
            face.accessibilityElement(children: .combine)
          }
        }
        .accessibilityValue(spokenState(state))
        .accessibilityAddTraits(step.id == current ? .isSelected : [])
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .cfArea(label.map { Text($0) } ?? Text("Progress", bundle: .module))
  }

  private func spokenState(_ state: CfStepState) -> Text {
    switch state {
    case .complete: completeLabel.map { Text($0) } ?? Text("Completed", bundle: .module)
    case .error: errorLabel.map { Text($0) } ?? Text("Failed", bundle: .module)
    case .current, .upcoming: Text(verbatim: "")
    }
  }

  static func state(of index: Int, in steps: [CfStep<ID>], current: ID) -> CfStepState {
    if let state = steps[index].state { return state }
    let position = steps.firstIndex { $0.id == current } ?? 0
    return index < position ? .complete : index == position ? .current : .upcoming
  }
}

private struct CfStepFace<ID: Hashable & Sendable>: View {
  let step: CfStep<ID>
  let number: Int
  let state: CfStepState
  let isVertical: Bool
  let isLast: Bool

  @Environment(\.cfMetrics) private var metrics
  @ScaledMetric(relativeTo: .body) private var textScale = 1

  var body: some View {
    let size = metrics.space8 * min(textScale, 1.6)
    let layout =
      isVertical
      ? AnyLayout(HStackLayout(alignment: .top, spacing: metrics.space3))
      : AnyLayout(VStackLayout(spacing: metrics.space1))
    layout {
      indicator.frame(width: size, height: size).accessibilityHidden(true)
      VStack(alignment: isVertical ? .leading : .center, spacing: metrics.space0_5) {
        Text(step.label)
          .cfFont(\.fontMd, weight: state == .current || state == .error ? .semibold : .normal)
          .foregroundStyle(.cf(labelColor))
        if let description = step.description {
          Text(description).cfFont(\.fontXs).foregroundStyle(.cf(\.textMuted))
        }
      }
      .multilineTextAlignment(isVertical ? .leading : .center)
      .frame(minHeight: isVertical && step.description == nil ? size : nil)
    }
    .padding(.horizontal, isVertical ? 0 : metrics.space1)
    .frame(
      maxWidth: .infinity, minHeight: isVertical ? metrics.space12 : nil,
      alignment: isVertical ? .topLeading : .top
    )
    .background { if !isLast { line(size: size) } }
  }

  /// The line to the next step.
  private func line(size: Double) -> some View {
    GeometryReader { geometry in
      let color = Rectangle().fill(.cf(state == .complete ? \.accent : \.border))
      if isVertical {
        color
          .frame(width: 1, height: max(0, geometry.size.height - size + metrics.space3))
          .padding(.leading, size / 2)
          .padding(.top, size)
      } else {
        color
          .frame(width: max(0, geometry.size.width - size), height: 1)
          .padding(.leading, (geometry.size.width + size) / 2)
          .padding(.top, size / 2)
      }
    }
  }

  private var indicator: some View {
    ZStack {
      switch state {
      case .complete: Image(systemName: "checkmark")
      case .error: Image(systemName: "exclamationmark")
      case .current, .upcoming: Text(number, format: .number).monospacedDigit()
      }
    }
    .cfFont(\.fontSm, weight: .semibold)
    .minimumScaleFactor(0.5)
    .foregroundStyle(.cf(colors.text))
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .background(.cf(colors.background), in: .circle)
    .overlay { if state == .upcoming { Circle().strokeBorder(.cf(\.borderStrong)) } }
  }

  private var colors: (text: CfColor.Token, background: CfColor.Token) {
    switch state {
    case .complete, .current: (\.accentContrast, \.accent)
    case .error: (\.dangerContrast, \.dangerSolid)
    case .upcoming: (\.textMuted, \.surfaceRaised)
    }
  }

  private var labelColor: CfColor.Token {
    switch state {
    case .current: \.textStrong
    case .error: \.danger
    case .complete, .upcoming: \.textMuted
    }
  }
}

private struct CfStepButtonStyle: ButtonStyle {
  func makeBody(configuration: Configuration) -> some View { Face(configuration: configuration) }

  private struct Face: View {
    let configuration: ButtonStyleConfiguration

    @Environment(\.cfMetrics) private var metrics
    @Environment(\.isFocused) private var isFocused
    @Environment(\.isEnabled) private var isEnabled

    var body: some View {
      configuration.label
        .opacity(!isEnabled ? 0.55 : configuration.isPressed ? 0.7 : 1)
        .cfFocusRing(isFocused, cornerRadius: metrics.radiusMd)
        .cfTarget()
        .contentShape(.rect)
    }
  }
}
