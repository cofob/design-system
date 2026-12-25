use cofob_design_system::{
    Button, ButtonVariant, DropdownMenu, Gap, MenuItem, Size, Stack, Text, Tree, TreeAction, TreeDirection, TreeItem,
    TreePlace, find_tree_move, move_tree_items,
};
use gpui::{App, Div, Entity, ParentElement as _, SharedString, Styled as _, Window, div};

use crate::{
    example::{page, wide_example},
    icons::{EYE, EYE_OFF, FILE, FOLDER},
};

fn file(id: &'static str, label: &'static str) -> TreeItem {
    TreeItem::new(id, label).icon(FILE)
}

fn folder(id: &'static str, label: &'static str) -> TreeItem {
    TreeItem::new(id, label).icon(FOLDER)
}

fn rename(items: &mut [TreeItem], id: &str, label: &str) {
    for item in items {
        if item.id == id {
            item.label = label.to_string().into();
        }
        rename(&mut item.children, id, label);
    }
}

fn layer(
    id: &'static str,
    label: &'static str,
    hidden: &Entity<Vec<&'static str>>,
    cx: &App,
) -> TreeItem {
    let is_hidden = hidden.read(cx).contains(&id);
    let verb = if is_hidden { "Show" } else { "Hide" };
    let hidden = hidden.clone();
    TreeItem::new(id, label).muted(is_hidden).actions([
        TreeAction::new(
            format!("{verb} {label}"),
            if is_hidden { EYE_OFF } else { EYE },
            move |_, cx| {
                hidden.update(cx, |hidden, cx| {
                    if is_hidden {
                        hidden.retain(|other| *other != id);
                    } else {
                        hidden.push(id);
                    }
                    cx.notify();
                });
            },
        )
        .active(is_hidden),
    ])
}

