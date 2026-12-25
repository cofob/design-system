use std::{
    path::{Path, PathBuf},
    rc::Rc,
};

use gpui::{
    AnyElement, App, CursorStyle, DispatchPhase, ElementId, ExternalPaths, FocusHandle,
    InteractiveElement as _, IntoElement, MouseMoveEvent, ObjectFit, ParentElement as _,
    PathPromptOptions, PlatformInput, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, StyledImage as _, Window, accesskit::Live,
    canvas, div, img, prelude::FluentBuilder as _, relative,
};
use gpui_kit::base;

use crate::{
    components::{
        field::{FieldMessage, field_label},
        value::value,
    },
    focus_ring::{focus_ring, focus_visible},
    focus_target::{focus_target, forward_focus},
    scope,
    theme::{Theme, color, length, mix},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// A file in a [`FileUpload`].
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct UploadFile {
    pub path: PathBuf,
    /// In bytes.
    pub size: u64,
}

impl UploadFile {
    pub fn new(path: impl Into<PathBuf>, size: u64) -> Self {
        Self {
            path: path.into(),
            size,
        }
    }

    /// Reads the size of a file on the disk. A folder is not a file.
    pub fn read(path: impl Into<PathBuf>) -> Option<Self> {
        let path = path.into();
        let metadata = path.metadata().ok().filter(|metadata| metadata.is_file())?;
        Some(Self::new(path, metadata.len()))
    }

    pub fn name(&self) -> SharedString {
        let name = self.path.file_name().unwrap_or_default();
        name.to_string_lossy().into_owned().into()
    }
}

/// How the upload of a file goes.
#[derive(Clone, Debug, PartialEq)]
pub enum UploadState {
    /// In percent. With 100, the file is uploaded.
    Progress(f32),
    Error(SharedString),
}

/// The texts of a [`FileUpload`].
#[derive(Clone, Copy)]
pub struct FileUploadLabels {
    pub files: &'static str,
    pub remove: &'static str,
    pub retry: &'static str,
    pub uploaded: &'static str,
    pub rejected: fn(usize) -> String,
    pub limit: &'static str,
}

impl Default for FileUploadLabels {
    fn default() -> Self {
        Self {
            files: "Selected files",
            remove: "Remove",
            retry: "Retry",
            uploaded: "Uploaded",
            rejected: |count| match count {
                1 => "1 file was not accepted.".into(),
                count => format!("{count} files were not accepted."),
            },
            limit: "Some files exceed the upload limit.",
        }
    }
}

type ReadState = Rc<dyn Fn(&UploadFile) -> Option<UploadState>>;
type RemoveHandler = Rc<dyn Fn(&mut Window, &mut App)>;
type FilesHandler = Rc<dyn Fn(&[UploadFile], &mut Window, &mut App)>;
type FileHandler = Rc<dyn Fn(&UploadFile, &mut Window, &mut App)>;

/// Lets a person choose files in the dialog of the system or drag them here. The application uploads them.
#[derive(IntoElement)]
pub struct FileUpload {
    id: ElementId,
    label: SharedString,
    prompt: SharedString,
    hint: Option<SharedString>,
    error: Option<SharedString>,
    accept: Vec<SharedString>,
    multiple: bool,
    max_files: Option<usize>,
    max_size: Option<u64>,
    files: Option<Vec<UploadFile>>,
    default_files: Vec<UploadFile>,
    file_state: Option<ReadState>,
    thumbnails: bool,
    required: bool,
    disabled: bool,
    labels: FileUploadLabels,
    on_files_change: Option<FilesHandler>,
    on_retry: Option<FileHandler>,
    focus_target: Option<FocusHandle>,
}

focus_target!(FileUpload);

impl FileUpload {
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            prompt: "Choose files or drag them here".into(),
            hint: None,
            error: None,
            accept: Vec::new(),
            multiple: false,
            max_files: None,
            max_size: None,
            files: None,
            default_files: Vec::new(),
            file_state: None,
            thumbnails: false,
            required: false,
            disabled: false,
            labels: FileUploadLabels::default(),
            on_files_change: None,
            on_retry: None,
            focus_target: None,
        }
    }

    pub fn prompt(mut self, prompt: impl Into<SharedString>) -> Self {
        self.prompt = prompt.into();
        self
    }

    pub fn hint(mut self, hint: impl Into<SharedString>) -> Self {
        self.hint = Some(hint.into());
        self
    }

    pub fn error(mut self, error: Option<impl Into<SharedString>>) -> Self {
        self.error = error.map(Into::into);
        self
    }

    /// The accepted files: extensions such as `.pdf`, or `image/*`, `audio/*`, `video/*`, and `text/*`.
    pub fn accept<T: Into<SharedString>>(mut self, accept: impl IntoIterator<Item = T>) -> Self {
        self.accept = accept.into_iter().map(Into::into).collect();
        self
    }

    /// Accepts more than one file.
    pub fn multiple(mut self, multiple: bool) -> Self {
        self.multiple = multiple;
        self
    }

    pub fn max_files(mut self, max_files: usize) -> Self {
        self.max_files = Some(max_files);
        self
    }

    /// The largest size of one file, in bytes.
    pub fn max_size(mut self, max_size: u64) -> Self {
        self.max_size = Some(max_size);
        self
    }

    /// Sets the files from outside. Update them in [`FileUpload::on_files_change`].
    pub fn files(mut self, files: Vec<UploadFile>) -> Self {
        self.files = Some(files);
        self
    }

    /// The first files, when the component keeps them.
    pub fn default_files(mut self, files: Vec<UploadFile>) -> Self {
        self.default_files = files;
        self
    }

    /// The progress or the error of each file.
    pub fn file_state(
        mut self,
        state: impl Fn(&UploadFile) -> Option<UploadState> + 'static,
    ) -> Self {
        self.file_state = Some(Rc::new(state));
        self
    }

    /// Shows a small picture of each image.
    pub fn thumbnails(mut self, thumbnails: bool) -> Self {
        self.thumbnails = thumbnails;
        self
    }

    pub fn required(mut self, required: bool) -> Self {
        self.required = required;
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    pub fn labels(mut self, labels: FileUploadLabels) -> Self {
        self.labels = labels;
        self
    }

    pub fn on_files_change(
        mut self,
        handler: impl Fn(&[UploadFile], &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_files_change = Some(Rc::new(handler));
        self
    }

    /// Adds a retry button to each file with an error.
    pub fn on_retry(
        mut self,
        handler: impl Fn(&UploadFile, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_retry = Some(Rc::new(handler));
        self
    }
}

/// Which files the component takes.
struct Limits {
    accept: Vec<SharedString>,
    multiple: bool,
    max_files: usize,
    max_size: u64,
    labels: FileUploadLabels,
}

impl Limits {
    fn accepts(&self, file: &UploadFile) -> bool {
        file.size <= self.max_size
            && (self.accept.is_empty() || self.accept.iter().any(|rule| fits(rule, &file.path)))
    }

    /// The files after the person added some, and a message about the others.
    fn add(&self, files: &[UploadFile], paths: &[PathBuf]) -> (Vec<UploadFile>, SharedString) {
        let accepted: Vec<UploadFile> = paths
            .iter()
            .filter_map(UploadFile::read)
            .filter(|file| self.accepts(file))
            .collect();
        let rejected = paths.len() - accepted.len();
        let count = accepted.len();
        let mut next = if self.multiple || count == 0 {
            files.to_vec()
        } else {
            Vec::new()
        };
        next.extend(accepted);
        let max = if self.multiple { self.max_files } else { 1 };
        let too_many = next.len() > max;
        next.truncate(max);
        let message = if rejected > 0 {
            (self.labels.rejected)(rejected).into()
        } else if too_many {
            self.labels.limit.into()
        } else {
            SharedString::default()
        };
        (next, message)
    }
}

const IMAGES: &[&str] = &[
    "png", "jpg", "jpeg", "gif", "webp", "svg", "avif", "bmp", "heic", "tif", "tiff", "ico",
];
const AUDIO: &[&str] = &["mp3", "wav", "ogg", "opus", "flac", "m4a", "aac"];
const VIDEO: &[&str] = &["mp4", "mov", "webm", "mkv", "avi", "m4v"];
const TEXTS: &[&str] = &["txt", "md", "csv", "html", "css", "log"];

fn extension(path: &Path) -> String {
    let extension = path.extension().unwrap_or_default();
    extension.to_string_lossy().to_lowercase()
}

fn fits(rule: &str, path: &Path) -> bool {
    let extension = extension(path);
    match rule {
        "*" | "*/*" => true,
        "image/*" => IMAGES.contains(&&*extension),
        "audio/*" => AUDIO.contains(&&*extension),
        "video/*" => VIDEO.contains(&&*extension),
        "text/*" => TEXTS.contains(&&*extension),
        rule => rule
            .strip_prefix('.')
            .is_some_and(|rule| rule.eq_ignore_ascii_case(&extension)),
    }
}

/// Writes a size such as "7 bytes" or "1.5 MB".
fn format_size(size: u64) -> String {
    match size {
        1 => return "1 byte".into(),
        0..1000 => return format!("{size} bytes"),
        _ => {}
    }
    let mut amount = size as f64;
    let mut unit = "";
    for next in ["kB", "MB", "GB", "TB"] {
        // The rounded amount decides, so that 999,999 bytes are 1 MB.
        if (amount * 10.).round() / 10. < 1000. {
            break;
        }
        amount /= 1000.;
        unit = next;
    }
    format!("{} {unit}", (amount * 10.).round() / 10.)
}

impl RenderOnce for FileUpload {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let disabled = self.disabled || scope::values().disabled;
        let opacity = if disabled { 0.55 } else { 1. };
        let labels = self.labels;
        let (files, set) = value(&self.id, self.files, || self.default_files, window, cx);
        let files: Rc<[UploadFile]> = files.into();
        let message = window.use_keyed_state((self.id.clone(), "message"), cx, |_, _| {
            SharedString::default()
        });
        let focus = window
            .use_keyed_state((self.id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
            .read(cx)
            .clone();
        forward_focus(self.focus_target.as_ref(), &focus, window, cx);

        let limits = Limits {
            accept: self.accept,
            multiple: self.multiple,
            max_files: self.max_files.unwrap_or(usize::MAX),
            max_size: self.max_size.unwrap_or(u64::MAX),
            labels,
        };
        let change = {
            let (message, on_files_change) = (message.clone(), self.on_files_change);
            Rc::new(
                move |files: Vec<UploadFile>,
                      text: SharedString,
                      window: &mut Window,
                      cx: &mut App| {
                    message.write(cx, text);
                    set(files.clone(), cx);
                    if let Some(on_files_change) = &on_files_change {
                        on_files_change(&files, window, cx);
                    }
                },
            )
        };
        let add = {
            let (files, message, change) = (files.clone(), message.clone(), change.clone());
            Rc::new(
                move |paths: &[PathBuf], window: &mut Window, cx: &mut App| {
                    let (next, text) = limits.add(&files, paths);
                    if next[..] == files[..] {
                        message.write(cx, text);
                    } else {
                        change(next, text, window, cx);
                    }
                },
            )
        };

        let own_message = message.read(cx).clone();
        let error = self
            .error
            .or((!own_message.is_empty()).then_some(own_message));
        let mut name = format!("{}, {}", self.label, self.prompt);
        for text in [
            self.required.then(|| "required".into()),
            self.hint.clone(),
            error.clone(),
        ]
        .into_iter()
        .flatten()
        {
            name = format!("{name}, {text}");
        }
        let has_focus = focus_visible(&focus, window);
        let highlight = {
            let palette = theme.palette;
            move |style: gpui::StyleRefinement| {
                style
                    .border_color(color(palette.accent))
                    .bg(color(palette.accent_soft))
            }
        };
        let dropzone = base::Button::new(self.id.clone())
            .track_focus(&focus)
            .accessibility_label(name)
            .disabled(disabled)
            .flex()
            .items_center()
            .justify_center()
            .w_full()
            .min_h(length(128. * metrics.density_scale))
            .p(length(metrics.space_5))
            .border_1()
            .border_dashed()
            .border_color(
                color(if error.is_some() {
                    palette.danger
                } else {
                    palette.border_strong
                })
                .opacity(opacity),
            )
            .rounded(length(metrics.radius_lg))
            .bg(color(palette.surface))
            .text_center()
            .cursor(if disabled {
                CursorStyle::OperationNotAllowed
            } else {
                CursorStyle::PointingHand
            })
            .when(!disabled, |this| {
                this.when(has_focus, |mut this| {
                    let style = this.style();
                    *style = highlight(std::mem::take(style));
                    this
                })
                .hover(highlight)
                .drag_over::<ExternalPaths>(move |style, _, _, _| highlight(style))
                .on_drop({
                    let add = add.clone();
                    move |paths: &ExternalPaths, window, cx| add(paths.paths(), window, cx)
                })
            })
            .on_click({
                let multiple = self.multiple;
                move |_, window, cx| choose(multiple, add.clone(), window, cx)
            })
            .child(
                div()
                    .flex()
                    .flex_col()
                    .w_full()
                    .gap(length(metrics.space_2))
                    .line_height(relative(metrics.line_height_normal))
                    .child(
                        div()
                            .text_color(color(palette.text_strong).opacity(opacity))
                            .font_weight(gpui::FontWeight(FONT_WEIGHT_SEMIBOLD))
                            .child(self.prompt),
                    )
                    .children(self.hint.map(|hint| {
                        div()
                            .text_size(length(metrics.font_sm.large))
                            .text_color(color(palette.text_muted).opacity(opacity))
                            .child(hint)
                    })),
            );

        let count = files.len();
        let rows: Vec<AnyElement> = files
            .iter()
            .enumerate()
            .map(|(index, file)| {
                let remove = {
                    let (files, change) = (files.clone(), change.clone());
                    move |window: &mut Window, cx: &mut App| {
                        let mut files = files.to_vec();
                        files.remove(index);
                        change(files, SharedString::default(), window, cx);
                    }
                };
                file_row(
                    FileRow {
                        id: (self.id.clone(), format!("file-{}", file.path.display())).into(),
                        position: (index, count),
                        state: self.file_state.as_ref().and_then(|state| state(file)),
                        file: file.clone(),
                        thumbnail: self.thumbnails && fits("image/*", &file.path),
                        labels,
                        disabled,
                        opacity,
                        focus: focus.clone(),
                        on_remove: Rc::new(remove),
                        on_retry: self.on_retry.clone(),
                    },
                    &theme,
                )
            })
            .collect();

        div()
            .flex()
            .flex_col()
            .w_full()
            .gap(length(metrics.space_2))
            .text_size(length(metrics.font_md.large))
            .line_height(relative(metrics.line_height_normal))
            .when(!disabled, |this| this.child(accept_drags()))
            .child(field_label(self.label, self.required, &theme).opacity(opacity))
            .child(focus_ring(
                dropzone,
                has_focus,
                length(metrics.radius_lg),
                &theme,
            ))
            .children(FieldMessage::new(&self.id, error, None, &theme))
            .when(count > 0, |this| {
                this.child(
                    div()
                        .id((self.id, "files"))
                        .role(Role::List)
                        .aria_label(labels.files)
                        .flex()
                        .flex_col()
                        .gap(length(metrics.space_1))
                        .children(rows),
                )
            })
    }
}

/// gpui ignores a file drag while the last input came from the keyboard, so this tells it that the pointer moved.
fn accept_drags() -> impl IntoElement {
    canvas(
        |_, _, _| {},
        |_, (), window, _| {
            window.on_mouse_event(|event: &MouseMoveEvent, phase, window, cx| {
                if phase == DispatchPhase::Capture
                    && cx.has_active_drag()
                    && window.last_input_was_keyboard()
                {
                    let event = event.clone();
                    window.defer(cx, move |window, cx| {
                        window.dispatch_event(PlatformInput::MouseMove(event), cx);
                    });
                }
            });
        },
    )
    .absolute()
}

/// Opens the dialog of the system. gpui cannot limit it to some types of files.
fn choose(
    multiple: bool,
    add: Rc<impl Fn(&[PathBuf], &mut Window, &mut App) + 'static>,
    window: &mut Window,
    cx: &mut App,
) {
    let paths = cx.prompt_for_paths(PathPromptOptions {
        files: true,
        directories: false,
        multiple,
        prompt: None,
    });
    window
        .spawn(cx, async move |cx| {
            if let Ok(Ok(Some(paths))) = paths.await {
                cx.update(|window, cx| add(&paths, window, cx)).ok();
            }
        })
        .detach();
}

struct FileRow {
    id: ElementId,
    /// The index and the number of all files.
    position: (usize, usize),
    file: UploadFile,
    state: Option<UploadState>,
    thumbnail: bool,
    labels: FileUploadLabels,
    disabled: bool,
    opacity: f32,
    /// The control that gets the focus when a button disappears.
    focus: FocusHandle,
    on_remove: RemoveHandler,
    on_retry: Option<FileHandler>,
}

fn file_row(row: FileRow, theme: &Theme) -> AnyElement {
    let (palette, metrics) = (theme.palette, theme.metrics);
    let opacity = row.opacity;
    let name = row.file.name();
    let size = format_size(row.file.size);
    let small = |text: SharedString, token: u32| {
        div()
            .text_size(length(metrics.font_sm.large))
            .text_color(color(token).opacity(opacity))
            .child(text)
    };
    let (progress, error) = match &row.state {
        Some(UploadState::Progress(progress)) => (Some(*progress), None),
        Some(UploadState::Error(error)) => (None, Some(error.clone())),
        None => (None, None),
    };
    let uploaded = progress.is_some_and(|progress| progress >= 100.);
    let failed = error.is_some();
    let mut description = size.clone();
    if uploaded {
        description = format!("{description}, {}", row.labels.uploaded);
    }

    let details = div()
        .flex()
        .flex_col()
        .flex_1()
        .min_w_0()
        .child(
            div()
                .flex()
                .flex_wrap()
                .items_baseline()
                .gap_x(length(metrics.font_md.large * 0.25))
                .child(div().min_w_0().child(name.clone()))
                .child(small(size.into(), palette.text_muted))
                .when(uploaded, |this| {
                    this.child(small(row.labels.uploaded.into(), palette.text_muted))
                }),
        )
        .children(progress.filter(|_| !uploaded).map(|progress| {
            div()
                .id("progress")
                .role(Role::ProgressIndicator)
                .aria_label(name.clone())
                .aria_numeric_value(f64::from(progress))
                .aria_min_numeric_value(0.)
                .aria_max_numeric_value(100.)
                .w_full()
                .h(length(metrics.space_1_5))
                .mt(length(metrics.space_1))
                .overflow_hidden()
                .rounded_full()
                .bg(color(palette.border))
                .child(
                    div()
                        .h_full()
                        .w(relative(progress.clamp(0., 100.) / 100.))
                        .rounded_full()
                        .bg(color(palette.accent)),
                )
        }))
        .children(error.map(|error| {
            small(error.clone(), palette.danger)
                .id("error")
                .role(Role::Alert)
                .aria_label(error)
                .a11y_synthetic_children(|node| node.parent_node().set_live(Live::Polite))
        }));

    let button = |key: &'static str, label: &'static str, token: u32, back: u32| {
        base::Button::new(key)
            .accessibility_label(SharedString::from(format!("{label} {name}")))
            .disabled(row.disabled)
            .flex_none()
            .min_w(length(metrics.control_height_xs))
            .min_h(length(metrics.control_height_xs))
            .px(length(metrics.space_1_5))
            .rounded(length(metrics.radius_sm))
            .border_1()
            .border_color(color(palette.focus).opacity(0.))
            .focus_visible(|style| style.border_color(color(palette.focus)))
            .text_color(color(token).opacity(opacity))
            .cursor(if row.disabled {
                CursorStyle::OperationNotAllowed
            } else {
                CursorStyle::PointingHand
            })
            .when(!row.disabled, |this| {
                this.hover(|style| style.bg(color(back)))
            })
            .child(label)
    };
    let retry = row.on_retry.filter(|_| failed).map(|on_retry| {
        let (file, focus) = (row.file.clone(), row.focus.clone());
        button(
            "retry",
            row.labels.retry,
            palette.accent,
            palette.accent_soft,
        )
        .on_click(move |_, window, cx| {
            focus.focus(window, cx);
            on_retry(&file, window, cx);
        })
    });
    let remove = {
        let (focus, on_remove) = (row.focus.clone(), row.on_remove);
        button(
            "remove",
            row.labels.remove,
            palette.danger,
            palette.danger_surface,
        )
        .on_click(move |_, window, cx| {
            focus.focus(window, cx);
            on_remove(window, cx);
        })
    };
    // The buttons of a failed upload are on a line of their own.
    let two_lines = retry.is_some();
    let actions = div()
        .flex()
        .flex_none()
        .justify_end()
        .gap(length(metrics.space_3))
        .children(retry)
        .child(remove);

    let line = div()
        .flex()
        .items_center()
        .gap(length(metrics.space_3))
        .when(row.thumbnail, |this| {
            this.child(
                img(row.file.path.clone())
                    .flex_none()
                    .size(length(40. * metrics.density_scale))
                    .rounded(length(metrics.radius_sm))
                    .object_fit(ObjectFit::Cover),
            )
        })
        .child(details);
    let (index, count) = row.position;
    div()
        .id(row.id)
        .role(Role::ListItem)
        .aria_label(name.clone())
        .aria_description(description)
        .aria_position_in_set(index)
        .aria_size_of_set(count)
        .px(length(metrics.space_3))
        .py(length(metrics.space_2))
        .border_1()
        .border_color(
            color(if failed {
                palette.danger
            } else {
                palette.border
            })
            .opacity(opacity),
        )
        .rounded(length(metrics.radius_md))
        .bg(mix(
            color(palette.canvas),
            color(palette.surface_raised),
            opacity,
        ))
        .text_color(color(palette.text).opacity(opacity))
        .map(|this| {
            if two_lines {
                this.child(line).child(actions)
            } else {
                this.child(line.child(actions))
            }
        })
        .into_any_element()
}

#[cfg(test)]
mod tests {
    use std::path::Path;

    use super::{fits, format_size};

    #[test]
    fn rules_accept_types_and_extensions() {
        assert!(fits(".PDF", Path::new("a/report.pdf")));
        assert!(fits("image/*", Path::new("photo.JPG")));
        assert!(!fits("image/*", Path::new("notes.txt")));
        assert!(!fits(".csv", Path::new("csv")));
    }

    #[test]
    fn sizes_have_units() {
        assert_eq!(format_size(1), "1 byte");
        assert_eq!(format_size(7), "7 bytes");
        assert_eq!(format_size(1500), "1.5 kB");
        assert_eq!(format_size(999_999), "1 MB");
    }
}
