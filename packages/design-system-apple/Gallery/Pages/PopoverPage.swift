import CofobDesign
import SwiftUI

/// A button that opens a popover.
private struct PopoverButton<Content: View, Label: View>: View {
  var edge = Edge.bottom
  @ViewBuilder let content: Content
  @ViewBuilder let label: Label
  @State private var isOpen = false

  var body: some View {
    Button {
      isOpen.toggle()
    } label: {
      label
    }
    .popover(isPresented: $isOpen, arrowEdge: edge) { content.cfPopoverContent() }
  }
}

struct PopoverPage: View {
  @State private var isOpen = false

  var body: some View {
    Examples {
      Example("Basic") {
        PopoverButton {
          VStack(alignment: .leading, spacing: 12) {
            Text("4.2 GB of 10 GB used.")
            Link("Manage storage", destination: .example).buttonStyle(.cfLink())
          }
        } label: {
          Text("Storage details")
        }
        .buttonStyle(.cf(.secondary))
      }
      Example("Placement") {
        CfInline(gap: .sm) {
          PopoverButton(edge: .top) {
            Text("Above the button")
          } label: {
            Text("Top")
          }
          PopoverButton(edge: .trailing) {
            Text("After the button")
          } label: {
            Text("Right")
          }
          PopoverButton(edge: .bottom) {
            Text("Below the button")
          } label: {
            Text("Bottom")
          }
          PopoverButton(edge: .leading) {
            Text("Before the button")
          } label: {
            Text("Left")
          }
        }
        .buttonStyle(.cf(.secondary))
      }
      Example("Custom trigger") {
        PopoverButton {
          Text("Only you can see drafts.")
        } label: {
          Label("About drafts", systemImage: "info.circle")
        }
        .buttonStyle(.cfIcon())
      }
      Example("Controlled") {
        VStack(alignment: .leading, spacing: 12) {
          Text(isOpen ? "Open" : "Closed")
          Button("Share") { isOpen.toggle() }
            .buttonStyle(.cf(.secondary))
            .popover(isPresented: $isOpen, arrowEdge: .bottom) {
              Button("Copy link") { isOpen = false }.buttonStyle(.cf()).cfPopoverContent()
            }
        }
      }
      Example("Trigger label") {
        PopoverButton {
          Text("Two links do not work.")
        } label: {
          Text(verbatim: "2")
        }
        .buttonStyle(.cf(.secondary))
        .accessibilityLabel("Show 2 warnings")
      }
    }
  }
}

/// The OS decides about the place and the delay of a tooltip.
struct TooltipPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        Button("Archive note", systemImage: "archivebox") {}
          .buttonStyle(.cfIcon())
          .cfTooltip("Archived notes stay searchable")
      }
      Example("Shortcut") {
        Button("Search", systemImage: "magnifyingglass") {}
          .buttonStyle(.cfIcon())
          .keyboardShortcut("f")
          .cfTooltip("Search", shortcut: KeyboardShortcut("f"))
      }
    }
  }
}
