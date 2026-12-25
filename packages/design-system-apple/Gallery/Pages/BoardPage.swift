import CofobDesign
import SwiftUI

struct BoardPage: View {
  private struct Issue: Identifiable {
    let id: String
    let label: String
    var details = ""
  }

  @State private var tasks = [
    CfBoardColumn(
      "Open", id: "open",
      items: [Issue(id: "tent", label: "Buy a tent"), Issue(id: "map", label: "Print the map")]),
    CfBoardColumn("In progress", id: "active", items: [Issue(id: "train", label: "Book the train")]),
    CfBoardColumn("Done", id: "done", items: []),
  ]
  @State private var issues = [
    CfBoardColumn(
      "Review", id: "review",
      items: [
        Issue(id: "42", label: "Dark theme", details: "Mira, Due on Monday"),
        Issue(id: "57", label: "Faster search", details: "Noor, Due on Friday"),
      ]),
    CfBoardColumn(
      "Released", id: "released",
      items: [Issue(id: "38", label: "Offline mode", details: "Tariq, Since May")]),
  ]
  @State private var german = [
    CfBoardColumn("Offen", id: "offen", items: [Issue(id: "brot", label: "Brot kaufen")]),
    CfBoardColumn("Fertig", id: "fertig", items: []),
  ]
  private let meals = [
    CfBoardColumn("Monday", id: "monday", items: [Issue(id: "soup", label: "Soup")]),
    CfBoardColumn("Tuesday", id: "tuesday", items: [Issue(id: "pasta", label: "Pasta")]),
  ]
  @State private var opened: String?

  var body: some View {
    Examples {
      Example("Basic") {
        CfBoard(
          tasks, label: \.label, emptyLabel: "No tasks", onMove: { tasks = cfMoveBoardItems(tasks, $0) },
          content: { task in Text(task.label) })
      }
      Example("Cards with links") {
        VStack(alignment: .leading, spacing: 16) {
          CfBoard(
            issues, label: \.label, headingLevel: .h3, onOpen: { opened = $0.label },
            onMove: { issues = cfMoveBoardItems(issues, $0) },
            content: { issue in Text(issue.details).cfText(.sm, tone: .muted) })
          Text(opened.map { "Opened: \($0)" } ?? "Nothing opened").cfText(.sm, tone: .muted)
        }
      }
      Example("Without moving") {
        CfBoard(meals, label: \.label) { meal in Text(meal.label) }
      }
      Example("Translated") {
        CfBoard(
          german, label: \.label, emptyLabel: "Keine Aufgaben",
          labels: CfBoardLabels(
            move: { "\($0) verschieben" }, up: "Nach oben", down: "Nach unten", to: { "Nach \($0)" },
            moved: { label, column, position, count in "\(label): \(column), \(position) von \(count)" }),
          onMove: { german = cfMoveBoardItems(german, $0) }, content: { task in Text(task.label) })
      }
    }
  }
}
