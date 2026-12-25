//! What a thread remembers between frames, and the position of a thread that scrolls.

use std::{collections::HashSet, rc::Rc, time::Duration};

use gpui::{
    App, Context, Entity, FocusHandle, FollowMode, ListAlignment, ListOffset, ListState, Pixels,
    SharedString, Task, Window, px,
};
use jiff::tz::TimeZone;

use super::{
    ChatMessage, ChatMessageVariant, LoadHandler,
    rows::{Row, changes, rows},
};

/// Messages this far outside of the view also have their height.
const OVERDRAW: Pixels = px(400.);

/// Where a message must be in the view.
#[derive(Clone, Copy)]
enum Place {
    /// In the upper part, below some older messages.
    Upper,
    Middle,
}

pub(super) struct Memory {
    pub(super) messages: Rc<[ChatMessage]>,
    zone: TimeZone,
    pub(super) rows: Rc<[Row]>,
    pub(super) focus: Rc<Vec<FocusHandle>>,
    /// The messages, and the end of the thread as the last item.
    pub(super) list: ListState,
    /// The height of all messages, if it is known.
    pub(super) height: Option<Pixels>,
    /// New messages that are below the view.
    unread: HashSet<SharedString>,
    pub(super) unread_count: usize,
    pub(super) far_from_end: bool,
    /// The later messages at the end were there before, and are not new.
    paging: bool,
    /// The person wants the end, and the last messages come now.
    pub(super) jumping: bool,
    requested: (bool, bool),
    place: Option<(usize, Place)>,
    /// The new messages for screen readers.
    pub(super) received: SharedString,
    /// The message that is marked for a moment.
    pub(super) shown: Option<SharedString>,
    _mark: Option<Task<()>>,
}

impl Memory {
    pub(super) fn new() -> Self {
        Self {
            messages: Rc::new([]),
            zone: TimeZone::UTC,
            rows: Rc::new([]),
            focus: Rc::default(),
            list: ListState::new(1, ListAlignment::Top, OVERDRAW),
            height: None,
            unread: HashSet::new(),
            unread_count: 0,
            far_from_end: false,
            paging: false,
            jumping: false,
            requested: (false, false),
            place: None,
            received: SharedString::default(),
            shown: None,
            _mark: None,
        }
    }

    /// Reads the messages of this frame. The view keeps its place, or stays at the end.
    pub(super) fn read(
        &mut self,
        messages: Rc<[ChatMessage]>,
        zone: &TimeZone,
        unread_from: Option<&SharedString>,
        has_newer: bool,
        cx: &mut Context<Self>,
    ) {
        if has_newer != self.paging {
            if has_newer {
                self.list.set_follow_mode(FollowMode::Normal);
            } else if !self.jumping {
                // This mode starts at the end, but the view must stay.
                let top = self.list.logical_scroll_top();
                self.list.set_follow_mode(FollowMode::Tail);
                self.list.scroll_to(top);
            }
        }
        let was_paging = std::mem::replace(&mut self.paging, has_newer);
        if Rc::ptr_eq(&self.messages, &messages) && self.zone == *zone {
            return;
        }
        let ids = |messages: &[ChatMessage]| -> Vec<SharedString> {
            messages.iter().map(|message| message.id.clone()).collect()
        };
        let (old, new) = (ids(&self.messages), ids(&messages));
        let focus = Rc::make_mut(&mut self.focus);
        let mut splice = |range: std::ops::Range<usize>, count: usize| {
            let handles: Vec<_> = (0..count).map(|_| cx.focus_handle()).collect();
            self.list
                .splice_focusable(range.clone(), handles.iter().cloned().map(Some));
            focus.splice(range, handles);
        };
        self.rows = rows(&messages, zone).into();
        self.zone = zone.clone();
        self.messages = messages;
        let Some(changes) = changes(&old, &new) else {
            // The first messages, or another conversation.
            splice(0..old.len(), new.len());
            self.unread.clear();
            self.requested = (false, false);
            self.jumping = false;
            if has_newer {
                self.list.scroll_to(ListOffset::default());
            } else {
                self.list.set_follow_mode(FollowMode::Tail);
            }
            let first = unread_from.and_then(|id| new.iter().position(|known| known == id));
            if let Some(first) = first {
                self.go_to(first, Place::Upper);
            }
            return;
        };
        if old != new {
            self.requested = (false, false);
        }
        for (range, count) in changes.splices {
            splice(range, count);
        }
        if self.jumping && !has_newer {
            self.jumping = false;
            self.list.set_follow_mode(FollowMode::Tail);
            return;
        }
        if was_paging {
            return;
        }
        let added = &self.messages[changes.added];
        let received: Vec<_> = added.iter().filter(|message| !message.own).collect();
        if received.len() < added.len() {
            self.list.set_follow_mode(FollowMode::Tail);
        } else if !self.list.is_following_tail() {
            let messages = received
                .iter()
                .filter(|message| message.variant != ChatMessageVariant::Event);
            self.unread
                .extend(messages.map(|message| message.id.clone()));
        }
        if !received.is_empty() {
            let texts: Vec<_> = received.iter().map(|message| message.name()).collect();
            self.received = texts.join("\n").into();
        }
    }

