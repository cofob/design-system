import SwiftUI

extension View {
  /// The focus ring of the design system around a control with own drawing. Hide the ring of the OS with
  /// `focusEffectDisabled()`.
  public func cfFocusRing(_ isFocused: Bool, cornerRadius: Double) -> some View {
    modifier(CfFocusRing(isFocused: isFocused, cornerRadius: cornerRadius))
  }
}

private struct CfFocusRing: ViewModifier {
  let isFocused: Bool
  let cornerRadius: Double

  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    let outset = metrics.focusOffset + metrics.focusWidth
    content.overlay {
      if isFocused {
        RoundedRectangle(cornerRadius: cornerRadius + outset)
          .strokeBorder(.cf(\.focus), lineWidth: metrics.focusWidth)
          .padding(-outset)
          .allowsHitTesting(false)
      }
    }
  }
}
