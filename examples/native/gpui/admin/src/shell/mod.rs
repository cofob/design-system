//! The window: the bar at the top, the navigation, and the open page.

mod commands;
mod notifications;
mod shortcuts;

use cofob_design_system::{
    Alert, AlertVariant, AppShell, AppShellWidth, Avatar, Button, ButtonVariant, ColorMode,
    DropdownMenu, EmptyState, Icon, IconButton, Kbd, MenuGroup, MenuItem, Navbar, NavbarCollapse,
    Sidebar, SidebarGroup, Size, ThemeToggle, ToastViewport, Tone,
};
use gpui::{
    App, AppContext as _, Context, Entity, FocusHandle, InteractiveElement as _, IntoElement,
    ParentElement as _, Render, ScrollHandle, SharedString, Styled as _, Window, div, point,
    prelude::FluentBuilder as _, px,
};

pub use self::shortcuts::{
    AddService, Back, Forward, ImportBackup, InviteMembers, OpenAccount, OpenBackups, OpenCommands,
    OpenMembers, OpenOverview, OpenServices, SearchPage, ShowShortcuts, bind_keys,
};
use crate::{
    components::{self, link_item},
    icons,
    pages::{Account, Backups, Members, Overview, ServicePage, Services},
    router::{self, Router},
    store::Store,
    types::{Id, ServiceStatus},
};

/// The page of the open address. It keeps its state while the address stays on it.
enum Page {
    Overview(Entity<Overview>),
    Services(Entity<Services>),
    Service(Entity<ServicePage>),
    Backups(Entity<Backups>),
    Members(Entity<Members>),
    Account(Entity<Account>),
    Missing,
}

impl Page {
    fn new(path: &[&str], window: &mut Window, cx: &mut App) -> Self {
        match path {
            [] => Self::Overview(cx.new(|cx| Overview::new(window, cx))),
            ["services"] => Self::Services(cx.new(|cx| Services::new(window, cx))),
            ["services", id, ..] => {
                let id: Id = id.to_string().into();
                Self::Service(cx.new(|cx| ServicePage::new(id, window, cx)))
            }
            ["backups"] => Self::Backups(cx.new(|cx| Backups::new(window, cx))),
            ["members"] | ["members", "access"] => {
                Self::Members(cx.new(|cx| Members::new(window, cx)))
            }
            ["account"] => Self::Account(cx.new(|cx| Account::new(window, cx))),
            _ => Self::Missing,
        }
    }

    /// Moves the focus to the search field of the page, if it has one.
    fn focus_search(&self, window: &mut Window, cx: &mut App) {
        match self {
            Self::Services(page) => page.update(cx, |page, cx| page.focus_search(window, cx)),
            Self::Service(page) => page.update(cx, |page, cx| page.focus_search(window, cx)),
            Self::Members(page) => page.update(cx, |page, cx| page.focus_search(window, cx)),
            _ => {}
        }
    }
}

pub struct Main {
    page: Page,
    /// The page and the name of the service. The tabs of one service are one page.
    key: String,
    scroll: ScrollHandle,
    content: FocusHandle,
    commands_open: bool,
    shortcuts_open: bool,
}

