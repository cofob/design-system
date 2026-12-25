using System.Runtime.InteropServices.WindowsRuntime;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;
using Windows.Graphics.Imaging;

namespace Cofob.Gallery;

/// <summary>Saves the pictures of the pages.</summary>
static class Shots
{
    static readonly Windows.UI.Color dark = Windows.UI.Color.FromArgb(255, 9, 9, 11);

    public static async Task Save(MainWindow window, CfTheme theme, string folder, string? page)
    {
        CfRing.AnimationsEnabled = false;
        foreach (var names in PageNames.All.Where(names => page is null || page.Split(',').Contains(names.Name)))
        {
            Report.Page(names.Name);
            foreach (var picture in names.Pictures)
            {
                var parts = picture.Split('.');
                window.ClosePage();
                var style = Enum.Parse<CfStyle>(parts[1], true);
                if (style != theme.Style) window.SetStyle(style, null);
                theme.ColorMode = parts[2] == "dark" ? CfColorMode.Dark : CfColorMode.Light;
                theme.Density = parts.Length > 4 ? Enum.Parse<CfDensity>(parts[3], true) : CfDensity.Compact;
                window.Open(names.Name);
                // A small screen must not make the page narrower.
                window.Page.Panel.Width = window.Page.PanelWidth;
                ((ScrollViewer)window.Page.Content).HorizontalScrollBarVisibility = ScrollBarVisibility.Auto;
                window.Page.Panel.FlowDirection = parts[2] == "rtl" ? FlowDirection.RightToLeft : FlowDirection.LeftToRight;
                await Loaded(window);
                var path = Path.Combine(folder, picture);
                if (parts[2] == "states")
                {
                    await SaveStates(window, path);
                }
                else if (parts[2] == "popup")
                {
                    await SavePopups(window, theme, names.Name, path);
                }
                else
                {
                    var panel = window.Page.Panel;
                    await Settle();
                    // The items of a list come in with a longer transition.
                    if (HasList(panel)) await Task.Delay(1000);
                    await ImagesLoaded(panel);
                    panel.Background = new SolidColorBrush(theme.ColorMode == CfColorMode.Dark ? dark : Microsoft.UI.Colors.White);
                    await Task.Delay(50);
                    await Write(path, await RenderParts(panel));
                }
            }
        }
    }

    /// <summary>Pictures of the whole window with the documentation. The material behind the window is not in them.</summary>
    public static async Task SaveWindow(MainWindow window, CfTheme theme, string folder)
    {
        CfRing.AnimationsEnabled = false;
        foreach (var name in PageNames.Showroom)
        {
            Report.Page(name);
            var parts = name.Split('.');
            var isNarrow = parts[3] == "narrow";
            window.AppWindow.Resize(new(isNarrow ? 800 : 1280, isNarrow ? 600 : 800));
            window.SetStyle(Enum.Parse<CfStyle>(parts[2], true), null);
            theme.ColorMode = parts[3] == "dark" ? CfColorMode.Dark : CfColorMode.Light;
            window.Go(parts[1]);
            await Loaded(window);
            await Settle();
            await Task.Delay(1000);
            var root = (Grid)window.Content;
            root.Background = new SolidColorBrush(theme.ColorMode == CfColorMode.Dark ? dark : Microsoft.UI.Colors.White);
            await Task.Delay(50);
            await Write(Path.Combine(folder, name), [await Render(root)]);
        }
    }

