use cofob_design_system::{
    DescriptionItem, DescriptionList, DescriptionListLayout, Dialog, Gap, Heading, HeadingSize,
    Kbd, Stack,
};
use gpui::{Action, App, Context, KeyBinding, ParentElement as _, Window, actions};

use super::Main;
use crate::{
    router::{self, Route},
    store::Store,
};

actions!(
    berth,
    [
        OpenCommands,
        ShowShortcuts,
        SearchPage,
        Back,
        Forward,
        OpenOverview,
        OpenServices,
        OpenBackups,
        OpenMembers,
        OpenAccount,
        AddService,
        InviteMembers,
        ImportBackup
    ]
);

pub const CONTEXT: &str = "Berth";
/// Single keys do nothing while a person writes or while a menu or a dialog has the focus.
const SINGLE_KEYS: &str = "Berth && !Input && !CofobPanel && !Select";

const PAGES: [(&str, &str); 5] = [
    ("g o", "Overview"),
    ("g s", "Services"),
    ("g b", "Backups"),
    ("g m", "Members"),
    ("g a", "Account"),
];

pub fn bind_keys(cx: &mut App) {
    let apple = cfg!(target_os = "macos");
    let (commands, back, forward) = if apple {
        ("cmd-k", "cmd-[", "cmd-]")
    } else {
        ("ctrl-k", "alt-left", "alt-right")
    };
    cx.bind_keys([
        KeyBinding::new(commands, OpenCommands, None),
        KeyBinding::new(back, Back, None),
        KeyBinding::new(forward, Forward, None),
        KeyBinding::new("?", ShowShortcuts, Some(SINGLE_KEYS)),
        KeyBinding::new("/", SearchPage, Some(SINGLE_KEYS)),
        KeyBinding::new("g o", OpenOverview, Some(SINGLE_KEYS)),
        KeyBinding::new("g s", OpenServices, Some(SINGLE_KEYS)),
        KeyBinding::new("g b", OpenBackups, Some(SINGLE_KEYS)),
        KeyBinding::new("g m", OpenMembers, Some(SINGLE_KEYS)),
        KeyBinding::new("g a", OpenAccount, Some(SINGLE_KEYS)),
    ]);
}

/// Follows the shortcuts and the menu bar, wherever the focus is.
pub fn handle(window: &Window, cx: &mut Context<Main>) {
    on_action(window, cx, |this, _: &OpenCommands, _, cx| {
        this.commands_open = !this.commands_open;
        cx.notify();
    });
    on_action(window, cx, |this, _: &ShowShortcuts, _, cx| {
        this.shortcuts_open = true;
        cx.notify();
    });
    on_action(window, cx, |this, _: &SearchPage, window, cx| {
        this.page.focus_search(window, cx)
    });
    on_action(window, cx, |_, _: &Back, _, cx| router::back(cx));
    on_action(window, cx, |_, _: &Forward, _, cx| router::forward(cx));
    on_action(window, cx, |_, _: &OpenOverview, _, cx| {
        router::open("/", cx)
    });
    on_action(window, cx, |_, _: &OpenServices, _, cx| {
        router::open("/services", cx)
    });
    on_action(window, cx, |_, _: &OpenBackups, _, cx| {
        router::open("/backups", cx)
    });
    on_action(window, cx, |_, _: &OpenMembers, _, cx| {
        router::open("/members", cx)
    });
    on_action(window, cx, |_, _: &OpenAccount, _, cx| {
        router::open("/account", cx)
    });
    let dialog = |path: &str, dialog| Route::new(path).with("dialog", dialog);
    on_action(window, cx, move |_, _: &AddService, _, cx| {
        router::open(dialog("/services", "add"), cx);
    });
    on_action(window, cx, move |_, _: &InviteMembers, _, cx| {
        router::open(dialog("/members", "invite"), cx);
    });
    on_action(window, cx, move |_, _: &ImportBackup, _, cx| {
        router::open(dialog("/backups", "import"), cx);
    });
}

fn on_action<A: Action>(
    window: &Window,
    cx: &mut Context<Main>,
    run: impl Fn(&mut Main, &A, &mut Window, &mut Context<Main>) + Clone + 'static,
) {
    let (main, window) = (cx.weak_entity(), window.window_handle());
    App::on_action(cx, move |action: &A, cx| {
        let (main, run, action) = (main.clone(), run.clone(), action.boxed_clone());
        // The window is busy with the key now.
        cx.defer(move |cx| {
            window
                .update(cx, |_, window, cx| {
                    if let Some(action) = action.as_any().downcast_ref::<A>() {
                        main.update(cx, |main, cx| run(main, action, window, cx))
                            .ok();
                    }
                })
                .ok();
        });
    });
}

impl Main {
    pub(super) fn shortcuts_dialog(&self, cx: &mut Context<Self>) -> Dialog {
        let this = cx.weak_entity();
        let (back, forward) = if cfg!(target_os = "macos") {
            ("mod+[", "mod+]")
        } else {
            ("alt+left", "alt+right")
        };
        let general = [
            ("mod+k", "Open the command palette"),
            (back, "Go to the last page"),
            (forward, "Go to the next page"),
            ("?", "Show the keyboard shortcuts"),
            ("/", "Go to the search field of the page"),
        ];
        let group = |title: &'static str, shortcuts: &[(&'static str, &'static str)]| {
            let items = shortcuts.iter().map(|&(shortcut, label)| {
                DescriptionItem::new(label, Kbd::shortcut(shortcut).id(shortcut))
            });
            let list = DescriptionList::new(title)
                .layout(DescriptionListLayout::SideBySide)
                .divided(true)
                .term_width(256.);
            Stack::new()
                .gap(Gap::Sm)
                .child(Heading::new(title).level(3).size(HeadingSize::Sm))
                .child(items.fold(list, DescriptionList::item))
        };
        let single = Store::get(cx).settings.single_key_shortcuts;
        let general = if single { &general[..] } else { &general[..3] };
        Dialog::new("shortcuts", "Keyboard shortcuts")
            .open(self.shortcuts_open)
            .on_open_change(move |open, _, cx| {
                this.update(cx, |this, cx| {
                    this.shortcuts_open = open;
                    cx.notify();
                })
                .ok();
            })
            .child(
                Stack::new()
                    .gap(Gap::Lg)
                    .child(group("General", general))
                    .children(single.then(|| group("Pages", &PAGES))),
            )
    }
}