    fn go_to(&mut self, index: usize, place: Place) {
        self.list.pause_following_tail();
        self.list.scroll_to(ListOffset {
            item_ix: index,
            offset_in_item: px(0.),
        });
        self.place = Some((index, place));
    }

    /// The first and the last message in the view.
    pub(super) fn visible(&self) -> (usize, usize) {
        let view = self.list.viewport_bounds();
        let first = self.list.logical_scroll_top().item_ix;
        let is_visible = |index: usize| {
            self.list
                .bounds_for_item(index)
                .is_some_and(|row| row.top() < view.bottom())
        };
        let mut last = first;
        while is_visible(last + 1) {
            last += 1;
        }
        (first, last)
    }

    /// Reads the position after the layout. Returns whether the thread must render again, and whether it must load
    /// older and later messages.
    pub(super) fn settle(&mut self, has_older: bool, has_newer: bool) -> (bool, bool, bool) {
        let view = self.list.viewport_bounds();
        if view.size.height <= px(0.) {
            return (false, false, false);
        }
        if let Some((index, place)) = self.place.take()
            && let Some(row) = self.list.bounds_for_item(index)
        {
            let space = match place {
                Place::Upper => view.size.height / 4.,
                Place::Middle => (view.size.height - row.size.height) / 2.,
            };
            self.list
                .scroll_by(row.top() - view.top() - space.max(px(0.)));
            return (true, false, false);
        }
        let count = self.messages.len();
        let (first, last) = self.visible();
        let end = self.list.bounds_for_item(count);
        let height = (first == 0)
            .then(|| self.list.bounds_for_item(0))
            .flatten()
            .zip(end)
            .map(|(first, end)| end.bottom() - first.top());

        let following = !has_newer && self.list.is_following_tail();
        let mut unread = std::mem::take(&mut self.unread);
        if following {
            unread.clear();
        } else if !unread.is_empty() {
            let below: HashSet<_> = self.messages[first.min(count)..]
                .iter()
                .enumerate()
                .filter(|(index, _)| {
                    let index = first + index;
                    index > last
                        || self
                            .list
                            .bounds_for_item(index)
                            .is_none_or(|row| row.bottom() > view.bottom() + px(1.))
                })
                .map(|(_, message)| &message.id)
                .collect();
            unread.retain(|id| below.contains(id));
        }
        self.unread = unread;
        let far = has_newer
            || (!following
                && end.is_none_or(|end| end.bottom() - view.bottom() > view.size.height / 2.));

        let next = (height, self.unread.len(), far);
        let changed = next != (self.height, self.unread_count, self.far_from_end);
        (self.height, self.unread_count, self.far_from_end) = next;

        // One view before the last message.
        let shown = last - first;
        let near = (
            has_older && first <= shown,
            has_newer && count.saturating_sub(last + 1) <= shown,
        );
        let load = (near.0 && !self.requested.0, near.1 && !self.requested.1);
        self.requested = near;
        (changed, load.0, load.1)
    }

    /// Shows the first message that the person did not see, and moves the focus to it.
    pub(super) fn show_unread(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let first = self
            .messages
            .iter()
            .position(|message| self.unread.contains(&message.id));
        if let Some(first) = first {
            self.list.scroll_to(ListOffset {
                item_ix: first,
                offset_in_item: px(0.),
            });
            window.focus(&self.focus[first], cx);
            cx.notify();
        }
    }

    pub(super) fn to_end(
        memory: &Entity<Self>,
        has_newer: bool,
        on_jump: Option<&LoadHandler>,
        window: &mut Window,
        cx: &mut App,
    ) {
        memory.update(cx, |memory, cx| {
            memory.jumping = has_newer;
            if !has_newer {
                memory.list.set_follow_mode(FollowMode::Tail);
            }
            cx.notify();
        });
        if let Some(on_jump) = on_jump {
            on_jump(window, cx);
        }
    }

    /// Moves the focus to a message and shows all of it.
    pub(super) fn focus_row(&self, index: usize, window: &mut Window, cx: &mut App) {
        window.focus(&self.focus[index], cx);
        self.list.pause_following_tail();
        self.list.scroll_to_reveal_item(index);
        window.refresh();
    }

    /// Shows a message, moves the focus to it, and marks it for a moment.
    pub(super) fn show(
        &mut self,
        id: &SharedString,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) -> bool {
        let Some(index) = self
            .messages
            .iter()
            .position(|message| message.id == *id && message.variant != ChatMessageVariant::Event)
        else {
            return false;
        };
        self.go_to(index, Place::Middle);
        window.focus(&self.focus[index], cx);
        self.shown = Some(id.clone());
        self._mark = Some(cx.spawn(async move |memory, cx| {
            cx.background_executor().timer(Duration::from_secs(2)).await;
            memory
                .update(cx, |memory, cx| {
                    memory.shown = None;
                    cx.notify();
                })
                .ok();
        }));
        cx.notify();
        true
    }
}
