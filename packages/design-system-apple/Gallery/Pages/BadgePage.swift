import CofobDesign
import SwiftUI

struct BadgePage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        CfBadge("Draft")
      }
      Example("Tones") {
        CfInline(gap: .sm) {
          CfBadge("Draft", tone: .neutral)
          CfBadge("New", tone: .accent)
          CfBadge("Scheduled", tone: .info)
          CfBadge("Published", tone: .success)
          CfBadge("Outdated", tone: .warning)
          CfBadge("Build failed", tone: .danger)
        }
      }
      Example("Variants") {
        CfInline(gap: .sm) {
          CfBadge("Soft", tone: .accent)
          CfBadge("Solid", tone: .accent, variant: .solid)
          CfBadge("Outline", tone: .accent, variant: .outline)
        }
      }
      Example("Solid tones") {
        CfInline(gap: .sm) {
          ForEach(CfTone.allCases, id: \.self) { tone in
            CfBadge("\(tone.rawValue.capitalized)", tone: tone, variant: .solid)
          }
        }
      }
      Example("Sizes") {
        CfInline(gap: .sm) {
          CfBadge("Small", size: .sm)
          CfBadge("Medium", size: .md)
          CfBadge("Large", size: .lg)
        }
      }
      Example("In a heading") {
        CfInline(gap: .sm) {
          Text("Search").cfHeading(.h3, size: .sm)
          CfBadge("Beta", tone: .accent)
        }
      }
    }
  }
}
