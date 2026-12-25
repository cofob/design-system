import CofobDesign
import SwiftUI

struct FieldListPage: View {
  private struct Pair: Identifiable {
    let id = UUID()
    var first = ""
    var second = ""
    var isSecret = false
  }

  @State private var links = [
    Pair(first: "Blog", second: "https://example.com"), Pair(first: "Code", second: "https://example.org"),
  ]
  @State private var variables = [
    Pair(first: "PORT", second: "8080"), Pair(first: "API_TOKEN", second: "example", isSecret: true),
  ]
  @State private var guests = [Pair(first: "Mira", second: "mira@example.com")]
  @State private var sent = "nothing"
  @State private var redirects = [Pair(first: "/old", second: "/new"), Pair(first: "news", second: "/blog")]
  @State private var phones = [Pair(first: "+49 30 123456")]

  var body: some View {
    Examples {
      Example("Basic") {
        CfFieldList(
          "Links", items: $links,
          labels: CfFieldListLabels(add: "Add link", item: { "Link \($0)" })
        ) {
          Pair()
        } row: { $link in
          CfTextField("Name", text: $link.first)
          CfTextField("Address", text: $link.second)
        }
      }
      Example("Column widths") {
        CfFieldList(
          "Variables", items: $variables, columns: [.flexible(2), .flexible(3), .auto], labelHidden: true,
          labels: CfFieldListLabels(add: "Add variable", item: { "Variable \($0)" })
        ) {
          Pair()
        } row: { $variable in
          CfTextField("Name", text: $variable.first)
          CfTextField("Value", text: $variable.second)
          Toggle("Secret", isOn: $variable.isSecret).toggleStyle(.cfCheckbox())
        }
        Text("Names: \(variables.map(\.first).joined(separator: ", "))")
      }
      Example("Limit and form") {
        CfForm(onSubmit: { sent = guests.map(\.first).joined(separator: ", ") }) { submit in
          CfFieldList(
            "Guests", items: $guests, max: 3, description: "Up to 3.",
            labels: CfFieldListLabels(add: "Add guest")
          ) {
            Pair()
          } row: { $guest in
            CfTextField("Name", text: $guest.first)
            CfTextField("Email", text: $guest.second)
          }
          Button("Send", action: submit).buttonStyle(.cf())
        }
        Text("Sent: \(sent)")
      }
      Example("With errors") {
        CfFieldList("Redirects", items: $redirects, error: "Correct one redirect.") {
          Pair()
        } row: { $redirect in
          CfTextField(
            "From", text: $redirect.first,
            error: redirect.first == "news" ? "Start with a slash." : nil)
          CfTextField("To", text: $redirect.second)
        }
        .frame(maxWidth: 360)
      }
      Example("Translated") {
        CfFieldList(
          "Telefonnummern", items: $phones,
          labels: CfFieldListLabels(
            add: "Nummer hinzufügen", item: { "Nummer \($0)" }, remove: { "\($0) entfernen" },
            removed: { "\($0) entfernt" })
        ) {
          Pair()
        } row: { $phone in
          CfTextField("Telefon", text: $phone.first)
        }
      }
    }
  }
}
