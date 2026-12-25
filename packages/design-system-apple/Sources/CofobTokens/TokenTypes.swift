/// A color with 8 bits for each channel, written as 0xRRGGBBAA.
public struct CfRGBA: Sendable, Hashable, ExpressibleByIntegerLiteral {
  public let red: Double
  public let green: Double
  public let blue: Double
  public let opacity: Double

  public init(integerLiteral value: UInt32) {
    func channel(_ shift: UInt32) -> Double { Double(value >> shift & 0xFF) / 255 }
    red = channel(24)
    green = channel(16)
    blue = channel(8)
    opacity = channel(0)
  }
}

/// A font size in points for a narrow and for a wide layout.
public struct CfFontSize: Sendable, Hashable {
  public let small: Double
  public let large: Double

  public init(small: Double, large: Double) {
    self.small = small
    self.large = large
  }
}

/// One layer of a shadow, with the values of CSS `box-shadow`.
public struct CfShadow: Sendable, Hashable {
  public let x: Double
  public let y: Double
  public let blur: Double
  public let color: CfRGBA

  public init(x: Double, y: Double, blur: Double, color: CfRGBA) {
    self.x = x
    self.y = y
    self.blur = blur
    self.color = color
  }
}
