import SwiftUI

/// A list in a `CfProse`. Each view inside is an item. Use `CfProseItem` for an item with several parts:
///
/// ```swift
/// CfProseList(ordered: true) {
///   CfProseItem {
///     Text("Prepare the server.")
///     CfProseList { Text("Install the updates.") }
///   }
///   Text("Start the service.")
/// }
/// ```
public struct CfProseList<Content: View>: View {
  let ordered: Bool
  let start: Int
  let content: Content

  @Environment(\.cfProseLevel) private var level

  /// - Parameter start: The number of the first item.
  public init(ordered: Bool = false, start: Int = 1, @ViewBuilder content: () -> Content) {
    self.ordered = ordered
    self.start = start
    self.content = content()
  }

  public var body: some View {
    CfProseStack(space: 0.375) {
      Group(subviews: content) { items in
        ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
          HStack(alignment: .firstTextBaseline, spacing: 0) {
            CfProseItemMarker(
              number: ordered ? start + index : nil, level: level, isDone: item.containerValues.cfProseTask)
            item.frame(maxWidth: .infinity, alignment: .leading)
          }
        }
      }
    }
    .environment(\.cfProseLevel, level + 1)
    .modifier(CfProseSpace(top: level > 0 ? 0.375 : 1))
  }
}

/// An item with several parts in a `CfProseList`.
public struct CfProseItem<Content: View>: View {
  let content: Content

  public init(@ViewBuilder content: () -> Content) { self.content = content() }

  public var body: some View { CfProseStack(space: 0.375) { content } }
}

extension View {
  /// Shows a box in place of the marker of an item in a `CfProseList`. A person cannot change it.
  public func cfProseTask(_ isDone: Bool) -> some View { containerValue(\.cfProseTask, isDone) }
}

extension ContainerValues {
  @Entry fileprivate var cfProseTask: Bool?
}

extension EnvironmentValues {
  /// The number of lists around a part.
  @Entry fileprivate var cfProseLevel = 0
}

struct CfProseItemMarker: View {
  /// The width of the column, in sizes of the font.
  static let width = 1.625

  let number: Int?
  let level: Int
  let isDone: Bool?

  @Environment(\.cfProseEm) private var em

  var body: some View {
    Group {
      if let isDone {
        Image(systemName: isDone ? "checkmark.square.fill" : "square")
          .foregroundStyle(.cf(isDone ? \.accent : \.borderStrong))
          .accessibilityLabel(isDone ? Text("Done", bundle: .module) : Text("Not done", bundle: .module))
      } else if let number {
        Text(verbatim: "\(number).").fixedSize()
      } else {
        Text(verbatim: ["•", "◦"].indices.contains(level) ? ["•", "◦"][level] : "▪").accessibilityHidden(true)
      }
    }
    .foregroundStyle(.cf(\.textMuted))
    .padding(.trailing, em * 0.5)
    .frame(minWidth: em * Self.width, alignment: .trailing)
  }
}
