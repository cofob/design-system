use std::{
    cell::{Cell, RefCell},
    path::PathBuf,
    rc::Rc,
    sync::Arc,
    time::Duration,
};

use cofob_design_system::{
    AudioPlayer, LatestPostCard, Lightbox, MediaGrid, MediaItem, Playback, PlaybackAction,
    PostCard, PostSummary, SearchResultCard, VideoPlayer, VoiceRecorder, VoiceRecorderState,
};
use gpui::{
    Image, ImageFormat, IntoElement as _, Modifiers, ParentElement as _, TestAppContext, div,
    point, px,
};

use crate::common::{act, focused, labels, nodes, press, settle, show};

fn picture() -> Arc<Image> {
    let svg = r#"<svg xmlns="http://www.w3.org/2000/svg" width="4" height="2"><path d="M0 0h4v2z"/></svg>"#;
    Arc::new(Image::from_bytes(ImageFormat::Svg, svg.as_bytes().to_vec()))
}

fn pictures() -> [MediaItem; 3] {
    [
        MediaItem::new(picture(), "Hills"),
        MediaItem::new(picture(), "Trees").caption("The forest in May"),
        MediaItem::new(picture(), "Ridge"),
    ]
}

#[gpui_kit::test]
fn a_media_grid_is_a_list_of_pictures_and_links(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        MediaGrid::new("grid")
            .item(MediaItem::new(picture(), "Hills").caption("Summer"))
            .item(MediaItem::new(picture(), "Trees").href("https://example.com/trees"))
            .item(MediaItem::new(picture(), ""))
            .into_any_element()
    });
    assert_eq!(nodes(&mut cx, "ListItem").len(), 3);
    assert_eq!(labels(&mut cx, "Image"), ["Hills", "Trees"]);
    assert_eq!(labels(&mut cx, "Link"), ["Trees"]);
    assert!(labels(&mut cx, "Label").contains(&"Summer".to_string()));
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Trees");
    press(&mut cx, &["enter"]);
    assert_eq!(
        cx.opened_url().as_deref(),
        Some("https://example.com/trees")
    );
}

#[gpui_kit::test]
fn a_lightbox_opens_moves_and_returns_the_focus(cx: &mut TestAppContext) {
    let changes: Rc<RefCell<Vec<Option<usize>>>> = Rc::default();
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| {
            let changes = changes.clone();
            Lightbox::new("lightbox", pictures())
                .on_index_change(move |index, _, _| changes.borrow_mut().push(index))
                .into_any_element()
        }
    });
    press(&mut cx, &["tab", "tab", "enter"]);
    settle(&mut cx);
    assert_eq!(labels(&mut cx, "Dialog"), ["Image viewer"]);
    assert_eq!(focused(&mut cx), "Close");
    let counter = |cx: &mut _| {
        labels(cx, "Label")
            .into_iter()
            .find(|text| text.contains('/'))
            .unwrap()
    };
    assert_eq!(counter(&mut cx), "2 / 3");
    press(&mut cx, &["right"]);
    assert_eq!(counter(&mut cx), "3 / 3");
    assert!(labels(&mut cx, "Status").contains(&"Ridge, 3 / 3".to_string()));
    // After the last picture comes the first one.
    press(&mut cx, &["right"]);
    assert_eq!(counter(&mut cx), "1 / 3");
    press(&mut cx, &["left", "left"]);
    assert_eq!(counter(&mut cx), "2 / 3");
    assert!(labels(&mut cx, "Status").contains(&"Trees, The forest in May, 2 / 3".to_string()));
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Previous image");
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Next image");
    // The focus stays in the viewer.
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Close");
    press(&mut cx, &["escape"]);
    settle(&mut cx);
    assert!(labels(&mut cx, "Dialog").is_empty());
    assert_eq!(focused(&mut cx), "Trees");
    assert_eq!(
        *changes.borrow(),
        [Some(1), Some(2), Some(0), Some(2), Some(1), None]
    );
}

#[gpui_kit::test]
fn a_click_next_to_the_picture_closes_the_lightbox(cx: &mut TestAppContext) {
    let index = Rc::new(Cell::new(Some(0)));
    let mut cx = show(cx, {
        let index = index.clone();
        move |_, _| {
            let changed = index.clone();
            Lightbox::new("lightbox", [MediaItem::new(picture(), "Hills")])
                .index(index.get())
                .on_index_change(move |index, window, _| {
                    changed.set(index);
                    window.refresh();
                })
                .into_any_element()
        }
    });
    // The picture is wider than the window, so there is space above it and below it.
    cx.simulate_resize(gpui::size(px(400.), px(800.)));
    settle(&mut cx);
    assert!(labels(&mut cx, "Button").contains(&"Close".to_string()));
    // One picture has no arrows.
    assert!(!labels(&mut cx, "Button").contains(&"Next image".to_string()));
    cx.simulate_click(point(px(200.), px(400.)), Modifiers::none());
    assert_eq!(index.get(), Some(0));
    cx.simulate_click(point(px(200.), px(120.)), Modifiers::none());
    assert_eq!(index.get(), None);
}

