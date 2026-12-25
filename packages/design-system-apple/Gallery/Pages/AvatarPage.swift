import CofobDesign
import SwiftUI

struct AvatarPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfAvatar("Fox", url: SampleImage.fox, label: "Portrait of Fox")
      }
      Example("Initials") {
        CfAvatar("Grace Hopper")
      }
      Example("Sizes") {
        CfInline(gap: .sm) {
          CfAvatar("Ada Lovelace", size: .sm)
          CfAvatar("Alan Turing", size: .md)
          CfAvatar("Radia Perlman", size: .lg)
        }
      }
      Example("Next to a name") {
        CfInline(gap: .sm) {
          CfAvatar("Mira Novak").accessibilityHidden(true)
          Text("Mira Novak")
        }
      }
      Example("Own image") {
        CfAvatar("Lake", image: SampleImage.day)
      }
      Example("Count and dot") {
        CfInline(gap: .md) {
          CfAvatar("Fox", url: SampleImage.fox).cfCountBadge(4, label: "4 unread messages")
          CfAvatar("Ada Lovelace").cfDotBadge(label: "online")
        }
      }
    }
  }
}
