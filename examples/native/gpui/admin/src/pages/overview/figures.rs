use cofob_design_system::{
    Card, Grid, Sparkline, Stack, Stat, StatTrend, Tone, TrendDirection, TrendTone,
};
use gpui::ParentElement as _;
use jiff::SignedDuration;

use crate::{
    components::Total,
    format,
    types::{Deployment, Hour, Service, UptimeDay},
};

struct Figure {
    label: &'static str,
    value: String,
    /// The change from the period before, for example 0.05 for 5% more.
    change: f64,
    /// The direction that is good. Without it, the change is neutral.
    better: Option<TrendDirection>,
    history: Vec<f64>,
    period: &'static str,
}

/// The change from one value to another, for example 0.05 for 5% more.
fn change(before: f64, now: f64) -> f64 {
    now / if before == 0. { 1. } else { before } - 1.
}

/// The hours of the day that is `days` days before the last one.
fn day(hours: &[Hour], days: usize) -> Total {
    let end = hours.len().saturating_sub(days * 24);
    hours[end.saturating_sub(24)..end].iter().collect()
}

pub fn key_figures(services: &[Service], hours: &[Hour], deployments: &[Deployment]) -> Grid {
    let (today, yesterday) = (day(hours, 0), day(hours, 1));
    let blocks = hours[hours.len().saturating_sub(72)..].chunks(3);
    let blocks: Vec<Total> = blocks.map(|block| block.iter().collect()).collect();

    let day_length = SignedDuration::from_hours(24);
    let last_hour = hours
        .last()
        .map(|hour| hour.time + SignedDuration::from_hours(1));
    let last_hour = last_hour.unwrap_or_default();
    let per_day: Vec<f64> = (0..14)
        .rev()
        .map(|ago| {
            let end = last_hour - day_length * ago;
            let deployments = deployments.iter().map(|deployment| deployment.started_at);
            deployments
                .filter(|time| *time > end - day_length && *time <= end)
                .count() as f64
        })
        .collect();
    let (before, now) = (
        per_day[..7].iter().sum::<f64>(),
        per_day[7..].iter().sum::<f64>(),
    );

    let downtime = |days: std::ops::Range<usize>| -> f64 {
        let days = services
            .iter()
            .flat_map(|service| service.uptime.get(days.clone()));
        days.flatten()
            .map(|day: &UptimeDay| f64::from(day.downtime_minutes))
            .sum()
    };
    let minutes = 30. * 24. * 60. * services.len().max(1) as f64;
    let availability = |days| 1. - downtime(days) / minutes;
    let (available_before, available) = (availability(30..60), availability(60..90));

    let figures = [
        Figure {
            label: "Requests in 24 hours",
            value: format::compact(today.requests as f64),
            change: change(yesterday.requests as f64, today.requests as f64),
            better: Some(TrendDirection::Up),
            history: blocks.iter().map(|block| block.requests as f64).collect(),
            period: "in a day",
        },
        Figure {
            label: "Error rate in 24 hours",
            value: format::percent(today.error_rate(), 2),
            change: change(yesterday.error_rate(), today.error_rate()),
            better: Some(TrendDirection::Down),
            history: blocks.iter().map(|block| block.error_rate()).collect(),
            period: "in a day",
        },
        Figure {
            label: "Availability in 30 days",
            value: format::percent(available, 2),
            change: change(available_before, available),
            better: Some(TrendDirection::Up),
            history: (0..30)
                .map(|index| -downtime(index * 3..index * 3 + 3))
                .collect(),
            period: "in 30 days",
        },
        Figure {
            label: "Deployments in 7 days",
            value: format::number(now),
            change: change(before, now),
            better: None,
            history: per_day,
            period: "in 7 days",
        },
    ];
    // Two grids, because three columns would leave one figure alone.
    let [requests, errors, availability, deployments] = figures.map(card);
    let pair = |id: &'static str, pair: [Card; 2]| {
        Grid::new(id)
            .columns(2)
            .min_column_width(224.)
            .children(pair)
    };
    Grid::new("figures")
        .columns(2)
        .min_column_width(480.)
        .child(pair("traffic-figures", [requests, errors]))
        .child(pair("service-figures", [availability, deployments]))
}

fn card(figure: Figure) -> Card {
    let Figure {
        label,
        change,
        better,
        ..
    } = figure;
    let direction = if change.abs() < 0.00005 {
        TrendDirection::Flat
    } else if change > 0. {
        TrendDirection::Up
    } else {
        TrendDirection::Down
    };
    let tone = match better {
        Some(better) if direction == better => TrendTone::Success,
        Some(_) if direction != TrendDirection::Flat => TrendTone::Danger,
        _ => TrendTone::Neutral,
    };
    let digits = if change.abs() < 0.01 { 2 } else { 0 };
    let trend = StatTrend::new(direction, format::percent(change.abs(), digits)).tone(tone);
    Card::new().child(
        Stack::new()
            .child(
                Stat::new(label, figure.value)
                    .id(label)
                    .trend(trend)
                    .description(figure.period),
            )
            .child(
                Sparkline::new(figure.history, format!("{label}: history"))
                    .id(format!("{label} history"))
                    .tone(Tone::Accent)
                    .area(true),
            ),
    )
}
