import CofobDesign
import SwiftUI

struct FieldsetPage: View {
  @State private var street = ""
  @State private var city = ""
  @State private var email = ""
  @State private var phone = ""

  var body: some View {
    Examples(maxWidth: 360) {
      Example("Basic") {
        CfFieldset("Address", description: "We send the invoice to this address.") {
          CfTextField("Street", text: $street).textContentType(.streetAddressLine1)
          CfTextField("City", text: $city).textContentType(.addressCity)
        }
      }
      Example("With an error") {
        CfFieldset("Contact", error: "Enter an email address or a phone number.") {
          CfTextField("Work email", text: $email)
          CfTextField("Phone", text: $phone)
        }
      }
      Example("Disabled") {
        CfFieldset("Custom domain", description: "Your plan has no custom domain.") {
          CfTextField("Domain", text: .constant(""))
          Toggle("Redirect from www", isOn: .constant(false)).toggleStyle(.cfCheckbox())
        }
        .disabled(true)
      }
    }
  }
}
