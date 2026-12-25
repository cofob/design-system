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
    /// The size that the pane just let go.
    @State private var released: Double?
    @State private var tries = 0
    @State private var current = 0.0

    init(axis: Axis, size: Binding<Double>, range: ClosedRange<Double>) {
      self.axis = axis
      _size = size
      self.range = range
      _target = State(initialValue: size.wrappedValue)
    }

    func body(content: Content) -> some View {
      let limits = target.map(clamp).map { $0...$0 } ?? range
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
          guard target == nil else { return }
          if let released, tries < 5, abs($0 - clamp(released)) > 1, NSEvent.pressedMouseButtons == 0 {
            // The split view did not move its line yet and gave each pane the same size.
            tries += 1
            target = released
          } else {
            size = $0
          }
        }
        .onChange(of: size) {
          guard abs(size - current) > 1 else { return }
          tries = 0
          target = size
        }
        .task(id: target) {
          guard let target, (try? await Task.sleep(for: .milliseconds(50 << tries))) != nil else { return }
          released = target
          self.target = nil
        }
        .task(id: released) {
          guard released != nil, (try? await Task.sleep(for: .milliseconds(500))) != nil else { return }
          released = nil
        }
    }

    private func clamp(_ size: Double) -> Double { min(max(size, range.lowerBound), range.upperBound) }
  }
#endif
