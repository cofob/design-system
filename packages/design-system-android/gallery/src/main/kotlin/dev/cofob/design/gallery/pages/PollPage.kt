package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfPoll
import dev.cofob.design.CfPollLabels
import dev.cofob.design.CfPollOption
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun PollExample() {
    CfPoll(
        "When do we meet?",
        listOf(CfPollOption("saturday", "Saturday", votes = 4), CfPollOption("sunday", "Sunday", votes = 2)),
    )
}

@Composable
fun PollSeveralExample() {
    CfPoll(
        "What do you bring?",
        listOf(CfPollOption("bread", "Bread", votes = 1), CfPollOption("fruit", "Fruit", votes = 3), CfPollOption("tea", "Tea")),
        initiallySelected = setOf("bread", "fruit"),
        multiple = true,
    )
}

@Composable
fun PollClosedExample() {
    CfPoll(
        "Which color for the door?",
        listOf(CfPollOption("green", "Green", votes = 9), CfPollOption("blue", "Blue", votes = 3)),
        closed = true,
    )
}

@Composable
fun PollControlledExample() {
    var value by remember { mutableStateOf(emptySet<String>()) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfPoll(
            "Tee oder Kaffee?",
            listOf(CfPollOption("tee", "Tee", votes = 2), CfPollOption("kaffee", "Kaffee", votes = 5)),
            value,
            { value = it },
            labels = CfPollLabels("Abstimmen", "Stimme ändern", "Beendet") { "Stimmen: $it" },
        )
        Text("Vote: ${value.joinToString().ifEmpty { "none" }}")
    }
}

val PollPage = Page(
    "Poll",
    listOf(
        Example("Basic") { PollExample() },
        Example("Several answers") { PollSeveralExample() },
        Example("Closed") { PollClosedExample() },
        Example("Controlled and translated") { PollControlledExample() },
    ),
)
