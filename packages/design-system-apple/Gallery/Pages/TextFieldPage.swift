import CofobDesign
import SwiftUI

struct TextFieldPage: View {
  @State private var name = ""
  @State private var email = ""
  @State private var website = "example"
  @State private var sizes = ["", "", ""]
  @State private var price = ""
  @State private var slug = "field-notes"
  @State private var code = ""
  @State private var codeError: LocalizedStringResource?
  @State private var title = ""

  var body: some View {
    Examples(maxWidth: 360) {
      Example("Basic") {
        CfTextField("Name", text: $name)
      }
      Example("Hint and required") {
        CfTextField(
          "Email", text: $email, prompt: "name@example.com", hint: "We only use this for replies.",
          required: true
        )
        .textContentType(.emailAddress)
        #if os(iOS)
          .keyboardType(.emailAddress)
        #endif
      }
      Example("With an error") {
        CfTextField("Website", text: $website, error: "Enter a full URL.")
          #if os(iOS)
            .keyboardType(.URL)
          #endif
      }
      Example("Sizes") {
        CfTextField("Small", text: $sizes[0], size: .sm)
        CfTextField("Medium", text: $sizes[1], size: .md)
        CfTextField("Large", text: $sizes[2], size: .lg)
      }
      Example("Icon and unit") {
        CfTextField("Price", text: $price) {
          Image(systemName: "creditcard").accessibilityHidden(true)
        } trailing: {
          Text("EUR")
        }
        #if os(iOS)
          .keyboardType(.decimalPad)
        #endif
      }
      Example("Controlled") {
        CfTextField("Address", text: $slug)
        Text("example.com/\(slug)").foregroundStyle(.cf(\.textMuted))
      }
      Example("Validation on submit") {
        CfTextField("Code", text: $code, error: codeError).textContentType(.oneTimeCode)
        Button("Confirm") {
          codeError = code.isEmpty ? "Enter the code from the email." : nil
        }
        .buttonStyle(.cf())
      }
      Example("Character counter") {
        CfTextField(
          "Title", text: $title, hint: "Shown in search results.", maxLength: 60, showCount: true,
          countLabel: "Title characters left"
        )
      }
      Example("Disabled") {
        CfTextField("Name", text: .constant("cofob")).disabled(true)
      }
    }
  }
}
