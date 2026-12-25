import SwiftUI

/// The spinner inside a control. It has the color of the text.
struct CfSpinner: View {
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @ScaledMetric(relativeTo: .body) private var size = 14
  @State private var isTurning = false

  var body: some View {
    Circle()
      .inset(by: 1)
      .trim(from: 0, to: 0.75)
      .stroke(.foreground, lineWidth: 2)
      .rotationEffect(.degrees(isTurning ? 360 : 0))
      .frame(width: size, height: size)
      .animation(
        reduceMotion ? nil : .linear(duration: 0.7).repeatForever(autoreverses: false), value: isTurning
      )
      .onAppear { isTurning = true }
      .accessibilityHidden(true)
  }
}
