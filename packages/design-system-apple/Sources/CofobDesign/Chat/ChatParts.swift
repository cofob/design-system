import SwiftUI

/// Two grids of dots on the color of the canvas.
struct ChatCanvas: View {
  var body: some View {
    Canvas { context, size in
      for (step, offset, color) in [(28.0, 0.25, \.chatDot), (36.0, 0.75, \.chatDotSoft)]
        as [(Double, Double, CfColor.Token)]
      {
        var dots = Path()
        for x in stride(from: step * offset, to: size.width, by: step) {
          for y in stride(from: step * offset, to: size.height, by: step) {
            dots.addEllipse(in: CGRect(x: x, y: y, width: 2.5, height: 2.5))
          }
        }
        context.fill(dots, with: .style(.cf(color)))
      }
    }
    .background(.cf(\.chatCanvas))
    .accessibilityHidden(true)
  }
}

/// A date, an event, or the line above the new messages.
struct ChatLine: View {
  let text: Text
  var isUnread = false

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    text
      .cfFont(\.fontXs, weight: isUnread ? .semibold : .normal)
      .foregroundStyle(.cf(isUnread ? \.accent : \.textMuted))
      .multilineTextAlignment(.center)
      .padding(.horizontal, metrics.space3)
      .padding(.vertical, metrics.space1)
      .frame(maxWidth: isUnread ? .infinity : nil)
      .background(.cf(isUnread ? \.accentSoft : \.surfaceRaised), in: .rect(cornerRadius: metrics.radiusLg))
      .frame(maxWidth: .infinity)
  }
}

/// The names of the people who write now.
struct ChatTyping: View {
  let text: LocalizedStringResource

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    HStack(spacing: metrics.space2) {
      TypingDots()
      Text(text).cfFont(\.fontXs).foregroundStyle(.cf(\.textMuted))
    }
    .padding(.horizontal, metrics.space3)
    .padding(.vertical, metrics.space1)
    .background(.cf(\.surfaceRaised), in: .capsule)
    .accessibilityElement(children: .combine)
    .onAppear { AccessibilityNotification.Announcement(String(localized: text)).post() }
  }
}

private struct TypingDots: View {
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @Environment(\.cfRepeats) private var repeats

  var body: some View {
    TimelineView(.animation(paused: reduceMotion || !repeats)) { timeline in
      let time = timeline.date.timeIntervalSinceReferenceDate / 1.2
      HStack(spacing: 3) {
        ForEach(0..<3, id: \.self) { index in
          let phase = (time - Double(index) * 0.15).truncatingRemainder(dividingBy: 1)
          Circle().frame(width: 5, height: 5)
            .opacity(reduceMotion || !repeats ? 0.6 : 1 - 0.7 * abs(phase * 2 - 1))
        }
      }
    }
    .foregroundStyle(.cf(\.textMuted))
    .accessibilityHidden(true)
  }
}
