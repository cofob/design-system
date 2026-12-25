package dev.cofob.examples.admin.server

import dev.cofob.examples.admin.data.Hour
import dev.cofob.examples.admin.data.Region
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.ServiceStatus
import dev.cofob.examples.admin.data.ServiceType
import dev.cofob.examples.admin.data.UptimeDay
import java.time.DayOfWeek
import java.time.Instant
import java.time.ZoneOffset
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.roundToLong
import kotlin.math.sin

const val MINUTE = 60_000L
const val HOUR = 60 * MINUTE
const val DAY = 24 * HOUR

private val descriptions = listOf(
    "account-api" to "Profiles, sessions, and API tokens",
    "audit-log" to "Stores who changed what",
    "auth" to "Sign-in, passkeys, and password reset",
    "avatar-resizer" to "Makes four sizes of each profile picture",
    "billing" to "Invoices, payment methods, and refunds",
    "blog" to "Static blog with 214 posts",
    "booking-api" to "Reservations and free rooms",
    "bounce-handler" to "Reads returned mail and blocks bad addresses",
    "cache-warmer" to "Requests the 500 most read pages after a release",
    "calendar" to "Shared calendars and iCal export",
    "catalog" to "Products, prices, and stock",
    "checkout" to "Cart, shipping, and payment",
    "comments" to "Comments and moderation queue",
    "currency-rates" to "Loads exchange rates each hour",
    "database-vacuum" to "Cleans the main database at night",
    "docs-site" to "Public documentation",
    "exports" to "CSV and PDF exports",
    "feature-flags" to "Flags and percentages for releases",
    "feeds" to "RSS and Atom feeds",
    "geocoder" to "Turns addresses into coordinates",
    "image-proxy" to "Resizes and caches images",
    "import-worker" to "Reads CSV files from customers",
    "invoice-mailer" to "Sends invoices on the first day of the month",
    "landing" to "Home page and price list",
    "link-checker" to "Finds dead links once a week",
    "mailer" to "Sends mail and retries for 24 hours",
    "map-tiles" to "Vector tiles for the maps",
    "media" to "Video upload and streaming",
    "metrics-rollup" to "Reduces raw metrics to hours",
    "notifications" to "Push messages and in-app messages",
    "ocr-worker" to "Reads text from scanned receipts",
    "orders-api" to "Orders and returns",
    "partners" to "Portal for resellers",
    "pdf-renderer" to "Renders HTML to PDF",
    "presence" to "Shows who is online",
    "queue-monitor" to "Restarts queues that stand still",
    "recommendations" to "Related products",
    "reports" to "Weekly sales reports",
    "scheduler" to "Starts jobs at a given time",
    "search" to "Full-text search over products and posts",
    "session-cleaner" to "Removes sessions older than 30 days",
    "shop" to "Storefront",
    "sitemap-builder" to "Writes the sitemap each night",
    "staff" to "Internal tools for support",
    "status" to "Public status page",
    "support-inbox" to "Tickets from mail and chat",
    "thumbnail-worker" to "Makes video thumbnails",
    "webhook-relay" to "Delivers webhooks and keeps failures for retry",
)

private val workers = Regex("worker|handler|warmer|relay|scheduler|monitor|renderer|mailer")
private val jobs = Regex("cleaner|vacuum|rates|checker|rollup|builder|invoice|reports")
private val failed = setOf("exports", "ocr-worker")
private val stopped = setOf("booking-api", "feeds", "partners", "recommendations")

private fun createHours(random: SeededRandom, now: Long, scale: Double, status: ServiceStatus): List<Hour> {
    val end = now / HOUR * HOUR
    val errorRate = 0.0005 + random.next() * 0.004
    val outage = if (random.next() < 0.2) random.integer(20, 140) else -1
    return List(168) { index ->
        val date = Instant.ofEpochMilli(end - (167 - index) * HOUR).atZone(ZoneOffset.UTC)
        val daytime = 0.55 + 0.45 * sin((date.hour - 8) / 24.0 * 2 * PI)
        val weekend = if (date.dayOfWeek >= DayOfWeek.SATURDAY) 0.65 else 1.0
        val down = status == ServiceStatus.Stopped || status == ServiceStatus.Failed && index > 160
        val requests = if (down) 0 else (scale * (0.25 + daytime) * weekend * (0.88 + random.next() * 0.24)).roundToInt()
        val rate = if (abs(index - outage) < 2) 0.08 else errorRate * (0.5 + random.next())
        Hour(date.toInstant().toEpochMilli(), requests, (requests * rate).roundToInt())
    }
}

private fun createUptime(random: SeededRandom, now: Long, status: ServiceStatus): List<UptimeDay> {
    val today = now / DAY * DAY
    val days = List(90) { index ->
        val downtime = when {
            random.next() < 0.97 -> 0
            random.next() < 0.7 -> random.integer(2, 25)
            else -> random.integer(60, 240)
        }
        UptimeDay(today - (89 - index) * DAY, downtime)
    }
    return if (status == ServiceStatus.Failed) days.dropLast(1) + UptimeDay(today, 360) else days
}

fun createServices(random: SeededRandom, now: Long): List<Service> = descriptions.map { (id, description) ->
    val type = if (jobs.containsMatchIn(id)) ServiceType.Cron else if (workers.containsMatchIn(id)) ServiceType.Worker else ServiceType.Web
    val status = if (id in failed) ServiceStatus.Failed else if (id in stopped) ServiceStatus.Stopped else ServiceStatus.Running
    val scale = when (type) {
        ServiceType.Web -> 200 + random.next().pow(3) * 9000
        ServiceType.Worker -> 120.0
        ServiceType.Cron -> 8.0
    }
    // The arguments use the random numbers in this order.
    Service(
        id = id,
        type = type,
        region = random.pick(Region.Helsinki, Region.Helsinki, Region.Frankfurt, Region.Frankfurt, Region.Ashburn, Region.Singapore),
        status = status,
        description = description,
        repository = "git.example.com/platform/$id",
        branch = if (random.next() < 0.85) "main" else "production",
        autoDeploy = random.next() < 0.7,
        instances = if (type == ServiceType.Cron) 1 else random.pick(1, 1, 2, 2, 3),
        memory = random.pick(256, 512, 512, 1024),
        healthPath = if (type == ServiceType.Web) "/healthz" else "",
        version = random.integer(12, 180),
        deployedAt = now - ((0.3 + random.next().pow(3) * 900) * HOUR).roundToLong() - if (status == ServiceStatus.Failed) 2 * DAY else 0,
        latency = if (type == ServiceType.Cron) random.integer(900, 4200) else random.integer(24, 480),
        hours = createHours(random, now, scale, status),
        uptime = createUptime(random, now, status),
    )
}
