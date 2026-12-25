import CofobDesign
import SwiftUI

struct PasswordInputPage: View {
  @State private var password = ""
  @State private var newPassword = ""
  @State private var oldPassword = ""
  @State private var key = "cf-example-key"
  @State private var passphrase = ""
  @State private var email = ""
  @State private var accountPassword = ""
  @State private var sizes = ["", "", ""]

  var body: some View {
    Examples(maxWidth: 360) {
      Example("Basic") {
        CfPasswordInput("Password", text: $password)
      }
      Example("New password") {
        CfPasswordInput(
          "New password", text: $newPassword, hint: "At least 12 characters.", required: true, autofill: .new)
      }
      Example("With an error") {
        CfPasswordInput("Current password", text: $oldPassword, error: "The password is not correct.")
      }
      Example("Label of the button") {
        CfPasswordInput("API key", text: $key, autofill: .off, toggleLabel: "Show API key")
      }
      Example("Controlled") {
        CfPasswordInput("Passphrase", text: $passphrase, autofill: .new)
        Text(passphrase.count < 12 ? "Too short" : "Long enough")
      }
      Example("Sign in") {
        CfTextField("Email", text: $email, required: true).textContentType(.username)
          #if os(iOS)
            .keyboardType(.emailAddress)
          #endif
        CfPasswordInput("Password", text: $accountPassword, required: true)
        Button("Sign in") {}.buttonStyle(.cf())
      }
      Example("Sizes") {
        CfPasswordInput("Small", text: $sizes[0], size: .sm)
        CfPasswordInput("Medium", text: $sizes[1], size: .md)
        CfPasswordInput("Large", text: $sizes[2], size: .lg)
      }
    }
  }
}
