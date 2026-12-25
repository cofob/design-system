use cofob_design_system::{
    ButtonVariant, EmojiPicker, EmojiPickerGroup, EmojiPickerItem, Icon, IconButton,
    IconButtonSize, Popover, Reaction, Reactions,
};
use gpui::{App, Div, ParentElement as _, SharedString, Styled as _, Window, img};

use crate::{
    drawings::heart,
    example::{example, page},
    icons::SMILE_PLUS,
};

fn basic(window: &mut Window, cx: &mut App) -> Reactions {
    let selected = window.use_keyed_state("selected", cx, |_, _| {
        vec![SharedString::from("thumbs-up")]
    });
    let chosen = selected.read(cx).clone();
    let item = |id: &'static str, label: &'static str, icon: &'static str, others: usize| {
        let own = chosen.iter().any(|chosen| chosen == id);
        Reaction::new(id, label, icon, others + usize::from(own)).selected(own)
    };
    Reactions::new(
        "basic",
        [
            item("thumbs-up", "Thumbs up", "👍", 2).title("Ada, Noor, and you"),
            item("party", "Party", "🎉", 1).title("Ada"),
        ],
    )
    .on_toggle(move |id, _, cx| {
        selected.update(cx, |selected, cx| {
            if selected.contains(id) {
                selected.retain(|other| other != id);
            } else {
                selected.push(id.clone());
            }
            cx.notify();
        });
    })
}

const EMOJI: [(&str, &str, &str); 3] = [
    ("thumbs-up", "Thumbs up", "👍"),
    ("eyes", "Eyes", "👀"),
    ("party", "Party", "🎉"),
];

fn add(window: &mut Window, cx: &mut App) -> Reactions {
    let chosen = window.use_keyed_state("chosen", cx, |_, _| Vec::<SharedString>::new());
    let open = window.use_keyed_state("open", cx, |_, _| false);
    let items = chosen.read(cx).clone().into_iter().filter_map(|id| {
        let (_, label, icon) = EMOJI.into_iter().find(|(known, _, _)| id == *known)?;
        Some(Reaction::new(id, label, icon, 1).selected(true))
    });
    let picker = EmojiPicker::new(
        "emoji",
        [EmojiPickerGroup::new(
            "Emoji",
            EMOJI.map(|(id, label, icon)| EmojiPickerItem::new(id, label, icon)),
        )],
    )
    .on_select({
        let (chosen, open) = (chosen.clone(), open.clone());
        move |id, _, cx| {
            open.update(cx, |open, _| *open = false);
            chosen.update(cx, |chosen, cx| {
                if !chosen.contains(id) {
                    chosen.push(id.clone());
                }
                cx.notify();
            });
        }
    });
    let button = IconButton::new("add", "Add a reaction")
        .variant(ButtonVariant::Ghost)
        .size(IconButtonSize::Xs)
        .icon(Icon::new(SMILE_PLUS));
    let popover = Popover::new("picker", button)
        .open(*open.read(cx))
        .on_open_change(move |next, _, cx| {
            open.update(cx, |open, cx| {
                *open = next;
                cx.notify();
            });
        })
        .child(picker);
    Reactions::new("add-reactions", items)
        .label("Reactions to the plan")
        .on_toggle(move |id, _, cx| {
            chosen.update(cx, |chosen, cx| {
                chosen.retain(|other| other != id);
                cx.notify();
            });
        })
        .child(popover)
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let picture = img(heart()).size_full();
    page(window, cx)
        .child(example("Basic", basic(window, cx)))
        .child(example(
            "Read-only",
            Reactions::new("read-only", [Reaction::new("heart", "Heart", picture, 12)])
                .label("Reactions to the photo"),
        ))
        .child(example("Add a reaction", add(window, cx)))
}