    /// <summary>
    /// The lists, menus, and dialogs that the page opens, under each other, in light and dark. Dialogs and menus are also
    /// there from right to left.
    /// </summary>
    static async Task SavePopups(MainWindow window, CfTheme theme, string page, string path)
    {
        var rows = new List<RenderTargetBitmap>();
        var backgrounds = new Dictionary<int, byte>();
        foreach (var kind in (string[])["light", "dark", "rtl"])
        {
            window.ClosePage();
            theme.ColorMode = kind == "dark" ? CfColorMode.Dark : CfColorMode.Light;
            window.Open(page);
            if (kind == "rtl") window.Page.FlowDirection = FlowDirection.RightToLeft;
            await Loaded(window);
            await Settle();
            foreach (var open in window.Page.Popups())
            {
                // Windows can close a list or a flyout when another window opens, so this opens it again.
                for (var attempt = 1; ; attempt++)
                {
                    var count = rows.Count;
                    try
                    {
                        open();
                        await Settle();
                        if (await AddOpenPopups(kind)) break;
                        if (attempt == 3) throw new InvalidOperationException($"A popup of {page} does not open.");
                    }
                    catch (ArgumentException) when (attempt < 3)
                    {
                        rows.RemoveRange(count, rows.Count - count);
                    }
                    await ClosePopups();
                }
                await ClosePopups();
            }
        }
        await Write(path, rows, backgrounds);

        async Task<bool> AddOpenPopups(string kind)
        {
            var found = false;
            var popups = VisualTreeHelper.GetOpenPopupsForXamlRoot(window.Page.XamlRoot);
            // The ColorPicker has its own tooltip with the name of the color.
            foreach (var popup in popups.Where(popup => popups.Count == 1 || popup.Child is not ToolTip))
            {
                // Windows decides by the last input if a control shows the focus that the popup gave it, and if a menu has lines for
                // a finger or for a mouse. The pictures never show the focus, and they have the lines for a finger.
                foreach (var control in Descendants(popup.Child).OfType<Control>()) control.UseSystemFocusVisuals = false;
                if (FocusManager.GetFocusedElement(popup.XamlRoot) is Control focused) focused.Focus(FocusState.Pointer);
                foreach (var item in Descendants(popup.Child).OfType<MenuFlyoutItemBase>()) VisualStateManager.GoToState(item, "DefaultPadding", false);
                foreach (var item in Descendants(popup.Child).OfType<ComboBoxItem>().Where(item => item.IsSelected)) Hold(item, "SelectedUnfocused");
                await NextFrame();
                if (Surface(popup.Child) is not { } surface) continue;
                found = true;
                if (kind == "rtl" && popup.Child is not MenuFlyoutPresenter && surface is not FrameworkElement { Name: "BackgroundElement" }) continue;
                rows.Add(await RenderStable((FrameworkElement)surface));
                // The picture does not have the material of Windows behind a menu.
                if (popup.Child is MenuFlyoutPresenter or FlyoutPresenter) backgrounds[rows.Count - 1] = kind == "dark" ? (byte)0x2C : (byte)0xF9;
            }
            return found;
        }

        async Task ClosePopups()
        {
            // WinUI stops the application if a popup of a dialog closes without the dialog.
            if (Cf.OpenDialog is { } dialog) dialog.Hide();
            else foreach (var popup in VisualTreeHelper.GetOpenPopupsForXamlRoot(window.Page.XamlRoot)) popup.IsOpen = false;
            while (Cf.OpenDialog is not null || VisualTreeHelper.GetOpenPopupsForXamlRoot(window.Page.XamlRoot).Count > 0) await NextFrame();
        }
    }

    /// <summary>The part of a popup with the surface. The popup of a list and a dialog has the size of the window.</summary>
    static UIElement? Surface(UIElement child) => child switch
    {
        // The presenter of a flyout gives an empty picture, but its content does not.
        FlyoutPresenter { Content: Control own } => own,
        FlyoutPresenter or MenuFlyoutPresenter or ToolTip => (UIElement)VisualTreeHelper.GetChild(child, 0),
        Popup or Microsoft.UI.Xaml.Shapes.Rectangle => null,
        _ => Named(child, "BackgroundElement") ?? Named(child, "PopupBorder") ?? child,
    };

    static UIElement? Named(DependencyObject root, string name) => Descendants(root).OfType<FrameworkElement>().FirstOrDefault(element => element.Name == name);

