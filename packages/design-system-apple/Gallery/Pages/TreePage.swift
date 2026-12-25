import CofobDesign
import SwiftUI

struct TreePage: View {
  typealias Item = CfTreeItem<String>

  @State private var file: String? = "App.tsx"
  @State private var folders: Set = ["Invoices", "Travel"]
  @State private var backup: String?
  @State private var page: String? = "Installation"
  @State private var region: String?
  @State private var openRegions: Set<String> = []
  @State private var layer: String?
  @State private var hidden: Set = ["Wheels"]
  @State private var object: String?
  @State private var event: LocalizedStringKey = "No event"

  var body: some View {
    Examples {
      Example("Basic") {
        CfTree(
          "Files",
          [
            Item(
              "src", id: "src",
              children: [
                Item("components", id: "components", children: [Item("Button.tsx", id: "Button.tsx")]),
                Item("App.tsx", id: "App.tsx"),
              ]),
            Item("public", id: "public", children: [Item("logo.svg", id: "logo.svg")]),
            Item("package.json", id: "package.json"),
          ],
          selection: $file
        )
        .exampleHeight(180, touch: 360)
      }
      Example("Several items") {
        VStack(alignment: .leading, spacing: 12) {
          CfTree(
            "Folders",
            [
              Item(
                "Inbox", id: "Inbox",
                children: [Item("Invoices", id: "Invoices"), Item("Travel", id: "Travel")]),
              Item("Drafts", id: "Drafts"), Item("Sent", id: "Sent"),
            ],
            selection: $folders
          )
          .exampleHeight(180, touch: 360)
          Text("Selected: \(folders.isEmpty ? "none" : folders.sorted().joined(separator: ", "))")
        }
      }
      Example("Icons and states") {
        CfTree(
          "Backup",
          [
            Item(
              "Documents", id: "Documents", systemImage: "folder",
              children: [
                Item("contract.pdf", id: "contract", systemImage: "doc"),
                Item("old contract.pdf", id: "old", systemImage: "doc", isMuted: true),
                Item("taxes.pdf", id: "taxes", systemImage: "doc", isDisabled: true),
              ]),
            Item(
              "Photos", id: "Photos", systemImage: "folder",
              children: [Item("lake.jpg", id: "lake", systemImage: "photo")]),
          ],
          selection: $backup, open: ["Documents"]
        )
        .exampleHeight(180, touch: 360)
      }
      Example("Pages") {
        CfTree(
          "Pages",
          [
            Item("Introduction", id: "Introduction"),
            Item(
              "Guides", id: "Guides",
              children: [Item("Installation", id: "Installation"), Item("Themes", id: "Themes")]),
            Item("Reference", id: "Reference", children: [Item("Tokens", id: "Tokens")]),
          ],
          selection: $page
        )
        .exampleHeight(180, touch: 360)
      }
      Example("Open items") {
        VStack(alignment: .leading, spacing: 12) {
          Button(openRegions.count == 2 ? "Close all" : "Open all") {
            openRegions = openRegions.count == 2 ? [] : ["Europe", "Asia"]
          }
          .buttonStyle(.cf(.secondary, size: .sm))
          CfTree(
            "Regions",
            [
              Item(
                "Europe", id: "Europe",
                children: [Item("Frankfurt", id: "Frankfurt"), Item("Paris", id: "Paris")]),
              Item("Asia", id: "Asia", children: [Item("Tokyo", id: "Tokyo")]),
            ],
            selection: $region, expanded: $openRegions
          )
          .exampleHeight(180, touch: 360)
        }
      }
      Example("Actions") {
        CfTree(
          "Layers", [layer("Car", children: [layer("Body"), layer("Wheels")])], selection: $layer,
          open: ["Car"]
        )
        .exampleHeight(120, touch: 240)
      }
      Example("Opening and menu") {
        VStack(alignment: .leading, spacing: 12) {
          CfTree(
            "Scene",
            [Item("Camera", id: "Camera"), Item("Lamp", id: "Lamp", children: [Item("Bulb", id: "Bulb")])],
            selection: $object
          )
          .onOpen { event = "Open \($0)" }
          .itemMenu { ids in
            Button("Center") { event = "Center \(ids.sorted().joined(separator: ", "))" }
          }
          .exampleHeight(100, touch: 200)
          Text(event)
        }
      }
      TreeRenameExample()
      TreeMoveExample()
      TreeMoveMenuExample()
    }
  }

