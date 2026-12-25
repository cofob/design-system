package dev.cofob.examples.messenger.data

/** ID of the user. */
const val ME = "me"

/** Author of the messages of a channel. */
const val CHANNEL = "channel"

private val list = listOf(
    Person(ME, "Robin Vale", "robin", "+00 555 0100", online = true),
    Person("ada", "Ada Reyes", "ada", "+00 555 0112", "Maps, trails, and tea.", online = true),
    Person("tomas", "Tomas Lind", "tomas", "+00 555 0127", "Carpenter. I answer in the evening.", lastSeen = 25),
    Person("mei", "Mei Okafor", "mei", "+00 555 0134", "Frontend developer.", online = true),
    Person("jonas", "Jonas Weir", "jonas", "+00 555 0148", "Away until Monday.", lastSeen = 1500),
    Person("priya", "Priya Sand", "priya", "+00 555 0153", "Designer.", online = true),
    Person("leo", "Leo Marsh", "leo", "+00 555 0166", lastSeen = 190),
    Person("nora", "Nora Quist", "nora", "+00 555 0171", "Reads two books at the same time.", lastSeen = 4400),
    Person("sam", "Sam Oduya", "sam", "+00 555 0189", "Backend developer.", online = true),
)

val people: Map<String, Person> = list.associateBy { it.id }
val contacts: List<Person> = list.filter { it.id != ME }

fun personName(id: String): String = people[id]?.name ?: "Deleted account"

fun firstName(id: String): String = if (id == ME) "You" else personName(id).substringBefore(" ")

fun findUsername(username: String): Person? = list.find { it.username == username }
