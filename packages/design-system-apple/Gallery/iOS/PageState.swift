import notify

/// What the gallery shows for a UI test. The test sends it to the app as the 64 bits of a Darwin notification,
/// because a start of the app for each state takes 7 seconds. The file is in both targets.
struct PageState: Equatable {
  static let show = "dev.cofob.design.gallery.show"
  static let shown = "dev.cofob.design.gallery.shown"

  var page: UInt32
  var isSystem = false
  var isDark = false
  var density = 0
  var hasLargestText = false
  /// The distance from the top of the page in points.
  var offset = 0
  /// Makes two notifications with the same state different. It has 11 bits.
  var number = 0

  init(page: String) { self.page = Self.hash(page) }

  init(bits: UInt64) {
    page = UInt32(truncatingIfNeeded: bits)
    isSystem = bits >> 32 & 1 == 1
    isDark = bits >> 33 & 1 == 1
    hasLargestText = bits >> 34 & 1 == 1
    density = Int(bits >> 35 & 3)
    offset = Int(bits >> 37 & 0xFFFF)
    number = Int(bits >> 53)
  }

  var bits: UInt64 {
    UInt64(page) | (isSystem ? 1 << 32 : 0) | (isDark ? 1 << 33 : 0) | (hasLargestText ? 1 << 34 : 0)
      | UInt64(density) << 35 | UInt64(offset) << 37 | UInt64(number) << 53
  }

  /// FNV-1a. The hash of the standard library is different in each process.
  static func hash(_ name: String) -> UInt32 {
    name.utf8.reduce(2_166_136_261) { ($0 ^ UInt32($1)) &* 16_777_619 }
  }
}

/// One side of a Darwin notification with a state.
struct StateChannel {
  let name: String
  private let token: Int32

  init(_ name: String) {
    self.name = name
    var token: Int32 = 0
    notify_register_check(name, &token)
    self.token = token
  }

  var state: PageState {
    var bits: UInt64 = 0
    notify_get_state(token, &bits)
    return PageState(bits: bits)
  }

  func send(_ state: PageState) {
    notify_set_state(token, state.bits)
    notify_post(name)
  }
}
