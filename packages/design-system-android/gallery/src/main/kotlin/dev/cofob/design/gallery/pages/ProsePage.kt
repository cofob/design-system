package dev.cofob.design.gallery.pages

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Divider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.Paragraph
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withLink
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfCode
import dev.cofob.design.CfDescription
import dev.cofob.design.CfDescriptionList
import dev.cofob.design.CfKbd
import dev.cofob.design.CfLinkUnderline
import dev.cofob.design.CfProse
import dev.cofob.design.CfProseColumn
import dev.cofob.design.CfProseSize
import dev.cofob.design.CfTypography
import dev.cofob.design.cfLinkStyles
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.hills

@Composable
fun ProseExample() {
    val link = cfLinkStyles(CfLinkUnderline.Always)
    CfProse {
        Heading("Write for the reader")
        Paragraph(
            buildAnnotatedString {
                append("Put the result first. Link to the ")
                withLink(LinkAnnotation.Clickable("sources", link) {}) { append("sources") }
                append(".")
            },
        )
    }
}

@Composable
fun ProseElementsExample() {
    val code = CfTypography.code
    CfProse {
        Heading("Style guide", level = 3)
        BulletList {
            Item("Use short sentences.")
            Item(
                buildAnnotatedString {
                    append("Mark commands as ")
                    withStyle(code) { append("code") }
                    append(".")
                },
            )
        }
        NumberedList {
            Item("Write the draft.")
            Item("Check the links.")
        }
        Quote { Paragraph("Name the source of each quotation.") }
        Code("npm run build")
    }
}

@Composable
fun ProseListsExample() {
    val code = CfTypography.code
    CfProse {
        NumberedList {
            Item {
                Paragraph("Prepare the server.")
                BulletList {
                    Item("Install the updates.")
                    Item(
                        buildAnnotatedString {
                            append("Open port ")
                            withStyle(code) { append("443") }
                            append(".")
                        },
                    )
                }
            }
            Item("Start the service.")
        }
        BulletList {
            Item("Write the draft", checked = true)
            Item("Check the links", checked = false)
        }
        Definitions(
            listOf(
                "Relay" to "A server that forwards the traffic.",
                "Client" to "A program that connects to a relay.",
            ),
        )
    }
}

@Composable
fun ProseTableExample() {
    CfProse {
        Table(
            listOf(Command("save", "S", "Saves the file"), Command("find", "F", "Opens the search")),
            listOf(
                CfProseColumn("Command") { CfCode(it.name) },
                CfProseColumn("Key") { CfKbd("Ctrl+${it.key}") },
                CfProseColumn("Result") { Text(it.result) },
            ),
        )
    }
}

@Composable
fun ProseFigureExample() {
    CfProse {
        Paragraph("The path starts at the lake.")
        Figure("The view from the north side.") {
            Image(
                hills(Color(0xFF0369A1), Color(0xFF7DD3FC), "M0 9 5.5 3l3.25 4.1 2.25-2.2 5 4.1z"),
                "Two mountains",
                Modifier.fillMaxWidth().aspectRatio(16f / 9),
            )
        }
        Divider()
        Paragraph("The second part is steep.")
    }
}

@Composable
fun ProseComponentsExample() {
    CfProse {
        Paragraph("The relay uses these settings.")
        CfDescriptionList(
            listOf(CfDescription("Port", "8080"), CfDescription("Protocol", "UDP")),
            sideBySide = true,
        divided = true,
        )
        Paragraph("Restart it after a change.")
    }
}

@Composable
fun ProseSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfProse(size = CfProseSize.Narrow) {
            Paragraph(
                "Narrow: the default line length for articles. Long lines are difficult to read, so the text stops here.",
            )
        }
        CfProse(size = CfProseSize.Default) {
            Paragraph("Default: the width of the page content. Use it for articles that contain wide tables or code.")
        }
        CfProse(size = CfProseSize.Full) {
            Paragraph("Full: the width of the parent element. Use it when another element limits the line length.")
        }
    }
}

@Composable
fun ProseReadableExample() {
    CfProse(size = CfProseSize.Full, readableText = true) {
        Paragraph(
            "The pump sends its data every ten seconds. The server keeps each value for one day. After that, it keeps " +
                "one value for each hour, so a year of data needs less than one megabyte.",
        )
        Code(
            "curl https://pump.example/values?from=2026-08-01&to=2026-08-31&step=hour&format=csv --output august.csv",
        )
    }
}

private class Command(val name: String, val key: String, val result: String)

val ProsePage = Page(
    "Prose",
    listOf(
        Example("Basic") { ProseExample() },
        Example("Elements") { ProseElementsExample() },
        Example("Lists") { ProseListsExample() },
        Example("Table") { ProseTableExample() },
        Example("Figure") { ProseFigureExample() },
        Example("Components inside") { ProseComponentsExample() },
        Example("Sizes") { ProseSizesExample() },
        Example("Readable lines") { ProseReadableExample() },
    ),
)
