use cofob_design_system::{
    Button, ButtonVariant, ConfirmDialog, EmptyState, Gap, Size, Stack, Table, TableBody,
    TableCell, TableColumn, TableEmpty, TableHeaderTone, TableRow, TableSkeleton, TextPart,
};
use gpui::{Context, ParentElement as _, SharedString, rems};

use super::ServicePage;
use crate::{
    components::{deployment_status, link, load_error, small_text},
    format,
    store::{Store, deployment_path},
    types::{Deployment, DeploymentStatus, Service},
};

impl ServicePage {
    pub(super) fn deployments(&self, service: &Service, cx: &Context<Self>) -> Stack {
        let store = Store::get(cx);
        let resource = &store.deployments;
        let deployments = resource.data.as_ref().map(|all| {
            let all = all
                .iter()
                .filter(|deployment| deployment.service_id == service.id);
            let mut deployments: Vec<&Deployment> = all.collect();
            deployments.sort_by_key(|deployment| std::cmp::Reverse(deployment.version));
            deployments
        });
        let error = resource.error.as_ref().map(|error| {
            load_error(
                "The deployments did not load",
                error,
                resource.loading,
                |_, cx| {
                    Store::change(cx, |store, cx| store.load::<Vec<Deployment>>(cx));
                },
            )
        });
        let body = match &deployments {
            None => TableSkeleton::new()
                .rows(6)
                .label("Loading deployments")
                .into(),
            Some(deployments) if deployments.is_empty() => {
                let empty = EmptyState::new("No deployments");
                TableEmpty::new(TextPart::element("No deployments", empty)).into()
            }
            Some(deployments) => {
                let rows = deployments
                    .iter()
                    .map(|deployment| self.row(service, deployment, cx));
                TableBody::from(rows.collect::<Vec<_>>())
            }
        };
        let table = (deployments.is_some() || error.is_none()).then(|| {
            Table::new("deployments", format!("Deployments of {}", service.id))
                .header_tone(TableHeaderTone::Muted)
                .striped(false)
                .min_width(rems(52.))
                .column(TableColumn::new("Version").row_header().width(rems(5.)))
                .column(TableColumn::new("Status").width(rems(8.)))
                .column("Change")
                .column(TableColumn::new("Started").width(rems(9.)))
                .column(TableColumn::new("Duration").width(rems(7.)).numeric())
                .column(TableColumn::new("Actions").width(rems(8.)).controls())
                .body(body)
        });
        Stack::new().children(error).children(table)
    }

    fn row(&self, service: &Service, deployment: &Deployment, cx: &Context<Self>) -> TableRow {
        let store = Store::get(cx);
        let Deployment {
            id,
            version,
            message,
            ..
        } = deployment;
        let version = *version;
        let path = deployment_path(&service.id, version);
        let author = format!(
            "{}, {}",
            deployment.commit,
            store.member_name(&deployment.member_id)
        );
        let change = Stack::new()
            .gap(Gap::None)
            .child(gpui::Text::new(
                format!("message {id}").into(),
                message.clone(),
            ))
            .child(small_text(author).id(format!("author {id}")));
        let duration = deployment
            .finished_at
            .map(|end| format::duration(deployment.started_at, end));
        let action = if version == service.version {
            TableCell::from("Live")
        } else if deployment.status == DeploymentStatus::Succeeded {
            let roll_back = Button::new(format!("roll back {id}"), "Roll back")
                .size(Size::Sm)
                .variant(ButtonVariant::Secondary)
                .disabled(store.deploys(&service.id))
                .accessibility_label(format!("Roll back to version {version}"))
                .on_click(cx.listener(move |this, _, _, cx| {
                    this.rollback = Some(version);
                    cx.notify();
                }));
            TableCell::element(roll_back)
        } else {
            TableCell::from("")
        };
        TableRow::new()
            .cell(link(format!("open {id}"), version.to_string(), path))
            .cell(deployment_status(deployment.status).id(format!("status {id}")))
            .cell(TextPart::element(SharedString::default(), change))
            .cell(
                store
                    .format()
                    .ago(format!("started {id}"), deployment.started_at),
            )
            .cell(duration.unwrap_or_default())
            .cell(action)
    }

    pub(super) fn rollback_dialog(&self, cx: &Context<Self>) -> ConfirmDialog {
        let store = Store::get(cx);
        let live = store.service(&self.id).map_or(0, |service| service.version);
        let (id, target) = (self.id.clone(), self.rollback);
        let this = cx.weak_entity();
        ConfirmDialog::new(
            "roll-back",
            format!("Roll back {id} to version {}?", target.unwrap_or_default()),
        )
        .description(format!(
            "Version {live} stops after the new instances answer. The variables do not change."
        ))
        .confirm_label("Roll back")
        .open(target.is_some())
        .on_open_change(move |open, _, cx| {
            this.update(cx, |this, cx| {
                if !open {
                    this.rollback = None;
                    cx.notify();
                }
            })
            .ok();
        })
        .on_confirm_async(move |_, cx| {
            let started = Store::start_deployment(id.clone(), target, cx);
            cx.spawn(async move |_| started.await.map(|_| ()).map_err(|error| error.message))
        })
    }
}