impl Main {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        Router::set_window(window.window_handle(), cx);
        let router = Router::global(cx);
        cx.observe_in(&router, window, |this, _, window, cx| {
            this.follow(window, cx)
        })
        .detach();
        let store = Store::global(cx);
        cx.observe(&store, |_, _, cx| cx.notify()).detach();
        cx.observe_window_bounds(window, |_, _, cx| cx.notify())
            .detach();
        window.on_window_should_close(cx, |window, cx| {
            let unsaved = Router::global(cx).read(cx).unsaved;
            if unsaved {
                router::confirm_leave(window, cx, |window, _| window.remove_window());
            }
            !unsaved
        });
        shortcuts::handle(window, cx);
        let content = cx.focus_handle();
        window.focus(&content, cx);
        let route = router::current(cx);
        let mut main = Self {
            page: Page::new(&route.segments(), window, cx),
            key: page_key(&route.segments()),
            scroll: ScrollHandle::new(),
            content,
            commands_open: false,
            shortcuts_open: false,
        };
        main.set_title(window, cx);
        main
    }

    /// Shows the page of the open address.
    fn follow(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let route = router::current(cx);
        let path = route.segments();
        let key = page_key(&path);
        if key != self.key {
            self.page = Page::new(&path, window, cx);
            self.key = key;
            self.scroll.set_offset(point(px(0.), px(0.)));
            window.focus(&self.content, cx);
        }
        self.set_title(window, cx);
        cx.notify();
    }

    fn set_title(&mut self, window: &mut Window, cx: &App) {
        let route = router::current(cx);
        let title: String = match route.segments()[..] {
            [] => "Overview".into(),
            ["services", id, "deployments", version] => format!("{id} {version}"),
            ["services", id, ..] => id.into(),
            ["members", "access"] => "Access".into(),
            [page, ..] => page[..1].to_uppercase() + &page[1..],
        };
        window.set_window_title(&format!("{title} · Berth"));
    }

    fn navbar(&self, window: &Window, cx: &mut Context<Self>) -> Navbar {
        let wide = window.viewport_size().width / window.rem_size() >= 48.;
        let open = cx.listener(|this: &mut Self, _: &gpui::ClickEvent, _, cx| {
            this.commands_open = true;
            cx.notify();
        });
        let icon = Icon::new(icons::SEARCH);
        let search = if wide {
            Button::new("search", "Search")
                .variant(ButtonVariant::Secondary)
                .start_icon(icon)
                .end_icon(Kbd::shortcut("mod+k"))
                .on_click(open)
                .into_any_element()
        } else {
            IconButton::new("search", "Search")
                .variant(ButtonVariant::Ghost)
                .icon(icon)
                .on_click(open)
                .into_any_element()
        };
        let actions = div()
            .flex()
            .items_center()
            .gap_2()
            .child(search)
            .when(wide, |this| this.child(ThemeToggle::new("theme")))
            .child(notifications::Notifications)
            .child(Self::user_menu(cx));
        Navbar::new("navbar", "Berth")
            .on_home("Berth, overview", |_, _, cx| router::open("/", cx))
            .menu_label("Tools")
            .collapse_at(NavbarCollapse::Never)
            .sticky(true)
            .actions(actions)
    }

    fn user_menu(cx: &mut Context<Self>) -> DropdownMenu {
        let store = Store::get(cx);
        let name = store.current_member().map(|member| member.name.clone());
        let name = name.unwrap_or_else(|| "Account".into());
        let trigger = IconButton::new("trigger", "Account menu")
            .variant(ButtonVariant::Ghost)
            .content(Avatar::new(name.clone()).size(Size::Sm));
        let mode = store.settings.color_mode;
        let modes = COLOR_MODES.map(|(id, label, value)| {
            MenuItem::new(id, label)
                .radio(value == mode)
                .keep_open(true)
        });
        let this = cx.weak_entity();
        DropdownMenu::new("account", trigger)
            .item(
                MenuGroup::new([
                    MenuItem::new("profile", "Account"),
                    MenuItem::new("shortcuts", "Keyboard shortcuts").shortcut("?"),
                ])
                .label(name),
            )
            .item(MenuGroup::new(modes).label("Theme"))
            .on_select(move |id, _, cx| match id.as_ref() {
                "profile" => router::open("/account", cx),
                "shortcuts" => {
                    this.update(cx, |this, cx| {
                        this.shortcuts_open = true;
                        cx.notify();
                    })
                    .ok();
                }
                id => set_color_mode(id, cx),
            })
    }

    fn page(&self) -> gpui::AnyElement {
        match &self.page {
            Page::Overview(page) => page.clone().into_any_element(),
            Page::Services(page) => page.clone().into_any_element(),
            Page::Service(page) => page.clone().into_any_element(),
            Page::Backups(page) => page.clone().into_any_element(),
            Page::Members(page) => page.clone().into_any_element(),
            Page::Account(page) => page.clone().into_any_element(),
            Page::Missing => {
                let home = Button::new("home", "Overview");
                let home = home.on_click(|_, _, cx| router::open("/", cx));
                components::Page::new("Page not found")
                    .child(EmptyState::new("No page has this address").action(home))
                    .into_any_element()
            }
        }
    }
}

