package dev.cofob.design.gallery.pages

import androidx.compose.runtime.Composable
import dev.cofob.design.CfCodeBlock
import dev.cofob.design.CfCodeFile
import dev.cofob.design.CfCopyLabels
import dev.cofob.design.CfTab
import dev.cofob.design.CfTabs
import dev.cofob.design.cfTokenizeBash
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import kotlin.time.Duration.Companion.seconds

private val setup = """
    import { initDesignSystem } from "@cofob/design-system-css";

    initDesignSystem();
""".trimIndent()

private val config = """
    server:
      port: 8080
      host: 127.0.0.1
    log:
      level: info
""".trimIndent()

@Composable
fun CodeBlockExample() {
    CfCodeBlock("npm install @cofob/design-system-css")
}

@Composable
fun CodeBlockLanguageExample() {
    CfCodeBlock(setup, language = "typescript")
}

@Composable
fun CodeBlockTitleExample() {
    CfCodeBlock(setup, language = "typescript", title = "src/main.ts")
}

@Composable
fun CodeBlockHiddenLanguageExample() {
    CfCodeBlock("@import \"@cofob/design-system-css\";", language = "css", showLanguage = false)
}

@Composable
fun CodeBlockLineNumbersExample() {
    CfCodeBlock(config, language = "yaml", lineNumbers = true)
}

@Composable
fun CodeBlockHighlightedLinesExample() {
    CfCodeBlock(config, language = "yaml", highlightLines = setOf(2, 5))
}

@Composable
fun CodeBlockFilesExample() {
    CfCodeBlock(
        listOf(
            CfCodeFile("relay.yaml", "server:\n  port: 8080", highlightLines = setOf(2)),
            CfCodeFile("compose.yaml", "services:\n  relay:\n    ports: [\"8080:8080\"]"),
        ),
    )
}

@Composable
fun CodeBlockNoCopyExample() {
    CfCodeBlock("{ \"status\": \"ok\" }", language = "json", copyable = false)
}

@Composable
fun CodeBlockLabelsExample() {
    CfCodeBlock(
        "export API_URL=https://api.example.com",
        language = "bash",
        copyLabels = CfCopyLabels("Copy variable", "Variable copied", "Copy failed"),
        copyResetAfter = 4.seconds,
    )
}

@Composable
fun CodeBlockHighlightExample() {
    CfCodeBlock(
        "NODE_ENV=production npm run build -- --mode \"production\" # All pages",
        language = "bash",
        highlight = { code, _ -> cfTokenizeBash(code) },
    )
}

@Composable
fun CodeBlockTabsExample() {
    CfTabs(
        listOf(
            CfTab("react", "React") { CfCodeBlock("npm install @cofob/design-system-react") },
            CfTab("svelte", "Svelte") { CfCodeBlock("npm install @cofob/design-system-svelte") },
        ),
        label = "Framework",
    )
}

val CodeBlockPage = Page(
    "CodeBlock",
    listOf(
        Example("Basic") { CodeBlockExample() },
        Example("Language") { CodeBlockLanguageExample() },
        Example("Title") { CodeBlockTitleExample() },
        Example("Hidden language") { CodeBlockHiddenLanguageExample() },
        Example("Line numbers") { CodeBlockLineNumbersExample() },
        Example("Highlighted lines") { CodeBlockHighlightedLinesExample() },
        Example("Files") { CodeBlockFilesExample() },
        Example("Without a copy button") { CodeBlockNoCopyExample() },
        Example("Copy button labels") { CodeBlockLabelsExample() },
        Example("Highlighting") { CodeBlockHighlightExample() },
        Example("In tabs") { CodeBlockTabsExample() },
    ),
)
