use std::rc::Rc;

use gpui::{
    AnyElement, App, Axis, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, accesskit::Live, div, prelude::FluentBuilder as _, relative,
};
use gpui_kit::base;

use crate::{
    Button, ButtonVariant, Checkbox, Radio,
    components::{
        checkbox_group::ValuesHandler,
        radio_group::option_id,
        text_flow::line,
        value::{toggled, value},
    },
    theme::{Size, Theme, color, length, tabular_numbers},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// An answer of a [`Poll`].
#[derive(Clone)]
pub struct PollOption {
    pub id: SharedString,
    pub label: SharedString,
    /// The votes of the other people.
    pub votes: usize,
}

impl PollOption {
    pub fn new(id: impl Into<SharedString>, label: impl Into<SharedString>, votes: usize) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            votes,
        }
    }
}

/// The texts of a [`Poll`].
#[derive(Clone)]
pub struct PollLabels {
    pub vote: SharedString,
    pub change: SharedString,
    pub closed: SharedString,
    /// Gets the number of votes.
    pub votes: Rc<dyn Fn(usize) -> SharedString>,
}

impl Default for PollLabels {
    fn default() -> Self {
        Self {
            vote: "Vote".into(),
            change: "Change vote".into(),
            closed: "Closed".into(),
            votes: Rc::new(|count| match count {
                1 => "1 vote".into(),
                count => format!("{count} votes").into(),
            }),
        }
    }
}

/// A question with answers. It shows the votes after the person has answered.
#[derive(IntoElement)]
pub struct Poll {
    id: ElementId,
    question: SharedString,
    options: Vec<PollOption>,
    value: Option<Vec<SharedString>>,
    default_value: Vec<SharedString>,
    multiple: bool,
    closed: bool,
    labels: PollLabels,
    on_value_change: Option<ValuesHandler>,
}

impl Poll {
    pub fn new(
        id: impl Into<ElementId>,
        question: impl Into<SharedString>,
        options: impl IntoIterator<Item = PollOption>,
    ) -> Self {
        Self {
            id: id.into(),
            question: question.into(),
            options: options.into_iter().collect(),
            value: None,
            default_value: Vec::new(),
            multiple: false,
            closed: false,
            labels: PollLabels::default(),
            on_value_change: None,
        }
    }

    /// Sets the options that the person voted for. An empty list shows the fields. Update it in
    /// [`Poll::on_value_change`].
    pub fn value<T: Into<SharedString>>(mut self, value: impl IntoIterator<Item = T>) -> Self {
        self.value = Some(value.into_iter().map(Into::into).collect());
        self
    }

    /// The first value, when the poll keeps it.
    pub fn default_value<T: Into<SharedString>>(
        mut self,
        value: impl IntoIterator<Item = T>,
    ) -> Self {
        self.default_value = value.into_iter().map(Into::into).collect();
        self
    }

    /// Lets the person vote for several options.
    pub fn multiple(mut self, multiple: bool) -> Self {
        self.multiple = multiple;
        self
    }

    /// Shows the results and takes no votes.
    pub fn closed(mut self, closed: bool) -> Self {
        self.closed = closed;
        self
    }

    pub fn labels(mut self, labels: PollLabels) -> Self {
        self.labels = labels;
        self
    }

    /// Runs when the person votes, and with an empty list when they want to change the vote.
    pub fn on_value_change(
        mut self,
        handler: impl Fn(&[SharedString], &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_value_change = Some(Rc::new(handler));
        self
    }
}

/// The votes with the vote of the person, and the part of each option in percent.
fn results(options: &[PollOption], value: &[SharedString]) -> (usize, Vec<usize>) {
    let votes: Vec<usize> = options
        .iter()
        .map(|option| option.votes + usize::from(value.contains(&option.id)))
        .collect();
    let total: usize = votes.iter().sum();
    let share = |count: usize| (count as f64 / total.max(1) as f64 * 100.).round() as usize;
    (total, votes.into_iter().map(share).collect())
}

impl RenderOnce for Poll {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let (value, set) = value(&self.id, self.value, || self.default_value, window, cx);
        let draft = window.use_keyed_state((self.id.clone(), "draft"), cx, |_, _| value.clone());
        let voted = !value.is_empty();
        let shown = voted || self.closed;
        let chosen = if shown {
            value.clone()
        } else {
            draft.read(cx).clone()
        };
        let (total, shares) = results(&self.options, &value);
        let can_vote = voted || !chosen.is_empty();
        let small = theme.font_size(metrics.font_sm, window);

