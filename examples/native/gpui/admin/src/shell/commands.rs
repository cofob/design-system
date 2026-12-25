use std::collections::BTreeSet;

use cofob_design_system::{CommandGroup, CommandItem, CommandPalette};
use gpui::{App, Context, SharedString, Task};

use super::{COLOR_MODES, Main, set_color_mode};
use crate::{
    router::{self, Route},
    server::ApiError,
    store::Store,
    types::{Id, Service},
};

/// The label, the address, and other words that find the page.
const PAGES: [(&str, &str, &[&str]); 7] = [
    ("Overview", "/", &["traffic", "incidents", "quotas"]),
    ("Services", "/services", &["apps"]),
    (
        "Services that failed",
        "/services?status=failed",
        &["errors", "broken"],
    ),
    ("Backups", "/backups", &["restore", "import"]),
    ("Members", "/members", &["people", "team", "invitations"]),
    ("Access", "/members/access", &["roles", "permissions"]),
    ("Account", "/account", &["settings", "time zone", "density"]),
];

const SERVICE_PAGES: [(&str, &str); 5] = [
    ("Summary", ""),
    ("Deployments", "/deployments"),
    ("Logs", "/logs"),
    ("Variables", "/variables"),
    ("Settings", "/settings"),
];

fn page(id: impl Into<SharedString>, label: impl Into<SharedString>, route: Route) -> CommandItem {
    CommandItem::new(id, label).on_select(move |_, cx| router::open(route.clone(), cx))
}

/// Finds services and members on the server while the person types.
fn search(text: &str, cx: &mut App) -> Task<Result<Vec<CommandGroup>, ApiError>> {
    let text = text.to_lowercase();
    Store::change(cx, |store, cx| {
        store.request(cx, move |server, _| {
            let found = |first: &str, second: &str| {
                format!("{first} {second}").to_lowercase().contains(&text)
            };
            let services = server.db.services.iter();
            let services =
                services.filter(|service| found(&service.id, &service.settings.description));
            let services: Vec<CommandItem> = services.take(8).map(service_command).collect();
            let members = server.db.members.iter();
            let members = members
                .filter(|member| found(&member.name, &member.email))
                .take(5);
            let members: Vec<CommandItem> = members
                .map(|member| {
                    let route = Route::new("/members").with("q", &member.email);
                    page(format!("member-{}", member.id), member.name.clone(), route)
                        .description(member.email.clone())
                })
                .collect();
            let groups = [("Services", services), ("Members", members)];
            Ok(groups
                .into_iter()
                .filter(|(_, commands)| !commands.is_empty())
                .map(|(label, commands)| CommandGroup::new(label, commands))
                .collect())
        })
    })
}

fn service_command(service: &Service) -> CommandItem {
    let id = &service.id;
    let pages = SERVICE_PAGES.map(|(label, path)| {
        let route = Route::new(format!("/services/{id}{path}"));
        page(format!("{id}{path}"), label, route)
    });
    CommandItem::new(format!("service-{id}"), id.clone())
        .description(service.settings.description.clone())
        .groups([CommandGroup::new(id.clone(), pages)])
}

impl Main {
    pub(super) fn commands(&self, cx: &mut Context<Self>) -> CommandPalette {
        let store = Store::get(cx);
        let failing = store.settings.failing;
        let services: BTreeSet<Id> = store
            .services
            .items()
            .iter()
            .map(|service| service.id.clone())
            .collect();
        let deploy = services.into_iter().map(|id| {
            CommandItem::new(format!("deploy-{id}"), id.clone())
                .on_select(move |_, cx| Store::deploy(id.clone(), cx))
        });
        let themes = COLOR_MODES.map(|(id, label, _)| {
            CommandItem::new(format!("theme-{id}"), label)
                .on_select(move |_, cx| set_color_mode(id, cx))
        });
        let dialog = |path: &str, dialog| Route::new(path).with("dialog", dialog);
        let this = cx.weak_entity();
        let show_shortcuts = {
            let this = this.clone();
            move |_: &mut gpui::Window, cx: &mut App| {
                this.update(cx, |this, cx| {
                    this.shortcuts_open = true;
                    cx.notify();
                })
                .ok();
            }
        };
        let actions = [
            page("new-service", "Add a service", dialog("/services", "add")),
            CommandItem::new("deploy", "Deploy a service")
                .groups([CommandGroup::new("Services", deploy)]),
            page("invite", "Invite members", dialog("/members", "invite")),
            page("import", "Import a backup", dialog("/backups", "import")),
            CommandItem::new("theme", "Change the theme")
                .keywords(["dark", "light"])
                .groups([CommandGroup::new("Theme", themes)]),
            CommandItem::new(
                "failures",
                if failing {
                    "Turn off request failures"
                } else {
                    "Turn on request failures"
                },
            )
            .on_select(move |_, cx| {
                Store::change_settings(cx, |settings| settings.failing = !failing);
            }),
            CommandItem::new("shortcuts", "Show the keyboard shortcuts")
                .shortcut("?")
                .on_select(show_shortcuts),
        ];
        let pages = PAGES.map(|(label, path, words)| {
            page(path, label, path.into()).keywords(words.iter().copied())
        });
        CommandPalette::new("commands")
            .label("Commands")
            .placeholder("Pages, actions, services, members")
            .group(CommandGroup::new("Pages", pages))
            .group(CommandGroup::new("Actions", actions))
            .search(|text, cx| search(&text, cx))
            .open(self.commands_open)
            .on_open_change(move |open, _, cx| {
                this.update(cx, |this, cx| {
                    this.commands_open = open;
                    cx.notify();
                })
                .ok();
            })
    }
}
