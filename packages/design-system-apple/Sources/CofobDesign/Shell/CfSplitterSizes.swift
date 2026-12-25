/// The sizes of the panes of a splitter. One pane takes the space that remains.
struct CfSplitterSizes {
  struct Pane {
    /// Nil shares the space.
    var size: Double?
    var range: ClosedRange<Double> = 40...10_000
    /// A pane that takes the space that remains, if it is the last one of these.
    var isFlexible = false
  }

  static let line = 1.0

  let flexible: Int
  let current: [Double]
  private let panes: [Pane]

  init(_ panes: [Pane], total: Double) {
    self.panes = panes
    let flexible = panes.lastIndex { $0.isFlexible } ?? panes.count - 1
    self.flexible = flexible
    let space = total - Self.line * Double(panes.count - 1)
    var sizes = panes.indices.map { index in
      let pane = panes[index]
      if index == flexible { return 0.0 }
      return min(max(pane.size ?? space / Double(panes.count), pane.range.lowerBound), pane.range.upperBound)
    }
    // Without enough space, the panes at the end become smaller first.
    var missing = sizes.reduce(0, +) + (panes.isEmpty ? 0 : panes[flexible].range.lowerBound) - space
    for index in panes.indices.reversed() where index != flexible && missing > 0 {
      let cut = min(missing, sizes[index] - panes[index].range.lowerBound)
      sizes[index] -= cut
      missing -= cut
    }
    if !panes.isEmpty { sizes[flexible] = max(0, space - sizes.reduce(0, +)) }
    current = sizes
  }

  /// The pane that the line after the pane `index` changes.
  func pane(ofLine index: Int) -> Int { index < flexible ? index : index + 1 }

  /// The sizes that the pane can have while the other panes keep theirs.
  func range(of index: Int) -> ClosedRange<Double> {
    let free = current[index] + max(0, current[flexible] - panes[flexible].range.lowerBound)
    let least = panes[index].range.lowerBound
    return least...max(least, min(free, panes[index].range.upperBound))
  }
}
