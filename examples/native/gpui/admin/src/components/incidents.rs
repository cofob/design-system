use cofob_design_system::{
    Badge, Button, ButtonVariant, Disclosure, EmptyState, Gap, Inline, Size, Stack, Timeline,
    TimelineItem, Tone,
};
use gpui::{AnyElement, IntoElement as _, ParentElement as _};

use super::link;
use crate::{
    store::Store,
    types::{Incident, IncidentStatus},
};

pub fn incident_list(incidents: impl IntoIterator<Item = Incident>, store: &Store) -> AnyElement {
    let mut incidents: Vec<Incident> = incidents.into_iter().collect();
    if incidents.is_empty() {
        return EmptyState::new("No incidents").into_any_element();
    }
    incidents.sort_by_key(|incident| (incident.status, std::cmp::Reverse(incident.started_at)));
    let rows = incidents.into_iter().map(|incident| row(incident, store));
    Stack::new()
        .gap(Gap::None)
        .children(rows)
        .into_any_element()
}

fn row(incident: Incident, store: &Store) -> Disclosure {
    let format = store.format();
    let tone = match incident.status {
        IncidentStatus::Open => Tone::Danger,
        IncidentStatus::Acknowledged => Tone::Warning,
        IncidentStatus::Resolved => Tone::Success,
    };
    let updates = incident
        .updates
        .iter()
        .map(|(time, text)| TimelineItem::new(text.clone()).time(format.date_time(*time)));
    let updates = updates.fold(Timeline::new("updates", "Updates"), Timeline::item);
    let change = |id: &'static str, label: &'static str, status, text: &'static str| {
        let incident = incident.clone();
        Button::new(id, label)
            .size(Size::Sm)
            .on_click(move |_, _, cx| {
                Store::set_incident_status(&incident, status, text, cx);
            })
    };
    let (open, resolved) = (
        incident.status == IncidentStatus::Open,
        incident.status == IncidentStatus::Resolved,
    );
    let acknowledge = open.then(|| {
        change(
            "acknowledge",
            "Acknowledge",
            IncidentStatus::Acknowledged,
            "Ines Varga works on it.",
        )
    });
    let resolve = (!resolved).then(|| {
        change(
            "resolve",
            "Resolve",
            IncidentStatus::Resolved,
            "Closed by Ines Varga.",
        )
        .variant(ButtonVariant::Secondary)
    });
    let service = &incident.service_id;
    let actions = Inline::new()
        .gap(Gap::Sm)
        .children(acknowledge)
        .children(resolve)
        .child(link(
            "service",
            format!("Open {service}"),
            format!("/services/{service}"),
        ));
    Disclosure::new(format!("incident {}", incident.id), incident.title.clone())
        .trailing(Badge::new(incident.status.name()).tone(tone).size(Size::Sm))
        .child(Stack::new().child(updates).child(actions))
}