    /// <summary>
    /// Keeps an item in one state. The focus comes to an open list at any time, or not at all when the window is not active,
    /// so without this the picture has one of two states.
    /// </summary>
    static void Hold(Control item, string state)
    {
        item.UseSystemFocusVisuals = false;
        var root = (FrameworkElement)VisualTreeHelper.GetChild(item, 0);
        var group = VisualStateManager.GetVisualStateGroups(root).First(group => group.States.Any(own => own.Name == state));
        group.CurrentStateChanged += (_, args) =>
        {
            if (args.NewState?.Name != state) VisualStateManager.GoToState(item, state, false);
        };
        VisualStateManager.GoToState(item, state, false);
    }

    /// <summary>The storyboard of a state sets its values in the next frame.</summary>
    internal static async Task NextFrame()
    {
        for (var frame = 0; frame < 2; frame++)
        {
            var next = new TaskCompletionSource();
            void Continue(object? sender, object args) => next.TrySetResult();
            CompositionTarget.Rendering += Continue;
            await next.Task;
            CompositionTarget.Rendering -= Continue;
        }
    }

    /// <summary>The first page can come before its pictures.</summary>
    static async Task ImagesLoaded(DependencyObject root)
    {
        for (var wait = 0; wait < 50; wait++)
        {
            if (Descendants(root).OfType<Image>().All(image => image.Source is not BitmapImage { UriSource: not null, PixelWidth: 0 })) break;
            await Task.Delay(60);
        }
        await NextFrame();
    }

    /// <summary>
    /// The first page of a run can need more time than <see cref="Settle"/>, and its transitions start after that. The focus
    /// goes to an element that nobody sees. When the element with the focus goes away, Windows gives the focus to the first
    /// control of the next page, and shows it if the last input of the computer was a key.
    /// </summary>
    internal static async Task Loaded(MainWindow window)
    {
        while (!window.Page.IsLoaded) await Task.Delay(20);
        var root = (Grid)window.Content;
        var holder = root.Children.OfType<ContentControl>().FirstOrDefault(element => element.Name == "FocusHolder");
        if (holder is null)
        {
            root.Children.Add(holder = new() { Name = "FocusHolder", Width = 1, Height = 1, Opacity = 0, IsTabStop = true, UseSystemFocusVisuals = false });
            root.UpdateLayout();
        }
        await NextFrame();
        holder.Focus(FocusState.Programmatic);
        await NextFrame();
    }

    /// <summary>Waits until the fonts are loaded and the short transitions are over.</summary>
    static Task Settle() => Task.Delay(450);

    /// <summary>
    /// A row for each control: normal, under the pointer, pressed, and with the keyboard focus, in light and dark.
    /// The states are set in code, so no input goes to the desktop.
    /// </summary>
    static async Task SaveStates(MainWindow window, string path)
    {
        var rows = new List<RenderTargetBitmap>();
        foreach (var create in window.Page.States())
        {
            Control[] controls = [.. Enumerable.Range(0, 8).Select(_ => create())];
            var row = new Grid { Width = 1160 };
            for (var index = 0; index < controls.Length; index++)
            {
                row.ColumnDefinitions.Add(new());
                var cell = new Border
                {
                    RequestedTheme = index < 4 ? ElementTheme.Light : ElementTheme.Dark,
                    Background = new SolidColorBrush(index < 4 ? Microsoft.UI.Colors.White : dark),
                    Padding = new(10),
                    Child = controls[index],
                };
                controls[index].HorizontalAlignment = HorizontalAlignment.Center;
                Grid.SetColumn(cell, index);
                row.Children.Add(cell);
            }
            window.Page.Panel.Children.Clear();
            window.Page.Panel.Children.Add(row);
            await Settle();
            // An item of a tree works only in a tree.
            Control[] hosts = controls;
            controls = [.. hosts.Select(host => host is TreeView ? Descendants(host).OfType<TreeViewItem>().First() : host)];
            foreach (var first in (int[])[0, 4])
            {
                Show(controls[first + 1], "PointerOver");
                Show(controls[first + 2], "Pressed");
                Show(controls[first + 3], "Focused");
                // The frame of a field shows its focus itself, but not a plain frame, as in a Slider.
                if (Frame(controls[first + 3]) is null or { Kind: CfFrameKind.Plain }) FocusRing.Show(controls[first + 3], hosts[first + 3]);
            }
            await Settle();
            rows.Add(await Render(row));
        }
        await Write(path, rows);
    }

