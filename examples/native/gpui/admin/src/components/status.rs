use cofob_design_system::{StatusIndicator, Tone};

use crate::{
    store::Store,
    types::{DeploymentStatus, Service, ServiceStatus},
};

pub const fn deployment_tone(status: DeploymentStatus) -> Tone {
    match status {
        DeploymentStatus::Running => Tone::Info,
        DeploymentStatus::Succeeded => Tone::Success,
        DeploymentStatus::Failed => Tone::Danger,
        DeploymentStatus::Canceled => Tone::Neutral,
    }
}

pub fn deployment_status(status: DeploymentStatus) -> StatusIndicator {
    StatusIndicator::new(status.name())
        .tone(deployment_tone(status))
        .animated(status == DeploymentStatus::Running)
}

/// Status of a service. A running deployment and a running restore come first.
pub fn service_status(service: &Service, store: &Store) -> StatusIndicator {
    let mut restores = store
        .backups
        .items()
        .iter()
        .filter_map(|backup| backup.restore.as_ref());
    let busy = if store.deploys(&service.id) {
        Some("deploying")
    } else if restores.any(|restore| restore.target_id == service.id) {
        Some("restoring")
    } else {
        None
    };
    if let Some(busy) = busy {
        return StatusIndicator::new(busy).tone(Tone::Info).animated(true);
    }
    StatusIndicator::new(service.status.name()).tone(match service.status {
        ServiceStatus::Running => Tone::Success,
        ServiceStatus::Stopped => Tone::Neutral,
        ServiceStatus::Failed => Tone::Danger,
    })
}
