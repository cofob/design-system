import CofobDesign
import SwiftUI

struct PollPage: View {
  @State private var day: Set<String> = []
  @State private var food: Set = ["bread", "fruit"]
  @State private var color: Set<String> = []
  @State private var drink: Set<String> = []

  var body: some View {
    Examples {
      Example("Basic") {
        CfPoll(
          "When do we meet?",
          options: [
            CfPollOption("saturday", "Saturday", votes: 4), CfPollOption("sunday", "Sunday", votes: 2),
          ],
          selection: $day)
      }
      Example("Several answers") {
        CfPoll(
          "What do you bring?",
          options: [
            CfPollOption("bread", "Bread", votes: 1), CfPollOption("fruit", "Fruit", votes: 3),
            CfPollOption("tea", "Tea"),
          ], selection: $food, isMultiple: true)
      }
      Example("Closed") {
        CfPoll(
          "Which color for the door?",
          options: [CfPollOption("green", "Green", votes: 9), CfPollOption("blue", "Blue", votes: 3)],
          selection: $color, isClosed: true)
      }
      Example("Controlled and translated") {
        CfPoll(
          "Tee oder Kaffee?",
          options: [CfPollOption("tee", "Tee", votes: 2), CfPollOption("kaffee", "Kaffee", votes: 5)],
          selection: $drink,
          labels: CfPollLabels(vote: "Abstimmen", change: "Stimme ändern", closed: "Beendet") {
            "Stimmen: \($0)"
          })
        Text("Vote: \(drink.first ?? "none")").cfText()
      }
    }
  }
}
