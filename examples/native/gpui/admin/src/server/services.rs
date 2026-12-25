//! The services of the demo with their traffic and downtime.

use jiff::{SignedDuration, Timestamp, tz::TimeZone};

use super::random::Random;
use crate::types::{Hour, Region, Service, ServiceSettings, ServiceStatus, ServiceType, UptimeDay};

pub const HOUR: SignedDuration = SignedDuration::from_hours(1);
pub const DAY: SignedDuration = SignedDuration::from_hours(24);

const DESCRIPTIONS: [(&str, &str); 48] = [
    ("account-api", "Profiles, sessions, and API tokens"),
    ("audit-log", "Stores who changed what"),
    ("auth", "Sign-in, passkeys, and password reset"),
    ("avatar-resizer", "Makes four sizes of each profile picture"),
    ("billing", "Invoices, payment methods, and refunds"),
    ("blog", "Static blog with 214 posts"),
    ("booking-api", "Reservations and free rooms"),
    (
        "bounce-handler",
        "Reads returned mail and blocks bad addresses",
    ),
    (
        "cache-warmer",
        "Requests the 500 most read pages after a release",
    ),
    ("calendar", "Shared calendars and iCal export"),
    ("catalog", "Products, prices, and stock"),
    ("checkout", "Cart, shipping, and payment"),
    ("comments", "Comments and moderation queue"),
    ("currency-rates", "Loads exchange rates each hour"),
    ("database-vacuum", "Cleans the main database at night"),
    ("docs-site", "Public documentation"),
    ("exports", "CSV and PDF exports"),
    ("feature-flags", "Flags and percentages for releases"),
    ("feeds", "RSS and Atom feeds"),
    ("geocoder", "Turns addresses into coordinates"),
    ("image-proxy", "Resizes and caches images"),
    ("import-worker", "Reads CSV files from customers"),
    (
        "invoice-mailer",
        "Sends invoices on the first day of the month",
    ),
    ("landing", "Home page and price list"),
    ("link-checker", "Finds dead links once a week"),
    ("mailer", "Sends mail and retries for 24 hours"),
    ("map-tiles", "Vector tiles for the maps"),
    ("media", "Video upload and streaming"),
    ("metrics-rollup", "Reduces raw metrics to hours"),
    ("notifications", "Push messages and in-app messages"),
    ("ocr-worker", "Reads text from scanned receipts"),
    ("orders-api", "Orders and returns"),
    ("partners", "Portal for resellers"),
    ("pdf-renderer", "Renders HTML to PDF"),
    ("presence", "Shows who is online"),
    ("queue-monitor", "Restarts queues that stand still"),
    ("recommendations", "Related products"),
    ("reports", "Weekly sales reports"),
    ("scheduler", "Starts jobs at a given time"),
    ("search", "Full-text search over products and posts"),
    ("session-cleaner", "Removes sessions older than 30 days"),
    ("shop", "Storefront"),
    ("sitemap-builder", "Writes the sitemap each night"),
    ("staff", "Internal tools for support"),
    ("status", "Public status page"),
    ("support-inbox", "Tickets from mail and chat"),
    ("thumbnail-worker", "Makes video thumbnails"),
    (
        "webhook-relay",
        "Delivers webhooks and keeps failures for retry",
    ),
];

const WORKERS: [&str; 8] = [
    "worker",
    "handler",
    "warmer",
    "relay",
    "scheduler",
    "monitor",
    "renderer",
    "mailer",
];
const JOBS: [&str; 8] = [
    "cleaner", "vacuum", "rates", "checker", "rollup", "builder", "invoice", "reports",
];
const FAILED: [&str; 2] = ["exports", "ocr-worker"];
const STOPPED: [&str; 4] = ["booking-api", "feeds", "partners", "recommendations"];

/// The start of the hour or the day in UTC.
pub fn floor(time: Timestamp, size: SignedDuration) -> Timestamp {
    let size = size.as_millis() as i64;
    Timestamp::from_millisecond(time.as_millisecond().div_euclid(size) * size).unwrap_or(time)
}

/// The last `count` hours or days, from the oldest to the newest one.
pub fn periods(
    now: Timestamp,
    size: SignedDuration,
    count: i32,
) -> impl Iterator<Item = Timestamp> {
    let last = floor(now, size);
    (0..count).rev().map(move |ago| last - size * ago)
}

