package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import dev.cofob.design.CfHeading
import dev.cofob.design.CfHeadingSize
import dev.cofob.design.CfSection
import dev.cofob.design.CfSectionLayout
import dev.cofob.design.CfSectionSurface
import dev.cofob.design.CfSize
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun SectionExample() {
    CfSection {
        CfHeading("Releases")
        Text("Version 2.1 fixes keyboard focus in the menu.")
    }
}

@Composable
fun SectionHeaderExample() {
    CfSection(eyebrow = "Work", title = "Projects", description = "Open source tools and libraries.") {
        Text("Each project has a changelog.")
    }
}

@Composable
fun SectionSideBySideExample() {
    CfSection(
        layout = CfSectionLayout.SideBySide,
        title = "Shipping",
        titleSize = CfHeadingSize.Md,
        description = "Orders from the last 30 days.",
    ) {
        Text("We send an order on the next working day.")
        Text("A letter takes two days, and a parcel takes four.")
    }
}

@Composable
fun SectionSurfacesExample() {
    Column {
        CfSectionSurface.entries.forEach { CfSection(surface = it) { Text(it.name) } }
    }
}

@Composable
fun SectionSpacingExample() {
    Column {
        CfSection(spacing = CfSize.Sm, surface = CfSectionSurface.Subtle) { Text("Small") }
        CfSection(spacing = CfSize.Md, surface = CfSectionSurface.Subtle) { Text("Medium") }
        CfSection(spacing = CfSize.Lg, surface = CfSectionSurface.Subtle) { Text("Large") }
    }
}

val SectionPage = Page(
    "Section",
    listOf(
        Example("Basic") { SectionExample() },
        Example("Header") { SectionHeaderExample() },
        Example("Title next to the content") { SectionSideBySideExample() },
        Example("Surfaces") { SectionSurfacesExample() },
        Example("Spacing") { SectionSpacingExample() },
    ),
)
