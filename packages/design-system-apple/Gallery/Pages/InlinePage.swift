import CofobDesign
import SwiftUI

struct InlinePage: View {
  @State private var isWeekly = false
  @State private var step = ""

  var body: some View {
    Examples {
      Example("Basic") {
        CfInline(gap: .sm) {
          Button("Save") {}.buttonStyle(.cf())
          Button("Cancel") {}.buttonStyle(.cf(.secondary))
        }
      }
      Example("Toolbar") {
        CfInline(justify: .between) {
          Text("3 files selected")
          CfInline(gap: .sm) {
            Button("Move") {}.buttonStyle(.cf(.secondary))
            Button("Download") {}.buttonStyle(.cf())
          }
        }
      }
      Example("Alignment") {
        CfInline(align: .baseline) {
          Text("Version 2.1").cfHeading(.h3)
          Text("20 July 2026").cfText(tone: .muted)
        }
      }
      Example("List") {
        CfInline(gap: .sm) {
          Text("Design")
          Text("Code")
          Text("Music")
        }
      }
      Example("Equal height") {
        CfInline(gap: .xs, align: .stretch) {
          Box("Draft", padding: 16, fillsHeight: true)
          Box("Published\n20 July 2026", padding: 16, fillsHeight: true)
        }
      }
      Example("No wrap") {
        HStack(spacing: 8) {
          Toggle("Send a weekly summary of the changes to all project members", isOn: $isWeekly)
            .toggleStyle(.cfSwitch())
          Button("Edit") {}.buttonStyle(.cf(.secondary, size: .sm))
        }
      }
      Example("Field and button") {
        HStack(alignment: .bottom, spacing: 8) {
          CfTextField("New step", text: $step)
          Button("Add") {}.buttonStyle(.cf(.secondary))
        }
      }
    }
  }
}
