import SwiftUI

extension Animation {
  static let cfFast = cf(CfConstants.easeStandard, CfConstants.durationFast)
  package static let cfNormal = cf(CfConstants.easeEmphasized, CfConstants.durationNormal)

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

extension EnvironmentValues {
  /// False in a test that takes images.
  @Entry package var cfRepeats = true
}

/// Repeats the change between two states of its content. Reduce Motion shows the first state.
///
/// `repeatForever()` would also repeat the first move of the view to its place on the page.
struct CfRepeating<Content: View>: View {
  let animation: Animation
  var autoreverses = false
  var isActive = true
  @ViewBuilder let content: (_ isEnd: Bool) -> Content

  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @Environment(\.cfRepeats) private var repeats

  var body: some View {
    if isActive && repeats && !reduceMotion {
      PhaseAnimator([false, true], content: content) { $0 || autoreverses ? animation : nil }
        // A new place of the view on the page is not a part of the animation.
        .geometryGroup()
    } else {
      content(false)
    }
  }
}
