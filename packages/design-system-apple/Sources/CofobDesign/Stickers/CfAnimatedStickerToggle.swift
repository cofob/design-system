import SwiftUI

/// A switch for the animations of all stickers and emoji. The app keeps the setting in `UserDefaults`.
public struct CfAnimatedStickerToggle: View {
  let label: Text
  let description: LocalizedStringResource?
  let size: CfControlSize
  let isOn: Binding<Bool>?

  @AppStorage(CfAnimatedStickers.key) private var isEnabled = true

  /// - Parameter isOn: Another setting. By default the switch changes the one of all stickers.
  public init(
    _ label: LocalizedStringResource? = nil, description: LocalizedStringResource? = nil,
    size: CfControlSize = .md, isOn: Binding<Bool>? = nil
  ) {
    self.label = label.map { Text($0) } ?? Text("Animated stickers", bundle: .module)
    self.description = description
    self.size = size
    self.isOn = isOn
  }

  public var body: some View {
    Toggle(isOn: isOn ?? $isEnabled) {
      label
      if let description { Text(description) }
    }
    .toggleStyle(.cfSwitch(size: size))
  }
}
