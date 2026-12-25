import CofobDesign
import SwiftUI

struct AlertPage: View {
  @State private var showsAlert = true
  @State private var showsBanner = true
  @State private var domain = ""
  @State private var isInvalid = false
  @FocusState private var isDomainFocused: Bool

  var body: some View {
    Examples {
      Example("Basic") {
        CfAlert("Maintenance on Sunday", message: "The editor is read-only from 02:00 to 04:00.")
      }
      Example("Tones") {
        VStack(alignment: .leading, spacing: 8) {
          CfAlert(message: "The archive has 12 notes.", tone: .neutral)
          CfAlert(message: "A new version is available.", tone: .info)
          CfAlert(message: "Changes saved.", tone: .success)
          CfAlert(message: "The certificate expires in 7 days.", tone: .warning)
          CfAlert(message: "The upload failed.", tone: .danger)
        }
      }
      Example("Icon") {
        CfAlert(
          "Storage is almost full", message: "9.6 GB of 10 GB used.", tone: .warning,
          systemImage: "exclamationmark.triangle")
      }
      Example("Dismissible") {
        if showsAlert {
          CfAlert(
            "Changes saved", message: "The new version is live.", tone: .success
          )
          .onDismiss("Dismiss saved message") { showsAlert = false }
        } else {
          Button("Show alert") { showsAlert = true }.buttonStyle(.cf())
        }
      }
      Example("Page banner") {
        if showsBanner {
          CfAlert(
            message: "The editor is read-only on Sunday from 02:00 to 04:00.", tone: .warning,
            variant: .banner
          )
          .onDismiss("Dismiss banner") { showsBanner = false }
        } else {
          Button("Show banner") { showsBanner = true }.buttonStyle(.cf())
        }
      }
      Example("With an action") {
        CfAlert("Build failed", message: "2 of 214 tests failed.", tone: .danger) {
          Button("Run again") {}.buttonStyle(.cf(.secondary, size: .sm))
        }
      }
      Example("In a form") {
        VStack(alignment: .leading, spacing: 16) {
          if isInvalid {
            CfAlert("The domain was not added", tone: .danger, announces: true) {
              Button("Enter a domain") { isDomainFocused = true }.buttonStyle(.cfLink())
            }
          }
          CfTextField("Domain", text: $domain).focused($isDomainFocused)
          Button("Add domain") { isInvalid = domain.isEmpty }.buttonStyle(.cf())
        }
        .frame(maxWidth: 360)
      }
    }
  }
}
