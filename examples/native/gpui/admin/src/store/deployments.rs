use std::time::Duration;

use cofob_design_system::{Toast, Tone};
use gpui::{App, Context, Task};

use super::Store;
use crate::{
    router,
    server::{ApiError, Result},
    types::{Deployment, DeploymentStatus, Id, Incident, Notification, Service},
};

const POLL_INTERVAL: Duration = Duration::from_millis(400);

pub fn deployment_path(service: &str, version: u32) -> String {
    format!("/services/{service}/deployments/{version}")
}

impl Store {
    pub fn deploys(&self, service: &str) -> bool {
        let mut deployments = self.deployments.items().iter();
        deployments.any(|deployment| {
            deployment.service_id == service && deployment.status == DeploymentStatus::Running
        })
    }

    /// Starts a deployment and returns when the server accepts it. A message shows the result later.
    pub fn start_deployment(
        service: Id,
        rollback_to: Option<u32>,
        cx: &mut App,
    ) -> Task<Result<Deployment>> {
        Self::change(cx, |store, cx| {
            let request = store.request(cx, move |server, cx| {
                server.start_deployment(&service, rollback_to, cx)
            });
            cx.spawn(async move |this, cx| {
                let started = request.await?;
                let deployment = started.clone();
                this.update(cx, |this, cx| {
                    this.put_items(vec![started.clone()], cx);
                    let name = format!("{} {}", started.service_id, started.version);
                    let path = deployment_path(&started.service_id, started.version);
                    let toast = |title: String| {
                        let path = path.clone();
                        Toast::new(title)
                            .action("Open", move |_, cx| router::open(path.as_str(), cx))
                    };
                    let (pending, done, failure) = (
                        toast(format!("Deploying {name}")),
                        toast(format!("{name} is live")),
                        toast(format!("{name} is not live")),
                    );
                    let end = Self::follow_deployment(started, cx);
                    this.follow(end, pending, done, failure, cx);
                })
                .ok();
                Ok(deployment)
            })
        })
    }

    /// Starts a deployment from a place without room for an error, and shows it in a message.
    pub fn deploy(service: Id, cx: &mut App) {
        let failure = format!("{service} is not deploying");
        let started = Self::start_deployment(service, None, cx);
        cx.spawn(async move |cx| {
            if let Err(error) = started.await {
                let toast = Toast::new(failure).description(error.message);
                cx.update(|cx| Self::toast(toast.tone(Tone::Danger), cx));
            }
        })
        .detach();
    }

    /// Copies the running deployment into the store until it ends.
    fn follow_deployment(mut deployment: Deployment, cx: &mut Context<Self>) -> Task<Result<()>> {
        cx.spawn(async move |this, cx| {
            while deployment.status == DeploymentStatus::Running {
                cx.background_executor().timer(POLL_INTERVAL).await;
                let id = deployment.id.clone();
                let request = this.update(cx, |this, cx| {
                    this.request(cx, move |server, _| server.deployment(&id))
                });
                let Ok(request) = request else {
                    break;
                };
                // The deployment continues without the app. The next request can succeed.
                if let Ok(current) = request.await {
                    deployment = current;
                    let current = vec![deployment.clone()];
                    this.update(cx, |this, cx| this.put_items(current, cx)).ok();
                }
            }
            this.update(cx, |this, cx| {
                this.load::<Vec<Service>>(cx);
                this.load::<Vec<Incident>>(cx);
                this.load::<Vec<Notification>>(cx);
            })
            .ok();
            if deployment.status == DeploymentStatus::Succeeded {
                return Ok(());
            }
            let output = deployment
                .steps
                .get(deployment.step)
                .map(|step| &step.output);
            let line = output.and_then(|output| output.first()).cloned();
            Err(ApiError::new(line.unwrap_or_default()))
        })
    }

    pub fn cancel_deployment(id: Id, cx: &mut App) -> Task<()> {
        Self::change(cx, |store, cx| {
            let request = store.request(cx, move |server, _| server.cancel_deployment(&id));
            cx.spawn(async move |this, cx| {
                let result = request.await;
                this.update(cx, |this, cx| match result {
                    Ok(deployment) => this.put_items(vec![deployment], cx),
                    Err(error) => this.show_error("The deployment continues", error, cx),
                })
                .ok();
            })
        })
    }
}
