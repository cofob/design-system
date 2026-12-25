# cofob design system for Apple platforms

SwiftUI controls, colors, sizes, and the Manrope font for macOS 27 and iOS 27.

```swift
import CofobDesign

WindowGroup {
  ContentView().cofobTheme(CofobTheme(style: .cofob, colorMode: .system, density: .compact))
}

Button("Save") { save() }.buttonStyle(.cf(.primary))
Toggle("Build notifications", isOn: $notifications).toggleStyle(.cfSwitch())
CfTextField("Email", text: $email, hint: "We only use this for replies.")
Text("Updated today").cfFont(\.fontSm).foregroundStyle(.cf(\.textMuted))
```

`cofob` looks like the web design system. `system` uses the stock controls with the colors and the font. Set the style
when the app starts, because a change resets focus and state.

## Products

An app adds only the products that it uses. `CofobDesign` has no third-party code.

- `CofobDesign`: the components.
- `CofobMarkdown`: `CfMarkdown`, and Markdown for `CfRichTextEditor`. It uses swift-cmark.
- `CofobAsciinema`: `CfAsciinemaPlayer`, the web player in a `WKWebView`. It loads nothing from the network. Its page is a
  copy of the one for Android. After an update of the player, run
  `node packages/design-system-android/asciinema/build-page.mjs`, which writes both. `npm run check:native` compares them.

## Development

The gallery is `Gallery/Gallery.xcodeproj`. Its pages are in `Gallery/Pages`, one file for each component.

```sh
swift format lint --strict --recursive Package.swift Sources Tests Gallery
swift test
RECORD_SNAPSHOTS=1 swift test --filter SnapshotTests && uv run scripts/convert-snapshots.py
xcodebuild test -project Gallery/Gallery.xcodeproj -scheme Gallery -destination platform=macOS
```

The UI tests need an unlocked screen. Tests that press buttons and switches with the keyboard are skipped if Keyboard
navigation is off in System Settings.

`npm run tokens:native` writes `Tokens.generated.swift` and the fonts.
