use std::rc::Rc;

use gpui::{
    AnyElement, App, ClickEvent, Div, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    Length, MouseButton, ParentElement as _, Pixels, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window,
    accesskit::{Live, SortDirection},
    div,
    prelude::FluentBuilder as _,
    px, relative,
};
use gpui_kit::base::{self, TestSupportExt as _};

use crate::{
    Icon, Skeleton,
    components::{
        context_menu::is_menu_key,
        rows_area::{RenderRow, RowsArea, all_rows, is_lazy, rows_area},
        scroll_area::{keyboard_scroll, scroll_focus},
        table_selection::TableCheckbox,
        text_flow::{TextPart, line},
        value::value,
    },
    focus_ring::{focus_ring, focus_visible},
    icons, scope,
    theme::{Theme, color, length, tabular_numbers},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// The order of the rows of a [`Table`].
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct TableSort {
    /// The identifier of a [`TableSortHeader`].
    pub column: SharedString,
    pub descending: bool,
}

impl TableSort {
    pub fn ascending(column: impl Into<SharedString>) -> Self {
        Self {
            column: column.into(),
            descending: false,
        }
    }

    pub fn descending(column: impl Into<SharedString>) -> Self {
        Self {
            column: column.into(),
            descending: true,
        }
    }
}

/// The color of the header of a [`Table`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum TableHeaderTone {
    #[default]
    Strong,
    Muted,
}

/// The place of the content in a high row of a [`Table`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum TableVerticalAlign {
    #[default]
    Top,
    Middle,
}

/// The content of a cell.
pub enum TableCell {
    Content(TextPart),
    Checkbox(TableCheckbox),
}

impl TableCell {
    /// Any element, such as a [`crate::Badge`] or buttons.
    pub fn element(element: impl IntoElement) -> Self {
        Self::Content(TextPart::element("", element))
    }

    fn render(self) -> AnyElement {
        match self {
            Self::Content(TextPart {
                element: Some(element),
                ..
            }) => element,
            Self::Content(part) => line("content", div().max_w_full(), part).into_any_element(),
            // The checkbox is higher than a line of text.
            Self::Checkbox(checkbox) => checkbox.into_any_element(),
        }
    }
}

impl<T: Into<TextPart>> From<T> for TableCell {
    fn from(content: T) -> Self {
        Self::Content(content.into())
    }
}

impl From<TableCheckbox> for TableCell {
    fn from(checkbox: TableCheckbox) -> Self {
        Self::Checkbox(checkbox)
    }
}

/// A column of a [`Table`]. A text is a column too.
pub struct TableColumn {
    header: TableCell,
    label: SharedString,
    sort: Option<SharedString>,
    look: ColumnLook,
}

#[derive(Clone, Copy, Default)]
struct ColumnLook {
    width: Option<Length>,
    row_header: bool,
    numeric: bool,
    controls: bool,
    checkbox: bool,
    center: bool,
    /// The width of the longest cell and of the longest word.
    content: Option<(Pixels, Pixels)>,
}

impl TableColumn {
    pub fn new(label: impl Into<SharedString>) -> Self {
        let label = label.into();
        Self {
            header: label.clone().into(),
            label,
            sort: None,
            look: ColumnLook::default(),
        }
    }

    /// The columns without a width share the space that remains.
    pub fn width(mut self, width: impl Into<Length>) -> Self {
        self.look.width = Some(width.into());
        self
    }

    /// The cells of this column are the names of their rows.
    pub fn row_header(mut self) -> Self {
        self.look.row_header = true;
        self
    }

    /// Aligns numbers at the end.
    pub fn numeric(mut self) -> Self {
        self.look.numeric = true;
        self
    }

    pub(crate) fn center(mut self) -> Self {
        self.look.center = true;
        self
    }

    /// The columns share the width of the table in the proportion of their contents.
    pub(crate) fn content(mut self, longest: Pixels, word: Pixels) -> Self {
        self.look.content = Some((longest, word));
        self
    }

    pub(crate) fn header(mut self, content: impl Into<TableCell>) -> Self {
        self.header = content.into();
        self
    }

