//! The window: the bar at the top, the navigation, and the open page.

mod notifications;
mod search;
mod shortcuts;
mod welcome;

use cofob_design_system::{
    Alert, AppShell, AppShellWidth, Avatar, Button, ButtonVariant, DropdownMenu, EmptyState, Gap,
    Icon, IconButton, Kbd, List, ListItem, ListVariant, MenuGroup, MenuItem, Navbar,
    NavbarCollapse, Sidebar, SidebarGroup, Size, Stack, ThemeToggle, ToastViewport, Tone,
};
use gpui::{
    AnyElement, App, AppContext as _, Context, Entity, FocusHandle, InteractiveElement as _,
    IntoElement, ParentElement as _, Render, SharedString, Styled as _, Window, div,
    prelude::FluentBuilder as _,
};

pub use self::shortcuts::{
    Back, Forward, NewNote, NewTask, OpenFiles, OpenNotes, OpenSettings, OpenTasks, OpenToday,
    SHORTCUTS, Search, SearchPage, UploadFiles, bind_keys,
};
use self::welcome::Welcome;
use crate::{
    components::{Page as PageLayout, is_phone, link_item, presence},
    icons,
    pages::{Files, Notes, SettingsPage, Tasks, Today},
    router::{self, Router},
    store::Workspace,
    types::{Presence, YOU},
};

/// The page of the open address. It keeps its state while the address stays on it.
enum Page {
    Today(Entity<Today>),
    Tasks(Entity<Tasks>),
    Notes(Entity<Notes>),
    Files(Entity<Files>),
    Settings(Entity<SettingsPage>),
    Missing,
}

impl Page {
    fn new(path: &str, window: &mut Window, cx: &mut App) -> Self {
        match path {
            "/" => Self::Today(cx.new(Today::new)),
            "/tasks" => Self::Tasks(cx.new(|cx| Tasks::new(window, cx))),
            "/notes" => Self::Notes(cx.new(|cx| Notes::new(window, cx))),
            "/files" => Self::Files(cx.new(|cx| Files::new(window, cx))),
            "/settings" => Self::Settings(cx.new(|cx| SettingsPage::new(window, cx))),
            _ => Self::Missing,
        }
    }
}

pub struct Main {
    path: String,
    page: Page,
    content: FocusHandle,
    welcome: Entity<Welcome>,
    search_open: bool,
}

impl Main {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        cx.observe_in(&Router::global(cx), window, |this, _, window, cx| {
            this.follow(window, cx);
        })
        .detach();
        cx.observe_in(&Workspace::global(cx), window, |this, _, window, cx| {
            this.set_title(window, cx);
            cx.notify();
        })
        .detach();
        cx.observe_window_bounds(window, |_, _, cx| cx.notify())
            .detach();
        shortcuts::handle(window, cx);
        let content = cx.focus_handle();
        window.focus(&content, cx);
        let path = router::current(cx).path;
        let mut main = Self {
            page: Page::new(&path, window, cx),
            path,
            content,
            welcome: cx.new(|cx| Welcome::new(window, cx)),
            search_open: false,
        };
        main.set_title(window, cx);
        main
    }

    /// Shows the page of the open address.
    fn follow(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let path = router::current(cx).path;
        if path != self.path {
            self.page = Page::new(&path, window, cx);
            self.path = path;
            window.focus(&self.content, cx);
        }
        self.set_title(window, cx);
        cx.notify();
    }

    /// Moves the focus to the search field of the page, if it has one.
    fn focus_search(&self, window: &mut Window, cx: &mut App) {
        match &self.page {
            Page::Notes(page) => page.update(cx, |page, cx| page.focus_search(window, cx)),
            Page::Files(page) => page.update(cx, |page, cx| page.focus_search(window, cx)),
            _ => {}
        }
    }

    fn set_title(&mut self, window: &mut Window, cx: &App) {
        let route = router::current(cx);
        let note = Workspace::get(cx).note(&route.get("note"));
        let title: SharedString = match (self.path.as_str(), note) {
            ("/", _) => "Today".into(),
            ("/tasks", _) => "Tasks".into(),
            ("/notes", Some(note)) => note.name(),
            ("/notes", None) => "Notes".into(),
            ("/files", _) => "Files".into(),
            ("/settings", _) => "Settings".into(),
            _ => "Page not found".into(),
        };
        window.set_window_title(&format!("{title} · Weather station"));
    }

    fn navbar(&self, window: &Window, cx: &mut Context<Self>) -> Navbar {
        let phone = is_phone(window);
        let open = cx.listener(|this: &mut Self, _: &gpui::ClickEvent, _, cx| {
            this.search_open = true;
            cx.notify();
        });
        let icon = Icon::new(icons::SEARCH);
        let search = if phone {
            IconButton::new("search", "Search")
                .variant(ButtonVariant::Ghost)
                .icon(icon)
                .on_click(open)
                .into_any_element()
        } else {
            Button::new("search", "Search")
                .variant(ButtonVariant::Secondary)
                .size(Size::Sm)
                .start_icon(icon)
                .end_icon(Kbd::shortcut("mod+k"))
                .on_click(open)
                .into_any_element()
        };
        let actions = div()
            .flex()
            .items_center()
            .gap_2()
            .child(search)
            .child(notifications::Notifications)
            .when(!phone, |this| this.child(ThemeToggle::new("theme")))
            .child(user_menu(cx));
        Navbar::new("navbar", "Weather station")
            .on_home("Weather station, today", |_, _, cx| router::open("/", cx))
            .menu_label("Tools")
            .collapse_at(NavbarCollapse::Never)
            .actions(actions)
    }

    fn page(&self) -> AnyElement {
        match &self.page {
            Page::Today(page) => page.clone().into_any_element(),
            Page::Tasks(page) => page.clone().into_any_element(),
            Page::Notes(page) => page.clone().into_any_element(),
            Page::Files(page) => page.clone().into_any_element(),
            Page::Settings(page) => page.clone().into_any_element(),
            Page::Missing => {
                let home = Button::new("home", "Today");
                let home = home.on_click(|_, _, cx| router::open("/", cx));
                PageLayout::new("Page not found")
                    .child(EmptyState::new("No page has this address").action(home))
                    .into_any_element()
            }
        }
    }
}

