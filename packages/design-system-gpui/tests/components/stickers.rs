use std::{
    cell::{Cell, RefCell},
    rc::Rc,
    sync::Arc,
};

use cofob_design_system::{
    AnimatedEmoji, AnimatedSticker, AnimatedStickerModel, AnimatedStickerToggle, CaptionPosition,
    EmojiPicker, EmojiPickerGroup, EmojiPickerItem, Figure, InlineEmoji, Link, Sticker,
    StickerPlayback, Text, animated_stickers, set_animated_stickers,
};
use gpui::{
    App, Image, ImageFormat, ImageSource, IntoElement as _, ParentElement as _, SharedString,
    TestAppContext, Window, div,
};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, focused, labels, nodes, press, settle, show};

fn picture() -> Arc<Image> {
    let svg = r#"<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><path d="M0 0h4v4z"/></svg>"#;
    Arc::new(Image::from_bytes(ImageFormat::Svg, svg.as_bytes().to_vec()))
}

fn animation() -> AnimatedStickerModel {
    AnimatedStickerModel::new(picture()).first_frame(picture())
}

#[gpui_kit::test]
fn pictures_have_the_role_of_an_image(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(Text::new("The ").child(InlineEmoji::new(picture(), "fox")))
            .child(InlineEmoji::new(picture(), "").repaint(true))
            .child(Sticker::image(picture(), "A smiling fox"))
            .child(AnimatedSticker::new(animation(), "A mouse"))
            .child(AnimatedEmoji::new(animation(), "heart").repaint(true))
            .child(Link::new("link", "Support").trailing(InlineEmoji::new(picture(), "")))
            .child(Sticker::new("New").rotation(6.))
            .into_any_element()
    });
    settle(&mut cx);
    assert_eq!(
        labels(&mut cx, "Image"),
        ["A mouse", "A smiling fox", "fox", "heart"]
    );
    assert_eq!(labels(&mut cx, "Link"), ["Support"]);
    assert!(labels(&mut cx, "Label").contains(&"New".to_string()));
}

#[gpui_kit::test]
fn the_toggle_stops_all_stickers(cx: &mut TestAppContext) {
    let changes: Rc<RefCell<Vec<bool>>> = Rc::default();
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| {
            let changes = changes.clone();
            AnimatedStickerToggle::new("toggle")
                .on_enabled_change(move |enabled, _, _| changes.borrow_mut().push(enabled))
                .into_any_element()
        }
    });
    assert_eq!(labels(&mut cx, "Switch"), ["Animated stickers"]);
    press(&mut cx, &["tab", "space"]);
    assert!(!cx.update(|_, cx| animated_stickers(cx)));
    press(&mut cx, &["space"]);
    assert!(cx.update(|_, cx| animated_stickers(cx)));
    assert_eq!(*changes.borrow(), [false, true]);
}

#[gpui_kit::test]
fn a_figure_has_the_name_of_its_caption(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Figure::new("figure", div())
            .number("2a")
            .label("Listing")
            .caption("Start the server.")
            .caption_position(CaptionPosition::Top)
            .credit("Ada")
            .into_any_element()
    });
    assert_eq!(labels(&mut cx, "Figure"), ["Listing 2a. Start the server."]);
}

#[gpui_kit::test]
fn a_still_sticker_shows_the_first_frame(cx: &mut TestAppContext) {
    let animated = Rc::new(Cell::new(false));
    let playback = Rc::new(Cell::new(StickerPlayback::Auto));
    let mut cx = show(cx, {
        let (animated, playback) = (animated.clone(), playback.clone());
        move |_, _| {
            let animated = animated.clone();
            let animation = ImageSource::from(move |window: &mut Window, cx: &mut App| {
                animated.set(true);
                picture().use_render_image(window, cx).map(Ok)
            });
            let model = AnimatedStickerModel::new(animation).first_frame(picture());
            AnimatedSticker::new(model, "A mouse")
                .playback(playback.get())
                .into_any_element()
        }
    });
    let mut plays = |change: &dyn Fn(&mut App)| {
        animated.set(false);
        act(&mut cx, |window, cx| {
            change(cx);
            window.refresh();
        });
        settle(&mut cx);
        animated.get()
    };
    assert!(plays(&|cx| cx.set_reduce_motion(false)));
    assert!(!plays(&|cx| cx.set_reduce_motion(true)));
    assert!(plays(&|cx| cx.set_reduce_motion(false)));
    assert!(!plays(&|cx| set_animated_stickers(false, cx)));
    assert!(plays(&|cx| set_animated_stickers(true, cx)));
    assert!(!plays(&|_| playback.set(StickerPlayback::Static)));
}

fn groups() -> [EmojiPickerGroup; 2] {
    let item = EmojiPickerItem::new;
    [
        EmojiPickerGroup::new(
            "People",
            [
                item("smile", "Smile", "🙂").keywords("happy"),
                item("laugh", "Laugh", "😄").keywords("happy joke"),
            ],
        ),
        EmojiPickerGroup::new("Nature", [item("tree", "Tree", "🌳")]),
    ]
}

#[gpui_kit::test]
fn the_emoji_picker_works_with_the_keyboard(cx: &mut TestAppContext) {
    let chosen: Rc<RefCell<Vec<SharedString>>> = Rc::default();
    let mut cx = show(cx, {
        let chosen = chosen.clone();
        move |_, _| {
            let chosen = chosen.clone();
            EmojiPicker::new("picker", groups())
                .on_select(move |id, _, _| chosen.borrow_mut().push(id.clone()))
                .into_any_element()
        }
    });
    settle(&mut cx);
    assert_eq!(labels(&mut cx, "Group"), ["Nature", "People"]);
    assert_eq!(labels(&mut cx, "Button"), ["Laugh", "Smile", "Tree"]);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Search");
    press(&mut cx, &["down"]);
    assert_eq!(focused(&mut cx), "Smile");
    press(&mut cx, &["right", "enter"]);
    assert_eq!(focused(&mut cx), "Laugh");
    press(&mut cx, &["down", "space"]);
    assert_eq!(focused(&mut cx), "Tree");
    assert_eq!(*chosen.borrow(), ["laugh", "tree"]);
    press(&mut cx, &["home", "up"]);
    assert_eq!(focused(&mut cx), "Search");

    act(&mut cx, |window, cx| window.input("joke happy", cx));
    settle(&mut cx);
    assert_eq!(labels(&mut cx, "Button"), ["Clear search", "Laugh"]);
    press(&mut cx, &["enter"]);
    assert_eq!(chosen.borrow().last().unwrap(), "laugh");
    act(&mut cx, |window, cx| window.input("x", cx));
    settle(&mut cx);
    assert_eq!(labels(&mut cx, "Status"), ["Nothing found"]);
}

#[gpui_kit::test]
fn a_large_emoji_picker_renders_only_the_visible_lines(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        let items = (0..20_000)
            .map(|index| EmojiPickerItem::new(index.to_string(), format!("Emoji {index}"), "🙂"));
        EmojiPicker::new("picker", [EmojiPickerGroup::new("All", items)]).into_any_element()
    });
    settle(&mut cx);
    let count = nodes(&mut cx, "Button").len();
    assert!((50..2_000).contains(&count), "{count} buttons");
    press(&mut cx, &["tab", "down", "end"]);
    settle(&mut cx);
    assert_eq!(focused(&mut cx), "Emoji 19999");
}
