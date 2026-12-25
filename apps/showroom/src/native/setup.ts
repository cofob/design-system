import type { NativeTab } from "./examples.ts";

interface Code {
  language: "kotlin" | "rust" | "swift" | "toml" | "xml";
  code: string;
}

export interface NativeSetup {
  tab: NativeTab;
  title: string;
  requirements: string;
  /** Adds the package from a clone of the repository. After the first release, this is the real command. */
  install: Code;
  theme: Code;
  options: string;
  /** The folder with the README. */
  directory: string;
  /** Starts the showroom app from the root of the repository, after `showroomCommand`. */
  showroom: string[];
}

export const cloneCommand = "git clone https://github.com/cofob/design-system.git";

/** Writes the documentation for the showroom apps. */
export const showroomCommand = "npm ci && npm run docs:native";

/** The folder of a platform in examples/native. The packages have the same names. */
export const platformFolder = ({ directory }: Pick<NativeSetup, "directory">): string =>
  directory.replace("packages/design-system-", "");

/** The texts have code between backticks. */
export const nativeSetup: NativeSetup[] = [
  {
    tab: "csharp",
    title: "Windows",
    requirements: "Windows 11 24H2 (10.0.26100), .NET 11, and Windows App SDK 2.7.",
    install: {
      language: "xml",
      code: `<!-- project file -->
<ProjectReference Include="../design-system/packages/design-system-windows/src/Cofob.DesignSystem.WinUI/Cofob.DesignSystem.WinUI.csproj" />`,
    },
    theme: {
      language: "xml",
      code: `<!-- App.xaml -->
<ResourceDictionary.MergedDictionaries>
    <XamlControlsResources xmlns="using:Microsoft.UI.Xaml.Controls" />
    <cf:CfTheme xmlns:cf="using:Cofob.DesignSystem" Style="Cofob" ColorMode="System" Density="Compact" />
</ResourceDictionary.MergedDictionaries>`,
    },
    options:
      "Call `CfTheme.Current.Register(window)` after you set the content of a window. `Style` is `Cofob` or `System`. `Density` is `Comfortable`, `Compact`, or `Dense`, and `Cf.Density` sets it for one element.",
    directory: "packages/design-system-windows",
    showroom: ["cd packages/design-system-windows", "dotnet run --project gallery -c Release"],
  },
  {
    tab: "swift",
    title: "macOS, iOS, and iPadOS",
    requirements: "macOS 27 or iOS 27, and Swift 6.4.",
    install: {
      language: "swift",
      code: `// Package.swift
platforms: [.macOS(.v27), .iOS(.v27)],
dependencies: [
  .package(path: "../design-system/packages/design-system-apple")
],
targets: [
  .executableTarget(
    name: "App",
    dependencies: [.product(name: "CofobDesign", package: "design-system-apple")]
  )
]`,
    },
    theme: {
      language: "swift",
      code: `import CofobDesign

WindowGroup {
  ContentView()
    .cofobTheme(CofobTheme(style: .cofob, colorMode: .system))
}`,
    },
    options:
      "`style` is `.cofob` or `.system`. `density` is `.comfortable`, `.compact`, or `.dense`. The default is `.compact` on the Mac and `.comfortable` on touch devices. `.environment(\\.cofobTheme.density, .dense)` sets it for one view.",
    directory: "packages/design-system-apple",
    showroom: ["open packages/design-system-apple/Gallery/Gallery.xcodeproj"],
  },
  {
    tab: "kotlin",
    title: "Android",
    requirements:
      "Android 11 (API 30), `compileSdk` 37.1, and the Android Gradle plugin 9.5.3 with the Compose plugin.",
    install: {
      language: "kotlin",
      code: `// settings.gradle.kts
includeBuild("../design-system/packages/design-system-android")

// build.gradle.kts
implementation("design-system-android:core")
implementation("androidx.activity:activity-compose:1.13.1")
implementation("androidx.compose.material3:material3")`,
    },
    theme: {
      language: "kotlin",
      code: `setContent {
    CofobTheme(style = CfStyle.Cofob, colorMode = CfColorMode.System) {
        App()
    }
}`,
    },
    options:
      "`style` is `Cofob` or `System`. `density` is `Comfortable`, which is the default, `Compact`, or `Dense`. `CofobDensity` sets it for a part of the app.",
    directory: "packages/design-system-android",
    showroom: ["cd packages/design-system-android", "./gradlew :gallery:installDebug"],
  },
  {
    tab: "rust",
    title: "gpui",
    requirements: "Rust 1.101 and gpui 0.3, on Windows, macOS, or Linux.",
    install: {
      language: "toml",
      code: `# Cargo.toml
[dependencies]
cofob-design-system = { path = "../design-system/packages/design-system-gpui" }
gpui = "0.3"
gpui-kit = { version = "1.1", default-features = false }`,
    },
    theme: {
      language: "rust",
      code: `use cofob_design_system::{ColorMode, Density, Theme, open_window};
use gpui::{AppContext, WindowOptions};

fn main() {
    gpui_kit::platform::application().run(|cx| {
        cofob_design_system::init(cx);
        Theme::set_color_mode(ColorMode::System, cx);
        Theme::set_density(Density::Compact, cx);
        open_window(WindowOptions::default(), cx, |_, cx| cx.new(|_| App)).detach();
    });
}`,
    },
    options:
      "There is one style, `cofob`. The density is `Comfortable`, `Compact`, which is the default, or `Dense`. `density` of `DensityExt` sets it for one element. On Linux, a finished application needs `libxkbcommon-x11` and a driver for Vulkan or OpenGL. On Debian and Ubuntu, these are the packages `libxkbcommon-x11-0` and `mesa-vulkan-drivers`.",
    directory: "packages/design-system-gpui",
    showroom: ["cd packages/design-system-gpui", "cargo run -p cofob-design-system-gallery"],
  },
];
