import CofobDesign
import SwiftUI

struct FieldPage: View {
  @State private var release = Date(timeIntervalSince1970: 1_785_585_600)
  @State private var start = Date(timeIntervalSince1970: 1_785_585_600)
  @State private var guests = "12"
  @State private var link = "https://example.com/i/4f2a"

  var body: some View {
    Examples(maxWidth: 360) {
      Example("Basic") {
        CfField("Release date") {
          DatePicker("Release date", selection: $release, displayedComponents: .date)
        }
      }
      Example("Hint and required") {
        CfField("Start time", hint: "In your time zone.", required: true) {
          DatePicker("Start time", selection: $start, displayedComponents: .hourAndMinute)
        }
      }
      Example("With an error") {
        CfField("Guests", error: "Enter a number from 1 to 8.") {
          CfTextField("Guests", text: $guests, labelHidden: true)
        }
      }
      Example("With a button") {
        CfField("Invite link") {
          HStack(spacing: 8) {
            CfTextField("Invite link", text: $link, labelHidden: true)
            Button("Reset") { link = "https://example.com/i/4f2a" }.buttonStyle(.cf(.secondary))
          }
        }
      }
    }
  }
}
