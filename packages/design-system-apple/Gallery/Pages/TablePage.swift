import CofobDesign
import SwiftUI

struct TablePage: View {
  struct Row: Identifiable {
    let name: String
    var value = ""
    var number = 0
    var id: String { name }
  }

  private let packages = [
    Row(name: "CSS", value: "18 KB"), Row(name: "React", value: "24 KB"), Row(name: "Svelte", value: "21 KB"),
  ]
  private let limits = [
    Row(name: "Upload size", value: "5 MB"), Row(name: "Requests per minute", value: "60"),
  ]
  private let costs = [Row(name: "Storage", value: "€1,112.40"), Row(name: "Traffic", value: "€94.05")]
  private let ports = [
    Row(name: "SSH", number: 22), Row(name: "DNS", number: 53), Row(name: "HTTP", number: 80),
    Row(name: "HTTPS", number: 443), Row(name: "PostgreSQL", number: 5432), Row(name: "Redis", number: 6379),
    Row(name: "Prometheus", number: 9090),
  ]
  private let services = [
    Row(name: "search", value: "Finds pages by their text"), Row(name: "mail", value: "Sends the invoices"),
  ]
  private let states = [
    Row(name: "search", value: "Running"), Row(name: "mail", value: "Degraded"),
    Row(name: "images", value: "Running"),
  ]
  private let queue = [
    Row(name: "Import", number: 4), Row(name: "Backup", number: 12), Row(name: "Report", number: 1),
  ]

  @State private var branches = [Row(name: "main", value: "Live"), Row(name: "search", value: "Failed")]
  @State private var current: String? = "mail"
  @State private var order: [KeyPathComparator<Row>] = []

  var body: some View {
    Examples {
      Example("Basic") {
        Table(packages) {
          TableColumn("Package") { row in title(row, "Size") }
          TableColumn("Size", value: \.value)
        }
        .cfTable("Package sizes", rows: packages.count)
      }
      Example("Compact") {
        Table(limits) {
          TableColumn("Limit") { row in title(row, "Value") }
          TableColumn("Value", value: \.value)
        }
        .cfTable("Server limits", striped: false, rows: limits.count)
        .environment(\.cofobTheme.density, .dense)
      }
      Example("Numbers") {
        Table(costs) {
          TableColumn("Item") { row in title(row, "Price") }
          TableColumn("Price") { row in Text(row.value).monospacedDigit() }.alignment(.trailing)
        }
        .cfTable("Costs", rows: costs.count)
      }
      Example("Details and controls") {
        Table(services) {
          TableColumn("Service") { row in
            CfTableTitle(row.name, description: Text(row.value)) {
              LabeledContent("Actions") { restart(row) }
            }
          }
          TableColumn("Actions") { row in restart(row) }
        }
        .cfTable("Services", rows: services.count)
      }
      Example("Status and actions") {
        Table(branches) {
          TableColumn("Branch") { row in
            CfTableTitle(row.name) {
              LabeledContent("Status") { status(row) }
              LabeledContent("Actions") { delete(row) }
            }
          }
          TableColumn("Status") { row in status(row) }
          TableColumn("Actions") { row in delete(row) }
        }
        .cfTable("Deployments", rows: branches.count)
      }
      Example("Current row") {
        Table(states, selection: $current) {
          TableColumn("Service") { row in title(row, "Status") }
          TableColumn("Status", value: \.value)
        }
        .cfTable("Services", rows: states.count)
      }
      Example("Maximum height") {
        Table(ports) {
          TableColumn("Service") { row in
            CfTableTitle(row.name) { LabeledContent("Port", value: "\(row.number)") }
          }
          TableColumn("Port") { row in Text(verbatim: "\(row.number)").monospacedDigit() }.alignment(
            .trailing)
        }
        .cfTable("Ports")
        .exampleHeight(224, touch: 224)
      }
      Example("Controlled sorting") {
        VStack(alignment: .leading, spacing: 12) {
          Table(queue.sorted(using: order), sortOrder: $order) {
            TableColumn("Task") { row in
              CfTableTitle(row.name) { LabeledContent("Minutes", value: "\(row.number)") }
            }
            TableColumn("Minutes", value: \.number) { row in Text(verbatim: "\(row.number)").monospacedDigit()
            }
            .alignment(.trailing)
          }
          .cfTable("Queue", rows: queue.count)
          Button("Queue order") { order = [] }.buttonStyle(.cf(.secondary, size: .sm))
        }
      }
    }
  }

  private func restart(_ row: Row) -> some View {
    Button("Restart") {}.buttonStyle(.cf(.secondary, size: .sm)).accessibilityLabel("Restart \(row.name)")
  }

  private func status(_ row: Row) -> some View {
    CfBadge("\(row.value)", tone: row.value == "Live" ? .success : .danger)
  }

  private func delete(_ row: Row) -> some View {
    Button("Delete \(row.name)", systemImage: "trash") { branches.removeAll { $0.id == row.id } }
      .buttonStyle(.cfIcon(.ghost, size: .sm))
  }

  private func title(_ row: Row, _ column: LocalizedStringKey) -> some View {
    CfTableTitle(row.name) { LabeledContent(column, value: row.value) }
  }
}

struct TableSortHeaderPage: View {
  struct File: Identifiable {
    let name: String
    let size: Int
    var id: String { name }
  }

  struct Release: Identifiable {
    let version: String
    let date: Date
    var id: String { version }

    init(_ version: String, _ date: String) {
      self.version = version
      self.date = try! Date(date, strategy: .iso8601.year().month().day())
    }
  }

  private let files = [
    File(name: "notes.md", size: 12), File(name: "photo.jpg", size: 840), File(name: "report.pdf", size: 310),
  ]
  private let releases = [
    Release("1.10", "2026-11-02"), Release("1.9", "2026-06-20"), Release("1.2", "2025-12-09"),
  ]

  @State private var fileOrder = [KeyPathComparator(\File.name)]
  @State private var releaseOrder = [KeyPathComparator(\Release.date, order: .reverse)]

  var body: some View {
    Examples {
      Example("Basic") {
        #if os(iOS)
          CfTableSortMenu(selection: $fileOrder) {
            Text("Name").tag([KeyPathComparator(\File.name)])
            Text("Size").tag([KeyPathComparator(\File.size)])
          }
        #endif
        Table(files.sorted(using: fileOrder), sortOrder: $fileOrder) {
          TableColumn("Name", value: \.name) { file in
            CfTableTitle(file.name) { LabeledContent("Size", value: "\(file.size) KB") }
          }
          TableColumn("Size", value: \.size) { file in Text("\(file.size) KB").monospacedDigit() }
            .alignment(.trailing)
        }
        .cfTable("Files", rows: files.count)
      }
      Example("Dates") {
        Table(releases.sorted(using: releaseOrder), sortOrder: $releaseOrder) {
          TableColumn("Version") { release in
            CfTableTitle(release.version) { LabeledContent("Date") { date(release) } }
          }
          TableColumn("Date", value: \.date) { release in date(release) }
        }
        .cfTable("Releases", rows: releases.count)
      }
    }
  }

  private func date(_ release: Release) -> some View {
    Text(release.date, format: Date.FormatStyle(date: .long, time: .omitted, timeZone: .gmt))
  }
}