fn create_hours(
    random: &mut Random,
    now: Timestamp,
    scale: f64,
    status: ServiceStatus,
) -> Vec<Hour> {
    let error_rate = 0.0005 + random.next() * 0.004;
    let outage = if random.next() < 0.2 {
        random.integer(20, 140) as i32
    } else {
        -1
    };
    periods(now, HOUR, 168)
        .enumerate()
        .map(|(index, time)| {
            let date = time.to_zoned_datetime(TimeZone::UTC);
            let angle = f64::from(date.hour() - 8) / 24. * std::f64::consts::TAU;
            let daytime = 0.55 + 0.45 * angle.sin();
            let weekend = date.weekday().to_monday_zero_offset() >= 5;
            let down =
                status == ServiceStatus::Stopped || status == ServiceStatus::Failed && index > 160;
            let requests = if down {
                0.
            } else {
                let weekend = if weekend { 0.65 } else { 1. };
                (scale * (0.25 + daytime) * weekend * (0.88 + random.next() * 0.24)).round()
            };
            let rate = if (index as i32 - outage).abs() < 2 {
                0.08
            } else {
                error_rate * (0.5 + random.next())
            };
            Hour {
                time,
                requests: requests as u32,
                errors: (requests * rate).round() as u32,
            }
        })
        .collect()
}

fn create_uptime(random: &mut Random, now: Timestamp, status: ServiceStatus) -> Vec<UptimeDay> {
    let mut days: Vec<UptimeDay> = periods(now, DAY, 90)
        .map(|time| UptimeDay {
            time,
            downtime_minutes: if random.next() < 0.97 {
                0
            } else if random.next() < 0.7 {
                random.integer(2, 25)
            } else {
                random.integer(60, 240)
            },
        })
        .collect();
    if let Some(today) = days.last_mut().filter(|_| status == ServiceStatus::Failed) {
        today.downtime_minutes = 360;
    }
    days
}

pub fn create_services(random: &mut Random, now: Timestamp) -> Vec<Service> {
    let has = |names: &[&str], id: &str| names.iter().any(|name| id.contains(name));
    DESCRIPTIONS
        .iter()
        .map(|&(id, description)| {
            let kind = if has(&JOBS, id) {
                ServiceType::Cron
            } else if has(&WORKERS, id) {
                ServiceType::Worker
            } else {
                ServiceType::Web
            };
            let status = if FAILED.contains(&id) {
                ServiceStatus::Failed
            } else if STOPPED.contains(&id) {
                ServiceStatus::Stopped
            } else {
                ServiceStatus::Running
            };
            let scale = match kind {
                ServiceType::Web => 200. + random.next().powi(3) * 9000.,
                ServiceType::Worker => 120.,
                ServiceType::Cron => 8.,
            };
            // The fields are in the order in which they take random numbers.
            let region = random.pick(&[
                Region::Helsinki,
                Region::Helsinki,
                Region::Frankfurt,
                Region::Frankfurt,
                Region::Ashburn,
                Region::Singapore,
            ]);
            let branch = if random.next() < 0.85 {
                "main"
            } else {
                "production"
            };
            let auto_deploy = random.next() < 0.7;
            let instances = match kind {
                ServiceType::Cron => 1,
                _ => random.pick(&[1, 1, 2, 2, 3]),
            };
            let memory = random.pick(&[256, 512, 512, 1024]);
            let version = random.integer(12, 180);
            let age = HOUR.mul_f64(0.3 + random.next().powi(3) * 900.);
            let failed = if status == ServiceStatus::Failed {
                2
            } else {
                0
            };
            let latency = match kind {
                ServiceType::Cron => random.integer(900, 4200),
                _ => random.integer(24, 480),
            };
            Service {
                id: id.into(),
                kind,
                region,
                status,
                repository: format!("git.example.com/platform/{id}").into(),
                settings: ServiceSettings {
                    branch: branch.into(),
                    description: description.into(),
                    auto_deploy,
                    instances,
                    memory,
                    health_path: health_path(kind).into(),
                },
                version,
                deployed_at: now - age - DAY * failed,
                latency,
                hours: create_hours(random, now, scale, status),
                uptime: create_uptime(random, now, status),
            }
        })
        .collect()
}

pub const fn health_path(kind: ServiceType) -> &'static str {
    match kind {
        ServiceType::Web => "/healthz",
        _ => "",
    }
}
