using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;
using Color = Windows.UI.Color;

namespace Cofob.DesignSystem.Tests;

/// <summary>
/// The colors that a person sees: the text against the surfaces behind it. Axe checks only pages without an open tooltip or
/// menu.
/// </summary>
[TestClass]
public class ContrastTests
{
    static readonly ElementTheme[] modes = [ElementTheme.Light, ElementTheme.Dark];

    static async Task Check(CfStyle style, Func<Ui.App, ElementTheme, Task<(FrameworkElement Part, Action Close)>> open) =>
        await Ui.Run(async app =>
        {
            foreach (var mode in modes)
            {
                app.Theme.ColorMode = mode == ElementTheme.Dark ? CfColorMode.Dark : CfColorMode.Light;
                app.Root.Children.Clear();
                var (part, close) = await open(app, mode);
                await Task.Delay(400);
                // The same as the gallery does for its pictures. On a part of a template it gives the texts the default color.
                if (part is ToolTip or MenuFlyoutPresenter or FlyoutPresenter)
                {
                    part.RequestedTheme = mode == ElementTheme.Dark ? ElementTheme.Light : ElementTheme.Dark;
                    await Ui.Settle();
                    part.RequestedTheme = mode;
                    await Ui.Settle();
                }
                var texts = part.Descendants().Prepend(part).OfType<TextBlock>().Where(IsVisible).ToArray();
                Assert.IsNotEmpty(texts);
                foreach (var text in texts)
                {
                    var surface = Surface(text, mode);
                    var ratio = Ratio(Over(text.Foreground.Color(), text.Foreground.Opacity, surface), surface);
                    Assert.IsGreaterThanOrEqualTo(4.5, ratio, $"{style} {mode} {text.Text}: {text.Foreground.Color()} on {surface}");
                }
                close();
                await Ui.Settle();
            }
        }, style);

    static bool IsVisible(TextBlock text)
    {
        if (text.Text.Length == 0 || text.ActualWidth == 0) return false;
        // A glyph of an icon font is a picture.
        if (text.FontFamily.Source.Contains("Icons", StringComparison.Ordinal) || text.Text[0] is >= '\uE000' and <= '\uF8FF') return false;
        for (DependencyObject? element = text; element is not null; element = VisualTreeHelper.GetParent(element))
        {
            if (element is UIElement { Visibility: Visibility.Collapsed } or UIElement { Opacity: < 0.9 }) return false;
        }
        return true;
    }

    /// <summary>All surfaces from the window to the text.</summary>
    static Color Surface(DependencyObject text, ElementTheme mode)
    {
        var brushes = new List<(Color Color, double Opacity)>();
        for (var element = VisualTreeHelper.GetParent(text); element is not null; element = VisualTreeHelper.GetParent(element))
        {
            var brush = element switch
            {
                Panel panel => panel.Background,
                Border border => border.Background,
                ContentPresenter presenter => presenter.Background,
                _ => null,
            };
            Add(brush, 1);
            // A surface can also be the first child of a panel.
            foreach (var child in element is Grid grid ? grid.Children.Where(child => child is Border { Child: null } or Rectangle && !child.Descendants().Contains(text)) : [])
            {
                Add(child is Border sibling ? sibling.Background : ((Rectangle)child).Fill, child.Opacity);
            }
        }
        var color = mode == ElementTheme.Dark ? Color.FromArgb(255, 32, 32, 32) : Color.FromArgb(255, 255, 255, 255);
        brushes.Reverse();
        return brushes.Aggregate(color, (under, brush) => Over(brush.Color, brush.Opacity, under));

        void Add(Brush? brush, double opacity)
        {
            if (brush is SolidColorBrush solid) brushes.Add((solid.Color, solid.Opacity * opacity));
            else if (brush is AcrylicBrush acrylic) brushes.Add((acrylic.FallbackColor, opacity));
        }
    }

    static Color Over(Color color, double opacity, Color under)
    {
        var part = color.A / 255d * opacity;
        return Color.FromArgb(255, Mix(color.R, under.R), Mix(color.G, under.G), Mix(color.B, under.B));

        byte Mix(byte top, byte bottom) => (byte)Math.Round(top * part + bottom * (1 - part));
    }

