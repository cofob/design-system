package dev.cofob.design.gallery.pages

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import dev.cofob.design.CfSparkline
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun SparklineExample() {
    CfSparkline(listOf(12f, 18f, 15f, 22f, 19f, 28f, 34f, 31f, 42f, 48f), label = "Requests: up from 12 to 48")
}

@Composable
fun SparklineAreaExample() {
    CfSparkline(listOf(2f, 3f, 2f, 5f, 4f, 9f, 14f, 11f), label = "Errors: up from 2 to 11", tone = CfTone.Danger, area = true)
}

@Composable
fun SparklineRangeExample() {
    CfSparkline(
        listOf(41f, 43f, 42f, 44f, 43f, 42f, 45f, 43f),
        label = "CPU load: steady at 43%",
        min = 0f,
        max = 100f,
        area = true,
    )
}

@Composable
fun SparklineGapsExample() {
    CfSparkline(
        listOf(18f, 19f, 21f, null, null, 24f, null, 23f, 22f, 20f),
        label = "Temperature: 18 to 24 °C, with missing values",
    )
}

@Composable
fun SparklineTableExample() {
    val pages = listOf("Home" to listOf(20, 24, 22, 30, 36, 41), "Blog" to listOf(33, 30, 31, 25, 22, 19))
    CfTable(
        pages,
        listOf(
            CfTableColumn("Page") { (name) -> Text(name) },
            CfTableColumn("Views") { (_, views) -> Text("${views.last()}") },
            CfTableColumn("This week") { (_, views) ->
                CfSparkline(views.map { it.toFloat() }, label = "From ${views.first()} to ${views.last()}")
            },
        ),
        label = "Page views",
    )
}

val SparklinePage = Page(
    "Sparkline",
    listOf(
        Example("Basic") { SparklineExample() },
        Example("Area and tone") { SparklineAreaExample() },
        Example("Fixed range") { SparklineRangeExample() },
        Example("Gaps") { SparklineGapsExample() },
        Example("In a table") { SparklineTableExample() },
    ),
)
