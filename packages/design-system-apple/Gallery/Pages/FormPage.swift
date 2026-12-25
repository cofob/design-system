import CofobDesign
import SwiftUI

struct FormPage: View {
  @State private var slug = "field notes"
  @State private var slugErrors: [String: LocalizedStringResource] = [:]
  @State private var email = "mira@example.com"
  @State private var emailErrors: [String: LocalizedStringResource] = [:]
  @State private var pending = false
  @State private var nickname = "mira"
  @State private var plan: String?
  @State private var terms = false

  var body: some View {
    Examples(maxWidth: 360) {
      Example("Basic") {
        CfForm(errors: slugErrors) {
          slugErrors = slug.contains(" ") ? ["slug": "Remove the spaces."] : [:]
        } content: { submit in
          CfTextField("Project address", text: $slug, required: true).cfFormField("slug", value: slug)
          Button("Create", action: submit).buttonStyle(.cf())
        }
      }
      Example("Errors from a server") {
        CfForm(errors: emailErrors, pending: pending, onSubmit: register) { submit in
          CfTextField("Email", text: $email, required: true).cfFormField("email", value: email)
          Button(pending ? "Creating account" : "Create account", action: submit).buttonStyle(.cf())
        }
      }
      Example("Error summary") {
        CfForm(
          errors: [
            "nickname": "Enter another nickname. This one is taken.", "plan": "Select a plan.",
            "terms": "Accept the terms.",
          ], summary: "Correct these fields", onSubmit: {}
        ) { submit in
          CfTextField("Nickname", text: $nickname).cfFormField("nickname", value: nickname)
          CfRadioGroup(
            "Plan", selection: $plan,
            options: [CfOption("Free", value: "free"), CfOption("Team", value: "team")]
          )
          .cfFormField("plan", value: plan)
          Toggle("I accept the terms", isOn: $terms).toggleStyle(.cfCheckbox())
            .cfFormField("terms", value: terms)
          Button("Join", action: submit).buttonStyle(.cf())
        }
      }
    }
  }

  private func register() {
    pending = true
    Task {
      try? await Task.sleep(for: .milliseconds(600))
      emailErrors = email == "mira@example.com" ? ["email": "This address has an account."] : [:]
      pending = false
    }
  }
}
