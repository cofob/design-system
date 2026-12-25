import CofobDesign
import SwiftUI

struct ProgressPage: View {
  @State private var step = 1

  var body: some View {
    Examples(maxWidth: 420) {
      Example("Basic") {
        ProgressView("Storage used", value: 42, total: 100).progressViewStyle(.cf())
      }
      Example("Value label") {
        ProgressView(value: 3, total: 4) {
          Text("Uploading images")
        } currentValueLabel: {
          Text("3 of 4 files")
        }
        .progressViewStyle(.cf())
      }
      Example("Indeterminate") {
        ProgressView("Running checks").progressViewStyle(.cf())
      }
      Example("Animated") {
        ProgressView("Restoring the backup", value: 60, total: 100).progressViewStyle(.cf(animated: true))
      }
      Example("Controlled") {
        VStack(alignment: .leading, spacing: 8) {
          ProgressView(value: Double(step), total: 5) {
            Text("Setup")
          } currentValueLabel: {
            Text("Step \(step) of 5")
          }
          .progressViewStyle(.cf())
          Button("Next step") { step = step % 5 + 1 }.buttonStyle(.cf(size: .sm))
        }
      }
    }
  }
}

struct CircularProgressPage: View {
  var body: some View {
    Examples {
      Example("Basic") {
        ProgressView("Storage used", value: 64, total: 100).progressViewStyle(.cfCircular())
      }
      Example("Sizes") {
        CfInline(gap: .md) {
          ProgressView("CPU", value: 25, total: 100).progressViewStyle(.cfCircular(size: .sm))
          ProgressView("Memory", value: 50, total: 100).progressViewStyle(.cfCircular(size: .md))
          ProgressView("Disk", value: 75, total: 100).progressViewStyle(.cfCircular(size: .lg))
        }
      }
      Example("Custom value") {
        ProgressView(value: 3, total: 8) {
          Text("Completed lessons")
        } currentValueLabel: {
          Text("3 / 8")
        }
        .progressViewStyle(.cfCircular())
      }
      Example("Hidden value") {
        CfInline(gap: .sm) {
          ProgressView("Upload", value: 40, total: 100)
            .progressViewStyle(.cfCircular(size: .sm, showValue: false))
          Text("Uploading 2 of 5 files")
        }
      }
      Example("Animated") {
        ProgressView("Synchronization", value: 30, total: 100).progressViewStyle(.cfCircular(animated: true))
      }
    }
  }
}

struct MeterPage: View {
  var body: some View {
    Examples(maxWidth: 420) {
      Example("Basic") {
        CfMeter("Memory", value: 62)
      }
      Example("Thresholds") {
        VStack(alignment: .leading, spacing: 16) {
          disk("Backups", used: 120)
          disk("Media", used: 390)
          disk("Database", used: 470)
        }
      }
      Example("Without marks") {
        CfMeter("Cache", value: 64, low: 70, high: 90, optimum: 0, showThresholds: false)
      }
      Example("Range") {
        CfMeter("Room temperature", value: 21, in: 10...30, valueLabel: "21 °C")
      }
      Example("Bar only") {
        CfMeter("Battery", value: 80, labelHidden: true, showValue: false)
      }
    }
  }

  private func disk(_ name: LocalizedStringResource, used: Int) -> some View {
    CfMeter(
      name, value: Double(used), in: 0...500, low: 350, high: 450, optimum: 0,
      valueLabel: "\(used) of 500 GB")
  }
}

struct SkeletonPage: View {
  @State private var isLoading = false

  var body: some View {
    Examples {
      Example("Basic") {
        CfSkeleton().frame(width: 256, height: 64)
      }
      Example("Variants") {
        VStack(alignment: .leading, spacing: 16) {
          CfSkeleton(.text).frame(width: 192)
          CfSkeleton(.rectangle).frame(width: 192, height: 96)
          CfSkeleton(.circle).frame(width: 48, height: 48)
        }
      }
      Example("In a card") {
        CfCard {
          VStack(alignment: .leading, spacing: 8) {
            CfSkeleton(.circle).frame(width: 48, height: 48)
            CfSkeleton(.text).frame(maxWidth: 160)
            CfSkeleton(.text).frame(maxWidth: 320)
          }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Loading the profile")
      }
      Example("Loading content") {
        VStack(alignment: .leading, spacing: 16) {
          ZStack(alignment: .leading) {
            Text("Last sync: 2 minutes ago").opacity(isLoading ? 0 : 1)
            if isLoading { CfSkeleton(.text).frame(width: 224) }
          }
          Button("Refresh") {
            isLoading = true
            Task {
              try? await Task.sleep(for: .seconds(2))
              isLoading = false
            }
          }
          .buttonStyle(.cf())
        }
      }
    }
  }
}
