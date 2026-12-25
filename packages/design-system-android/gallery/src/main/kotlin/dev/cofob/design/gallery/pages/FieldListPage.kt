package dev.cofob.design.gallery.pages

import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.text.input.KeyboardType
import dev.cofob.design.CfFieldList
import dev.cofob.design.CfTextField
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

private class Link(name: String = "", url: String = "") {
    val name = TextFieldState(name)
    val url = TextFieldState(url)
}

@Composable
fun FieldListExample() {
    var links by remember {
        mutableStateOf(listOf(Link("Blog", "https://example.com"), Link("Code", "https://example.org")))
    }
    CfFieldList(
        links,
        { links = it },
        createItem = { Link() },
        label = "Links",
        addLabel = "Add link",
        itemLabel = { "Link $it" },
    ) { _, link ->
        CfTextField(link.name, label = "Name")
        CfTextField(
            link.url,
            label = "Address",
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
        )
    }
}

@Composable
fun FieldListLimitExample() {
    var guests by remember { mutableStateOf(listOf(TextFieldState("Mira"), TextFieldState("Ada"))) }
    CfFieldList(
        guests,
        { guests = it },
        createItem = { TextFieldState() },
        label = "Guests",
        description = "Up to 3.",
        addLabel = "Add guest",
        max = 3,
    ) { _, guest ->
        CfTextField(guest, label = "Name")
    }
}

@Composable
fun FieldListErrorExample() {
    var redirects by remember { mutableStateOf(listOf(Link("/old", "/new"), Link("news", "/blog"))) }
    CfFieldList(
        redirects,
        { redirects = it },
        createItem = { Link() },
        label = "Redirects",
        error = "Correct one redirect.",
        columns = listOf(2f, 3f),
    ) { _, redirect ->
        val invalid = redirect.name.text.isNotEmpty() && !redirect.name.text.startsWith("/")
        CfTextField(redirect.name, label = "From", error = if (invalid) "Start with a slash." else null)
        CfTextField(redirect.url, label = "To")
    }
}

val FieldListPage = Page(
    "FieldList",
    listOf(
        Example("Basic") { FieldListExample() },
        Example("Limit") { FieldListLimitExample() },
        Example("With errors") { FieldListErrorExample() },
    ),
)
