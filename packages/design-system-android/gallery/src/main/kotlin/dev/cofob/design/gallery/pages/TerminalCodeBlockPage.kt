package dev.cofob.design.gallery.pages

import androidx.compose.runtime.Composable
import dev.cofob.design.CfCopyLabels
import dev.cofob.design.CfTerminalCodeBlock
import dev.cofob.design.CfTerminalEntry
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import kotlin.time.Duration.Companion.seconds

@Composable
fun TerminalCodeBlockExample() {
    CfTerminalCodeBlock(listOf(CfTerminalEntry("npm ci", "added 214 packages in 6s")))
}

@Composable
fun TerminalCodeBlockCommandsExample() {
    CfTerminalCodeBlock(
        listOf(
            CfTerminalEntry("git switch main"),
            CfTerminalEntry("git pull", "Already up to date."),
            CfTerminalEntry("npm run build -- --mode \"production\"", "42 pages built"),
        ),
        label = "Build the site",
    )
}

@Composable
fun TerminalCodeBlockColorsExample() {
    val output = listOf(
        "\u001b[32m✓\u001b[0m 212 passed",
        "\u001b[1;31m✗ 2 failed\u001b[0m",
        "\u001b]8;;https://example.com/report\u0007Open the report\u001b]8;;\u0007",
    ).joinToString("\n")
    CfTerminalCodeBlock(listOf(CfTerminalEntry("npm test", output)), label = "Test results")
}

@Composable
fun TerminalCodeBlockPromptExample() {
    CfTerminalCodeBlock(listOf(CfTerminalEntry("node --version", "v24.11.0")), label = "PowerShell", prompt = "PS>")
}

@Composable
fun TerminalCodeBlockNoCopyExample() {
    CfTerminalCodeBlock(
        listOf(CfTerminalEntry("npm run build", "42 pages built")),
        label = "Build log",
        copyable = false,
    )
}

@Composable
fun TerminalCodeBlockLabelsExample() {
    CfTerminalCodeBlock(
        listOf(CfTerminalEntry("df -h /", "/dev/sda1  40G  12G  26G  32% /")),
        label = "Free disk space",
        outputLabel = "Disk space",
        copyLabels = CfCopyLabels("Copy", "Done", "Copy failed"),
        copyResetAfter = 4.seconds,
    )
}

val TerminalCodeBlockPage = Page(
    "TerminalCodeBlock",
    listOf(
        Example("Basic") { TerminalCodeBlockExample() },
        Example("Several commands") { TerminalCodeBlockCommandsExample() },
        Example("Colors and links") { TerminalCodeBlockColorsExample() },
        Example("Prompt") { TerminalCodeBlockPromptExample() },
        Example("Without a copy button") { TerminalCodeBlockNoCopyExample() },
        Example("Labels") { TerminalCodeBlockLabelsExample() },
    ),
)
