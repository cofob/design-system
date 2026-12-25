import CofobDesign
import SwiftUI

struct ListPage: View {
  struct Member: Identifiable {
    let id: String
    let name: String
    let role: String
  }

  @State private var members = [
    Member(id: "ada", name: "Ada Lovelace", role: "Owner"),
    Member(id: "alan", name: "Alan Turing", role: "Editor"),
  ]
  @State private var backups = true
  @State private var previews = false

  var body: some View {
    Examples {
      Example("Basic") {
        CfList {
          CfListRow("Photos", description: "1,204 files") { Text("18 GB") }
          CfListRow("Documents", description: "86 files") { Text("420 MB") }
        }
      }
      Example("Variants") {
        VStack(spacing: 24) {
          regions("Plain", .plain)
          regions("Divided", .divided)
          regions("Bordered", .bordered)
        }
      }
      Example("Links") {
        CfList(variant: .bordered) {
          CfListRow(
            "infra", description: "Servers and DNS", destination: .example.appending(path: "infra")
          ) {
            CfBadge("Private")
          } leading: {
            Image(systemName: "folder")
          }
          CfListRow(
            "website", description: "Blog and photos", destination: .example.appending(path: "website")
          ) {
            CfBadge("Public")
          } leading: {
            Image(systemName: "folder")
          }
        }
      }
      Example("With actions") {
        CfList("Members") {
          ForEach(members) { member in
            CfListRow(
              Text(verbatim: member.name), description: Text(verbatim: member.role),
              destination: .example.appending(path: member.id)
            ) {
              Button("Remove") { members.removeAll { $0.id == member.id } }
                .buttonStyle(.cf(.secondary, size: .sm))
                .accessibilityLabel("Remove \(member.name)")
            } leading: {
              Image(systemName: "person.crop.circle")
            }
          }
        }
      }
      Example("Settings") {
        CfList {
          CfListRow("Backups", description: "Every night at 02:00.") {
            Toggle("Backups", isOn: $backups).toggleStyle(.cfSwitch()).labelsHidden()
          }
          CfListRow("Preview deployments", description: "One for each pull request.") {
            Toggle("Preview deployments", isOn: $previews).toggleStyle(.cfSwitch()).labelsHidden()
          }
        }
      }
      Example("Sessions") {
        CfList(variant: .bordered) {
          CfListRow("Firefox on Linux", description: "Berlin, now") {
            CfBadge("This device", tone: .success)
          } leading: {
            Image(systemName: "laptopcomputer")
          }
          CfListRow("Safari on iPhone", description: "Berlin, 2 hours ago") {
            Button("Sign out") {}
              .buttonStyle(.cf(.secondary, size: .sm))
              .accessibilityLabel("Sign out Safari on iPhone")
          } leading: {
            Image(systemName: "iphone")
          }
        }
      }
    }
  }

  private func regions(_ label: LocalizedStringResource, _ variant: CfListVariant) -> some View {
    CfList(label, variant: variant) {
      CfListRow("Frankfurt") { Text("12 ms") }
      CfListRow("Helsinki") { Text("31 ms") }
    }
  }
}