    static double Ratio(Color one, Color other)
    {
        var (a, b) = (Light(one), Light(other));
        return (Math.Max(a, b) + 0.05) / (Math.Min(a, b) + 0.05);

        static double Light(Color color) => 0.2126 * Part(color.R) + 0.7152 * Part(color.G) + 0.0722 * Part(color.B);
        static double Part(byte value) => value / 255d is var part && part <= 0.04045 ? part / 12.92 : Math.Pow((part + 0.055) / 1.055, 2.4);
    }

    static T Popup<T>(Ui.App app) where T : FrameworkElement => VisualTreeHelper.GetOpenPopupsForXamlRoot(app.Root.XamlRoot)
        .SelectMany(popup => popup.Child.Descendants().Prepend(popup.Child)).OfType<T>().First();

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Tooltip(CfStyle style) => Check(style, async (app, _) =>
    {
        var opener = await app.Show(new Button { Content = "Archive" });
        var tip = new ToolTip { Content = "Archived notes stay searchable" };
        ToolTipService.SetToolTip(opener, tip);
        tip.IsOpen = true;
        await Task.Delay(300);
        return (tip, () => tip.IsOpen = false);
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Menu(CfStyle style) => Check(style, async (app, _) =>
    {
        var opener = await app.Show(new Button { Content = "File" });
        var menu = new MenuFlyout { Items = { new MenuFlyoutItem { Text = "Save", KeyboardAcceleratorTextOverride = "Ctrl+S" }, new ToggleMenuFlyoutItem { Text = "Grid", IsChecked = true }, new MenuFlyoutSubItem { Text = "Export", Items = { new MenuFlyoutItem { Text = "PNG" } } } } };
        menu.ShowAt(opener);
        await Task.Delay(300);
        return (Popup<MenuFlyoutPresenter>(app), menu.Hide);
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Buttons_in_a_flyout(CfStyle style) => Check(style, async (app, _) =>
    {
        var opener = await app.Show(new Button { Content = "Filter" });
        var primary = new Button { Content = "Apply" };
        Cf.SetVariant(primary, CfVariant.Primary);
        var danger = new Button { Content = "Delete" };
        Cf.SetVariant(danger, CfVariant.Danger);
        var flyout = new Flyout { Content = new StackPanel { Children = { new TextBlock { Text = "Show only open tasks" }, primary, danger } } };
        flyout.ShowAt(opener);
        await Task.Delay(300);
        return (Popup<FlyoutPresenter>(app), flyout.Hide);
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Selected_day(CfStyle style) => Check(style, async (app, _) =>
    {
        var calendar = new CalendarView { SelectedDates = { new DateTimeOffset(2026, 7, 14, 12, 0, 0, TimeSpan.Zero) } };
        calendar.SetDisplayDate(new DateTimeOffset(2026, 7, 14, 12, 0, 0, TimeSpan.Zero));
        await app.Show(calendar);
        return (calendar, () => { });
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Badges(CfStyle style) => Check(style, async (app, _) =>
    {
        var panel = new StackPanel();
        foreach (var tone in Enum.GetValues<CfTone>())
        {
            foreach (var variant in Enum.GetValues<CfBadgeVariant>())
            {
                var badge = new CfBadge { Content = $"{tone} {variant}", Variant = variant };
                Cf.SetTone(badge, tone);
                panel.Children.Add(badge);
            }
        }
        await app.Show(panel);
        return (panel, () => { });
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Toast(CfStyle style) => Check(style, async (app, _) =>
    {
        var toasts = new CfToasts();
        var viewport = await app.Show(new CfToastViewport { Toasts = toasts });
        foreach (var tone in Enum.GetValues<CfTone>().Take(5))
        {
            toasts.Show(new CfToast { Title = $"{tone}", Description = "The note is in the archive.", Tone = tone, ActionLabel = "Undo", Duration = TimeSpan.Zero });
        }
        return (viewport, () => { });
    });
}
