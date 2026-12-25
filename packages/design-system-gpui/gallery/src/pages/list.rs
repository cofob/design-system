use cofob_design_system::{
    Avatar, Badge, Button, ButtonVariant, Gap, Icon, List, ListItem, ListVariant, Size, Stack,
    Switch, TextPart, Tone,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    example::{page, wide_example},
    icons::{FOLDER, LAPTOP, SMARTPHONE},
};

fn regions(id: &'static str, label: &'static str, variant: ListVariant) -> List {
    List::new(id).label(label).variant(variant).items([
        ListItem::new("frankfurt", "Frankfurt").trailing("12 ms"),
        ListItem::new("helsinki", "Helsinki").trailing("31 ms"),
    ])
}

fn repository(name: &'static str, description: &'static str, access: &'static str) -> ListItem {
    ListItem::new(name, name)
        .description(description)
        .icon(Icon::new(FOLDER))
        .trailing(Badge::new(access))
        .on_click(|_, _, _| {})
}

fn setting(
    id: &'static str,
    title: &'static str,
    description: &'static str,
    checked: bool,
) -> ListItem {
    ListItem::new(id, title)
        .description(description)
        .trailing(TextPart::element(
            "",
            Switch::new(id, title)
                .label_hidden(true)
                .default_checked(checked),
        ))
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let members = window.use_keyed_state("members", cx, |_, _| {
        vec![("Ada Lovelace", "Owner"), ("Alan Turing", "Editor")]
    });
    let team = members.read(cx).clone().into_iter().map(|(name, role)| {
        let members = members.clone();
        ListItem::new(name, name)
            .description(role)
            .leading(Avatar::new(name).alt(""))
            .on_click(|_, _, _| {})
            .trailing(TextPart::element(
                "",
                Button::new("remove", "Remove")
                    .accessibility_label(format!("Remove {name}"))
                    .variant(ButtonVariant::Secondary)
                    .size(Size::Sm)
                    .on_click(move |_, _, cx| {
                        members.update(cx, |members, cx| {
                            members.retain(|(other, _)| *other != name);
                            cx.notify();
                        });
                    }),
            ))
    });

    page(window, cx)
        .child(wide_example(
            "Basic",
            List::new("storage").items([
                ListItem::new("photos", "Photos")
                    .description("1,204 files")
                    .trailing("18 GB"),
                ListItem::new("documents", "Documents")
                    .description("86 files")
                    .trailing("420 MB"),
            ]),
        ))
        .child(wide_example(
            "Variants",
            Stack::new()
                .gap(Gap::Lg)
                .child(regions("plain", "Plain", ListVariant::Plain))
                .child(regions("divided", "Divided", ListVariant::Divided))
                .child(regions("bordered", "Bordered", ListVariant::Bordered)),
        ))
        .child(wide_example(
            "Links",
            List::new("repositories")
                .variant(ListVariant::Bordered)
                .items([
                    repository("infra", "Servers and DNS", "Private"),
                    repository("website", "Blog and photos", "Public"),
                ]),
        ))
        .child(wide_example(
            "With actions",
            List::new("team").label("Members").items(team),
        ))
        .child(wide_example(
            "Settings",
            List::new("settings").items([
                setting("backups", "Backups", "Every night at 02:00.", true),
                setting(
                    "previews",
                    "Preview deployments",
                    "One for each pull request.",
                    false,
                ),
            ]),
        ))
        .child(wide_example(
            "Sessions",
            List::new("sessions").variant(ListVariant::Bordered).items([
                ListItem::new("laptop", "Firefox on Linux")
                    .description("Berlin, now")
                    .icon(Icon::new(LAPTOP))
                    .trailing(Badge::new("This device").tone(Tone::Success)),
                ListItem::new("phone", "Safari on iPhone")
                    .description("Berlin, 2 hours ago")
                    .icon(Icon::new(SMARTPHONE))
                    .trailing(TextPart::element(
                        "",
                        Button::new("sign-out", "Sign out")
                            .accessibility_label("Sign out Safari on iPhone")
                            .variant(ButtonVariant::Secondary)
                            .size(Size::Sm),
                    )),
            ]),
        ))
        .child(wide_example(
            "Many rows",
            List::new("files")
                .label("Files")
                .variant(ListVariant::Bordered)
                .max_height(gpui::rems(12.))
                .rows(10_000, |index, _, _| {
                    ListItem::new(("file", index), format!("photo-{}.jpg", index + 1))
                }),
        ))
}
