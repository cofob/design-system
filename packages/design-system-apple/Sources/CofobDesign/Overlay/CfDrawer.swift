import SwiftUI

extension View {
  /// Shows filters or details next to the content. It is the stock `inspector`: a column on a Mac and an iPad, and a
  /// sheet on an iPhone. The rest of the window stays usable.
  ///
  /// Escape and the close button close it. Put the modifier around the content of the window, not in a scroll view. For
  /// navigation at the other side, use the sidebar of a `NavigationSplitView`.
  ///
  /// - Parameters:
  ///   - closeLabel: The name of the close button for assistive apps.
  ///   - footer: Buttons that stay visible.
  public func cfDrawer(
    _ title: LocalizedStringResource, isPresented: Binding<Bool>, description: LocalizedStringResource? = nil,
    closeLabel: LocalizedStringResource? = nil, @ViewBuilder content: () -> some View,
    @ViewBuilder footer: () -> some View = { EmptyView() }
  ) -> some View {
    modifier(
      CfDrawer(
        title: title, isPresented: isPresented, description: description, closeLabel: closeLabel,
        drawer: content(), footer: footer()))
  }
}

private struct CfDrawer<Drawer: View, Footer: View>: ViewModifier {
  let title: LocalizedStringResource
  @Binding var isPresented: Bool
  let description: LocalizedStringResource?
  let closeLabel: LocalizedStringResource?
  let drawer: Drawer
  let footer: Footer

  func body(content: Content) -> some View {
    content.inspector(isPresented: $isPresented) {
      panel.inspectorColumnWidth(min: 220, ideal: 300, max: 440)
    }
  }

  @ViewBuilder private var panel: some View {
    if Footer.self == EmptyView.self {
      CfPanel(title, description: description) {
        drawer
      } actions: {
        close
      }
    } else {
      CfPanel(title, description: description) {
        drawer
      } actions: {
        close
      } footer: {
        HStack { footer }.frame(maxWidth: .infinity, alignment: .trailing)
      }
    }
  }

  private var close: some View {
    Button {
      isPresented = false
    } label: {
      Label {
        closeLabel.map { Text($0) } ?? Text("Close", bundle: .module)
      } icon: {
        Image(systemName: "xmark")
      }
    }
    .buttonStyle(.cfIcon(.ghost, size: .sm))
    .keyboardShortcut(.cancelAction)
  }
}
