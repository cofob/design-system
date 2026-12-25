import CofobDesign
import SwiftUI

struct KbdPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfInline(gap: .xs, align: .baseline) {
          Text("Press")
          CfKbd("Esc")
          Text("to close.")
        }
      }
      Example("Key combination") { CfKbd("Ctrl", "Shift", "P") }
      Example("Keys of the platform") { CfKbd(KeyboardShortcut("p", modifiers: [.command, .shift])) }
      Example("Key sequence") { CfKbd("G", "N", separator: "then") }
      Example("Spoken label") {
        CfInline(gap: .sm) {
          CfKbd("⇪", label: "Caps Lock")
          CfKbd("⌘", ".", label: "Command and period")
        }
      }
      Example("Shortcut list") {
        CfDescriptionList(layout: .sideBySide()) {
          LabeledContent("Search") { CfKbd("Ctrl", "K") }
          LabeledContent("Save") { CfKbd("Ctrl", "S") }
        }
      }
    }
  }
}
