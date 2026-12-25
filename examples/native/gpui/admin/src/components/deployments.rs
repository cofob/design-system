use cofob_design_system::{EmptyState, Timeline, TimelineItem};
use gpui::{AnyElement, IntoElement as _};

use super::{link, status::deployment_tone};
use crate::{
    store::{Store, deployment_path},
    types::Deployment,
};

/// The newest deployments, of one service or of all services with their names.
pub fn deployment_timeline(service: Option<&str>, limit: usize, store: &Store) -> AnyElement {
    let deployments = store.deployments.items().iter();
    let mut deployments: Vec<&Deployment> = deployments
        .filter(|deployment| service.is_none_or(|service| deployment.service_id == service))
        .collect();
    if deployments.is_empty() {
        return EmptyState::new("No deployments").into_any_element();
    }
    deployments.sort_by_key(|deployment| std::cmp::Reverse(deployment.started_at));
    let format = store.format();
    let items = deployments.into_iter().take(limit).map(|deployment| {
        let Deployment {
            id,
            service_id,
            version,
            ..
        } = deployment;
        let title = match service {
            Some(_) => version.to_string(),
            None => format!("{service_id} {version}"),
        };
        let member = store.member_name(&deployment.member_id);
        TimelineItem::new(link("open", title, deployment_path(service_id, *version)))
            .tone(deployment_tone(deployment.status))
            .tone_label(deployment.status.name())
            .time(format.ago(format!("started {id}"), deployment.started_at))
            .body(format!("{}, {member}", deployment.message))
    });
    items
        .fold(Timeline::new("deployments", "Deployments"), Timeline::item)
        .into_any_element()
}