    /// <summary>Some controls have one state for the pointer and the selection.</summary>
    static void Show(Control control, string state)
    {
        if (Frame(control) is { IsComposite: true } frame)
        {
            if (state == "Focused") frame.IsFocusShown = true;
            else frame.State = state;
            return;
        }
        VisualStateManager.GoToState(control, state == "Focused" ? state : control switch
        {
            CheckBox check => $"{(check.IsChecked == true ? "Checked" : "Unchecked")}{state}",
            ToggleButton { IsChecked: true } and not RadioButton => $"Checked{state}",
            ListViewItem { IsSelected: true } => $"{state}Selected",
            _ => state,
        }, false);
    }

    internal static IEnumerable<DependencyObject> Descendants(DependencyObject root)
    {
        for (var index = 0; index < VisualTreeHelper.GetChildrenCount(root); index++)
        {
            var child = VisualTreeHelper.GetChild(root, index);
            yield return child;
            foreach (var next in Descendants(child)) yield return next;
        }
    }

    internal static bool HasList(DependencyObject element) => element is ListViewBase
        || Enumerable.Range(0, VisualTreeHelper.GetChildrenCount(element)).Any(index => HasList(VisualTreeHelper.GetChild(element, index)));

    static CfFieldFrame? Frame(DependencyObject element) => element as CfFieldFrame
        ?? Enumerable.Range(0, VisualTreeHelper.GetChildrenCount(element)).Select(index => Frame(VisualTreeHelper.GetChild(element, index))).FirstOrDefault(found => found is not null);

    /// <summary>
    /// A picture of WinUI has at most 4096 pixels in a direction. The examples of a longer page come in groups, each with the
    /// space at the edges of the page.
    /// </summary>
    static async Task<List<RenderTargetBitmap>> RenderParts(StackPanel panel)
    {
        const double limit = 4000;
        if (panel.ActualHeight <= limit) return [await Render(panel)];
        var groups = new List<List<FrameworkElement>>();
        var height = double.PositiveInfinity;
        foreach (var example in panel.Children.OfType<FrameworkElement>().Where(example => example.Visibility == Visibility.Visible))
        {
            var next = height + panel.Spacing + example.ActualHeight;
            if (next > limit)
            {
                groups.Add([]);
                next = panel.Padding.Top + panel.Padding.Bottom + example.ActualHeight;
            }
            groups[^1].Add(example);
            height = next;
        }
        var parts = new List<RenderTargetBitmap>();
        var examples = groups.SelectMany(group => group).ToList();
        foreach (var group in groups)
        {
            foreach (var example in examples) example.Visibility = group.Contains(example) ? Visibility.Visible : Visibility.Collapsed;
            await Settle();
            parts.Add(await Render(panel));
        }
        foreach (var example in examples) example.Visibility = Visibility.Visible;
        return parts;
    }

    static async Task<RenderTargetBitmap> Render(UIElement element)
    {
        // WinUI makes a larger picture smaller, and the test would compare the wrong size.
        if (Math.Max(element.ActualSize.X, element.ActualSize.Y) * element.XamlRoot.RasterizationScale > 4096)
        {
            throw new InvalidOperationException($"{element} is too large for a picture: {element.ActualSize}.");
        }
        var bitmap = new RenderTargetBitmap();
        await bitmap.RenderAsync(element);
        // A part outside the page makes the picture larger, and then WinUI can make all of it smaller.
        if (element is StackPanel && Math.Abs(bitmap.PixelWidth - element.ActualSize.X * element.XamlRoot.RasterizationScale) > 1)
        {
            throw new InvalidOperationException($"The page is {element.ActualSize.X} wide, but its picture has {bitmap.PixelWidth} pixels.");
        }
        return bitmap;
    }

