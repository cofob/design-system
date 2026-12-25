import SwiftUI

/// The width of a dialog on a Mac.
public enum CfDialogSize: String, Sendable, CaseIterable {
  case sm, md, lg

  var width: Double {
    switch self {
    case .sm: 380
    case .md: 520
    case .lg: 760
    }
  }
}

/// The content of a stock `sheet` with a title, a text that scrolls, and buttons:
///
/// ```swift
/// .sheet(isPresented: $isOpen) {
///   CfDialog("Rename project", size: .sm) {
///     CfTextField("Name", text: $name)
///   } footer: {
///     Button("Cancel") { isOpen = false }.buttonStyle(.cf(.secondary))
///     Button("Save", action: save).buttonStyle(.cf()).keyboardShortcut(.defaultAction)
///   }
/// }
/// ```
///
/// Escape closes it, and the focus returns to the button that opened it. For a question with two answers, use
/// `cfConfirm`.
public struct CfDialog<Content: View, Footer: View>: View {
  let title: Text
  let description: Text?
  let size: CfDialogSize
  let closeLabel: Text
  let content: Content
  let footer: Footer

  @Environment(\.dismiss) private var dismiss
  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - size: The width on a Mac. An iPad has one width for all sheets, and an iPhone uses the whole width.
  ///   - closeLabel: The name of the button that closes the dialog. A Mac shows it at the bottom if there is no footer.
  ///   - footer: The most important button is the last one.
  public init(
    _ title: LocalizedStringResource, description: LocalizedStringResource? = nil, size: CfDialogSize = .md,
    closeLabel: LocalizedStringResource? = nil, @ViewBuilder content: () -> Content,
    @ViewBuilder footer: () -> Footer = { EmptyView() }
  ) {
    self.title = Text(title)
    self.description = description.map { Text($0) }
    self.size = size
    self.closeLabel = closeLabel.map { Text($0) } ?? Text("Close", bundle: .module)
    self.content = content()
    self.footer = footer()
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      header.padding(metrics.space5)
      ScrollView {
        content
          .frame(maxWidth: .infinity, alignment: .leading)
          .padding(.horizontal, metrics.space5)
          .padding(.bottom, metrics.space5)
      }
      .scrollBounceBehavior(.basedOnSize)
      if hasFooter {
        CfHairline()
        CfInline(gap: .sm, justify: .end) {
          if Footer.self == EmptyView.self {
            Button {
              dismiss()
            } label: {
              closeLabel
            }.buttonStyle(.cf()).keyboardShortcut(.defaultAction)
          } else {
            footer
          }
        }
        .padding(metrics.space4)
      }
    }
    .cfFont(\.fontMd)
    .foregroundStyle(.cf(\.text))
    .cfDialogFrame(width: size.width)
    .background(.cf(\.surfaceRaised))
    .cfOnEscape { dismiss() }
    .cfReturnsFocus()
  }

  private var hasFooter: Bool { Footer.self != EmptyView.self || CfPlatform.closesDialogsAtTheBottom }

  private var header: some View {
    HStack(alignment: .top, spacing: metrics.space4) {
      VStack(alignment: .leading, spacing: metrics.space1) {
        title
          .cfFont(\.fontXl, weight: .semibold)
          .foregroundStyle(.cf(\.textStrong))
          .accessibilityAddTraits(.isHeader)
        description?.foregroundStyle(.cf(\.textMuted))
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      if !CfPlatform.closesDialogsAtTheBottom {
        Button(action: { dismiss() }) {
          Label {
            closeLabel
          } icon: {
            Image(systemName: "xmark")
          }
        }
        .buttonStyle(.cfIcon(.ghost, size: .sm))
      }
    }
  }
}
