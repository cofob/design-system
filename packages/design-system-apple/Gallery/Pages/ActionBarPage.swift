import CofobDesign
import SwiftUI

struct ActionBarPage: View {
  struct Room: Equatable {
    var name = "Kitchen"
    var place = "Ground floor"
    var owner = "Ada"
    var note = ""
  }

  @State private var saved = Room()
  @State private var room = Room()

  var body: some View {
    Examples {
      Example("Basic") {
        ScrollView {
          VStack(alignment: .leading, spacing: 16) {
            CfTextField("Name", text: $room.name)
            CfTextField("Place", text: $room.place)
            CfTextField("Owner", text: $room.owner)
            CfTextField("Note", text: $room.note)
          }
          .padding(.horizontal, 4)
          .padding(.bottom, 12)
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
          CfActionBar {
            Text(room == saved ? "No changes" : "Not saved")
          } actions: {
            Button("Discard") { room = saved }.buttonStyle(.cf(.secondary)).disabled(room == saved)
            Button("Save") { saved = room }.buttonStyle(.cf()).disabled(room == saved)
          }
        }
        .exampleHeight(256, touch: 460)
      }
      Example("Only buttons") {
        CfActionBar { Button("Next step") {}.buttonStyle(.cf()) }
      }
    }
  }
}
