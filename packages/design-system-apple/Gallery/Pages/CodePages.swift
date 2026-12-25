import CofobDesign
import SwiftUI

struct CodeBlockPage: View {
  @State private var framework = "react"

  private let typescript = """
    import { initDesignSystem } from "@cofob/design-system-css";

    initDesignSystem();
    """
  private let yaml = """
    server:
      port: 8080
      host: 127.0.0.1
    log:
      level: info
    """

  var body: some View {
    Examples {
      Example("Basic") { CfCodeBlock("npm install @cofob/design-system-css") }
      Example("Language") { CfCodeBlock(typescript, language: "typescript") }
      Example("Title") { CfCodeBlock(typescript, language: "typescript", title: "src/main.ts") }
      Example("Hidden language") {
        CfCodeBlock("@import \"@cofob/design-system-css\";", language: "css", showLanguage: false)
      }
      Example("Line numbers") { CfCodeBlock(yaml, language: "yaml", lineNumbers: true) }
      Example("Highlighted lines") { CfCodeBlock(yaml, language: "yaml", highlightLines: [2, 5]) }
      Example("Files") {
        CfCodeBlock(files: [
          CfCodeFile("relay.yaml", code: "server:\n  port: 8080", highlightLines: [2]),
          CfCodeFile("compose.yaml", code: "services:\n  relay:\n    ports: [\"8080:8080\"]"),
        ])
      }
      Example("Without a copy button") {
        CfCodeBlock("{ \"status\": \"ok\" }", language: "json", copyable: false)
      }
      Example("Copy button labels") {
        CfCodeBlock(
          "export API_URL=https://api.example.com", language: "bash",
          copyLabels: CfCopyLabels(copy: "Copy variable", copied: "Variable copied", error: "Copy failed"),
          copyResetAfter: .seconds(4), highlight: { code, _ in cfTokenizeBash(code) })
      }
      Example("In tabs") {
        CfTabs("Framework", selection: $framework) {
          CfTab("React", value: "react") { CfCodeBlock("npm install @cofob/design-system-react") }
          CfTab("Svelte", value: "svelte") { CfCodeBlock("npm install @cofob/design-system-svelte") }
        }
      }
    }
  }
}

struct TerminalCodeBlockPage: View {
  private let results = [
    "\u{1B}[32m✓\u{1B}[0m 212 passed",
    "\u{1B}[1;31m✗ 2 failed\u{1B}[0m",
    "\u{1B}]8;;https://example.com/report\u{07}Open the report\u{1B}]8;;\u{07}",
  ]

  var body: some View {
    Examples {
      Example("Basic") {
        CfTerminalCodeBlock([CfTerminalEntry("npm ci", output: "added 214 packages in 6s")])
      }
      Example("Several commands") {
        CfTerminalCodeBlock(
          [
            CfTerminalEntry("git switch main"),
            CfTerminalEntry("git pull", output: "Already up to date."),
            CfTerminalEntry("npm run build -- --mode \"production\"", output: "42 pages built"),
          ], label: "Build the site")
      }
      Example("Colors and links") {
        CfTerminalCodeBlock(
          [CfTerminalEntry("npm test", output: results.joined(separator: "\n"))], label: "Test results")
      }
      Example("Prompt") {
        CfTerminalCodeBlock(
          [CfTerminalEntry("node --version", output: "v24.11.0")], label: "PowerShell", prompt: "PS>")
      }
      Example("Without a copy button") {
        CfTerminalCodeBlock(
          [CfTerminalEntry("npm run build", output: "42 pages built")], label: "Build log", copyable: false)
      }
      Example("Labels") {
        CfTerminalCodeBlock(
          [CfTerminalEntry("df -h /", output: "/dev/sda1  40G  12G  26G  32% /")], label: "Free disk space",
          outputLabel: "Disk space",
          copyLabels: CfCopyLabels(copy: "Copy", copied: "Done", error: "Copy failed"),
          copyResetAfter: .seconds(4))
      }
    }
  }
}
