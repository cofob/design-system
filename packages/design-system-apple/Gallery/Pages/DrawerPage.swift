import CofobDesign
import SwiftUI

struct DrawerPage: View {
  @State private var showsHistory = false
  @State private var showsFilters = false
  @State private var showsCart = false
  @State private var views = 0
  @State private var drafts = false
  @State private var archived = false

  var body: some View {
    Examples {
      Example("Basic") { Button("Show history") { showsHistory = true }.buttonStyle(.cf(.secondary)) }
      Example("With a footer") { Button("Open filters") { showsFilters = true }.buttonStyle(.cf(.secondary)) }
      Example("Controlled") {
        VStack(alignment: .leading, spacing: 12) {
          Text("Opened: \(views)")
          Button("Open cart") { showsCart = true }.buttonStyle(.cf(.secondary))
        }
      }
    }
    .onChange(of: showsCart) { if showsCart { views += 1 } }
    .cfDrawer("History", isPresented: $showsHistory) { Text("Mira changed the title at 09:41.") }
    .cfDrawer("Filters", isPresented: $showsFilters, description: "Choose which notes to show.") {
      VStack(alignment: .leading, spacing: 12) {
        Toggle("Drafts", isOn: $drafts)
        Toggle("Archived notes", isOn: $archived)
      }
      .toggleStyle(.cfCheckbox())
    } footer: {
      Button("Show results") { showsFilters = false }.buttonStyle(.cf())
    }
    .cfDrawer("Cart", isPresented: $showsCart, closeLabel: "Close cart") {
      Text("The cart is empty.")
    } footer: {
      Button("Continue shopping") { showsCart = false }.buttonStyle(.cf())
    }
  }
}
