package dev.cofob.design.gallery.pages

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfAvatar
import dev.cofob.design.CfSize
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap
import dev.cofob.design.gallery.hills

@Composable
fun AvatarExample() {
    CfAvatar("Fox", image = hills(Color(0xFFFDBA74), Color(0xFF475569)), contentDescription = "Portrait of Fox")
}

@Composable
fun AvatarInitialsExample() {
    CfAvatar("Grace Hopper")
}

@Composable
fun AvatarSizesExample() {
    Wrap {
        CfAvatar("Ada Lovelace", size = CfSize.Sm)
        CfAvatar("Alan Turing", size = CfSize.Md)
        CfAvatar("Radia Perlman", size = CfSize.Lg)
    }
}

@Composable
fun AvatarWithNameExample() {
    Wrap {
        CfAvatar("Mira Novak", contentDescription = null)
        Text("Mira Novak")
    }
}

@Composable
fun AvatarBadgeExample() {
    Wrap(16.dp) {
        CfAvatar("Fox", image = hills(Color(0xFFFDBA74), Color(0xFF475569)), badge = 4, badgeLabel = "4 unread messages")
        CfAvatar("Ada Lovelace", dot = true, badgeLabel = "online")
    }
}

val AvatarPage = Page(
    "Avatar",
    listOf(
        Example("Basic") { AvatarExample() },
        Example("Initials") { AvatarInitialsExample() },
        Example("Sizes") { AvatarSizesExample() },
        Example("Next to a name") { AvatarWithNameExample() },
        Example("Count and dot") { AvatarBadgeExample() },
    ),
    control = true,
)
