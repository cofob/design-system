use gpui::{
    AnyWindowHandle, App, AppContext as _, Context, Div, Entity, Global, IntoElement,
    ParentElement as _, Render, Stateful, Styled as _, Subscription, Task, Window, WindowOptions,
    div, px, relative,
};
use gpui_kit::base::{self, RootPlugin, ThemeAppearance, TooltipOverlay};

use crate::{
    FONT_FAMILY,
    components::{
        confirm_dialog::Questions,
        menu, menu_bar,
        modal::{self, Modals},
    },
    theme::{ROOT_FONT_SIZE, Theme, color, length},
};

/// Opens a window that has the theme, moves the focus with Tab, and shows dialogs and menus.
pub fn open_window<V: Render>(
    options: WindowOptions,
    cx: &mut App,
    build: impl FnOnce(&mut Window, &mut App) -> Entity<V> + 'static,
) -> Task<gpui::Result<AnyWindowHandle>> {
    let window = cx.open_window(options, |window, cx| {
        let view = build(window, cx);
        cx.new(|cx| base::Root::new(view, window, cx))
    });
    cx.spawn(async move |_| Ok(window.await?.into()))
}

pub(crate) fn init(cx: &mut App) {
    menu::init(cx);
    menu_bar::init(cx);
    modal::init(cx);
    base::Root::register_plugin(cx, Surface::new);
}

/// Puts the theme on the root element of each window, and shows its tooltips.
pub(crate) struct Surface {
    dark: Option<bool>,
    pub(crate) tooltips: Entity<TooltipOverlay>,
    pub(crate) modals: Entity<Modals>,
    pub(crate) questions: Entity<Questions>,
    _appearance: Subscription,
    _focus: Subscription,
}

impl Surface {
    fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        Self {
            dark: None,
            tooltips: cx.new(|_| TooltipOverlay::new()),
            modals: cx.new(|_| Modals::default()),
            questions: cx.new(|_| Questions::default()),
            _appearance: cx.observe_window_appearance(window, |_, window, _| window.refresh()),
            // Without this, Tab does nothing after the element with the focus is gone.
            _focus: cx.on_focus_lost(window, |_, window, cx| {
                match window.focus_lost_restore_target(cx) {
                    Some(parent) => parent.focus(window, cx),
                    None => window.blur(cx),
                }
            }),
        }
    }
}

impl Render for Surface {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div()
            .child(self.questions.clone())
            .child(self.tooltips.clone())
    }
}

/// The colors that the base layer has now.
struct BaseColors(&'static crate::tokens::Palette);

impl Global for BaseColors {}

impl RootPlugin for Surface {
    fn prepare(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        window.set_rem_size(px(ROOT_FONT_SIZE
            * Theme::zoom(cx)
            * cx.text_scale_factor()));
        let theme = Theme::current(window, cx);
        if self.dark != Some(theme.dark) {
            self.dark = Some(theme.dark);
            #[cfg(target_os = "windows")]
            set_title_bar_theme(window, theme.dark);
        }
        let palette = theme.palette;
        if cx
            .try_global::<BaseColors>()
            .is_none_or(|colors| colors.0 != palette)
        {
            cx.set_global(BaseColors(palette));
            let base = base::Theme::global_mut(cx);
            base.appearance = if theme.dark {
                ThemeAppearance::Dark
            } else {
                ThemeAppearance::Light
            };
            let colors = &mut base.tokens.colors;
            colors.background = color(palette.canvas);
            colors.foreground = color(palette.text);
            colors.surface = color(palette.surface);
            colors.surface_foreground = color(palette.text);
            colors.primary = color(palette.accent);
            colors.primary_foreground = color(palette.accent_contrast);
            colors.secondary = color(palette.surface_raised);
            colors.secondary_foreground = color(palette.text_strong);
            colors.muted = color(palette.surface_muted);
            colors.muted_foreground = color(palette.text_muted);
            colors.accent = color(palette.accent_soft);
            colors.accent_foreground = color(palette.accent);
            colors.destructive = color(palette.danger_solid);
            colors.destructive_foreground = color(palette.danger_contrast);
            colors.border = color(palette.border);
            colors.input = color(palette.border_strong);
            colors.ring = color(palette.focus);
            colors.selection = color(palette.accent_soft_hover);
        }
    }

    fn style(&self, surface: &mut Stateful<Div>, window: &mut Window, cx: &mut App) {
        let theme = Theme::current(window, cx);
        let style = std::mem::take(surface.style());
        *surface.style() = style
            .bg(color(theme.palette.canvas))
            .text_color(color(theme.palette.text))
            .font_family(FONT_FAMILY)
            .text_size(length(theme.metrics.font_md.large))
            .line_height(relative(theme.metrics.line_height_normal));
    }
}

/// gpui 0.3 follows only the system theme here.
#[cfg(target_os = "windows")]
fn set_title_bar_theme(window: &Window, dark: bool) {
    use raw_window_handle::{HasWindowHandle, RawWindowHandle};
    use windows_sys::Win32::Graphics::Dwm::{DWMWA_USE_IMMERSIVE_DARK_MODE, DwmSetWindowAttribute};

    let Ok(handle) = HasWindowHandle::window_handle(window) else {
        return;
    };
    let RawWindowHandle::Win32(handle) = handle.as_raw() else {
        return;
    };
    let value = i32::from(dark);
    // SAFETY: the window is open, and `value` is a BOOL that lives until the call returns.
    unsafe {
        DwmSetWindowAttribute(
            handle.hwnd.get() as _,
            DWMWA_USE_IMMERSIVE_DARK_MODE as u32,
            (&raw const value).cast(),
            size_of::<i32>() as u32,
        );
    }
}