    /// The column has buttons, which do not make the rows higher.
    pub fn controls(mut self) -> Self {
        self.look.controls = true;
        self
    }
}

impl<T: Into<SharedString>> From<T> for TableColumn {
    fn from(label: T) -> Self {
        Self::new(label)
    }
}

impl From<TableCheckbox> for TableColumn {
    fn from(checkbox: TableCheckbox) -> Self {
        Self {
            label: checkbox.label.clone(),
            header: checkbox.into(),
            sort: None,
            look: ColumnLook {
                checkbox: true,
                ..Default::default()
            },
        }
    }
}

/// The header of a column that sorts the rows of a [`Table`].
pub struct TableSortHeader;

impl TableSortHeader {
    /// The column has the identifier `column` in [`TableSort`].
    #[expect(clippy::new_ret_no_self, reason = "the header is a kind of a column")]
    pub fn new(column: impl Into<SharedString>, label: impl Into<SharedString>) -> TableColumn {
        TableColumn {
            sort: Some(column.into()),
            ..TableColumn::new(label)
        }
    }
}

type RowHandler = Rc<dyn Fn(&mut Window, &mut App)>;

/// A row of a [`Table`].
#[derive(Default)]
pub struct TableRow {
    cells: Vec<TableCell>,
    current: bool,
    on_context_menu: Option<RowHandler>,
}

impl TableRow {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn cell(mut self, cell: impl Into<TableCell>) -> Self {
        self.cells.push(cell.into());
        self
    }

    /// Marks the row that the page shows now.
    pub fn current(mut self, current: bool) -> Self {
        self.current = current;
        self
    }

    /// Runs before a [`crate::ContextMenu`] around the table opens for this row.
    pub fn on_context_menu(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_context_menu = Some(Rc::new(handler));
        self
    }
}

/// Moving gray lines in place of the rows of a [`Table`] while they load.
pub struct TableSkeleton {
    rows: usize,
    label: SharedString,
}

impl Default for TableSkeleton {
    fn default() -> Self {
        Self {
            rows: 3,
            label: "Loading".into(),
        }
    }
}

impl TableSkeleton {
    pub fn new() -> Self {
        Self::default()
    }

    /// The default is 3.
    pub fn rows(mut self, rows: usize) -> Self {
        self.rows = rows;
        self
    }

    /// The text for screen readers. The default is "Loading".
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }
}

/// A text or an [`crate::EmptyState`] in a [`Table`] without rows.
pub struct TableEmpty(TextPart);

impl TableEmpty {
    pub fn new(content: impl Into<TextPart>) -> Self {
        Self(content.into())
    }
}

type RenderTableRow = Rc<dyn Fn(usize, &mut Window, &mut App) -> TableRow>;

enum Body {
    Rows(Vec<TableRow>),
    Lazy(usize, RenderTableRow),
    Skeleton(TableSkeleton),
    Empty(TableEmpty),
}

/// What is below the header of a [`Table`]: rows, a [`TableSkeleton`], or a [`TableEmpty`].
pub struct TableBody(Body);

impl<R: IntoIterator<Item = TableRow>> From<R> for TableBody {
    fn from(rows: R) -> Self {
        Self(Body::Rows(rows.into_iter().collect()))
    }
}

impl From<TableSkeleton> for TableBody {
    fn from(skeleton: TableSkeleton) -> Self {
        Self(Body::Skeleton(skeleton))
    }
}

impl From<TableEmpty> for TableBody {
    fn from(empty: TableEmpty) -> Self {
        Self(Body::Empty(empty))
    }
}

type SortHandler = Rc<dyn Fn(&TableSort, &mut Window, &mut App)>;

/// Rows and columns with a header.
#[derive(IntoElement)]
pub struct Table {
    id: ElementId,
    label: SharedString,
    caption: Option<SharedString>,
    columns: Vec<TableColumn>,
    body: Body,
    header_tone: TableHeaderTone,
    striped: bool,
    vertical_align: TableVerticalAlign,
    min_width: Length,
    max_height: Option<Length>,
    sort: Option<Option<TableSort>>,
    default_sort: Option<TableSort>,
    on_sort_change: Option<SortHandler>,
}

