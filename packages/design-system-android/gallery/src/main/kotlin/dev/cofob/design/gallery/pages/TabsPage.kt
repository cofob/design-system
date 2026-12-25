package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfBadge
import dev.cofob.design.CfCode
import dev.cofob.design.CfLink
import dev.cofob.design.CfTab
import dev.cofob.design.CfTabs
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap

@Composable
fun TabsExample() {
    CfTabs(
        listOf(
            CfTab("summary", "Summary") { Text("The build took 42 seconds.") },
            CfTab("logs", "Logs") { Text("No warnings in the last build.") },
            CfTab("artifacts", "Artifacts") { Text("One archive, 3.1 MB.") },
        ),
        label = "Build report",
    )
}

@Composable
fun TabsDefaultExample() {
    CfTabs(
        listOf(
            CfTab("month", "Monthly") { Text("12 EUR each month.") },
            CfTab("year", "Yearly") { Text("120 EUR each year.") },
            CfTab("team", "Team", enabled = false) { Text("Not available yet.") },
        ),
        initiallySelected = "year",
        label = "Billing",
    )
}

@Composable
fun TabsControlledExample() {
    var period by rememberSaveable { mutableStateOf("day") }
    CfTabs(
        listOf(CfTab("day", "Day") { Text("120 visits.") }, CfTab("week", "Week") { Text("940 visits.") }),
        period,
        { period = it },
        label = "Visits",
    )
    Text("Selected: $period")
}

@Composable
fun TabsSyncExample() {
    var manager by rememberSaveable { mutableStateOf("npm") }
    val install = listOf(
        CfTab("npm", "npm") { CfCode("npm install sharp") },
        CfTab("pnpm", "pnpm") { CfCode("pnpm add sharp") },
    )
    val build = listOf(CfTab("npm", "npm") { CfCode("npm run build") }, CfTab("pnpm", "pnpm") { CfCode("pnpm build") })
    CfTabs(install, manager, { manager = it }, label = "Install")
    CfTabs(build, manager, { manager = it }, label = "Build")
}

@Composable
fun TabsVerticalExample() {
    CfTabs(
        listOf(
            CfTab("profile", "Profile") { Text("Your name and photo.") },
            CfTab("security", "Security") { Text("Your password and sessions.") },
        ),
        label = "Settings",
        vertical = true,
    )
}

@Composable
fun TabsFixedHeightExample() {
    val steps = listOf(
        "Install the packages",
        "Check the types",
        "Build the styles",
        "Build the pages",
        "Run the tests",
        "Upload the files",
        "Clear the cache",
        "Send the report",
    )
    CfTabs(
        listOf(
            CfTab("steps", "Steps") {
                Column(Modifier.verticalScroll(rememberScrollState())) {
                    steps.forEachIndexed { index, step -> Text("${index + 1}. $step") }
                }
            },
            CfTab("result", "Result") { Text("All steps passed.") },
        ),
        Modifier.height(192.dp),
        label = "Release",
    )
}

@Composable
fun TabsContentExample() {
    CfTabs(
        listOf(
            CfTab("stable", "Stable") {
                Wrap {
                    Text("Version 2.4")
                    CfBadge("Supported", tone = CfTone.Success)
                }
            },
            CfTab("beta", "Beta") { CfLink("Read the beta notes", onClick = {}) },
        ),
        label = "Releases",
    )
}

val TabsPage = Page(
    "Tabs",
    listOf(
        Example("Basic") { TabsExample() },
        Example("Default and disabled tabs") { TabsDefaultExample() },
        Example("Controlled") { TabsControlledExample() },
        Example("Same selection in several tabs") { TabsSyncExample() },
        Example("Vertical") { TabsVerticalExample() },
        Example("Fixed height") { TabsFixedHeightExample() },
        Example("Rich content") { TabsContentExample() },
    ),
    control = true,
)
