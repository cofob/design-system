mod delete;
mod deployment;
mod deployments;
mod logs;
mod settings;
mod summary;
mod variables;

use cofob_design_system::{
    Breadcrumbs, Button, EmptyState, IconButtonSize, LinkItem, Stack, TabNav,
};
use gpui::{
    AnyElement, App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render,
    Window,
};

use self::{logs::Logs, settings::SettingsForm, variables::Variables};
use crate::{
    components::{
        Columns, Page, is_wide, link_item, loaded, service_deployments, service_details,
        service_menu, service_status,
    },
    router::{self, Router},
    store::{Store, deployment_path},
    types::{Id, Service},
};

const TABS: [(&str, &str); 5] = [
    ("", "Summary"),
    ("deployments", "Deployments"),
    ("logs", "Logs"),
    ("variables", "Variables"),
    ("settings", "Settings"),
];

/// The content below the tabs. A tab with its own state starts again after each visit.
enum Tab {
    Summary,
    Deployments,
    Deployment(u32),
    Logs(Entity<Logs>),
    Variables(Entity<Variables>),
    Settings(Entity<SettingsForm>),
}

pub struct ServicePage {
    id: Id,
    /// The path below the service, such as `logs`.
    path: Vec<String>,
    /// Empty until the service is loaded.
    tab: Option<Tab>,
    /// The version that the dialog asks about.
    rollback: Option<u32>,
    canceling: bool,
}

impl ServicePage {
    pub fn new(id: Id, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let (router, store) = (Router::global(cx), Store::global(cx));
        cx.observe_in(&router, window, |this, _, window, cx| {
            this.follow(window, cx)
        })
        .detach();
        cx.observe_in(&store, window, |this, _, window, cx| {
            this.follow(window, cx)
        })
        .detach();
        let mut page = Self {
            id,
            path: Vec::new(),
            tab: None,
            rollback: None,
            canceling: false,
        };
        page.follow(window, cx);
        page
    }

    pub fn focus_search(&self, window: &mut Window, cx: &mut App) {
        if let Some(Tab::Logs(logs)) = &self.tab {
            logs.update(cx, |logs, cx| logs.focus_search(window, cx));
        }
    }

    /// Shows the tab of the open address.
    fn follow(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        cx.notify();
        let route = router::current(cx);
        let segments = route.segments();
        let path: Vec<String> = segments.iter().skip(2).map(ToString::to_string).collect();
        let Some(service) = Store::get(cx).service(&self.id).cloned() else {
            self.tab = None;
            return;
        };
        if segments.get(1) != Some(&self.id.as_ref()) || self.tab.is_some() && self.path == path {
            return;
        }
        let id = self.id.clone();
        self.tab = Some(match path.first().map(String::as_str) {
            Some("deployments") => match path.get(1).and_then(|version| version.parse().ok()) {
                Some(version) => Tab::Deployment(version),
                None => Tab::Deployments,
            },
            Some("logs") => Tab::Logs(cx.new(|cx| Logs::new(id, window, cx))),
            Some("variables") => Tab::Variables(cx.new(|cx| Variables::new(id, window, cx))),
            Some("settings") => Tab::Settings(cx.new(|cx| SettingsForm::new(&service, window, cx))),
            _ => Tab::Summary,
        });
        self.path = path;
        self.canceling = false;
    }

    fn deploy(&self, cx: &mut Context<Self>) {
        let id = self.id.clone();
        let started = Store::start_deployment(id.clone(), None, cx);
        cx.spawn(async move |_, cx| {
            let result = started.await;
            cx.update(|cx| match result {
                Ok(deployment) => router::open(deployment_path(&id, deployment.version), cx),
                Err(error) => Store::change(cx, |store, cx| {
                    store.show_error(format!("{id} is not deploying"), error, cx);
                }),
            });
        })
        .detach();
    }

    fn content(&self, service: &Service, cx: &Context<Self>) -> AnyElement {
        let store = Store::get(cx);
        match &self.tab {
            None | Some(Tab::Summary) => summary::summary(service, store).into_any_element(),
            Some(Tab::Deployments) => self.deployments(service, cx).into_any_element(),
            Some(Tab::Deployment(version)) => {
                self.deployment(service, *version, cx).into_any_element()
            }
            Some(Tab::Logs(logs)) => logs.clone().into_any_element(),
            Some(Tab::Variables(variables)) => variables.clone().into_any_element(),
            Some(Tab::Settings(settings)) => settings.clone().into_any_element(),
        }
    }

    fn service(&self, service: &Service, window: &Window, cx: &Context<Self>) -> Stack {
        let id = &self.id;
        let path = self.path.first().map(String::as_str).unwrap_or_default();
        let links = TABS.map(|(tab, label)| {
            let route = format!("/services/{id}/{tab}");
            link_item(label, route.trim_end_matches('/')).current(tab == path)
        });
        let content = self.content(service, cx);
        // In a smaller window, only the summary has the details, below its content.
        let columns = Columns::default().child(content);
        let columns = if is_wide(window) || path.is_empty() {
            let store = Store::get(cx);
            let details = service_details(service, store);
            columns
                .side(details)
                .side(service_deployments(service, store))
        } else {
            columns
        };
        Stack::new()
            .child(TabNav::new("tabs", format!("Pages of {id}"), links))
            .child(columns)
    }
}

impl Render for ServicePage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let store = Store::get(cx);
        let (id, service) = (&self.id, store.service(&self.id));
        let version = match self.tab {
            Some(Tab::Deployment(version)) => Some(version),
            _ => None,
        };
        let path = [
            link_item("Services", "/services"),
            link_item(id.clone(), format!("/services/{id}")).current(version.is_none()),
        ];
        let version =
            version.map(|version| LinkItem::new(format!("Deployment {version}")).current(true));
        let page = Page::new(id.clone())
            .before(Breadcrumbs::new("path", path.into_iter().chain(version)))
            .status(service.map(|service| service_status(service, store)));
        let page = match service {
            Some(service) => page
                .action(
                    Button::new("deploy", "Deploy")
                        .disabled(store.deploys(id))
                        .on_click(cx.listener(|this, _, _, cx| this.deploy(cx))),
                )
                .action(service_menu(service, IconButtonSize::Md)),
            None => page,
        };
        let content = loaded("service", &store.services, |_| match service {
            Some(service) => self.service(service, window, cx).into_any_element(),
            None => {
                let all = Button::new("all", "All services");
                EmptyState::new(format!("No service with the name {id}"))
                    .action(all.on_click(|_, _, cx| router::open("/services", cx)))
                    .into_any_element()
            }
        });
        page.child(content).child(self.rollback_dialog(cx))
    }
}