impl Table {
    /// The label is the name of the table for screen readers.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            caption: None,
            columns: Vec::new(),
            body: Body::Rows(Vec::new()),
            header_tone: TableHeaderTone::default(),
            striped: true,
            vertical_align: TableVerticalAlign::default(),
            min_width: length(576.).into(),
            max_height: None,
            sort: None,
            default_sort: None,
            on_sort_change: None,
        }
    }

    /// A visible title above the header.
    pub fn caption(mut self, caption: impl Into<SharedString>) -> Self {
        self.caption = Some(caption.into());
        self
    }

    pub fn column(mut self, column: impl Into<TableColumn>) -> Self {
        self.columns.push(column.into());
        self
    }

    /// The rows, a [`TableSkeleton`], or a [`TableEmpty`].
    pub fn body(mut self, body: impl Into<TableBody>) -> Self {
        self.body = body.into().0;
        self
    }

    /// Rows that render when they become visible. The table also needs [`Table::max_height`].
    pub fn rows(
        mut self,
        count: usize,
        row: impl Fn(usize, &mut Window, &mut App) -> TableRow + 'static,
    ) -> Self {
        self.body = Body::Lazy(count, Rc::new(row));
        self
    }

    pub fn header_tone(mut self, tone: TableHeaderTone) -> Self {
        self.header_tone = tone;
        self
    }

    /// Every second row has another background. It is on by default.
    pub fn striped(mut self, striped: bool) -> Self {
        self.striped = striped;
        self
    }

    pub fn vertical_align(mut self, align: TableVerticalAlign) -> Self {
        self.vertical_align = align;
        self
    }

    /// The table scrolls to the side if it has less space. The default is 576 pixels.
    pub fn min_width(mut self, width: impl Into<Length>) -> Self {
        self.min_width = width.into();
        self
    }

    /// The rows scroll below the header if the table is higher.
    pub fn max_height(mut self, height: impl Into<Length>) -> Self {
        self.max_height = Some(height.into());
        self
    }

    /// Sets the order from outside. Update it in [`Table::on_sort_change`].
    pub fn sort(mut self, sort: Option<TableSort>) -> Self {
        self.sort = Some(sort);
        self
    }

    /// The first order, when the table keeps it.
    pub fn default_sort(mut self, sort: TableSort) -> Self {
        self.default_sort = Some(sort);
        self
    }

    /// Runs after a click on a [`TableSortHeader`]. Sort the rows here, the table does not do it.
    pub fn on_sort_change(
        mut self,
        handler: impl Fn(&TableSort, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_sort_change = Some(Rc::new(handler));
        self
    }
}

/// What the cells of a table share.
#[derive(Clone, Copy)]
struct Look {
    theme: Theme,
    align: TableVerticalAlign,
    striped: bool,
}

impl Look {
    /// The place of a cell in its row.
    fn cell(self, column: ColumnLook) -> Div {
        let metrics = self.theme.metrics;
        div()
            .px(length(metrics.table_cell_padding_inline))
            .py(length(metrics.table_cell_padding_block))
            .min_w_0()
            .flex()
            .flex_col()
            .map(|this| match column.width {
                _ if column.checkbox => this
                    .flex_none()
                    .w(length(24. + 2. * metrics.table_cell_padding_inline)),
                Some(width) => this.flex_none().w(width),
                None => match column.content {
                    Some((longest, word)) => {
                        let padding = length(2. * metrics.table_cell_padding_inline);
                        let padding = padding.to_pixels(px(crate::theme::ROOT_FONT_SIZE));
                        this.flex_basis(longest + padding)
                            .min_w(word + padding)
                            .flex_shrink(1.)
                            .flex_grow((longest + padding).as_f32())
                    }
                    None => this.flex_1(),
                },
            })
            .when(column.center, |this| this.text_center())
            .when(column.numeric, |this| {
                this.items_end()
                    .text_right()
                    .font_features(tabular_numbers())
            })
            .when(column.center, |this| this.items_center())
            .when(!column.numeric && !column.center, |this| this.items_start())
            .when(self.align == TableVerticalAlign::Middle, |this| {
                this.justify_center()
            })
    }

