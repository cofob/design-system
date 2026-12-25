import CofobDesign
import SwiftUI

struct IconButtonPage: View {
  @State private var isRefreshing = false
  @State private var isPinned = false

  var body: some View {
    Examples {
      Example("Basic") {
        Button("Add item", systemImage: "plus") {}.buttonStyle(.cfIcon())
      }
      Example("Variants") {
        CfInline(gap: .sm) {
          Button("Add", systemImage: "plus") {}.buttonStyle(.cfIcon(.primary))
          Button("Edit", systemImage: "pencil") {}.buttonStyle(.cfIcon())
          Button("Share", systemImage: "square.and.arrow.up") {}.buttonStyle(.cfIcon(.ghost))
          Button("Delete", systemImage: "trash") {}.buttonStyle(.cfIcon(.danger))
        }
      }
      Example("Tones") {
        CfInline(gap: .sm) {
          Button("Approve", systemImage: "checkmark") {}.buttonStyle(.cfIcon(tone: .success))
          Button("Reject", systemImage: "xmark") {}.buttonStyle(.cfIcon(tone: .danger))
        }
      }
      Example("Sizes") {
        CfInline(gap: .sm) {
          Button("Extra small", systemImage: "plus") {}.buttonStyle(.cfIcon(size: .xs))
          Button("Small", systemImage: "plus") {}.buttonStyle(.cfIcon(size: .sm))
          Button("Medium", systemImage: "plus") {}.buttonStyle(.cfIcon(size: .md))
          Button("Large", systemImage: "plus") {}.buttonStyle(.cfIcon(size: .lg))
        }
      }
      Example("Tooltip and shortcut") {
        CfButtonGroup("Selected objects") {
          Button("Duplicate", systemImage: "square.on.square") {}
            .buttonStyle(.cfIcon())
            .help("Duplicate")
            .keyboardShortcut("d")
          Button("Delete", systemImage: "trash") {}
            .buttonStyle(.cfIcon())
            .help("Delete")
            .keyboardShortcut(.delete)
        }
      }
      Example("Text content") {
        Button {
        } label: {
          Label {
            Text("Bold")
          } icon: {
            Text("B")
          }
        }
        .buttonStyle(.cfIcon())
      }
      Example("Link") {
        Link(destination: .example) { Label("Settings", systemImage: "gearshape") }.buttonStyle(.cfIcon())
      }
      Example("Loading") {
        Button("Refresh", systemImage: "arrow.clockwise") {
          isRefreshing = true
          Task {
            try? await Task.sleep(for: .seconds(2))
            isRefreshing = false
          }
        }
        .buttonStyle(.cfIcon(loading: isRefreshing))
      }
      Example("Toggle") {
        Toggle("Pin note", systemImage: "pin", isOn: $isPinned).toggleStyle(.cfButton(iconOnly: true))
      }
      Example("Count and dot") {
        CfInline {
          Button("Notifications", systemImage: "bell") {}.buttonStyle(.cfIcon()).cfCountBadge(3)
          Button("Inbox", systemImage: "tray") {}.buttonStyle(.cfIcon())
            .cfCountBadge(120, label: "120 unread")
          Button("Messages", systemImage: "message") {}.buttonStyle(.cfIcon()).cfDotBadge()
        }
      }
    }
  }
}