const COLOR_MODES: [(&str, &str, ColorMode); 3] = [
    ("light", "Light", ColorMode::Light),
    ("dark", "Dark", ColorMode::Dark),
    ("system", "System", ColorMode::System),
];

fn set_color_mode(id: &str, cx: &mut App) {
    if let Some((_, _, mode)) = COLOR_MODES.into_iter().find(|(known, ..)| *known == id) {
        Store::change_settings(cx, |settings| settings.color_mode = mode);
    }
}

fn page_key(path: &[&str]) -> String {
    match path {
        ["members", ..] => "members".into(),
        path => path[..path.len().min(2)].join("/"),
    }
}

fn sidebar(cx: &App) -> Sidebar {
    let store = Store::get(cx);
    let route = router::current(cx);
    let path = route.segments();
    let page = path.first().copied().unwrap_or_default();
    let access = path.get(1) == Some(&"access");
    let count = |count: usize| -> SharedString {
        if count == 0 {
            "".into()
        } else {
            count.to_string().into()
        }
    };
    let services = store.services.items();
    let mut failed: Vec<Id> = services
        .iter()
        .filter(|service| service.status == ServiceStatus::Failed)
        .map(|service| service.id.clone())
        .collect();
    failed.sort();
    let item = |label: &'static str, path: &'static str, icon: &str, current: bool| {
        link_item(label, path).icon(icon).current(current)
    };
    let platform = SidebarGroup::new([
        item("Overview", "/", icons::GAUGE, page.is_empty()),
        item("Services", "/services", icons::SERVER, page == "services")
            .badge(count(services.len())),
        item(
            "Backups",
            "/backups",
            icons::DATABASE_BACKUP,
            page == "backups",
        )
        .badge(count(store.backups.items().len())),
    ]);
    let team = SidebarGroup::new([
        item(
            "Members",
            "/members",
            icons::USERS_ROUND,
            page == "members" && !access,
        )
        .badge(count(store.members.items().len())),
        item(
            "Access",
            "/members/access",
            icons::KEY_ROUND,
            page == "members" && access,
        ),
        item("Account", "/account", icons::USER_ROUND, page == "account"),
    ]);
    let sidebar = Sidebar::new("navigation")
        .label("Pages")
        .group(platform.label("Platform"));
    let sidebar = if failed.is_empty() {
        sidebar
    } else {
        let links = failed
            .into_iter()
            .map(|id| link_item(id.clone(), format!("/services/{id}")).icon(icons::TRIANGLE_ALERT));
        let group = SidebarGroup::new(links).label("Failed services");
        sidebar.group(group.collapsible(true).default_open(true))
    };
    sidebar.group(team.label("Team"))
}

impl Render for Main {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let store = Store::get(cx);
        let failing = store.settings.failing.then(|| {
            let button = Button::new("allow", "Turn off")
                .variant(ButtonVariant::Secondary)
                .size(Size::Sm)
                .on_click(|_, _, cx| {
                    Store::change_settings(cx, |settings| settings.failing = false)
                });
            Alert::new("failing")
                .variant(AlertVariant::Banner)
                .tone(Tone::Warning)
                .title("All requests fail")
                .child(button)
        });
        let toasts = store.toasts.clone();
        let content = div()
            .track_focus(&self.content)
            .children(failing)
            .child(self.page());
        let shell = AppShell::new("berth")
            .full_height(true)
            .width(AppShellWidth::Full)
            .track_scroll(&self.scroll)
            .header(self.navbar(window, cx))
            .sidebar(sidebar(cx))
            .child(content);
        div()
            .key_context(shortcuts::CONTEXT)
            .size_full()
            .child(shell)
            .child(self.commands(cx))
            .child(self.shortcuts_dialog(cx))
            .child(ToastViewport::new(&toasts))
    }
}