fn small_button(id: &'static str, label: &'static str) -> Button {
    Button::new(id, label)
        .variant(ButtonVariant::Secondary)
        .size(Size::Sm)
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let selected = window.use_keyed_state("selected", cx, |_, _| {
        ["invoices", "travel"].map(SharedString::from).to_vec()
    });
    let selection = selected.read(cx).clone();
    let expanded = window.use_keyed_state("expanded", cx, |_, _| Vec::<SharedString>::new());
    let open = expanded.read(cx).clone();
    let open_all = expanded.clone();
    let all_open = open.len() == 2;

    let chapters = window.use_keyed_state("chapters", cx, |_, _| {
        vec![
            TreeItem::new("part-1", "Part one")
                .child(("arrival", "Arrival"))
                .child(("harbor", "The harbor")),
            ("notes", "Notes").into(),
        ]
    });
    let chapter = window.use_keyed_state("chapter", cx, |_, _| {
        vec![SharedString::from("arrival")]
    });
    let renaming = window.use_keyed_state("renaming", cx, |_, _| None::<SharedString>);
    let chapter_items = chapters.read(cx).clone();
    let chapter_value = chapter.read(cx).clone();
    let renamed = renaming.read(cx).clone();
    let start_renaming = {
        let (renaming, id) = (renaming.clone(), chapter_value.first().cloned());
        move |cx: &mut App| renaming.write(cx, id.clone())
    };

    let project = window.use_keyed_state("project", cx, |_, _| {
        vec![
            folder("design", "Design")
                .child(file("sketch", "sketch.png"))
                .child(file("colors", "colors.json")),
            folder("texts", "Texts").child(file("readme", "readme.md")),
        ]
    });
    let project_items = project.read(cx).clone();

    let tracks = window.use_keyed_state("tracks", cx, |_, _| {
        vec![
            TreeItem::new("album", "Album")
                .child(("intro", "Intro"))
                .child(("song", "Song")),
            ("bonus", "Bonus").into(),
        ]
    });
    let track = window.use_keyed_state("track", cx, |_, _| vec![SharedString::from("song")]);
    let track_items = tracks.read(cx).clone();
    let track_value = track.read(cx).clone();
    let move_track = {
        let (tracks, items, value) = (tracks.clone(), track_items.clone(), track_value.clone());
        move |id: &SharedString, _: &mut Window, cx: &mut App| {
            let direction = match id.as_ref() {
                "up" => TreeDirection::Up,
                "down" => TreeDirection::Down,
                "in" => TreeDirection::In,
                _ => TreeDirection::Out,
            };
            if let Some(change) = find_tree_move(&items, &value, direction) {
                tracks.write(cx, move_tree_items(&items, &change));
            }
        }
    };

    let hidden = window.use_keyed_state("hidden", cx, |_, _| vec!["wheels"]);
    let event = window.use_keyed_state("event", cx, |_, _| "No event".to_string());
    let event_text = event.read(cx).clone();
    let menu_event = event.clone();

    page(window, cx)
        .child(wide_example(
            "Basic",
            Tree::new("files", "Files")
                .default_expanded(["src"])
                .default_value(["app"])
                .items([
                    TreeItem::new("src", "src")
                        .child(
                            TreeItem::new("components", "components")
                                .child(("button", "Button.tsx")),
                        )
                        .child(("app", "App.tsx")),
                    TreeItem::new("public", "public").child(("logo", "logo.svg")),
                    ("package", "package.json").into(),
                ]),
        ))
        .child(wide_example(
            "Several items",
            Stack::new()
                .gap(Gap::Sm)
                .child(
                    Tree::new("folders", "Folders")
                        .multiple(true)
                        .default_expanded(["inbox"])
                        .value(selection.clone())
                        .on_value_change(move |value, _, cx| selected.write(cx, value.to_vec()))
                        .items([
                            TreeItem::new("inbox", "Inbox")
                                .child(("invoices", "Invoices"))
                                .child(("travel", "Travel")),
                            ("drafts", "Drafts").into(),
                            ("sent", "Sent").into(),
                        ]),
                )
                .child(Text::new(if selection.is_empty() {
                    "Selected: none".to_string()
                } else {
                    format!("Selected: {}", selection.join(", "))
                })),
        ))
        .child(wide_example(
            "Icons and states",
            Tree::new("backup", "Backup")
                .default_expanded(["documents"])
                .items([
                    folder("documents", "Documents")
                        .child(file("contract", "contract.pdf"))
                        .child(file("old", "old contract.pdf").muted(true))
                        .child(file("locked", "taxes.pdf").disabled(true)),
                    folder("photos", "Photos").child(file("lake", "lake.jpg")),
                ]),
        ))
        .child(wide_example(
            "Links",
            Tree::new("pages", "Pages")
                .default_value(["installation"])
                .items([
                    TreeItem::new("introduction", "Introduction").link(),
                    TreeItem::new("guides", "Guides")
                        .child(TreeItem::new("installation", "Installation").link())
                        .child(TreeItem::new("themes", "Themes").link()),
                    TreeItem::new("reference", "Reference")
                        .link()
                        .child(TreeItem::new("tokens", "Tokens").link()),
                ]),
        ))
        .child(wide_example(
            "Open all",
            Stack::new()
                .gap(Gap::Sm)
                .child(
                    div().flex().child(
                        small_button("open-all", if all_open { "Close all" } else { "Open all" })
                            .on_click(move |_, _, cx| {
                                open_all.write(
                                    cx,
                                    if all_open {
                                        Vec::new()
                                    } else {
                                        vec!["europe".into(), "asia".into()]
                                    },
                                );
                            }),
                    ),
                )
                .child(
                    Tree::new("regions", "Regions")
                        .expanded(open)
                        .on_expanded_change(move |value, _, cx| expanded.write(cx, value.to_vec()))
                        .items([
                            TreeItem::new("europe", "Europe")
                                .child(("frankfurt", "Frankfurt"))
                                .child(("paris", "Paris")),
                            TreeItem::new("asia", "Asia").child(("tokyo", "Tokyo")),
                        ]),
                ),
        ))
        .child(wide_example(
            "New names",
            Stack::new()
                .gap(Gap::Sm)
                .child(
                    div().flex().child(
                        small_button("rename", "Rename")
                            .on_click(move |_, _, cx| start_renaming(cx)),
                    ),
                )
                .child(
                    Tree::new("chapters", "Chapters")
                        .items(chapter_items)
                        .value(chapter_value)
                        .default_expanded(["part-1"])
                        .on_value_change(move |value, _, cx| chapter.write(cx, value.to_vec()))
                        .renaming(renamed)
                        .on_renaming_change(move |id, _, cx| renaming.write(cx, id.cloned()))
                        .rename_label("New title")
                        .on_rename(move |id, label, _, cx| {
                            chapters.update(cx, |items, cx| {
                                rename(items, id, label);
                                cx.notify();
                            });
                        }),
                ),
        ))
        .child(wide_example(
            "Moving items",
            Tree::new("project", "Project")
                .multiple(true)
                .default_expanded(["design", "texts"])
                .items(project_items)
                .can_move(|change| {
                    change.place != TreePlace::Inside
                        || ["design", "texts"].contains(&&*change.target)
                })
                .on_move(move |change, _, cx| {
                    let next = move_tree_items(project.read(cx), change);
                    project.write(cx, next);
                }),
        ))
        .child(wide_example(
            "Moving with a menu",
            Stack::new()
                .gap(Gap::Sm)
                .child(
                    div().flex().child(
                        DropdownMenu::new("move", small_button("move-button", "Move"))
                            .items([
                                MenuItem::new("up", "Move up"),
                                MenuItem::new("down", "Move down"),
                                MenuItem::new("in", "Move into the item above"),
                                MenuItem::new("out", "Move out"),
                            ])
                            .on_select(move_track),
                    ),
                )
                .child(
                    Tree::new("tracks", "Tracks")
                        .items(track_items)
                        .default_expanded(["album"])
                        .value(track_value)
                        .on_value_change(move |value, _, cx| track.write(cx, value.to_vec()))
                        .on_move(move |change, _, cx| {
                            let next = move_tree_items(tracks.read(cx), change);
                            tracks.write(cx, next);
                        }),
                ),
        ))
        .child(wide_example(
            "Buttons in rows",
            Tree::new("layers", "Layers")
                .default_expanded(["car"])
                .items([layer("car", "Car", &hidden, cx)
                    .child(layer("body", "Body", &hidden, cx))
                    .child(layer("wheels", "Wheels", &hidden, cx))]),
        ))
        .child(wide_example(
            "Open and right click",
            Stack::new()
                .gap(Gap::Sm)
                .child(
                    Tree::new("scene", "Scene")
                        .typeahead(false)
                        .on_open(move |id, _, cx| event.write(cx, format!("Open {id}")))
                        .on_item_context_menu(move |id, _, _, cx| {
                            menu_event.write(cx, format!("Menu of {id}"));
                        })
                        .items([
                            ("camera", "Camera").into(),
                            TreeItem::new("lamp", "Lamp").child(("bulb", "Bulb")),
                        ]),
                )
                .child(Text::new(event_text)),
        ))
}