    fn row(self, row: TableRow, index: usize, columns: &[ColumnLook], last: bool) -> AnyElement {
        let (palette, metrics) = (self.theme.palette, self.theme.metrics);
        let selected = row
            .cells
            .iter()
            .any(|cell| matches!(cell, TableCell::Checkbox(checkbox) if checkbox.is_selected()));
        let marked = row.current || selected;
        let current = row.current;
        let line_height = metrics.table_font_size * metrics.line_height_normal;
        let radius = length(metrics.radius_lg - 1.);
        // A small button is higher than the text, and only its frame goes into the space around the cell.
        let lift = ((line_height - metrics.control_height_sm) / 2.)
            .max(2. - metrics.table_cell_padding_block);
        base::TableRow::new(("row", index), index + 2)
            .relative()
            .flex()
            .w_full()
            .a11y_synthetic_children(move |node| {
                if current {
                    node.parent_node()
                        .set_aria_current(gpui::accesskit::AriaCurrent::True);
                }
                if selected {
                    node.parent_node().set_selected(true);
                }
            })
            .bg(color(if marked {
                palette.accent_soft
            } else if self.striped && index % 2 == 1 {
                palette.surface_muted
            } else {
                palette.surface
            }))
            .when(!last, |this| {
                this.border_b_1().border_color(color(palette.border))
            })
            .when(last, |this| this.rounded_b(radius))
            .when_some(row.on_context_menu, |this, handler| {
                let from_key = handler.clone();
                this.on_mouse_down(MouseButton::Right, move |_, window, cx| handler(window, cx))
                    .on_key_down(move |event, window, cx| {
                        if is_menu_key(event) {
                            from_key(window, cx);
                        }
                    })
            })
            .children(row.cells.into_iter().zip(columns).enumerate().map(
                |(position, (cell, column))| {
                    let checkbox = matches!(cell, TableCell::Checkbox(_));
                    let element =
                        matches!(&cell, TableCell::Content(content) if content.element.is_some());
                    let content = cell.render();
                    let content = scope::scoped(content, |values| values.table = true);
                    // In a row, an element with a long text becomes as narrow as its column.
                    let content = if element {
                        let row = div().flex().w_full().map(|this| {
                            match (column.numeric, column.center) {
                                (true, _) => this.justify_end(),
                                (_, true) => this.justify_center(),
                                _ => this,
                            }
                        });
                        row.child(content).into_any_element()
                    } else {
                        content.into_any_element()
                    };
                    self.cell(*column)
                        .id(("cell", position))
                        .role(if column.row_header {
                            Role::RowHeader
                        } else {
                            Role::Cell
                        })
                        .aria_column_index(position + 1)
                        .when(column.row_header, |this| {
                            this.font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                                .text_color(color(palette.text_strong))
                        })
                        .child(
                            div()
                                .flex()
                                .flex_col()
                                .justify_center()
                                .map(|this| match (column.numeric, column.center) {
                                    (true, _) => this.items_end(),
                                    (_, true) => this.items_center(),
                                    _ => this.items_start(),
                                })
                                .w_full()
                                .min_h(length(line_height))
                                .when(column.controls, |this| this.my(length(lift)))
                                .when(checkbox, |this| this.h(length(line_height)))
                                .child(content),
                        )
                },
            ))
            .when(marked, |this| {
                this.child(
                    div()
                        .absolute()
                        .left_0()
                        .top_0()
                        .bottom_0()
                        .w(px(3.))
                        .bg(color(palette.accent)),
                )
            })
            .into_any_element()
    }
}

impl RenderOnce for Table {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let framed = !scope::values().panel_body;
        let look = Look {
            theme,
            align: self.vertical_align,
            striped: self.striped,
        };
        let (sort, set_sort) = value(&self.id, self.sort, || self.default_sort, window, cx);
        let columns: Rc<[ColumnLook]> = self.columns.iter().map(|column| column.look).collect();
        let radius = if framed { metrics.radius_lg - 1. } else { 0. };