#[gpui_kit::test]
fn a_lightbox_opens_from_own_content(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Lightbox::new("lightbox", pictures())
            .content(|links, window, cx| {
                let element = div().child("Second");
                links.link(1, element, window, cx)
            })
            .into_any_element()
    });
    assert_eq!(labels(&mut cx, "Link"), ["Trees"]);
    press(&mut cx, &["tab", "enter"]);
    settle(&mut cx);
    assert!(labels(&mut cx, "Label").contains(&"2 / 3".to_string()));
}

#[gpui_kit::test]
fn cards_are_links_with_a_heading(cx: &mut TestAppContext) {
    let clicks = Rc::new(Cell::new(0));
    let mut cx = show(cx, {
        let clicks = clicks.clone();
        move |_, _| {
            let clicks = clicks.clone();
            div()
                .child(
                    PostCard::new(
                        "post",
                        PostSummary::new("Lake")
                            .href("https://example.com/lake")
                            .published("19 July 2026")
                            .tags(["travel"])
                            .image(picture(), ""),
                    )
                    .heading_level(3),
                )
                .child(
                    LatestPostCard::new(
                        "latest",
                        PostSummary::new("Backups").image(picture(), "A disk"),
                    )
                    .on_click(move |_, _, _| clicks.set(clicks.get() + 1)),
                )
                .child(
                    SearchResultCard::new(
                        "result",
                        PostSummary::new("Fonts").description("How to subset a font"),
                    )
                    .query("font"),
                )
                .into_any_element()
        }
    });
    assert_eq!(labels(&mut cx, "Heading"), ["Backups", "Fonts", "Lake"]);
    assert_eq!(labels(&mut cx, "Link"), ["Backups", "Fonts", "Lake"]);
    assert_eq!(labels(&mut cx, "Image"), ["A disk"]);
    // The dates and the tags are not in the name of the link.
    let groups = labels(&mut cx, "Group");
    assert!(groups.contains(&"Published 19 July 2026. travel".to_string()));
    assert!(groups.contains(&"How to subset a font".to_string()));
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(cx.opened_url().as_deref(), Some("https://example.com/lake"));
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(clicks.get(), 1);
}

type Actions = Rc<RefCell<Vec<PlaybackAction>>>;

fn player(
    cx: &mut TestAppContext,
    playback: Playback,
    change: fn(AudioPlayer) -> AudioPlayer,
) -> (gpui::VisualTestContext, Actions) {
    let actions = Actions::default();
    let cx = show(cx, {
        let actions = actions.clone();
        move |_, _| {
            let actions = actions.clone();
            change(AudioPlayer::new("player", playback))
                .on_action(move |action, _, _| actions.borrow_mut().push(action))
                .into_any_element()
        }
    });
    (cx, actions)
}

fn seconds(value: u64) -> Duration {
    Duration::from_secs(value)
}

#[gpui_kit::test]
fn an_audio_player_reports_what_a_person_does(cx: &mut TestAppContext) {
    let playback = Playback {
        position: seconds(50),
        duration: Some(seconds(100)),
        ..Default::default()
    };
    let (mut cx, actions) = player(cx, playback, |player| player);
    assert_eq!(labels(&mut cx, "Button"), ["Mute audio", "Play audio"]);
    assert_eq!(
        labels(&mut cx, "Slider"),
        ["Playback position, 0:50 of 1:40", "Volume, 100%"]
    );
    assert_eq!(labels(&mut cx, "Label"), ["0:50 / 1:40"]);
    press(&mut cx, &["tab", "space", "tab", "right"]);
    press(&mut cx, &["tab", "enter", "tab", "left"]);
    let actions = actions.borrow();
    assert_eq!(actions[0], PlaybackAction::Play);
    let PlaybackAction::Seek(position) = actions[1] else {
        panic!("the timeline reports a position");
    };
    // An arrow moves by a hundredth of the length.
    assert!((position.as_secs_f64() - 51.).abs() < 0.01);
    assert_eq!(actions[2], PlaybackAction::SetMuted(true));
    let PlaybackAction::SetVolume(volume) = actions[3] else {
        panic!("the volume reports a number");
    };
    assert!((volume - 0.99).abs() < 0.001);
    assert_eq!(actions.len(), 4);
}

