import Testing

@testable import CofobDesign

struct SplitterTests {
  private func sizes(_ panes: [CfSplitterSizes.Pane], total: Double) -> CfSplitterSizes {
    CfSplitterSizes(panes, total: total)
  }

  @Test func givesTheRestToTheFlexiblePane() {
    let sizes = sizes([.init(size: 100), .init(isFlexible: true), .init(size: 50)], total: 302)
    #expect(sizes.current == [100, 150, 50])
    #expect([sizes.pane(ofLine: 0), sizes.pane(ofLine: 1)] == [0, 2])
  }

  @Test func keepsTheLimits() {
    let sizes = sizes([.init(size: 500, range: 80...240), .init(isFlexible: true)], total: 401)
    #expect(sizes.current == [240, 160])
    #expect(sizes.range(of: 0) == 80...240)
  }

  @Test func makesTheLastPanesSmallerFirst() {
    let sizes = sizes(
      [.init(size: 100), .init(isFlexible: true), .init(size: 100, range: 60...200)], total: 202)
    #expect(sizes.current == [100, 40, 60])
    #expect(sizes.range(of: 0) == 40...100)
  }

  @Test func keepsTheMinimumOfTheFlexiblePane() {
    let panes: [CfSplitterSizes.Pane] = [
      .init(size: 160, range: 100...240), .init(range: 120...10_000, isFlexible: true),
      .init(size: 256, range: 128...384),
    ]
    #expect(sizes(panes, total: 354).current == [104, 120, 128])
  }

  @Test func sharesTheSpace() {
    let sizes = sizes([.init(isFlexible: true), .init(isFlexible: true)], total: 201)
    #expect(sizes.current == [100, 100])
  }
}
