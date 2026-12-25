import SwiftUI

extension Animation {
  static let cfFast = cf(CfConstants.easeStandard, CfConstants.durationFast)
  static let cfNormal = cf(CfConstants.easeEmphasized, CfConstants.durationNormal)

  private static func cf(_ curve: [Double], _ milliseconds: Double) -> Animation {
    .timingCurve(curve[0], curve[1], curve[2], curve[3], duration: milliseconds / 1000)
  }
}

extension View {
  /// An animation that Reduce Motion turns off.
  func cfAnimation(_ animation: Animation, value: some Equatable) -> some View {
    modifier(CfAnimation(animation: animation, value: value))
  }
}

private struct CfAnimation<Value: Equatable>: ViewModifier {
  let animation: Animation
  let value: Value

  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  func body(content: Content) -> some View {
    content.animation(reduceMotion ? nil : animation, value: value)
  }
}
