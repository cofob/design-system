use cofob_design_system::{Stack, Tone, UptimeBar, UptimePeriod};
use gpui::ParentElement as _;

use crate::{
    components::{Panel, TrafficChart, incident_list},
    format,
    store::Store,
    types::{Incident, Service, UptimeDay},
};

pub fn summary(service: &Service, store: &Store) -> Stack {
    let incidents = store.incidents.items().iter();
    let incidents: Vec<Incident> = incidents
        .filter(|incident| incident.service_id == service.id)
        .cloned()
        .collect();
    let incidents = (!incidents.is_empty())
        .then(|| Panel::new("Incidents").child(incident_list(incidents, store)));

    let format = store.format();
    let downtime: u32 = service.uptime.iter().map(|day| day.downtime_minutes).sum();
    let minutes = service.uptime.len().max(1) as f64 * 24. * 60.;
    let periods = service.uptime.iter().map(|day: &UptimeDay| {
        let label = format.day(day.time);
        let (status, tone) = match day.downtime_minutes {
            0 => return UptimePeriod::new(label, "Available").tone(Tone::Success),
            1..30 => ("Short interruption", Tone::Warning),
            _ => ("Interruption", Tone::Danger),
        };
        let period = UptimePeriod::new(label, status).tone(tone);
        period.description(format::minutes(day.downtime_minutes))
    });
    let uptime = UptimeBar::new("uptime", service.id.clone(), periods)
        .value_label(format::percent(1. - f64::from(downtime) / minutes, 2));
    let chart = TrafficChart::new("traffic", service.hours.clone());
    Stack::new()
        .children(incidents)
        .child(Panel::new("Availability in 90 days").child(uptime))
        .child(Panel::new("Requests by hour").child(chart))
}
