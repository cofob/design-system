package dev.cofob.design.gallery.pages

import androidx.compose.runtime.Composable
import dev.cofob.design.CfBadge
import dev.cofob.design.CfBadgeVariant
import dev.cofob.design.CfHeading
import dev.cofob.design.CfHeadingSize
import dev.cofob.design.CfSize
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap
import dev.cofob.design.gallery.label

@Composable
fun BadgeExample() {
    CfBadge("Draft")
}

@Composable
fun BadgeTonesExample() {
    Wrap {
        CfBadge("Draft")
        CfBadge("New", tone = CfTone.Accent)
        CfBadge("Scheduled", tone = CfTone.Info)
        CfBadge("Published", tone = CfTone.Success)
        CfBadge("Outdated", tone = CfTone.Warning)
        CfBadge("Build failed", tone = CfTone.Danger)
    }
}

@Composable
fun BadgeVariantsExample() {
    Wrap {
        CfBadgeVariant.entries.forEach { CfBadge(it.name, tone = CfTone.Accent, variant = it) }
    }
}

@Composable
fun BadgeSizesExample() {
    Wrap {
        CfSize.entries.forEach { CfBadge(it.label, size = it) }
    }
}

@Composable
fun BadgeHeadingExample() {
    Wrap {
        CfHeading("Search", level = 3, size = CfHeadingSize.Sm)
        CfBadge("Beta", tone = CfTone.Accent)
    }
}

val BadgePage = Page(
    "Badge",
    listOf(
        Example("Basic") { BadgeExample() },
        Example("Tones") { BadgeTonesExample() },
        Example("Variants") { BadgeVariantsExample() },
        Example("Sizes") { BadgeSizesExample() },
        Example("In a heading") { BadgeHeadingExample() },
    ),
)
