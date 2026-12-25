import CofobDesign
import SwiftUI

struct StepperPage: View {
  @State private var checkout = "address"
  @State private var order = "details"

  var body: some View {
    Examples {
      Example("Basic") {
        CfStepper(
          "Site setup", current: "domain",
          steps: [
            CfStep("Account", id: "account"), CfStep("Domain", id: "domain"), CfStep("Review", id: "review"),
          ])
      }
      Example("Vertical") {
        CfStepper(
          "Delivery", current: "sent",
          steps: [
            CfStep("Packed", id: "packed", description: "14 July"),
            CfStep("Sent", id: "sent", description: "15 July"),
            CfStep("Delivered", id: "delivered", description: "Expected on 17 July"),
          ], orientation: .vertical, completeLabel: "Done")
      }
      Example("Failed step") {
        CfStepper(
          "Release", current: "test",
          steps: [
            CfStep("Build", id: "build"),
            CfStep("Test", id: "test", description: "2 tests failed", state: .error),
            CfStep("Deploy", id: "deploy"),
          ], errorLabel: "Not passed")
      }
      Example("Controlled") {
        VStack(alignment: .leading, spacing: 16) {
          CfStepper(
            "Checkout", current: checkout,
            steps: [
              CfStep("Address", id: "address"), CfStep("Payment", id: "payment"),
              CfStep("Confirm", id: "confirm"),
            ]
          )
          .onSelect { checkout = $0 }
          Text("Current step: \(checkout)")
        }
      }
      Example("Disabled step") {
        CfStepper(
          "Order", current: order,
          steps: [
            CfStep("Plan", id: "plan"), CfStep("Details", id: "details"),
            CfStep("Summary", id: "summary", isDisabled: true),
          ]
        )
        .onSelect { order = $0 }
      }
    }
  }
}
