use cofob_design_system::{
    Code, CodeCopyMode, DescriptionItem, DescriptionList, DescriptionListLayout, Gap, Inline,
    TextPart,
};
use gpui::ParentElement as _;

use super::{Panel, deployment_timeline, link, loaded};
use crate::{
    format,
    store::{Store, deployment_path},
    types::{Service, ServiceType},
};

pub fn service_details(service: &Service, store: &Store) -> Panel {
    let Service {
        id,
        version,
        settings,
        ..
    } = service;
    let code = |name: &'static str, text: String| {
        DescriptionItem::new(name, Code::new(text).copyable(name, CodeCopyMode::Button))
    };
    let live = match version {
        0 => TextPart::new("No version yet"),
        _ => {
            let link = link(
                "version",
                version.to_string(),
                deployment_path(id, *version),
            );
            let ago = store.format().ago("deployed", service.deployed_at);
            let row = Inline::new().gap(Gap::Sm).child(link).child(ago);
            TextPart::element(version.to_string(), row)
        }
    };
    let address = (service.kind == ServiceType::Web)
        .then(|| code("Address", format!("https://{id}.example.com")));
    let size = format!(
        "{} × {}",
        format::number(settings.instances),
        format::memory(settings.memory)
    );
    let items = address.into_iter().chain([
        code("Internal", format!("{id}.internal:8080")),
        code("Repository", service.repository.to_string()),
        DescriptionItem::new("Branch", settings.branch.clone()),
        DescriptionItem::new("Region", service.region.name()),
        DescriptionItem::new("Size", size),
        DescriptionItem::new("Version", live),
    ]);
    let list = DescriptionList::new("details")
        .layout(DescriptionListLayout::SideBySide)
        .divided(true)
        .term_width(128.);
    Panel::new("Details")
        .description(settings.description.clone())
        .child(items.fold(list, DescriptionList::item))
}

pub fn service_deployments(service: &Service, store: &Store) -> Panel {
    let timeline = loaded("deployments", &store.deployments, |_| {
        deployment_timeline(Some(&service.id), 8, store)
    });
    Panel::new("Recent deployments").child(timeline)
}
