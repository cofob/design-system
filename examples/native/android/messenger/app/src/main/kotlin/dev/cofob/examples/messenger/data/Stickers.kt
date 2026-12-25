package dev.cofob.examples.messenger.data

/**
 * @property src address of the file.
 * @property firstFrame picture of an animated sticker. A sticker without it has no animation.
 */
class Sticker(val id: String, val label: String, val emoji: String, val src: String, val firstFrame: String? = null)

class StickerGroup(val id: String, val label: String, val source: String, val stickers: List<Sticker>)

private const val SERVER = "https://sticks.cfb.wtf"

private fun animated(id: String, label: String, emoji: String, src: String, firstFrame: String) =
    Sticker(id, label, emoji, "$SERVER/$id.original.$src.tgs", "$SERVER/$id.first-frame.$firstFrame.webp")

private fun static(id: String, label: String, emoji: String, src: String) = Sticker(id, label, emoji, "$SERVER/$id.$src.webp")

val stickerGroups = listOf(
    StickerGroup(
        "animated-chris",
        "Mouse",
        "https://t.me/addstickers/animated_chris",
        listOf(
            animated("animated-chris/002", "Surprised", "👀", "2f9abb34ce32", "42213f9b4885"),
            animated("animated-chris/004", "Laughing", "😄", "54585c9829ba", "fc798e78ceb4"),
            animated("animated-chris/010", "Birthday cake", "🎂", "3a79ce18ff02", "1ddf33895ba9"),
            animated("animated-chris/012", "Camera", "📷", "2f639def735c", "095c9531ce36"),
            animated("animated-chris/013", "Cheese", "🧀", "a1b8d592d61d", "d8cc5e7b1780"),
            animated("animated-chris/015", "Confused", "🤔", "686b92e7a23d", "3897001dd704"),
            animated("animated-chris/017", "Alarmed", "❗", "d47a971230e8", "bab8e6e3fbdd"),
            animated("animated-chris/026", "Thumbs up", "👍", "0df38fb672c3", "5ac591653627"),
            animated("animated-chris/027", "Coffee", "☕", "02d556e0d509", "4e9c02a4c464"),
            animated("animated-chris/029", "Happy", "😊", "7bdeed1796ce", "b8418ab5d97c"),
            animated("animated-chris/035", "Big smile", "😁", "7f8d879c2b4b", "2cd9cc8176fd"),
        ),
    ),
    StickerGroup(
        "ph-silver",
        "Fox",
        "https://t.me/addstickers/PhSilver",
        listOf(
            static("ph-silver/001", "Loud fox", "😮", "a52e82197e7e"),
            static("ph-silver/011", "Hungry fox", "😋", "3004f23cf8f8"),
            static("ph-silver/016", "Laughing fox", "😄", "dab72e6f0a94"),
            static("ph-silver/020", "Tired fox", "😴", "3e21f811c471"),
            static("ph-silver/021", "Sleeping fox", "💤", "d4507d49bf7d"),
            static("ph-silver/033", "Serious fox", "😐", "833d32c61ad3"),
            static("ph-silver/040", "Doubtful fox", "🤨", "8d4424605d90"),
            static("ph-silver/072", "Calm fox", "🙂", "47b5bc4f7e1e"),
            static("ph-silver/073", "Curious fox", "🤔", "cf5a24c8b007"),
            static("ph-silver/076", "Joking fox", "😝", "ba4f3c4d1e6c"),
            static("ph-silver/077", "Content fox", "😊", "e6925a54f0bf"),
            static("ph-silver/083", "Fox in autumn", "🍂", "de275415e0d0"),
            static("ph-silver/104", "Two foxes", "🤗", "9bb5d6a6aded"),
        ),
    ),
)

fun findSticker(id: String): Sticker? = stickerGroups.flatMap { it.stickers }.find { it.id == id }
