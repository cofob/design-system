import SwiftUI

extension View {
  /// Shows filters or details next to the content. It is the stock `inspector`: a column on a Mac and an iPad, and a
  /// sheet on an iPhone. The rest of the window stays usable.
  ///
  /// Escape and the close button close it. A window can have several drawers, and shows one at a time. Put the
  /// modifier around the content of the window, not in a scroll view. For navigation at the other side, use the
  /// sidebar of a `NavigationSplitView`.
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

  @Namespace private var id
  @Environment(\.cfIsInDrawer) private var isInDrawer
  /// The drawers that are inside of the content of this one.
  @State private var inner: [CfDrawerEntry] = []
  /// The drawer that opened last. It stays visible while the column closes.
  @State private var current: Namespace.ID?

  func body(content: Content) -> some View {
    let entry = CfDrawerEntry(id: id, isPresented: isPresented, binding: $isPresented, panel: AnyView(panel))
    // One inspector for all drawers. The window lays itself out without end and ends the app if a stock `inspector` with
    // another one inside of its content opens, and the scroll bars are always visible.
    if isInDrawer {
      content.transformPreference(CfDrawerEntries.self) { $0.append(entry) }
    } else {
      let entries = inner + [entry]
      let presented = entries.filter(\.isPresented).map(\.id)
      content
        .environment(\.cfIsInDrawer, true)
        .onPreferenceChange(CfDrawerEntries.self) { inner = $0 }
        .inspector(
          isPresented: Binding {
            !presented.isEmpty
          } set: { isPresented in
            if !isPresented { for entry in entries { entry.binding.wrappedValue = false } }
          }
        ) {
          // Each panel is a new view. Escape would else keep the action of the panel before.
          ForEach(entries.filter { $0.id == current }, id: \.id) { $0.panel }
            .inspectorColumnWidth(min: 220, ideal: 300, max: 440)
        }
        .onChange(of: presented, initial: true) { old, new in
          guard let opened = new.first(where: { old == new || !old.contains($0) }) else { return }
          current = opened
          for entry in entries where entry.id != opened && entry.isPresented {
            entry.binding.wrappedValue = false
          }
        }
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

/// A drawer for the drawer around it. It is always a new value, because the panel can have other content.
private struct CfDrawerEntry: Equatable {
  let id: Namespace.ID
  let isPresented: Bool
  let binding: Binding<Bool>
  let panel: AnyView

  static func == (one: CfDrawerEntry, other: CfDrawerEntry) -> Bool { false }
}

private struct CfDrawerEntries: PreferenceKey {
  static var defaultValue: [CfDrawerEntry] { [] }

  static func reduce(value: inout [CfDrawerEntry], nextValue: () -> [CfDrawerEntry]) { value += nextValue() }
}

extension EnvironmentValues {
  @Entry fileprivate var cfIsInDrawer = false
}
