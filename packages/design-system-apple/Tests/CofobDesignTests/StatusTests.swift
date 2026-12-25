import Foundation
import SwiftUI
import Testing

@testable import CofobDesign

@MainActor struct StatusTests {
  @Test func pagination() {
    func pages(_ page: Int, _ total: Int, _ siblings: Int = 1) -> [Int] {
      CfPagination.visiblePages(page: page, totalPages: total, siblingCount: siblings)
    }
    #expect(pages(2, 3) == [1, 2, 3])
    #expect(pages(10, 20, 2) == [1, 8, 9, 10, 11, 12, 20])
    // A single hidden page is visible in place of the points.
    #expect(pages(4, 9) == [1, 2, 3, 4, 5, 9])
    #expect(pages(1, 1) == [1])
    #expect(pages(1, 0) == [])
    // A page after the last one.
    #expect(pages(9, 3) == [1, 2, 3])
  }

  @Test func steps() {
    let steps = [
      CfStep("Build", id: 1), CfStep("Test", id: 2, state: .error), CfStep("Deploy", id: 3),
      CfStep("Check", id: 4),
    ]
    func states(_ current: Int) -> [CfStepState] {
      steps.indices.map { CfStepper.state(of: $0, in: steps, current: current) }
    }
    #expect(states(3) == [.complete, .error, .current, .upcoming])
    #expect(states(99) == [.current, .error, .upcoming, .upcoming])
  }

  @Test func meterLevels() {
    func level(_ value: Double, optimum: Double?) -> CfMeter.Level? {
      CfMeter("Disk", value: value, in: 0...500, low: 350, high: 450, optimum: optimum).level
    }
    #expect(CfMeter("Memory", value: 62).level == nil)
    #expect(level(120, optimum: 0) == .good)
    #expect(level(390, optimum: 0) == .medium)
    #expect(level(470, optimum: 0) == .bad)
    #expect(level(470, optimum: 500) == .good)
    #expect(level(120, optimum: 500) == .bad)
    // Without an optimum the middle of the range is good, as in HTML.
    #expect(level(120, optimum: nil) == .good)
    #expect(level(400, optimum: nil) == .medium)
  }

  @Test func initials() {
    #expect(CfAvatar.initials(of: "Grace Brewster Hopper") == "GB")
    #expect(CfAvatar.initials(of: " Fox ") == "F")
    #expect(CfAvatar.initials(of: "👩‍🚀 Ada") == "👩‍🚀A")
    #expect(CfAvatar.initials(of: "") == "?")
  }

  @Test func logTones() {
    #expect(CfLogLine(id: 1, "", level: "WARN").tone == .warning)
    #expect(CfLogLine(id: 1, "", level: "error").tone == .danger)
    #expect(CfLogLine(id: 1, "", level: "info").tone == .default)
    #expect(CfLogLine(id: 1, "", level: "error", tone: .muted).tone == .muted)
  }

  /// The text of the stock formats that the pages of `FormatNumber`, `FormatBytes`, and `RelativeTime` show.
  @Test func formats() throws {
    let german = Locale(identifier: "de")
    #expect(1_284_300.formatted(.number.notation(.compactName).locale(Locale(identifier: "en"))) == "1.3M")
    #expect(1_284_300.5.formatted(.number.locale(german)) == "1.284.300,5")
    #expect(
      Int64(1_536_000).formatted(.byteCount(style: .decimal).locale(Locale(identifier: "en"))) == "1.5 MB")
    let start = try Date("2026-12-20T12:00:00Z", strategy: .iso8601)
    var format = Date.AnchoredRelativeFormatStyle(anchor: start)
    format.locale = german
    #expect(start.addingTimeInterval(3 * 86_400 + 60).formatted(format) == "vor 3 Tagen")
  }
}

@MainActor struct ToasterTests {
  @Test func closesTheOldestToastAboveTheLimit() {
    let toaster = CfToaster(limit: 2)
    let ids = ["One", "Two", "Three"].map { toaster.show(CfToast("\($0)")) }
    #expect(toaster.toasts.map(\.id) == Array(ids.dropFirst()))
    toaster.dismiss(ids[1])
    #expect(toaster.toasts.map(\.id) == [ids[2]])
    toaster.dismissAll()
    #expect(toaster.toasts.isEmpty)
  }

  @Test func updatesAToast() {
    let toaster = CfToaster()
    let id = toaster.show(CfToast("Uploading", isPending: true))
    #expect(toaster.update(id) { $0.isPending = false })
    #expect(toaster.items[0].version == 1)
    #expect(!toaster.toasts[0].isPending)
    toaster.dismiss(id)
    #expect(!toaster.update(id) { $0.isPending = true })
    #expect(toaster.toasts.isEmpty)
  }

  @Test func showsTheResultOfATask() async {
    let toaster = CfToaster()
    await toaster.run(pending: "Publishing") {
      #expect(toaster.toasts.first?.isPending == true)
      return 12
    } success: { pages in
      CfToast("\(pages) pages published", tone: .success)
    } failure: { _ in
      CfToast("Failed", tone: .danger)
    }
    #expect(toaster.toasts.map(\.tone) == [.success])

    // The person closed the pending toast.
    await toaster.run(pending: "Importing") {
      toaster.dismissAll()
      throw CancellationError()
    } success: { (_: Void) in
      CfToast("Imported")
    } failure: { _ in
      CfToast("Import failed", tone: .danger)
    }
    #expect(toaster.toasts.map(\.tone) == [.danger])
    #expect(toaster.toasts.first?.isPending == false)
  }
}