  private func layer(_ name: String, children: [Item] = []) -> Item {
    let isHidden = hidden.contains(name)
    return Item(
      name, id: name, isMuted: isHidden,
      actions: [
        CfTreeAction(
          isHidden ? "Show \(name)" : "Hide \(name)", systemImage: isHidden ? "eye.slash" : "eye",
          isActive: isHidden
        ) {
          hidden.formSymmetricDifference([name])
        }
      ], children: children)
  }
}

private struct TreeRenameExample: View {
  @State private var chapters = [
    CfTreeItem(
      "Part one", id: "part",
      children: [CfTreeItem("Arrival", id: "arrival"), CfTreeItem("The harbor", id: "harbor")]),
    CfTreeItem("Notes", id: "notes"),
  ]
  @State private var selection: String? = "arrival"
  @State private var renaming: String?

  var body: some View {
    Example("Renaming") {
      VStack(alignment: .leading, spacing: 12) {
        Button("Rename") { renaming = selection }
          .buttonStyle(.cf(.secondary, size: .sm))
          .disabled(selection == nil)
        CfTree("Chapters", chapters, selection: $selection)
          .onRename($renaming, label: "New title") { id, title in
            chapters = chapters.map { $0.renamed(id, title) }
          }
          .exampleHeight(140, touch: 280)
      }
    }
  }
}

extension CfTreeItem {
  fileprivate func renamed(_ id: ID, _ title: String) -> CfTreeItem {
    var item = self
    if item.id == id { item.title = title }
    item.children = children.map { $0.renamed(id, title) }
    return item
  }
}

private struct TreeMoveExample: View {
  private static let folders: Set = ["design", "texts"]

  @State private var files = [
    CfTreeItem(
      "Design", id: "design", systemImage: "folder",
      children: [
        CfTreeItem("sketch.png", id: "sketch", systemImage: "photo"),
        CfTreeItem("colors.json", id: "colors", systemImage: "doc"),
      ]),
    CfTreeItem(
      "Texts", id: "texts", systemImage: "folder",
      children: [CfTreeItem("readme.md", id: "readme", systemImage: "doc")]),
  ]
  @State private var selection: Set<String> = []

  var body: some View {
    Example("Moving") {
      CfTree("Project", files, selection: $selection, open: Self.folders)
        .onMove {
          $0.place != .inside || Self.folders.contains($0.target)
        } action: {
          files = files.moved($0)
        }
        .exampleHeight(180, touch: 360)
    }
  }
}

private struct TreeMoveMenuExample: View {
  @State private var tracks = [
    CfTreeItem(
      "Album", id: "album", children: [CfTreeItem("Intro", id: "intro"), CfTreeItem("Song", id: "song")]),
    CfTreeItem("Bonus", id: "bonus"),
  ]
  @State private var selection: Set = ["song"]

  var body: some View {
    Example("Moving with a menu") {
      VStack(alignment: .leading, spacing: 12) {
        Menu("Move") {
          button("Move up", .up)
          button("Move down", .down)
          button("Move into the item above", .inside)
          button("Move out", .out)
        }
        .menuStyle(.cf(size: .sm))
        .fixedSize()
        CfTree("Tracks", tracks, selection: $selection)
          .onMove { tracks = tracks.moved($0) }
          .exampleHeight(140, touch: 280)
      }
    }
  }

  private func button(_ title: LocalizedStringKey, _ direction: CfTreeMove<String>.Direction) -> some View {
    let move = tracks.treeMove(selection, direction)
    return Button(title) { if let move { tracks = tracks.moved(move) } }.disabled(move == nil)
  }
}