fn user_menu(cx: &App) -> DropdownMenu {
    let workspace = Workspace::get(cx);
    let you = workspace.you();
    let name = you.name.clone();
    let trigger = IconButton::new("trigger", format!("{name}, menu"))
        .variant(ButtonVariant::Ghost)
        .content(Avatar::new(name).size(Size::Sm));
    let status = Presence::ALL.iter().map(|presence| {
        MenuItem::new(presence.id(), presence.label()).radio(you.presence == *presence)
    });
    let connection = MenuItem::new("connection", "No connection").checkbox(!workspace.connected);
    DropdownMenu::new("user", trigger)
        .item(MenuGroup::new(status).label("Status"))
        .item(MenuGroup::new([connection]).label("Test"))
        .item(MenuGroup::new([
            MenuItem::new("settings", "Settings").shortcut("mod+,")
        ]))
        .on_select(|id, _, cx| match id.as_ref() {
            "settings" => router::open("/settings", cx),
            "connection" => Workspace::change(cx, |workspace, _| {
                workspace.connected = !workspace.connected;
            }),
            id => {
                if let Some(presence) = Presence::find(id) {
                    Workspace::change(cx, |workspace, _| workspace.set_presence(presence));
                }
            }
        })
}

fn sidebar(phone: bool, path: &str, cx: &App) -> Sidebar {
    let workspace = Workspace::get(cx);
    let tasks = workspace.your_tasks().len();
    let item = |label: &'static str, address: &'static str, icon: &str| {
        link_item(label, address)
            .icon(icon)
            .current(path == address)
    };
    let your_tasks = item("Tasks", "/tasks", icons::LIST_CHECKS);
    let your_tasks = if tasks > 0 {
        your_tasks.badge(tasks.to_string())
    } else {
        your_tasks
    };
    let pages = SidebarGroup::new([
        item("Today", "/", icons::CALENDAR_DAYS),
        your_tasks,
        item("Notes", "/notes", icons::NOTEBOOK_TEXT),
        item("Files", "/files", icons::FILES),
    ]);
    let team = workspace.data.people.iter();
    let team = team.filter(|person| person.id != YOU).map(|person| {
        let avatar = Avatar::new(person.name.clone()).size(Size::Sm).alt("");
        ListItem::new(person.id.clone(), person.name.clone())
            .leading(avatar)
            .trailing(presence(person.presence).id(format!("presence {}", person.id)))
    });
    let team = List::new("team")
        .label("Team")
        .variant(ListVariant::Plain)
        .items(team);
    let footer = Stack::new()
        .gap(Gap::Sm)
        .when(phone, |this| {
            this.child(div().flex().child(ThemeToggle::new("sidebar-theme")))
        })
        .child(team);
    Sidebar::new("navigation")
        .label("Workspace")
        .group(pages)
        .footer(footer)
}

impl Render for Main {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let workspace = Workspace::get(cx);
        let toasts = workspace.toasts.clone();
        let failed = (!workspace.saved).then(|| {
            Alert::new("not-saved")
                .tone(Tone::Warning)
                .title("The changes are not saved")
                .text("The disk does not accept the data. Make space, or close the app and check the folder.")
        });
        let content = div()
            .track_focus(&self.content)
            .flex()
            .flex_col()
            .size_full()
            .children(failed)
            .child(div().flex_1().min_h_0().child(self.page()));
        let shell = AppShell::new("workspace")
            .full_height(true)
            .width(AppShellWidth::Full)
            .header(self.navbar(window, cx))
            .sidebar(sidebar(is_phone(window), &self.path, cx))
            .child(content);
        div()
            .size_full()
            .child(shell)
            .child(self.search(cx))
            .child(self.welcome.clone())
            .child(ToastViewport::new(&toasts))
    }
}
