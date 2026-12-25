use cofob_design_system::{
    Alert, Button, ButtonVariant, Card, DescriptionItem, DescriptionList, EmptyState, Gap, Split,
    Stack, StepState, Stepper, StepperItem, TerminalCodeBlock, TerminalEntry, TextPart, Tone,
};
use gpui::{AnyElement, Context, IntoElement as _, ParentElement as _, Styled as _};

use super::ServicePage;
use crate::{
    components::{deployment_status, link, loaded},
    format,
    store::Store,
    types::{Deployment, DeploymentStatus, Service},
};

impl ServicePage {
    pub(super) fn deployment(&self, service: &Service, version: u32, cx: &Context<Self>) -> Stack {
        loaded("deployment", &Store::get(cx).deployments, |deployments| {
            let mut deployments = deployments.iter();
            let deployment = deployments.find(|deployment| {
                deployment.service_id == service.id && deployment.version == version
            });
            match deployment {
                Some(deployment) => self.detail(service, deployment, cx),
                None => EmptyState::new(format!("No deployment with the number {version}"))
                    .into_any_element(),
            }
        })
    }

    fn detail(&self, service: &Service, deployment: &Deployment, cx: &Context<Self>) -> AnyElement {
        let Deployment {
            status,
            steps,
            step,
            ..
        } = deployment;
        let states = steps.iter().enumerate().map(|(index, item)| {
            let state = if index < *step || *status == DeploymentStatus::Succeeded {
                StepState::Complete
            } else if index > *step {
                StepState::Upcoming
            } else if *status == DeploymentStatus::Failed {
                StepState::Error
            } else {
                StepState::Current
            };
            StepperItem::new(item.label, item.label).state(state)
        });
        let current = &steps[*step];
        let result = match status {
            DeploymentStatus::Failed => {
                let variables = format!("/services/{}/variables", service.id);
                let line = current.output.first().cloned().unwrap_or_default();
                let live = format!("Version {} did not change.", service.version);
                let alert = Alert::new("failed")
                    .tone(Tone::Danger)
                    .title(format!("{} failed", current.label))
                    .text(line)
                    .child(cofob_design_system::Text::new(live))
                    .child(gpui::div().flex().child(link(
                        "variables",
                        "Open the variables",
                        variables,
                    )));
                Some(alert)
            }
            DeploymentStatus::Canceled => Some(
                Alert::new("canceled").title(format!("Canceled during the step {}", current.label)),
            ),
            _ => None,
        };
        let entries = steps
            .iter()
            .take(step + 1)
            .map(|step| TerminalEntry::new(step.command.clone()).output(step.output.join("\n")));
        let content = Stack::new()
            .gap(Gap::Lg)
            .child(Stepper::new("steps", current.label, states).label("Steps of the deployment"))
            .children(result)
            .child(TerminalCodeBlock::new("output", entries).label("Output"));
        Split::new("deployment", self.facts(deployment, cx))
            .side_width(272.)
            .child(content)
            .into_any_element()
    }

    fn facts(&self, deployment: &Deployment, cx: &Context<Self>) -> Card {
        let store = Store::get(cx);
        let Deployment {
            id,
            status,
            started_at,
            ..
        } = deployment;
        let status_text = TextPart::from(deployment_status(*status));
        let started = store.format().ago("started", *started_at);
        let list = DescriptionList::new("facts")
            .item(DescriptionItem::new("Status", status_text))
            .item(DescriptionItem::new("Change", deployment.message.clone()))
            .item(DescriptionItem::new("Commit", deployment.commit.clone()))
            .item(DescriptionItem::new(
                "Member",
                store.member_name(&deployment.member_id),
            ))
            .item(DescriptionItem::new("Started", started));
        let list = match deployment.finished_at {
            Some(end) => list.item(DescriptionItem::new(
                "Duration",
                format::duration(*started_at, end),
            )),
            None => list,
        };
        let id = id.clone();
        let cancel = (*status == DeploymentStatus::Running).then(|| {
            Button::new("cancel", "Cancel deployment")
                .variant(ButtonVariant::Secondary)
                .loading(self.canceling)
                .on_click(cx.listener(move |this, _, _, cx| {
                    this.canceling = true;
                    cx.notify();
                    let canceled = Store::cancel_deployment(id.clone(), cx);
                    cx.spawn(async move |this, cx| {
                        canceled.await;
                        this.update(cx, |this, cx| {
                            this.canceling = false;
                            cx.notify();
                        })
                        .ok();
                    })
                    .detach();
                }))
        });
        Card::new().child(Stack::new().child(list).children(cancel))
    }
}
