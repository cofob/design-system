import CofobDesign
import SwiftUI

struct SwatchPage: View {
  @State private var keycaps = "paper"

  var body: some View {
    Examples {
      Example("Basic") {
        CfSwatch("Walnut", colors: [Color(0x8B5A_2BFF)])
      }
      Example("Options") {
        CfRadioGroup("Keycaps", selection: $keycaps) {
          CfSwatch("Paper", colors: [Color(0xFAFA_FAFF), Color(0xD4D4_D8FF), Color(0xC241_0CFF)]).tag("paper")
          CfSwatch("Night", colors: [Color(0x1818_1BFF), Color(0x3F3F_46FF), Color(0x38BD_F8FF)]).tag("night")
          CfSwatch("Forest", colors: [Color(0xDCFC_E7FF), Color(0x1665_34FF), Color(0xFACC_15FF)])
            .tag("forest")
        }
      }
    }
  }
}
