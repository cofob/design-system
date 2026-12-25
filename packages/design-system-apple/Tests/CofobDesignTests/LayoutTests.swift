import SwiftUI
import Testing

@testable import CofobDesign

@MainActor
struct LayoutTests {
  private func height(_ view: some View, width: Double) -> Double {
    let renderer = ImageRenderer(content: view.frame(width: width, alignment: .leading))
    renderer.scale = 1
    var height = 0.0
    renderer.render { size, _ in height = size.height }
    return height
  }

  @Test(arguments: [
    (460.0, nil, 4, 2), (459.0, nil, 4, 1), (1000.0, 2, 4, 2), (1000.0, nil, 3, 3), (100.0, 3, 3, 1),
  ])
  func countsTheColumns(_ width: Double, _ columns: Int?, _ views: Int, _ expected: Int) {
    let grid = GridLayout(columns: columns, minColumnWidth: 224, gap: 12, align: .stretch)
    let column = grid.column(width, views)
    #expect(column.count == expected)
    #expect(Double(expected) * column.width + Double(expected - 1) * 12 == width)
  }

  @Test func givesARowTheHeightOfItsHighestView() {
    let grid = GridLayout(columns: 2, minColumnWidth: 40, gap: 10, align: .stretch) {
      Color.clear.frame(height: 20)
      Color.clear.frame(height: 30)
      Color.clear.frame(height: 40)
    }
    #expect(height(grid, width: 100) == 80)
  }

  @Test(arguments: [(704.0, 50.0), (703.0, 100.0)]) func putsTheSideBelowNarrowContent(
    _ width: Double, _ expected: Double
  ) {
    let layout = SideLayout(gap: 20, sideIndex: 0, sideWidth: { _ in 200 })
    let split = layout {
      Color.clear.frame(height: 30)
      Color.clear.frame(height: 50)
    }
    #expect(height(split, width: width) == expected)
  }
}
