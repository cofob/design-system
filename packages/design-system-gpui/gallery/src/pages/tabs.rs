use cofob_design_system::{
    Badge, Link, List, ListItem, ListVariant, Panel, SearchField, Size, Stack, TabItem, Tabs,
    TabsActivation, Text, TextPart, Tone,
};
use gpui::{App, Div, ParentElement as _, SharedString, Styled as _, Window, div, rems};

use crate::example::{example, page, text, wide_example};

const STEPS: [&str; 8] = [
    "Install the packages",
    "Check the types",
    "Build the styles",
    "Build the pages",
    "Run the tests",
    "Upload the files",
    "Clear the cache",
    "Send the report",
];

fn tab(id: &'static str, label: &'static str, content: &'static str) -> TabItem {
    TabItem::new(id, label).child(content)
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let period = window.use_keyed_state("period", cx, |_, _| SharedString::from("day"));
    let selected = period.read(cx).clone();
    let search = text("search", "", window, cx);
    let query = search.read(cx).value(cx).to_lowercase();
    let contacts = Panel::new("contacts")
        .label("Contacts")
        .toolbar(
            SearchField::new(&search)
                .accessibility_label("Search contacts")
                .placeholder("Search contacts")
                .size(Size::Sm),
        )
        .child(
            List::new("names").variant(ListVariant::Plain).items(
                ["Ada", "Grace", "Linus", "Margaret", "Tim"]
                    .into_iter()
                    .filter(|name| name.to_lowercase().contains(&query))
                    .map(|name| ListItem::new(name, name)),
            ),
        );
    let steps = div().flex().flex_col().pl_6().children(
        STEPS
            .iter()
            .enumerate()
            .map(|(index, step)| format!("{}. {step}", index + 1)),
    );

    page(window, cx)
        .child(example(
            "Basic",
            Tabs::new(
                "report",
                "Build report",
                [
                    tab("summary", "Summary", "The build took 42 seconds."),
                    tab("logs", "Logs", "No warnings in the last build."),
                    tab("artifacts", "Artifacts", "One archive, 3.1 MB."),
                ],
            ),
        ))
        .child(example(
            "Default and disabled tabs",
            Tabs::new(
                "billing",
                "Billing",
                [
                    tab("month", "Monthly", "12 EUR each month."),
                    tab("year", "Yearly", "120 EUR each year."),
                    tab("team", "Team", "Not available yet.").disabled(true),
                ],
            )
            .default_value("year"),
        ))
        .child(wide_example(
            "Controlled",
            Stack::new()
                .child(
                    Tabs::new(
                        "visits",
                        "Visits",
                        [
                            tab("day", "Day", "120 visits."),
                            tab("week", "Week", "940 visits."),
                        ],
                    )
                    .value(selected.clone())
                    .on_value_change(move |value, _, cx| period.write(cx, value.clone())),
                )
                .child(Text::new(format!("Selected: {selected}"))),
        ))
        .child(wide_example(
            "Same selection in several tabs",
            Stack::new()
                .child(
                    Tabs::new(
                        "install",
                        "Install",
                        [
                            tab("npm", "npm", "npm install sharp"),
                            tab("pnpm", "pnpm", "pnpm add sharp"),
                        ],
                    )
                    .sync_key("package-manager"),
                )
                .child(
                    Tabs::new(
                        "build",
                        "Build",
                        [
                            tab("npm", "npm", "npm run build"),
                            tab("pnpm", "pnpm", "pnpm build"),
                        ],
                    )
                    .sync_key("package-manager"),
                ),
        ))
        .child(example(
            "Manual activation",
            Tabs::new(
                "reports",
                "Reports",
                [
                    tab("traffic", "Traffic", "8,400 requests."),
                    tab("errors", "Errors", "12 failed requests."),
                ],
            )
            .activation(TabsActivation::Manual),
        ))
        .child(example(
            "Vertical",
            Tabs::new(
                "settings",
                "Settings",
                [
                    tab("profile", "Profile", "Your name and photo."),
                    tab("security", "Security", "Your password and sessions."),
                ],
            )
            .vertical(),
        ))
        .child(wide_example(
            "Fixed height",
            div().h(rems(12.)).child(
                Tabs::new(
                    "release",
                    "Release",
                    [
                        TabItem::new("steps", "Steps").child(steps),
                        tab("result", "Result", "All steps passed."),
                    ],
                )
                .scrollable(),
            ),
        ))
        .child(wide_example(
            "Full height",
            div().h(rems(14.)).child(
                Tabs::new(
                    "address-book",
                    "Address book",
                    [
                        TabItem::new("contacts", "Contacts")
                            .fills(true)
                            .child(contacts),
                        tab("groups", "Groups", "No groups."),
                    ],
                )
                .full_height(),
            ),
        ))
        .child(example(
            "Rich content",
            Tabs::new(
                "releases",
                "Releases",
                [
                    TabItem::new("stable", "Stable").child(
                        Text::new("Version 2.4 ").child(TextPart::element(
                            "Supported",
                            Badge::new("Supported").tone(Tone::Success),
                        )),
                    ),
                    TabItem::new("beta", "Beta").child(Link::new("notes", "Read the beta notes")),
                ],
            ),
        ))
}