        let size = self.options.len();
        let options: Vec<AnyElement> = self
            .options
            .iter()
            .zip(shares)
            .map(|(option, share)| {
                let id = option_id(&self.id, &option.id);
                let checked = chosen.contains(&option.id);
                // The results have only the mark of the control, because the label stays readable.
                let name = if shown {
                    format!("{}, {share}%", option.label).into()
                } else {
                    option.label.clone()
                };
                let change = {
                    let (draft, key, multiple) = (draft.clone(), option.id.clone(), self.multiple);
                    move |_: bool, _: &mut Window, cx: &mut App| {
                        draft.update(cx, |draft, cx| {
                            *draft = if multiple {
                                toggled(draft, &key)
                            } else {
                                vec![key.clone()]
                            };
                            cx.notify();
                        });
                    }
                };
                let control = if self.multiple {
                    Checkbox::new(id, option.label.clone())
                        .accessibility_label(name)
                        .checked(checked)
                        .disabled(shown)
                        .when(shown, Checkbox::without_label)
                        .on_checked_change(change)
                        .into_any_element()
                } else {
                    Radio::new(id, option.label.clone())
                        .accessibility_label(name)
                        .checked(checked)
                        .disabled(shown)
                        .when(shown, Radio::without_label)
                        .on_checked_change(change)
                        .into_any_element()
                };
                let row = div()
                    .flex()
                    .items_center()
                    .gap(length(metrics.space_2))
                    .child(control)
                    .when(shown, |this| {
                        this.child(div().flex_auto().min_w_0().child(option.label.clone()))
                            .child(
                                div()
                                    .flex_none()
                                    .text_color(color(palette.text_muted))
                                    .text_size(small)
                                    .font_features(tabular_numbers())
                                    .child(format!("{share}%")),
                            )
                    });
                div()
                    .flex()
                    .flex_col()
                    .min_h(length(metrics.row_height_md))
                    .justify_center()
                    .py(length(metrics.space_1))
                    .child(row)
                    .when(shown, |this| {
                        let bar = div()
                            .mt(length(metrics.space_1))
                            .ml(length(metrics.icon_4_5 + metrics.space_2))
                            .h(length(metrics.icon_4 / 4.))
                            .rounded_full()
                            .bg(color(palette.border));
                        this.child(
                            bar.child(
                                div()
                                    .h_full()
                                    .w(relative(share as f32 / 100.))
                                    .rounded_full()
                                    .bg(color(palette.accent)),
                            ),
                        )
                    })
                    .into_any_element()
            })
            .collect();
        let group = if self.multiple {
            div()
                .id((self.id.clone(), "options"))
                .role(Role::Group)
                .aria_label(self.question.clone())
                .children(options)
                .into_any_element()
        } else {
            base::RadioGroup::new((self.id.clone(), "options"))
                .axis(Axis::Vertical)
                .aria_label(self.question.clone())
                .aria_size_of_set(size)
                .child(div().children(options))
                .into_any_element()
        };

        let mut status = (self.labels.votes)(total);
        if self.closed {
            status = format!("{status} · {}", self.labels.closed).into();
        }
        let button = (!self.closed).then(|| {
            let (label, variant) = if voted {
                (self.labels.change, ButtonVariant::Ghost)
            } else {
                (self.labels.vote, ButtonVariant::Secondary)
            };
            let on_value_change = self.on_value_change;
            let button = Button::new((self.id.clone(), "vote"), label)
                .variant(variant)
                .size(Size::Sm)
                .disabled(!can_vote)
                .on_click(move |_, window, cx| {
                    let next = if voted {
                        draft.update(cx, |draft, _| draft.clone_from(&value));
                        Vec::new()
                    } else {
                        draft.read(cx).clone()
                    };
                    set(next.clone(), cx);
                    if let Some(on_value_change) = &on_value_change {
                        on_value_change(&next, window, cx);
                    }
                });
            // The text of the ghost button ends at the edge of the poll.
            div()
                .flex_none()
                .when(voted, |this| this.mr(-length(metrics.space_3)))
                .child(button)
        });
        div()
            .id(self.id.clone())
            .flex()
            .flex_col()
            .min_w_0()
            .gap(length(metrics.space_2))
            .text_color(color(palette.text))
            .child(
                div()
                    .flex()
                    .flex_col()
                    .child(line(
                        (self.id.clone(), "question"),
                        div()
                            .mb(length(metrics.space_1))
                            .text_color(color(palette.text_strong))
                            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD)),
                        self.question.into(),
                    ))
                    .child(group),
            )
            .child(
                div()
                    .flex()
                    .flex_wrap()
                    .min_h(length(metrics.control_height_sm))
                    .items_center()
                    .justify_between()
                    .gap(length(metrics.space_2))
                    .child(
                        div()
                            .id((self.id, "status"))
                            .role(Role::Status)
                            .aria_label(status.clone())
                            .a11y_synthetic_children(|node| {
                                node.parent_node().set_live(Live::Polite);
                            })
                            .text_color(color(palette.text_muted))
                            .text_size(small)
                            .child(status),
                    )
                    .children(button),
            )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_own_vote_counts() {
        let options = [PollOption::new("a", "A", 1), PollOption::new("b", "B", 1)];
        assert_eq!(results(&options, &["b".into()]), (3, vec![33, 67]));
        assert_eq!(results(&options[..0], &[]), (0, vec![]));
        assert_eq!(results(&[PollOption::new("a", "A", 0)], &[]), (0, vec![0]));
    }
}
