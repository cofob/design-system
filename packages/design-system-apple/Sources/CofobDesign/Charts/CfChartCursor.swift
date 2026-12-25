import Accessibility
import SwiftUI

/// A chart that a person reads place by place, with the pointer, a finger, the arrow keys, or an assistive app.
struct CfChartCursor<Descriptor: AXChartDescriptorRepresentable>: ViewModifier {
  let label: Text
  /// The text of the place for assistive apps.
  let value: Text
  /// The data for the audio graph.
  let descriptor: Descriptor?
  /// The index of the place, also without a cursor.
  let index: Int
  let count: Int
  /// The cursor goes away with the pointer and with the focus.
  let isTemporary: Bool
  /// Moves the cursor to a place. `nil` removes it.
  let move: (Int?) -> Void
  /// The place at a part of the width.
  let place: (Double) -> Int

  @FocusState private var isFocused: Bool
  @State private var width = 1.0
  @Environment(\.layoutDirection) private var direction

  func body(content: Content) -> some View {
    content
      .contentShape(.rect)
      .onGeometryChange(for: Double.self) {
        $0.size.width
      } action: {
        width = $0
      }
      .focusable()
      .focused($isFocused)
      .focusEffectDisabled()
      .cfFocusRing(isFocused, cornerRadius: 1)
      .onKeyPress(keys: [.leftArrow, .rightArrow, .upArrow, .downArrow, .home, .end], action: press)
      .onChange(of: isFocused) {
        if isTemporary { move(isFocused ? index : nil) }
      }
      .onContinuousHover { phase in
        guard isTemporary else { return }
        switch phase {
        case .active(let point): move(to: point)
        case .ended: move(isFocused ? index : nil)
        }
      }
      .cfScrub { point in
        if let point {
          move(to: point)
        } else if isTemporary, !CfPlatform.hasPointer {
          move(nil)
        }
      }
      .accessibilityRepresentation {
        let slider = Slider(
          value: Binding {
            Double(index)
          } set: {
            move(min(count - 1, max(0, Int($0.rounded()))))
          },
          in: 0...Double(max(1, count - 1)), step: 1
        ) { label }
        .accessibilityValue(value)
        if let descriptor { slider.accessibilityChartDescriptor(descriptor) } else { slider }
      }
  }

  private func move(to point: CGPoint) {
    let part = min(1, max(0, point.x / max(1, width)))
    move(place(direction == .rightToLeft ? 1 - part : part))
  }

  private func press(_ press: KeyPress) -> KeyPress.Result {
    guard press.modifiers.isDisjoint(with: [.command, .option, .control]) else { return .ignored }
    let back: KeyEquivalent = direction == .rightToLeft ? .rightArrow : .leftArrow
    let next =
      switch press.key {
      case .home: 0
      case .end: count - 1
      case back, .downArrow: index - 1
      default: index + 1
      }
    move(min(count - 1, max(0, next)))
    return .handled
  }
}
