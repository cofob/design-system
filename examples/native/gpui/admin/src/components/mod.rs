mod chart;
mod deployments;
mod details;
mod incidents;
mod load;
mod page;
mod service_menu;
mod status;
mod traffic;

use cofob_design_system::{Link, LinkItem};
use gpui::{ElementId, SharedString};

pub use self::{
    chart::TrafficChart,
    deployments::deployment_timeline,
    details::{service_deployments, service_details},
    incidents::incident_list,
    load::{load_error, loaded, skeleton},
    page::{Columns, Page, Panel, is_wide, small_text},
    service_menu::service_menu,
    status::{deployment_status, service_status},
    traffic::{Total, last, requests_per_day, sum_hours},
};
use crate::router::{self, Route};

/// A link to a page of the app.
pub fn link(
    id: impl Into<ElementId>,
    label: impl Into<SharedString>,
    route: impl Into<Route>,
) -> Link {
    let route = route.into();
    Link::new(id, label).on_click(move |_, _, cx| router::open(route.clone(), cx))
}

/// A link to a page of the app in a navigation.
pub fn link_item(label: impl Into<SharedString>, route: impl Into<Route>) -> LinkItem {
    let route = route.into();
    LinkItem::new(label).on_click(move |_, _, cx| router::open(route.clone(), cx))
}
