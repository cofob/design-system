use jiff::Timestamp;

use super::random::Random;
use crate::types::{LogEntry, LogLevel, Service, ServiceStatus};

/// Milliseconds between two lines.
const INTERVAL: u64 = 1100;

/// A line depends only on its number.
fn create_line(service: &Service, id: u64) -> LogEntry {
    let mut random = Random::new((id * 7 + service.id.len() as u64 * 131) as u32);
    random.next();
    let level = match random.next() {
        value if value < 0.2 => LogLevel::Debug,
        value if value < 0.88 => LogLevel::Info,
        value if value < 0.96 => LogLevel::Warn,
        _ => LogLevel::Error,
    };
    let path = random.pick(&[
        "/",
        "/login",
        "/api/items",
        "/api/items/4812",
        "/api/search?q=lamp",
        "/export",
    ]);
    let messages = match level {
        LogLevel::Debug => vec![
            format!("cache hit key={}", random.hex(8)),
            "pool: 4 of 20 connections in use".into(),
        ],
        LogLevel::Info => vec![
            format!("GET {path} 200 {} ms", random.integer(4, 240)),
            format!("POST {path} 201 {} ms", random.integer(20, 400)),
            format!(
                "job {} finished in {} s",
                random.hex(6),
                random.integer(1, 40)
            ),
        ],
        LogLevel::Warn => vec![
            format!("GET {path} took {} ms", random.integer(1100, 4800)),
            "retry 1 of 2: upstream closed the connection".into(),
        ],
        LogLevel::Error => vec![
            format!("GET {path} 500: connection to db.internal timed out"),
            format!("job {} failed: out of memory", random.hex(6)),
        ],
    };
    LogEntry {
        id,
        time: Timestamp::from_millisecond((id * INTERVAL) as i64).unwrap_or_default(),
        level,
        text: random.pick(&messages).into(),
    }
}

/// Returns the lines after `after`, or the last 120 lines.
pub fn read_log(service: &Service, after: Option<u64>, now: Timestamp) -> Vec<LogEntry> {
    if service.status != ServiceStatus::Running {
        return Vec::new();
    }
    let last = now.as_millisecond().unsigned_abs() / INTERVAL;
    let first = after.map_or(0, |after| after + 1).max(last - 119);
    (first..=last).map(|id| create_line(service, id)).collect()
}
