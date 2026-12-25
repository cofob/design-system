// swift-tools-version: 6.4
import PackageDescription

let package = Package(
  name: "design-system-apple",
  defaultLocalization: "en",
  platforms: [.macOS(.v27), .iOS(.v27)],
  products: [
    .library(name: "CofobDesign", targets: ["CofobDesign"]),
    .library(name: "CofobTokens", targets: ["CofobTokens"]),
  ],
  targets: [
    .target(name: "CofobTokens"),
    .target(
      name: "CofobDesign",
      dependencies: ["CofobTokens"],
      resources: [.copy("Resources/Fonts"), .process("Resources/Localizable.xcstrings")]
    ),
    // The pages of the gallery for the snapshot tests. The gallery app compiles the same files.
    .target(name: "GalleryPages", dependencies: ["CofobDesign"], path: "Gallery/Pages"),
    .testTarget(
      name: "CofobDesignTests",
      dependencies: ["CofobDesign", "GalleryPages"],
      exclude: ["Snapshots"]
    ),
  ],
  swiftLanguageModes: [.v6]
)