#[gpui_kit::test]
fn an_audio_player_shows_the_state_of_the_application(cx: &mut TestAppContext) {
    let playback = Playback {
        playing: true,
        muted: true,
        position: seconds(4_000),
        ..Default::default()
    };
    let (mut cx, actions) = player(cx, playback, |player| player);
    assert_eq!(labels(&mut cx, "Button"), ["Pause audio", "Unmute audio"]);
    assert!(labels(&mut cx, "Slider").contains(&"Volume, 0%".to_string()));
    // Without a length there is only the time that played.
    assert_eq!(labels(&mut cx, "Label"), ["1:06:40 / 0:00"]);
    press(&mut cx, &["tab", "tab", "right"]);
    assert!(actions.borrow().is_empty());
}

#[gpui_kit::test]
fn a_voice_message_has_levels_and_no_volume(cx: &mut TestAppContext) {
    let playback = Playback {
        duration: Some(seconds(20)),
        ..Default::default()
    };
    let (mut cx, actions) = player(cx, playback, |player| player.waveform([0.2, 0.9]));
    assert_eq!(labels(&mut cx, "Button"), ["Play audio"]);
    assert_eq!(labels(&mut cx, "Label"), ["0:20"]);
    press(&mut cx, &["tab", "tab", "end"]);
    assert_eq!(*actions.borrow(), [PlaybackAction::Seek(seconds(20))]);
}

#[gpui_kit::test]
fn a_disabled_audio_player_has_no_focus(cx: &mut TestAppContext) {
    let (mut cx, actions) = player(cx, Playback::default(), |player| player.disabled(true));
    press(&mut cx, &["tab", "space"]);
    assert!(actions.borrow().is_empty());
}

#[gpui_kit::test]
fn a_video_opens_in_the_player_of_the_system(cx: &mut TestAppContext) {
    let played = Rc::new(Cell::new(false));
    let mut cx = show(cx, {
        let played = played.clone();
        move |_, _| {
            let played = played.clone();
            div()
                .child(
                    VideoPlayer::new("url", "https://example.com/a.webm", "Fox").poster(picture()),
                )
                .child(
                    VideoPlayer::new("file", PathBuf::from("/videos/a.webm"), "Owl")
                        .caption("An owl at night."),
                )
                .child(
                    VideoPlayer::new("own", "https://example.com/b.webm", "Cat")
                        .play_label("Show the cat")
                        .on_play(move |_, _, _| played.set(true)),
                )
                .child(VideoPlayer::new("off", "https://example.com/c.webm", "Dog").disabled(true))
                .into_any_element()
        }
    });
    assert_eq!(labels(&mut cx, "Figure"), ["Cat", "Dog", "Fox", "Owl"]);
    assert_eq!(labels(&mut cx, "Label"), ["An owl at night."]);
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(
        cx.opened_url().as_deref(),
        Some("https://example.com/a.webm")
    );
    press(&mut cx, &["tab", "space"]);
    assert_eq!(cx.opened_path(), Some(PathBuf::from("/videos/a.webm")));
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Show the cat");
    press(&mut cx, &["enter"]);
    assert!(played.get());
    assert_eq!(
        cx.opened_url().as_deref(),
        Some("https://example.com/a.webm")
    );
    // The disabled video is not in the tab order.
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Play video");
}

#[gpui_kit::test]
fn a_voice_recorder_sends_and_cancels(cx: &mut TestAppContext) {
    let state = Rc::new(RefCell::new(VoiceRecorderState::Waiting));
    let calls: Rc<RefCell<Vec<&str>>> = Rc::default();
    let mut cx = show(cx, {
        let (state, calls) = (state.clone(), calls.clone());
        move |_, _| {
            let (sent, cancelled) = (calls.clone(), calls.clone());
            VoiceRecorder::new("recorder", state.borrow().clone())
                .on_send(move |_, _| sent.borrow_mut().push("send"))
                .on_cancel(move |_, _| cancelled.borrow_mut().push("cancel"))
                .into_any_element()
        }
    });
    settle(&mut cx);
    assert!(labels(&mut cx, "Group").contains(&"Voice message".to_string()));
    assert_eq!(focused(&mut cx), "Cancel");
    assert_eq!(labels(&mut cx, "Status"), ["Waiting for the microphone"]);
    // There is nothing to send yet.
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Cancel");
    state.replace(VoiceRecorderState::Recording {
        time: seconds(65),
        levels: [0.5; 100].into(),
    });
    act(&mut cx, |_, _| {});
    assert_eq!(labels(&mut cx, "Timer"), ["1:05"]);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Send");
    press(&mut cx, &["enter", "escape", "shift-tab", "space"]);
    assert_eq!(*calls.borrow(), ["send", "cancel", "cancel"]);
    state.replace(VoiceRecorderState::Unavailable);
    act(&mut cx, |_, _| {});
    assert_eq!(
        labels(&mut cx, "Status"),
        ["The microphone is not available."]
    );
}
