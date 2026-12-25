use cofob_design_system::{Avatar, Badge, Gap, Icon, Listbox, ListboxItem, Stack, Text, Tone};
use gpui::{App, Div, ParentElement as _, SharedString, Window};

use crate::{
    example::{column, example, page},
    icons::{LAPTOP, MONITOR, SMARTPHONE},
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let reviewers =
        window.use_keyed_state("reviewers", cx, |_, _| vec![SharedString::from("mira")]);
    let selected = reviewers.read(cx).clone();
    let step = window.use_keyed_state("step", cx, |_, _| vec![SharedString::from("2")]);
    let step_value = step.read(cx).clone();
    let steps = [
        ("4", "Delete lamp", "14:06"),
        ("3", "Change color", "14:05"),
        ("2", "Add lamp", "14:02"),
        ("1", "Open scene", "14:00"),
    ];
    let current = steps.iter().position(|(id, ..)| step_value[0] == *id);
    let opened = window.use_keyed_state("opened", cx, |_, _| SharedString::from("none"));
    let report = opened.read(cx).clone();
    let form = || column(0.);

    page(window, cx)
        .child(example(
            "Basic",
            form().child(
                Listbox::new("region", "Region")
                    .items([
                        ("frankfurt", "Frankfurt"),
                        ("paris", "Paris"),
                        ("tokyo", "Tokyo"),
                    ])
                    .default_value(["frankfurt"]),
            ),
        ))
        .child(example(
            "Several options",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(
                        Listbox::new("people", "Reviewers")
                            .multiple(true)
                            .items([
                                ListboxItem::new("mira", "Mira"),
                                ListboxItem::new("noor", "Noor"),
                                ListboxItem::new("sam", "Sam").disabled(true),
                                ListboxItem::new("tariq", "Tariq"),
                            ])
                            .value(selected.clone())
                            .on_value_change(move |value, _, cx| {
                                reviewers.write(cx, value.to_vec());
                            }),
                    )
                    .child(Text::new(if selected.is_empty() {
                        "Selected: none".into()
                    } else {
                        format!("Selected: {}", selected.join(", "))
                    })),
            ),
        ))
        .child(example(
            "Leading content and details",
            form().child(
                Listbox::new("device", "Device")
                    .items([
                        ListboxItem::new("laptop", "Laptop")
                            .description("Last backup today")
                            .leading(Icon::new(LAPTOP).size(16.))
                            .trailing("212 GB"),
                        ListboxItem::new("desktop", "Desktop")
                            .description("Last backup on Monday")
                            .leading(Icon::new(MONITOR).size(16.))
                            .trailing("1.4 TB"),
                        ListboxItem::new("phone", "Phone")
                            .description("No backup")
                            .leading(Icon::new(SMARTPHONE).size(16.))
                            .trailing("0 GB"),
                    ])
                    .default_value(["laptop"]),
            ),
        ))
        .child(example(
            "History",
            form().child(
                Listbox::new("history", "History")
                    .items(steps.iter().enumerate().map(|(index, (id, label, time))| {
                        ListboxItem::new(*id, *label)
                            .trailing(*time)
                            .muted(current.is_some_and(|current| index < current))
                    }))
                    .value(step_value)
                    .on_value_change(move |value, _, cx| step.write(cx, value.to_vec())),
            ),
        ))
        .child(example(
            "Open an option",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(
                        Listbox::new("reports", "Reports")
                            .typeahead(false)
                            .items([("january", "January"), ("february", "February")])
                            .on_open(move |id, _, cx| opened.write(cx, id.clone())),
                    )
                    .child(Text::new(format!("Opened: {report}"))),
            ),
        ))
        .child(example(
            "Two lines",
            form().child(
                Listbox::new("mail", "Mail")
                    .items([
                        ListboxItem::new("ada", "Ada Reyes")
                            .description(
                                "The drawings are ready. Can you look at the second page?",
                            )
                            .leading(Avatar::new("Ada Reyes").alt(""))
                            .meta("09:41")
                            .trailing(Badge::new("2").tone(Tone::Accent)),
                        ListboxItem::new("noor", "Noor Haddad")
                            .description("Thank you!")
                            .leading(Avatar::new("Noor Haddad").alt(""))
                            .meta("Mon"),
                    ])
                    .default_value(["ada"]),
            ),
        ))
}
