package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfBadge
import dev.cofob.design.CfCard
import dev.cofob.design.CfDescription
import dev.cofob.design.CfDescriptionList
import dev.cofob.design.CfLink
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

private val details = listOf(
    CfDescription("Status", "Deployed"),
    CfDescription("Branch", "main"),
    CfDescription("Region", "Frankfurt"),
    CfDescription("Duration", "42 s"),
)

@Composable
fun DescriptionListExample() {
    CfDescriptionList(details.take(2))
}

@Composable
fun DescriptionListSideBySideExample() {
    val limits = listOf(CfDescription("Upload size", "5 MB"), CfDescription("Formats", "PNG, JPEG, WebP"))
    CfDescriptionList(limits, sideBySide = true, termWidth = 128.dp)
}

@Composable
fun DescriptionListNumbersExample() {
    val numbers = listOf(
        CfDescription("Photos", "1,284"),
        CfDescription("Videos", "96"),
        CfDescription("Free space", "12.4 GB"),
    )
    CfDescriptionList(numbers, sideBySide = true, alignEnd = true)
}

@Composable
fun DescriptionListColumnsExample() {
    CfDescriptionList(details, minColumnWidth = 128.dp)
}

@Composable
fun DescriptionListDividedExample() {
    val build = listOf(CfDescription("Started", "19 July, 09:00"), CfDescription("Duration", "42 seconds"))
    CfDescriptionList(build, divided = true)
}

@Composable
fun DescriptionListTotalExample() {
    val lines = listOf(
        CfDescription("Keyboard", "€189.00", detail = "Aluminum"),
        CfDescription("Keycaps", "€95.00", detail = "Walnut"),
        CfDescription("Shipping", "€14.00", detail = "Express"),
        CfDescription("Total", "€298.00", total = true),
    )
    CfDescriptionList(lines, sideBySide = true, divided = true, termWidth = 160.dp)
}

@Composable
fun DescriptionListContentExample() {
    val repository = listOf(
        CfDescription("Maintainers") {
            Column {
                Text("Alex")
                Text("Sam")
            }
        },
        CfDescription("Repository") {
            CfLink("cofob/design-system", "https://github.com/cofob/design-system")
        },
    )
    CfDescriptionList(repository)
}

@Composable
fun DescriptionListCardExample() {
    val plan = listOf(
        CfDescription("Plan") { CfBadge("Pro", tone = CfTone.Accent) },
        CfDescription("Renews", "1 August"),
        CfDescription("Price", "€12 per month"),
    )
    CfCard { CfDescriptionList(plan, sideBySide = true, divided = true, termWidth = 96.dp) }
}

val DescriptionListPage = Page(
    "DescriptionList",
    listOf(
        Example("Basic") { DescriptionListExample() },
        Example("Side by side") { DescriptionListSideBySideExample() },
        Example("Numbers") { DescriptionListNumbersExample() },
        Example("Columns") { DescriptionListColumnsExample() },
        Example("Divided") { DescriptionListDividedExample() },
        Example("Details and total") { DescriptionListTotalExample() },
        Example("Custom content") { DescriptionListContentExample() },
        Example("In a card") { DescriptionListCardExample() },
    ),
)
