package dev.cofob.examples.messenger.data

import dev.cofob.design.CfEmojiPickerGroup
import dev.cofob.design.CfEmojiPickerItem

/** Each line has an emoji, its name, and more words for the search. */
private val lists = mapOf(
    "Smileys" to """
        😀 grinning face|happy smile
        😄 smiling eyes|happy joy
        😁 beaming face|grin
        😂 tears of joy|laugh funny
        🙂 slight smile|ok
        😉 wink|joke
        😊 warm smile|blush thanks
        😍 heart eyes|love
        😘 kiss|love
        😎 sunglasses|cool
        🤔 thinking|question hmm
        🤨 raised eyebrow|doubt
        😐 neutral face|meh
        🙄 rolling eyes|bored
        😴 sleeping|tired night
        😮 surprised|wow open mouth
        😢 crying|sad tear
        😭 loud crying|sad
        😅 sweat smile|relief
        😬 grimace|awkward
        😇 halo|innocent
        🥳 party face|birthday celebrate
        😡 angry|mad
        🤯 exploding head|mind blown
        🤗 hug|thanks
        🫡 salute|yes
        🫠 melting|hot
        🤒 thermometer|ill sick
        🥶 cold face|freezing
        🥱 yawn|tired
    """,
    "People" to """
        👍 thumbs up|yes ok good like
        👎 thumbs down|no bad
        👏 clapping|bravo applause
        🙌 raised hands|celebrate
        👋 waving hand|hello bye
        🤝 handshake|deal agree
        🙏 folded hands|please thanks
        💪 strong arm|power
        👌 ok hand|good perfect
        ✌️ victory hand|peace
        🤞 crossed fingers|luck hope
        👀 eyes|look watching
        🫶 heart hands|love
        🤷 shrug|unknown
        🙋 raised hand|me question
        🚶 walking|walk
        🏃 running|run hurry
        🧗 climbing|climb
        🚴 cycling|bike
    """,
    "Nature" to """
        🌲 evergreen tree|forest
        🌳 tree|forest park
        🍂 falling leaves|autumn
        🌸 blossom|spring flower
        🌻 sunflower|summer
        🌙 moon|night
        ⭐ star|favorite
        ☀️ sun|weather clear
        ⛅ sun behind cloud|weather
        🌧️ rain|weather wet
        ❄️ snowflake|winter cold
        ⚡ lightning|storm fast
        🌊 wave|sea water
        🔥 fire|hot great
        🌈 rainbow|color
        🦊 fox|animal
        🐭 mouse|animal
        🐱 cat|animal
        🐶 dog|animal
        🐦 bird|animal
        🐝 bee|insect
    """,
    "Food" to """
        ☕ coffee|drink morning
        🍵 tea|drink
        🧃 juice|drink
        🥐 croissant|breakfast
        🍞 bread|breakfast
        🧀 cheese|food
        🍎 apple|fruit
        🍌 banana|fruit
        🍓 strawberry|fruit
        🍕 pizza|food dinner
        🍜 noodles|soup dinner
        🥗 salad|lunch
        🍪 cookie|sweet
        🎂 birthday cake|party
        🍫 chocolate|sweet
    """,
    "Activity" to """
        🎉 party popper|celebrate done
        🎁 present|gift birthday
        🏆 trophy|win
        ⚽ football|sport
        🏀 basketball|sport
        🎸 guitar|music
        🎧 headphones|music
        🎬 film|movie
        📚 books|read
        🎨 palette|art paint
        🧩 puzzle|game
        🎲 dice|game
    """,
    "Travel" to """
        🏔️ mountain|walk snow
        🏕️ camping|tent
        🏖️ beach|sea holiday
        🗺️ map|route
        🧭 compass|direction
        🚗 car|drive
        🚌 bus|travel
        🚆 train|travel
        ✈️ airplane|flight
        🚲 bicycle|bike
        ⛵ sailing boat|sea
        🏠 house|home
        ⛺ tent|camp
    """,
    "Objects" to """
        💡 light bulb|idea
        📌 pin|important
        📎 paper clip|file
        📷 camera|photo
        📱 phone|call
        💻 laptop|computer work
        🔧 wrench|tool repair
        🔨 hammer|tool build
        🔒 lock|closed safe
        🔑 key|open
        ⏰ alarm clock|time
        📅 calendar|date
        📦 package|parcel
        ✏️ pencil|write
        📝 memo|note
        🛒 cart|shop
    """,
    "Symbols" to """
        ❤️ red heart|love
        🧡 orange heart|love
        💚 green heart|love
        💙 blue heart|love
        💜 purple heart|love
        💔 broken heart|sad
        ✅ check mark|done yes
        ❌ cross mark|no wrong
        ❓ question mark|what
        ❗ exclamation mark|important
        💯 hundred|perfect
        ➕ plus|add
        🔁 repeat|again
        🎵 music note|song
        💤 sleep|tired
    """,
)

val emojiGroups = lists.map { (group, list) ->
    CfEmojiPickerGroup(
        group,
        group,
        list.trimIndent().lines().map { line ->
            val (emoji, words) = line.split(" ", limit = 2)
            CfEmojiPickerItem(emoji, words.substringBefore("|").replaceFirstChar(Char::uppercase), emoji, words.substringAfter("|"))
        },
    )
}

val emojis = emojiGroups.flatMap { it.items }

private val labels = emojis.associate { it.id to it.label }

fun emojiLabel(emoji: String): String = labels[emoji] ?: emoji

/** Shown in the menu of a message. */
val quickReactions = listOf("👍", "❤️", "😂", "🎉", "😮", "🙏")
