#if os(macOS)
  import SwiftUI

  extension View {
    /// The width of a pane of an `HSplitView`. A drag of the line changes the value, and a new value moves the line.
    ///
    /// The stock split view ignores the ideal size of a pane. To save the size, use `@SceneStorage`. The pane without
    /// this modifier takes the space that remains.
    public func cfPaneWidth(_ width: Binding<Double>, in range: ClosedRange<Double> = 40...10_000)
      -> some View
    {
      modifier(CfPaneSize(axis: .horizontal, size: width, range: range))
    }

    /// The height of a pane of a `VSplitView`, like `cfPaneWidth(_:in:)`.
    public func cfPaneHeight(_ height: Binding<Double>, in range: ClosedRange<Double> = 40...10_000)
      -> some View
    {
      modifier(CfPaneSize(axis: .vertical, size: height, range: range))
    }
  }

  private struct CfPaneSize: ViewModifier {
    let axis: Axis
    @Binding var size: Double
    let range: ClosedRange<Double>

    /// The pane has this fixed size until the line is there.
    @State private var target: Double?
    @State private var current = 0.0

    init(axis: Axis, size: Binding<Double>, range: ClosedRange<Double>) {
      self.axis = axis
      _size = size
      self.range = range
      _target = State(initialValue: size.wrappedValue)
    }

    func body(content: Content) -> some View {
      let limits = target.map { min(max($0, range.lowerBound), range.upperBound) }.map { $0...$0 } ?? range
      content
        .frame(
          minWidth: axis == .horizontal ? limits.lowerBound : nil,
          maxWidth: axis == .horizontal ? limits.upperBound : .infinity,
          minHeight: axis == .vertical ? limits.lowerBound : nil,
          maxHeight: axis == .vertical ? limits.upperBound : .infinity
        )
        .onGeometryChange(for: Double.self) {
          axis == .horizontal ? $0.size.width : $0.size.height
        } action: {
          current = $0
          if target == nil { size = $0 }
        }
        .onChange(of: size) { if abs(size - current) > 1 { target = size } }
        .task(id: target) {
          // The split view moves its line in the next layout.
          guard target != nil, (try? await Task.sleep(for: .milliseconds(50))) != nil else { return }
          target = nil
        }
    }
  }
#endif
