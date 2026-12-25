#if os(iOS)
  import SwiftUI

  extension View {
    /// The width of a pane of a horizontal `CfSplitter`. A drag of the line changes the value, and a new value moves the
    /// line. To save the size, use `@SceneStorage`.
    public func cfPaneWidth(_ width: Binding<Double>, in range: ClosedRange<Double> = 40...10_000)
      -> some View
    {
      containerValue(\.cfPaneSize, CfPaneSize(size: width, range: range))
    }

    /// The height of a pane of a vertical `CfSplitter`, like `cfPaneWidth(_:in:)`.
    public func cfPaneHeight(_ height: Binding<Double>, in range: ClosedRange<Double> = 40...10_000)
      -> some View
    {
      containerValue(\.cfPaneSize, CfPaneSize(size: height, range: range))
    }
  }

  private struct CfPaneSize {
    let size: Binding<Double>
    let range: ClosedRange<Double>
  }

  extension ContainerValues {
    @Entry fileprivate var cfPaneSize: CfPaneSize?
  }

  struct CfTouchSplitter<Content: View>: View {
    let axis: Axis
    let content: Content

    /// The sizes of panes without a binding.
    @State private var changed: [Int: Double] = [:]

    var body: some View {
      Group(subviews: content) { views in
        GeometryReader { geometry in
          let sizes = CfSplitterSizes(
            views.indices.map { pane(views[$0], $0) },
            total: axis == .horizontal ? geometry.size.width : geometry.size.height)
          let layout =
            axis == .horizontal ? AnyLayout(HStackLayout(spacing: 0)) : AnyLayout(VStackLayout(spacing: 0))
          layout {
            ForEach(views.indices, id: \.self) { index in
              views[index]
                .frame(
                  maxWidth: axis == .horizontal ? nil : .infinity,
                  maxHeight: axis == .horizontal ? .infinity : nil
                )
                .frame(
                  width: axis == .horizontal ? sizes.current[index] : nil,
                  height: axis == .horizontal ? nil : sizes.current[index],
                  // A pane that is too large for its place loses its end.
                  alignment: .topLeading
                )
                .clipped()
              if index < views.count - 1 {
                let pane = sizes.pane(ofLine: index)
                CfSplitterLine(
                  axis: axis, label: views[pane].containerValues.cfPaneLabel,
                  isBefore: pane == index, range: sizes.range(of: pane), current: sizes.current[pane]
                ) { size in
                  if let binding = views[pane].containerValues.cfPaneSize?.size {
                    binding.wrappedValue = size
                  } else {
                    changed[pane] = size
                  }
                }
                .zIndex(1)
              }
            }
          }
        }
      }
    }

    private func pane(_ view: Subview, _ index: Int) -> CfSplitterSizes.Pane {
      if let pane = view.containerValues.cfPaneSize {
        return .init(size: pane.size.wrappedValue, range: pane.range)
      }
      return .init(
        size: changed[index], range: view.containerValues.cfPaneMinimum...10_000, isFlexible: true)
    }
  }

  private struct CfSplitterLine: View {
    let axis: Axis
    let label: LocalizedStringResource?
    /// The line is after its pane.
    let isBefore: Bool
    let range: ClosedRange<Double>
    let current: Double
    let resize: (Double) -> Void

    @Environment(\.cfMetrics) private var metrics
    @Environment(\.layoutDirection) private var direction
    @FocusState private var isFocused: Bool
    @State private var start: Double?
    /// A double tap restores it.
    @State private var initial: Double?

    var body: some View {
      let isActive = isFocused || start != nil
      let isHorizontal = axis == .horizontal
      Rectangle()
        .fill(.cf(isActive ? \.focus : \.border))
        .frame(
          width: isHorizontal ? CfSplitterSizes.line : nil, height: isHorizontal ? nil : CfSplitterSizes.line
        )
        .overlay {
          Capsule()
            .fill(.cf(isActive ? \.focus : \.borderStrong))
            .frame(width: isHorizontal ? 4 : 32, height: isHorizontal ? 32 : 4)
        }
        .overlay {
          Color.clear
            .frame(width: isHorizontal ? 44 : nil, height: isHorizontal ? nil : 44)
            // The whole line, and 44 pt around the handle, so that the panes keep most of their edges.
            .contentShape(LineShape(axis: axis))
            .contentShape(.accessibility, .rect)
            .onTapGesture(count: 2) { if let initial { set(initial) } }
            .gesture(drag)
            .onAppear { initial = current }
            .focusable()
            .focused($isFocused)
            .focusEffectDisabled()
            .onKeyPress(
              keys: [.leftArrow, .rightArrow, .upArrow, .downArrow, .home, .end], phases: [.down, .repeat],
              action: press
            )
            .accessibilityElement()
            .accessibilityLabel(
              label.map { Text("Resize \(String(localized: $0))", bundle: .module) }
                ?? Text("Resize", bundle: .module)
            )
            .accessibilityValue(
              Text(current / max(range.upperBound, 1), format: .percent.precision(.fractionLength(0)))
            )
            .accessibilityAdjustableAction { set(current + ($0 == .increment ? 32 : -32)) }
        }
    }

    private var drag: some Gesture {
      DragGesture(minimumDistance: 2, coordinateSpace: .global)
        .onChanged { value in
          let first = start ?? current
          start = first
          let distance = axis == .horizontal ? value.translation.width : value.translation.height
          set(first + distance * sign)
        }
        .onEnded { _ in start = nil }
    }

    /// The change of the pane for a move to the right or down.
    private var sign: Double {
      let isMirrored = axis == .horizontal && direction == .rightToLeft
      return isBefore != isMirrored ? 1 : -1
    }

    private func press(_ press: KeyPress) -> KeyPress.Result {
      switch (press.key, axis) {
      case (.leftArrow, .horizontal), (.upArrow, .vertical): set(current - 16 * sign)
      case (.rightArrow, .horizontal), (.downArrow, .vertical): set(current + 16 * sign)
      case (.home, _): set(range.lowerBound)
      case (.end, _): set(range.upperBound)
      default: return .ignored
      }
      return .handled
    }

    private func set(_ size: Double) { resize(min(max(size, range.lowerBound), range.upperBound)) }
  }

  private struct LineShape: Shape {
    let axis: Axis

    func path(in rect: CGRect) -> Path {
      let isHorizontal = axis == .horizontal
      let line = isHorizontal ? rect.insetBy(dx: 14, dy: 0) : rect.insetBy(dx: 0, dy: 14)
      let handle = CGRect(x: rect.midX - 22, y: rect.midY - 22, width: 44, height: 44)
      return Path { path in
        path.addRect(line)
        path.addRect(handle)
      }
    }
  }
#endif
