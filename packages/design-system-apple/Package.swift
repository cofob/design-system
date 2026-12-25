// swift-tools-version: 6.4
import PackageDescription

let package = Package(
  name: "design-system-apple",
  defaultLocalization: "en",
  platforms: [.macOS(.v27), .iOS(.v27)],
  products: [
    .library(name: "CofobDesign", targets: ["CofobDesign"]),
    .library(name: "CofobTokens", targets: ["CofobTokens"]),
    .library(name: "CofobMarkdown", targets: ["CofobMarkdown"]),
    .library(name: "CofobAsciinema", targets: ["CofobAsciinema"]),
  ],
  dependencies: [
    .package(url: "https://github.com/swiftlang/swift-cmark.git", exact: "0.9.0")
  ],
  targets: [
    .target(name: "CofobTokens"),
    .target(
      name: "CofobDesign",
      dependencies: ["CofobTokens"],
      resources: [.copy("Resources/Fonts"), .process("Resources/Localizable.xcstrings")]
    ),
    .target(
      name: "CofobMarkdown",
      dependencies: [
        "CofobDesign",
        .product(name: "cmark-gfm", package: "swift-cmark"),
        .product(name: "cmark-gfm-extensions", package: "swift-cmark"),
      ],
      resources: [.process("Resources/Localizable.xcstrings")]
    ),
    .target(
      name: "CofobAsciinema",
      dependencies: ["CofobDesign"],
      resources: [.copy("Page"), .process("Resources/Localizable.xcstrings")]
    ),
    // The pages of the gallery for the snapshot tests. The gallery app compiles the same files.
    .target(
      name: "GalleryPages", dependencies: ["CofobAsciinema", "CofobDesign", "CofobMarkdown"],
      path: "Gallery/Pages"),
    .testTarget(
      name: "CofobDesignTests",
      dependencies: ["CofobAsciinema", "CofobDesign", "CofobMarkdown", "GalleryPages"],
      exclude: ["Snapshots"]
    ),
  ],
  swiftLanguageModes: [.v6]
)