        let (header_background, header_text) = match self.header_tone {
            TableHeaderTone::Strong => (palette.table_header, palette.table_header_text),
            TableHeaderTone::Muted => (palette.surface_muted, palette.text_strong),
        };
        let mut heads: Vec<AnyElement> = Vec::new();
        for (index, column) in self.columns.into_iter().enumerate() {
            let direction = sort
                .as_ref()
                .filter(|sort| Some(&sort.column) == column.sort.as_ref())
                .map(|sort| sort.descending);
            let sortable = column.sort.is_some();
            let content = match column.sort {
                Some(sort_column) => {
                    let set_sort = set_sort.clone();
                    let on_sort_change = self.on_sort_change.clone();
                    sort_button(
                        &(self.id.clone(), format!("sort-{sort_column}")).into(),
                        column.label.clone(),
                        column.look.numeric,
                        direction,
                        color(header_text),
                        move |window, cx| {
                            let next = TableSort {
                                column: sort_column.clone(),
                                descending: direction == Some(false),
                            };
                            set_sort(Some(next.clone()), cx);
                            if let Some(on_sort_change) = &on_sort_change {
                                on_sort_change(&next, window, cx);
                            }
                        },
                        window,
                        cx,
                    )
                }
                None => column.header.render(),
            };
            let line = length(metrics.table_font_size * metrics.line_height_normal);
            heads.push(
                look.cell(column.look)
                    .id(("head", index))
                    .role(Role::ColumnHeader)
                    .aria_column_index(index + 1)
                    .aria_label(column.label)
                    .when(sortable, |this| {
                        this.a11y_synthetic_children(move |node| {
                            if let Some(descending) = direction {
                                node.parent_node().set_sort_direction(if descending {
                                    SortDirection::Descending
                                } else {
                                    SortDirection::Ascending
                                });
                            }
                        })
                    })
                    .child(div().min_w_0().max_w_full().min_h(line).child(content))
                    .into_any_element(),
            );
        }
        let caption = self.caption.map(|caption| {
            div()
                .flex_none()
                .px(length(metrics.table_cell_padding_inline))
                .py(length(metrics.table_cell_padding_block))
                .border_b_1()
                .border_color(color(palette.border))
                .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                .text_color(color(palette.text_strong))
                .child(gpui::Text::new("caption".into(), caption))
        });
        let header = base::TableHeader::new("header")
            .flex_none()
            .bg(color(header_background))
            .text_color(color(header_text))
            .border_b_1()
            .border_color(color(palette.border))
            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
            .when(caption.is_none(), |this| this.rounded_t(length(radius)))
            .child(
                base::TableRow::new("header-row", 1)
                    .flex()
                    .w_full()
                    .children(heads),
            );

        let mut lazy = false;
        let mut count = 0;
        let rows = match self.body {
            Body::Rows(rows) => {
                count = rows.len();
                let rows = rows
                    .into_iter()
                    .enumerate()
                    .map(|(index, row)| {
                        look.row(row, index, &columns, framed && index + 1 == count)
                    })
                    .collect();
                all_rows(&self.id, rows, self.max_height, window, cx)
            }
            Body::Lazy(rows, render) => {
                count = rows;
                lazy = is_lazy(count, self.max_height);
                let columns = columns.clone();
                let render: RenderRow = Rc::new(move |index, window, cx| {
                    let row = render(index, window, cx);
                    look.row(row, index, &columns, framed && index + 1 == count)
                });
                rows_area(&self.id, count, self.max_height, render, window, cx)
            }
            Body::Skeleton(skeleton) => {
                let label = skeleton.label;
                let rows = (0..skeleton.rows).map(|index| {
                    let mut row = TableRow::new();
                    for _ in 0..columns.len() {
                        row = row.cell(TableCell::element(
                            div()
                                .w_full()
                                .child(div().w(relative(0.6)).child(Skeleton::new())),
                        ));
                    }
                    look.row(row, index, &columns, framed && index + 1 == skeleton.rows)
                });
                div()
                    .id("loading")
                    .role(Role::Status)
                    .aria_label(label)
                    .a11y_synthetic_children(|node| {
                        node.parent_node().set_live(Live::Polite);
                        node.parent_node().set_busy();
                    })
                    .flex()
                    .flex_col()
                    .children(rows)
                    .into_any_element()
            }
            Body::Empty(TableEmpty(content)) => scope::scoped(
                div()
                    .px(length(metrics.space_4))
                    .py(length(metrics.space_8))
                    .text_center()
                    .text_color(color(palette.text_muted))
                    .child(match content.element {
                        Some(element) => element,
                        None => line("empty", div(), content).into_any_element(),
                    }),
                |values| values.table = true,
            )
            .into_any_element(),
        };
        let column_count = columns.len();
        let table = base::Table::new((self.id.clone(), "table"))
            .accessibility_label(self.label.clone())
            .row_count(count + 1)
            .column_count(column_count)
            .flex()
            .flex_col()
            .w_full()
            .min_w(self.min_width)
            .min_h_0()
            .when(lazy, |this| this.flex_1())
            .children(caption)
            .child(header)
            .child(
                base::TableBody::new("rows")
                    .flex()
                    .flex_col()
                    .min_h_0()
                    .when(lazy, |this| this.flex_1())
                    .child(rows),
            );