    /// <summary>
    /// While a popup opens, WinUI draws its text without sharp edges, and later it can keep that text until the text changes.
    /// So this draws all text again with the other color mode and back, and then waits until the picture repeats.
    /// </summary>
    static async Task<RenderTargetBitmap> RenderStable(FrameworkElement element)
    {
        // A list in a popup does not get the mode of the page again, so its own mode stays set. A mode on a part of the template
        // of a ToolTip gives its text the default color, so the ToolTip itself gets it.
        var owner = VisualTreeHelper.GetParent(element) as ToolTip ?? element;
        var actual = owner.ActualTheme;
        owner.RequestedTheme = actual == ElementTheme.Dark ? ElementTheme.Light : ElementTheme.Dark;
        await NextFrame();
        owner.RequestedTheme = actual;
        await NextFrame();
        var seen = new List<(RenderTargetBitmap Bitmap, byte[] Pixels)>();
        while (seen.Count < 40)
        {
            // The focus comes to a field at any time, and then the field has a ring and a caret.
            if (FocusManager.GetFocusedElement(element.XamlRoot) is TextBox)
            {
                Descendants(element).OfType<ButtonBase>().FirstOrDefault(button => button.IsEnabled && button.ActualWidth > 0)?.Focus(FocusState.Pointer);
                await NextFrame();
            }
            var bitmap = await Render(element);
            seen.Add((bitmap, (await bitmap.GetPixelsAsync()).ToArray()));
            // The round corners of a small popup can change between two states in each picture. This takes always the same one.
            if (seen.Count > 3 && IsSame(seen[^1].Pixels, seen[^3].Pixels) && IsSame(seen[^2].Pixels, seen[^4].Pixels))
            {
                return seen.TakeLast(2).MaxBy(picture => picture.Pixels.Sum(value => (long)value)).Bitmap;
            }
            await Task.Delay(100);
        }
        throw new TimeoutException($"The popup of {element} changes all the time.");

        // Some pixels in round corners change by one level all the time.
        static bool IsSame(byte[] first, byte[] second) =>
            first.Length == second.Length && !first.Zip(second).Any(pair => Math.Abs(pair.First - pair.Second) > 1);
    }

    /// <summary>Writes pictures under each other. A narrow one has transparent pixels at its end.</summary>
    static async Task Write(string path, List<RenderTargetBitmap> rows, Dictionary<int, byte>? backgrounds = null)
    {
        var bytes = new List<byte>();
        var width = rows.Max(row => row.PixelWidth);
        foreach (var (index, row) in rows.Index())
        {
            var pixels = (await row.GetPixelsAsync()).ToArray();
            if (backgrounds?.TryGetValue(index, out var gray) == true)
            {
                for (var pixel = 0; pixel < pixels.Length; pixel += 4)
                {
                    var rest = 255 - pixels[pixel + 3];
                    for (var channel = 0; channel < 3; channel++) pixels[pixel + channel] += (byte)(gray * rest / 255);
                    pixels[pixel + 3] = 255;
                }
            }
            foreach (var line in pixels.Chunk(row.PixelWidth * 4))
            {
                bytes.AddRange(line);
                bytes.AddRange(new byte[(width - row.PixelWidth) * 4]);
            }
        }
        using var file = File.Create(path);
        var encoder = await BitmapEncoder.CreateAsync(BitmapEncoder.PngEncoderId, file.AsRandomAccessStream());
        encoder.SetPixelData(
            BitmapPixelFormat.Bgra8, BitmapAlphaMode.Premultiplied,
            (uint)width, (uint)rows.Sum(row => row.PixelHeight), 96, 96, [.. bytes]);
        await encoder.FlushAsync();
    }
}
