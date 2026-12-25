import SwiftUI

public enum CfCardVariant: String, Sendable, CaseIterable {
  case `default`, elevated, outlined
}

public enum CfCardPadding: String, Sendable, CaseIterable {
  case none, sm, md, lg

  func value(_ metrics: CfMetrics) -> Double {
    switch self {
    case .none: 0
    case .sm: metrics.space3
    case .md: metrics.space5
    case .lg: metrics.space8
    }
  }
}

/// A box around one object:
///
/// ```swift
/// CfCard {
///   Text("4.2 GB of 10 GB used.")
/// } header: {
///   Text("Storage").cfHeading(.h3, size: .sm)
/// } footer: {
///   Button("Upgrade") {}.buttonStyle(.cf(size: .sm))
/// }
/// ```
///
/// With a destination or `onOpen`, the whole card is one button, so put no controls in it. In a stock `Form` use
/// `GroupBox`.
public struct CfCard<Content: View, Header: View, Footer: View>: View {
  let label: LocalizedStringResource?
  let variant: CfCardVariant
  let padding: CfCardPadding
  let destination: URL?
  var action: (() -> Void)?
  let content: Content
  let header: Header
  let footer: Footer

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.openURL) private var openURL

  /// - Parameter label: The name of the group for assistive apps, if the card has no heading.
  public init(
    _ label: LocalizedStringResource? = nil, variant: CfCardVariant = .default, padding: CfCardPadding = .md,
    destination: URL? = nil,
    @ViewBuilder content: () -> Content, @ViewBuilder header: () -> Header = { EmptyView() },
    @ViewBuilder footer: () -> Footer = { EmptyView() }
  ) {
    self.label = label
    self.variant = variant
    self.padding = padding
    self.destination = destination
    self.content = content()
    self.header = header()
    self.footer = footer()
  }

  /// Runs an action for a press on the card.
  public func onOpen(_ action: @escaping () -> Void) -> CfCard {
    var card = self
    card.action = action
    return card
  }

  public var body: some View {
    if let open {
      Button(action: open) { parts }
        .buttonStyle(CfCardButtonStyle(variant: variant))
        .focusEffectDisabled()
        .accessibilityRemoveTraits(destination == nil ? [] : .isButton)
        .accessibilityAddTraits(destination == nil ? [] : .isLink)
    } else {
      parts.modifier(CfCardFace(variant: variant)).cfArea(label.map { Text($0) })
    }
  }

  private var open: (() -> Void)? {
    if let destination { return { openURL(destination) } }
    return action
  }

  private var parts: some View {
    VStack(alignment: .leading, spacing: metrics.space5) {
      header
      content
      footer
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .padding(padding.value(metrics))
  }
}

private struct CfCardFace: ViewModifier {
  let variant: CfCardVariant
  var isHovered = false
  var isPressed = false

  @Environment(\.cfMetrics) private var metrics

  func body(content: Content) -> some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusXl)
    content
      .background {
        shape.fill(.cf(background))
          .cfShadow(variant == .outlined ? .none : variant == .elevated || isHovered ? .md : .xs)
      }
      .overlay {
        if variant != .elevated {
          shape.strokeBorder(.cf(variant == .outlined || isHovered ? \.borderStrong : \.border))
        }
      }
  }

  private var background: CfColor.Token {
    isPressed ? \.surfaceMuted : variant == .outlined ? \.transparent : \.surfaceRaised
  }
}

private struct CfCardButtonStyle: ButtonStyle {
  let variant: CfCardVariant

  func makeBody(configuration: Configuration) -> some View {
    CfCardButton(variant: variant, configuration: configuration)
  }
}

private struct CfCardButton: View {
  let variant: CfCardVariant
  let configuration: ButtonStyleConfiguration

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isFocused) private var isFocused
  @State private var isHovered = false

  var body: some View {
    configuration.label
      .multilineTextAlignment(.leading)
      .modifier(CfCardFace(variant: variant, isHovered: isHovered, isPressed: configuration.isPressed))
      // Not on a card without an action, because a single control in it would get this size for assistive apps.
      .contentShape(.rect(cornerRadius: metrics.radiusXl))
      .cfFocusRing(isFocused, cornerRadius: metrics.radiusXl)
      .cfAnimation(.cfFast, value: isHovered)
      .onHover { isHovered = $0 }
  }
}