        let scroller = RowsArea::state(&self.id, window, cx)
            .read(cx)
            .scroller(lazy);
        let focus = scroll_focus(&self.id, window, cx);
        let container = keyboard_scroll(
            div().id(self.id.clone()).test_support(),
            &self.id,
            scroller,
            window,
            cx,
        )
        .role(Role::Group)
        .aria_label(self.label)
        .flex()
        .flex_col()
        .w_full()
        .min_w_0()
        .when_some(self.max_height, |this, height| {
            if lazy {
                this.h(height)
            } else {
                this.max_h(height)
            }
        })
        .bg(color(palette.surface))
        .text_color(color(palette.text))
        .text_size(length(metrics.table_font_size))
        .line_height(relative(metrics.line_height_normal))
        .when(framed, |this| {
            this.border_1()
                .border_color(color(palette.border))
                .rounded(length(metrics.radius_lg))
        })
        .child(
            div()
                .id("side")
                .flex()
                .flex_col()
                .min_h_0()
                .when(lazy, |this| this.flex_1())
                .overflow_x_scroll()
                .restrict_scroll_to_axis()
                .child(table),
        );
        focus_ring(
            container,
            focus_visible(&focus, window),
            length(if framed { metrics.radius_lg } else { 0. }),
            &theme,
        )
    }
}

/// The button in a header, with an arrow for the order.
#[expect(clippy::too_many_arguments, reason = "it is a part of the table")]
fn sort_button(
    id: &ElementId,
    label: SharedString,
    numeric: bool,
    descending: Option<bool>,
    text: gpui::Hsla,
    on_click: impl Fn(&mut Window, &mut App) + 'static,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let metrics = theme.metrics;
    let focus = window
        .use_keyed_state((id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
        .read(cx)
        .clone();
    let arrow = div()
        .flex_none()
        .opacity(if descending.is_none() { 0.7 } else { 1. })
        .child(
            Icon::new(match descending {
                None => icons::SORT,
                Some(false) => icons::SORT_UP,
                Some(true) => icons::SORT_DOWN,
            })
            .size(metrics.icon_3),
        );
    let line = metrics.table_font_size * metrics.line_height_normal;
    let button = base::Button::new(id.clone())
        .track_focus(&focus)
        .accessibility_label(label.clone())
        .flex()
        .items_center()
        .h(length(24.))
        .my(length((line - 24.) / 2.))
        .mx(length(-metrics.space_2))
        .px(length(metrics.space_2))
        .gap(length(metrics.space_1))
        .rounded(length(metrics.radius_sm))
        .cursor_pointer()
        .hover(move |style| style.bg(text.opacity(0.1)))
        .on_click(move |_: &ClickEvent, window, cx| on_click(window, cx))
        // The arrow of a number is before the text, so that the text and the numbers end at the same place.
        .when(numeric, |this| this.flex_row_reverse())
        .child(label)
        .child(arrow);
    focus_ring(
        button,
        focus_visible(&focus, window),
        length(metrics.radius_sm),
        &theme,
    )
    .into_any_element()
}
