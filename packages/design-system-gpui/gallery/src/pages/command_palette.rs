use std::time::Duration;

use cofob_design_system::{
    Button, CommandGroup, CommandItem, CommandPalette, Gap, Inline, Kbd, Stack, Text,
};
use gpui::{App, Div, ParentElement as _, SharedString, Task, Window};

use crate::example::{example, page};

fn commands<const N: usize>(
    label: &'static str,
    commands: [(&'static str, &'static str); N],
) -> CommandGroup {
    CommandGroup::new(
        label,
        commands.map(|(id, label)| CommandItem::new(id, label)),
    )
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let status = window.use_keyed_state("status", cx, |_, _| "To do");
    let preference = window.use_keyed_state("preference", cx, |_, _| SharedString::from("None"));
    let open = window.use_keyed_state("open", cx, |_, _| false);
    let show = open.clone();

    page(window, cx)
        .child(example(
            "Basic",
            CommandPalette::new("pages")
                .trigger("Go to page")
                .group(commands(
                    "Pages",
                    [
                        ("components", "Components"),
                        ("installation", "Installation"),
                    ],
                )),
        ))
        .child(example(
            "Command details",
            CommandPalette::new("commands")
                .trigger("Open commands")
                .group(CommandGroup::new(
                    "Navigation",
                    [CommandItem::new("foundations", "Foundations")
                        .keywords(["color", "theme"])
                        .href("https://design.cofob.dev/foundations/")],
                ))
                .group(CommandGroup::new(
                    "Note",
                    [
                        CommandItem::new("new", "New note")
                            .description("Start an empty note")
                            .shortcut("N"),
                        CommandItem::new("archive", "Archive")
                            .description("Select a note first")
                            .disabled(true),
                    ],
                )),
        ))
        .child(example(
            "Run a command",
            Stack::new()
                .gap(Gap::Sm)
                .child(
                    CommandPalette::new("set-status")
                        .trigger("Change status")
                        .group(commands("Set status", [("todo", "To do"), ("done", "Done")]))
                        .on_select({
                            let status = status.clone();
                            move |id, _, cx| {
                                status.write(cx, if id == "done" { "Done" } else { "To do" });
                            }
                        }),
                )
                .child(Text::new(format!("Status: {}", status.read(cx)))),
        ))
        .child(example(
            "Keyboard shortcut",
            Inline::new()
                .gap(Gap::Sm)
                .child(
                    CommandPalette::new("docs")
                        .trigger("Search")
                        .shortcut("mod+k")
                        .group(commands(
                            "Docs",
                            [
                                ("accessibility", "Accessibility"),
                                ("migration", "Migration"),
                            ],
                        )),
                )
                .child(Kbd::shortcut("mod+k")),
        ))
        .child(example(
            "Nested pages",
            Stack::new()
                .gap(Gap::Sm)
                .child(
                    CommandPalette::new("preferences")
                        .trigger("Preferences")
                        .back_label("All commands")
                        .group(CommandGroup::new(
                            "Display",
                            [
                                CommandItem::new("theme", "Theme").groups([commands(
                                    "Themes",
                                    [("light", "Light"), ("dark", "Dark")],
                                )]),
                                CommandItem::new("compact", "Compact view"),
                            ],
                        ))
                        .on_select({
                            let preference = preference.clone();
                            move |id, _, cx| preference.write(cx, id.clone())
                        }),
                )
                .child(Text::new(preference.read(cx).clone())),
        ))
        .child(example(
            "Results from a server",
            CommandPalette::new("people")
                .trigger("Find people")
                .label("People")
                .placeholder("Name")
                .empty_label("No people found")
                .loading_label("Loading people")
                .error_label("Could not load people")
                .search(search_people),
        ))
        .child(example(
            "Controlled",
            Stack::new()
                .gap(Gap::Sm)
                .child(
                    Button::new("change", "Change view")
                        .on_click(move |_, _, cx| show.write(cx, true)),
                )
                .child(Text::new(if *open.read(cx) { "Open" } else { "Closed" }))
                .child(
                    CommandPalette::new("view")
                        .open(*open.read(cx))
                        .on_open_change(move |value, _, cx| open.write(cx, value))
                        .group(commands(
                            "View",
                            [("zoom-in", "Zoom in"), ("zoom-out", "Zoom out")],
                        )),
                ),
        ))
        .child(example(
            "Labels",
            CommandPalette::new("assign")
                .trigger("Assign")
                .label("Assign to")
                .placeholder("Search people")
                .empty_label("No people found")
                .close_label("Close people search")
                .group(commands("People", [("mira", "Mira"), ("sam", "Sam")])),
        ))
}

fn search_people(query: SharedString, cx: &mut App) -> Task<Result<Vec<CommandGroup>, ()>> {
    const PEOPLE: [(&str, &str); 3] = [
        ("anna", "Anna Berg"),
        ("marta", "Marta Costa"),
        ("omar", "Omar Haddad"),
    ];
    let timer = cx.background_executor().timer(Duration::from_millis(400));
    cx.spawn(async move |_| {
        timer.await;
        let query = query.to_lowercase();
        let people: Vec<CommandItem> = PEOPLE
            .iter()
            .filter(|(_, name)| name.to_lowercase().contains(&query))
            .map(|(id, name)| CommandItem::new(*id, *name))
            .collect();
        Ok(vec![CommandGroup::new("People", people)])
    })
}
