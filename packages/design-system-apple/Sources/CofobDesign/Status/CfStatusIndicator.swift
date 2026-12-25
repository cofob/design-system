import SwiftUI

/// The state of a service or a task: `CfStatusIndicator("Operational", tone: .success)`.
///
/// The dot is decorative, so the text must name the state.
public struct CfStatusIndicator: View {
  let text: LocalizedStringResource
  let tone: CfTone
  let animated: Bool

  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @ScaledMetric(relativeTo: .body) private var dotSize = 10

  /// - Parameter animated: A pulse, for a state that changes now. Reduce Motion turns it off.
  public init(_ text: LocalizedStringResource, tone: CfTone = .neutral, animated: Bool = false) {
    self.text = text
    self.tone = tone
    self.animated = animated
  }

  public var body: some View {
    HStack(alignment: .firstTextBaseline, spacing: dotSize * 0.8) {
      Circle()
        .fill(.cf(color))
        .frame(width: dotSize, height: dotSize)
        .background { if animated && !reduceMotion { CfPulse(color: color) } }
        // Centers the dot on the first line.
        .alignmentGuide(.firstTextBaseline) { [dotSize] in $0[VerticalAlignment.center] + dotSize * 0.45 }
        .accessibilityHidden(true)
      Text(text).foregroundStyle(.cfRow(\.text))
    }
  }

  private var color: CfColor.Token { tone == .neutral ? \.textSubtle : tone.text }
}

private struct CfPulse: View {
  let color: CfColor.Token

  var body: some View {
    CfRepeating(animation: .easeOut(duration: 1.6)) { isLarge in
      Circle()
        .fill(.cf(color))
        .scaleEffect(isLarge ? 2.2 : 1)
        .opacity(isLarge ? 0 : 0.5)
    }
  }
}
