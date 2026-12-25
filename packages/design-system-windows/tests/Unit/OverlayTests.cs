using System.Runtime.InteropServices;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem.Tests;

/// <summary>Sends keys to the window of the tests. Other windows do not get them.</summary>
static partial class Keys
{
    public const int Tab = 0x09, Enter = 0x0D, Escape = 0x1B, Up = 0x26, Down = 0x28;

    public static async Task Press(Ui.App app, int key)
    {
        List<nint> targets = [];
        Collect(WinRT.Interop.WindowNative.GetWindowHandle(app.Window), targets);
        var input = targets.LastOrDefault(IsInput, targets[0]);
        PostMessage(input, 0x100, key, 1);
        PostMessage(input, 0x101, key, unchecked((nint)0xC0000001));
        await Ui.Settle();
    }

    static unsafe bool IsInput(nint window)
    {
        var name = stackalloc char[64];
        return new string(name, 0, GetClassName(window, name, 64)) == "InputSiteWindowClass";
    }

    static void Collect(nint window, List<nint> found)
    {
        found.Add(window);
        for (var child = FindWindowEx(window, 0, 0, 0); child != 0; child = FindWindowEx(window, child, 0, 0)) Collect(child, found);
    }

    [LibraryImport("user32.dll", EntryPoint = "PostMessageW")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool PostMessage(nint window, int message, nint key, nint state);

    [LibraryImport("user32.dll", EntryPoint = "FindWindowExW")]
    private static partial nint FindWindowEx(nint parent, nint after, nint name, nint title);

    [LibraryImport("user32.dll", EntryPoint = "GetClassNameW")]
    private static unsafe partial int GetClassName(nint window, char* name, int size);
}

[TestClass]
public class OverlayTests
{
    static AutomationPeer Peer(UIElement element) => FrameworkElementAutomationPeer.CreatePeerForElement(element);

    static object? Focused(Ui.App app) => FocusManager.GetFocusedElement(app.Root.XamlRoot);

    static async Task<Button> Opener(Ui.App app)
    {
        var button = await app.Show(new Button { Content = "Open" });
        button.Focus(FocusState.Programmatic);
        await Ui.Settle();
        Assert.AreSame(button, Focused(app));
        return button;
    }

    static T Part<T>(Ui.App app, string name) where T : FrameworkElement => VisualTreeHelper.GetOpenPopupsForXamlRoot(app.Root.XamlRoot)
        .SelectMany(popup => popup.Child.Descendants()).OfType<T>().First(element => element.Name == name);

    /// <summary>Opens a dialog. The result is the task that ends when it closes.</summary>
    static async Task<Task> Open(ContentDialog dialog, Func<Task> open)
    {
        var opened = new TaskCompletionSource();
        dialog.Opened += (_, _) => opened.TrySetResult();
        last = dialog;
        var shown = open();
        if (await Task.WhenAny(opened.Task, shown, Task.Delay(5000)) != opened.Task)
        {
            if (shown.IsCompleted) await shown;
            Assert.Fail("The dialog did not open.");
        }
        await Ui.Settle();
        return shown;
    }

    static ContentDialog? last;

    /// <summary>A window shows one dialog at a time, so a dialog that a failed test left open would break the next one.</summary>
    [TestCleanup]
    public Task Close() => Ui.Run(async _ =>
    {
        last?.Hide();
        last = null;
        await Ui.Settle();
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Dialog_opens(CfStyle style) => Ui.Run(async app =>
    {
        var opener = await Opener(app);
        var dialog = new ContentDialog { Title = "Rename", Content = "Text" };
        var shown = await Open(dialog, () => dialog.ShowAsync(opener));
        dialog.Hide();
        await shown;
    }, style);

    [TestMethod]
    [DataRow("dialog", CfStyle.Cofob)]
    [DataRow("dialog", CfStyle.System)]
    [DataRow("confirm", CfStyle.Cofob)]
    [DataRow("confirm", CfStyle.System)]
    [DataRow("drawer", CfStyle.Cofob)]
    [DataRow("drawer", CfStyle.System)]
    [DataRow("palette", CfStyle.Cofob)]
    [DataRow("palette", CfStyle.System)]
    public Task Escape_closes_a_dialog_and_the_focus_returns(string kind, CfStyle style) => Ui.Run(async app =>
    {
        var opener = await Opener(app);
        ContentDialog dialog = kind switch
        {
            "confirm" => new CfConfirmDialog { Title = "Publish?" },
            "drawer" => new CfDrawer { Title = "Filters", Content = new CheckBox { Content = "Drafts" } },
            "palette" => new CfCommandPalette { Groups = { new CfCommandGroup { Commands = { new() { Label = "New" } } } } },
            _ => new ContentDialog { Title = "Rename", Content = new TextBox { Header = "Name" }, CloseButtonText = "Cancel" },
        };
        var shown = await Open(dialog, () => dialog.ShowAsync(opener));
        // Tab stays in the dialog.
        for (var press = 0; press < 6; press++)
        {
            Assert.AreNotSame(opener, Focused(app));
            Assert.IsNotNull(Focused(app));
            await Keys.Press(app, Keys.Tab);
        }
        await Keys.Press(app, Keys.Escape);
        await shown.WaitAsync(TimeSpan.FromSeconds(3));
        await Ui.Settle();
        Assert.AreSame(opener, Focused(app));
    }, style);

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Primary_button_of_a_dialog_submits_its_form(CfStyle style) => Ui.Run(async app =>
    {
        var opener = await Opener(app);
        var name = new TextBox { Header = "Name", IsRequired = true, Text = " " };
        var dialog = new ContentDialog { Title = "New group", Content = new CfForm { Children = { name } }, PrimaryButtonText = "Create" };
        CfForm.SetIsSubmit(dialog, true);
        var shown = (Task<ContentDialogResult>)await Open(dialog, () => dialog.ShowAsync(opener));
        Ui.Click(Part<Button>(app, "PrimaryButton"));
        await Ui.Settle();
        Assert.IsFalse(shown.IsCompleted);
        Assert.AreEqual("Fill in this field.", name.Error);
        name.Text = "Trips";
        Ui.Click(Part<Button>(app, "PrimaryButton"));
        Assert.AreEqual(ContentDialogResult.Primary, await shown.WaitAsync(TimeSpan.FromSeconds(3)));
    }, style);

    [TestMethod]
    public Task Dialog_stays_open_until_the_action_of_its_form_succeeds() => Ui.Run(async app =>
    {
        var opener = await Opener(app);
        var name = new TextBox { Header = "Name", IsRequired = true, Name = "NameField", Text = "shop" };
        var answer = new TaskCompletionSource<bool>();
        var form = new CfForm { Children = { name }, Action = () => answer.Task };
        var dialog = new ContentDialog { Title = "Add service", Content = form, PrimaryButtonText = "Add", CloseButtonText = "Cancel" };
        CfForm.SetIsSubmit(dialog, true);
        var shown = (Task<ContentDialogResult>)await Open(dialog, () => dialog.ShowAsync(opener));
        var add = Part<Button>(app, "PrimaryButton");
        add.Focus(FocusState.Programmatic);
        Ui.Click(add);
        await Ui.Settle();
        Assert.IsTrue(form.IsPending);
        Assert.IsTrue(add.IsLoading);
        dialog.Hide();
        await Ui.Settle();
        Assert.IsFalse(shown.IsCompleted);

        form.Errors = new Dictionary<string, string> { ["NameField"] = "shop exists already." };
        answer.SetResult(false);
        await Ui.Settle();
        Assert.IsFalse(shown.IsCompleted);
        Assert.IsFalse(form.IsPending);
        Assert.IsFalse(add.IsLoading);
        Assert.AreEqual("shop exists already.", name.Error);
        Assert.AreSame(name, Focused(app));

        form.Action = () => Task.FromResult(true);
        Ui.Click(add);
        Assert.AreEqual(ContentDialogResult.Primary, await shown.WaitAsync(TimeSpan.FromSeconds(3)));
    });

    [TestMethod]
    [DataRow("menu", CfStyle.Cofob)]
    [DataRow("menu", CfStyle.System)]
    [DataRow("flyout", CfStyle.Cofob)]
    [DataRow("flyout", CfStyle.System)]
    public Task Escape_closes_a_flyout_and_the_focus_returns(string kind, CfStyle style) => Ui.Run(async app =>
    {
        var opener = await Opener(app);
        FlyoutBase flyout = kind == "menu"
            ? new MenuFlyout { Items = { new MenuFlyoutItem { Text = "Edit" }, new MenuFlyoutItem { Text = "Copy" } } }
            : new Flyout { Content = new Button { Content = "Copy link" } };
        opener.Flyout = flyout;
        flyout.ShowAt(opener);
        await Ui.Settle();
        Assert.AreNotSame(opener, Focused(app));
        await Keys.Press(app, Keys.Escape);
        await Task.Delay(300);
        Assert.IsFalse(flyout.IsOpen);
        Assert.AreSame(opener, Focused(app));
    }, style);

    [TestMethod]
    public Task Escape_closes_a_menu_of_the_menu_bar() => Ui.Run(async app =>
    {
        var file = new MenuBarItem { Title = "File", Items = { new MenuFlyoutItem { Text = "New" } } };
        var bar = await app.Show(new MenuBar { Items = { file } });
        file.Focus(FocusState.Keyboard);
        await Keys.Press(app, Keys.Enter);
        await Task.Delay(300);
        Assert.HasCount(1, VisualTreeHelper.GetOpenPopupsForXamlRoot(app.Root.XamlRoot).Where(popup => popup.Child is MenuFlyoutPresenter));
        await Keys.Press(app, Keys.Escape);
        await Task.Delay(300);
        Assert.IsEmpty(VisualTreeHelper.GetOpenPopupsForXamlRoot(app.Root.XamlRoot));
        Assert.AreSame(file, Focused(app));
    });

    [TestMethod]
    public Task Escape_closes_a_tooltip() => Ui.Run(async app =>
    {
        var opener = await Opener(app);
        var tip = new ToolTip { Content = "Archived notes stay searchable" };
        ToolTipService.SetToolTip(opener, tip);
        app.Root.Children.Add(new Button { Content = "Next" });
        await Keys.Press(app, Keys.Tab);
        opener.Focus(FocusState.Keyboard);
        for (var wait = 0; !tip.IsOpen && wait < 30; wait++) await Task.Delay(100);
        Assert.IsTrue(tip.IsOpen);
        await Keys.Press(app, Keys.Escape);
        Assert.IsFalse(tip.IsOpen);
        Assert.AreSame(opener, Focused(app));
    });

    [TestMethod]
    public Task Dialog_gets_the_mode_and_the_density_of_its_owner() => Ui.Run(async app =>
    {
        var opener = new Button { Content = "Open" };
        await app.Show(new Border { RequestedTheme = ElementTheme.Dark, Density = CfDensity.Dense, Child = opener });
        var dialog = new ContentDialog { Title = "Delete?", Description = "You cannot undo this action.", CloseButtonText = "Cancel" };
        var shown = await Open(dialog, () => dialog.ShowAsync(opener));
        Assert.AreEqual(ElementTheme.Dark, Part<Border>(app, "BackgroundElement").ActualTheme);
        Assert.AreEqual(app.Token("SurfaceRaised", "Default"), Part<Border>(app, "BackgroundElement").Background.Color());
        Assert.AreEqual(24, Part<Button>(app, "CloseButton").ActualHeight, 0.6);
        Assert.AreEqual("Delete?", AutomationProperties.GetName(dialog));
        Assert.AreEqual("You cannot undo this action.", AutomationProperties.GetFullDescription(dialog));
        ((Border)opener.Parent).RequestedTheme = ElementTheme.Light;
        await Ui.Settle();
        Assert.AreEqual(app.Token("SurfaceRaised"), Part<Border>(app, "BackgroundElement").Background.Color());
        // The button in the corner closes the dialog, too.
        Ui.Click(Part<Button>(app, "DismissButton"));
        await shown.WaitAsync(TimeSpan.FromSeconds(3));
    });

    [TestMethod]
    [DataRow(CfSize.Sm, 416)]
    [DataRow(CfSize.Md, 576)]
    [DataRow(CfSize.Lg, 896)]
    public Task Dialog_has_the_width_of_its_size(CfSize size, int width) => Ui.Run(async app =>
    {
        var opener = await Opener(app);
        var dialog = new ContentDialog { Title = "Size", Size = size };
        var shown = await Open(dialog, () => dialog.ShowAsync(opener));
        Assert.AreEqual(Math.Min(width, app.Root.XamlRoot.Size.Width - 32), Part<Border>(app, "BackgroundElement").ActualWidth, 0.6);
        dialog.Hide();
        await shown;
    });

    [TestMethod]
    public Task Confirm_dialog_stays_open_until_the_action_succeeds() => Ui.Run(async app =>
    {
        var opener = await Opener(app);
        var action = new TaskCompletionSource();
        var dialog = new CfConfirmDialog
        {
            Title = "Transfer?", Content = "Details", Tone = CfTone.Danger, Action = () => action.Task, FormatError = error => error.Message,
        };
        var answer = (Task<bool>)await Open(dialog, () => dialog.AskAsync(opener));
        var confirm = Part<Button>(app, "PrimaryButton");
        Assert.AreEqual(ContentDialogButton.Close, dialog.DefaultButton);
        Assert.AreEqual(app.Brush("CfDangerSolidBrush"), confirm.Background.Color());
        Ui.Click(confirm);
        await Ui.Settle();
        Assert.IsFalse(confirm.IsEnabled);
        await Keys.Press(app, Keys.Escape);
        Assert.IsFalse(answer.IsCompleted);
        action.SetException(new InvalidOperationException("The new owner has no account."));
        await Ui.Settle();
        Assert.IsFalse(answer.IsCompleted);
        Assert.IsTrue(confirm.IsEnabled);
        Assert.AreEqual("The new owner has no account.", dialog.ErrorText);
        dialog.Action = () => Task.CompletedTask;
        Ui.Click(confirm);
        Assert.IsTrue(await answer.WaitAsync(TimeSpan.FromSeconds(3)));
    });

    [TestMethod]
    [DataRow(CfSide.Left)]
    [DataRow(CfSide.Right)]
    [DataRow(CfSide.Top)]
    [DataRow(CfSide.Bottom)]
    public Task Drawer_is_at_its_edge(CfSide side) => Ui.Run(async app =>
    {
        var opener = await Opener(app);
        var drawer = new CfDrawer { Side = side, Title = "Filters", Content = "Text" };
        var shown = await Open(drawer, () => drawer.ShowAsync(opener));
        await Task.Delay(300);
        var surface = Part<Border>(app, "BackgroundElement");
        var place = surface.TransformToVisual(null).TransformBounds(new(0, 0, surface.ActualWidth, surface.ActualHeight));
        var window = app.Root.XamlRoot.Size;
        var expected = side switch
        {
            CfSide.Left => new Windows.Foundation.Rect(0, 0, 448, window.Height),
            CfSide.Right => new(window.Width - 448, 0, 448, window.Height),
            CfSide.Top => new(0, 0, window.Width, 512),
            _ => new(0, window.Height - 512, window.Width, 512),
        };
        Assert.AreEqual(expected.X, place.X, 1);
        Assert.AreEqual(expected.Y, place.Y, 1);
        Assert.AreEqual(expected.Width, place.Width, 1);
        Assert.AreEqual(expected.Height, place.Height, 1);
        drawer.Hide();
        await shown;
    });

    [TestMethod]
    public Task Menu_has_sizes_and_labels() => Ui.Run(async app =>
    {
        var opener = await Opener(app);
        var menu = new MenuFlyout { Items = { new CfMenuHeader { Text = "Edit" }, new MenuFlyoutItem { Text = "Copy" }, new MenuFlyoutItem { Text = "Delete", Tone = CfTone.Danger } } };
        foreach (var size in (CfSize[])[CfSize.Sm, CfSize.Lg])
        {
            Cf.SetSize(menu, size);
            menu.ShowAt(opener);
            await Task.Delay(300);
            Assert.AreEqual(app.Number($"CfRowHeight{size}"), ((MenuFlyoutItem)menu.Items[1]).ActualHeight, 0.6);
            Assert.AreEqual(app.Number($"CfFont{size}"), ((MenuFlyoutItem)menu.Items[1]).FontSize, 0.01);
            menu.Hide();
            await Task.Delay(300);
        }
        Assert.AreEqual(app.Brush("CfDangerBrush"), ((MenuFlyoutItem)menu.Items[2]).Foreground.Color());
        Assert.AreEqual("Edit", Peer(menu.Items[0]).GetName());
        Assert.AreEqual(AutomationControlType.Text, Peer(menu.Items[0]).GetAutomationControlType());
    });

    [TestMethod]
    public Task Accordion_opens_one_item() => Ui.Run(async app =>
    {
        Expander first = new() { Header = "First", Content = "One", IsExpanded = true }, second = new() { Header = "Second", Content = "Two" };
        var accordion = await app.Show(new CfAccordion { Width = 300, Children = { first, second } });
        second.IsExpanded = true;
        await Ui.Settle();
        Assert.IsFalse(first.IsExpanded);
        accordion.IsMultiple = true;
        first.IsExpanded = true;
        await Ui.Settle();
        Assert.IsTrue(second.IsExpanded);
        Assert.AreEqual(new Thickness(0, 1, 0, 1), first.BorderThickness);
        Assert.AreEqual(new Thickness(0, 0, 0, 1), second.BorderThickness);
    });

    [TestMethod]
    public Task Toasts_have_a_limit_and_a_time() => Ui.Run(async app =>
    {
        var toasts = new CfToasts { Limit = 2, DefaultDuration = TimeSpan.FromMilliseconds(400) };
        var viewport = await app.Show(new CfToastViewport { Toasts = toasts });
        toasts.Show("One");
        var two = toasts.Show(new CfToast { Title = "Two", Duration = TimeSpan.Zero });
        toasts.Show("Three", "Text", CfTone.Success);
        await Ui.Settle();
        Assert.HasCount(2, viewport.Children);
        Assert.IsTrue(viewport.Descendants().OfType<TextBlock>().Any(text => text.Text == "Text"));
        Assert.AreEqual("Notifications", Peer(viewport).GetName());
        await Task.Delay(700);
        Assert.AreSame(two, toasts.Items.Single());
        two.Title = "Changed";
        await Ui.Settle();
        Assert.AreEqual("Changed", viewport.Part<TextBlock>("Title").Text);
    });

    [TestMethod]
    public Task Escape_closes_a_toast_and_the_focus_returns() => Ui.Run(async app =>
    {
        var opener = await Opener(app);
        var toasts = new CfToasts { DefaultDuration = TimeSpan.FromMilliseconds(100) };
        var viewport = await app.Show(new CfToastViewport { Toasts = toasts });
        toasts.Show(new CfToast { Title = "One", Duration = TimeSpan.Zero });
        toasts.Show("Two");
        await Ui.Settle();
        toasts.Show("Three");
        await Task.Delay(50);
        viewport.Children[^1].Descendants().OfType<Button>().First(button => button.Name == "Close").Focus(FocusState.Keyboard);
        // A message with the focus does not close by itself.
        await Task.Delay(400);
        Assert.HasCount(2, viewport.Children);
        await Keys.Press(app, Keys.Escape);
        Assert.HasCount(1, viewport.Children);
        Assert.IsTrue(Focused(app) is Button { Name: "Close" });
        await Keys.Press(app, Keys.Escape);
        Assert.IsEmpty(viewport.Children);
        Assert.AreSame(opener, Focused(app));
    });

    [TestMethod]
    public Task Toast_shows_the_result_of_a_task() => Ui.Run(async app =>
    {
        var toasts = new CfToasts();
        var task = new TaskCompletionSource<int>();
        var result = toasts.ShowTask(task.Task, "Publishing", (toast, pages) => toast.Title = $"{pages} pages", (toast, error) => toast.Title = error.Message);
        Assert.IsTrue(toasts.Items.Single().IsPending);
        task.SetResult(12);
        Assert.AreEqual(12, await result);
        Assert.AreEqual(("12 pages", CfTone.Success, false), (toasts.Items[0].Title, toasts.Items[0].Tone, toasts.Items[0].IsPending));
        await Assert.ThrowsExactlyAsync<InvalidDataException>(() => toasts.ShowTask(
            Task.FromException<int>(new InvalidDataException("Empty")), "Importing", (_, _) => { }, (toast, error) => toast.Title = error.Message));
        Assert.AreEqual(("Empty", CfTone.Danger), (toasts.Items[1].Title, toasts.Items[1].Tone));

        var open = new CfToast { Title = "Deploying", ActionLabel = "Open" };
        await toasts.ShowTask(Task.FromResult(1), open, (toast, _) => toast.Title = "Live", (_, _) => { });
        Assert.AreSame(open, toasts.Items[2]);
        Assert.AreEqual(("Live", "Open", false), (open.Title, open.ActionLabel, open.IsPending));
    });

    static CfCommandPalette Palette() => new()
    {
        Groups =
        {
            new CfCommandGroup { Label = "Note", Commands = { new() { Label = "Archive", IsEnabled = false }, new() { Label = "New note", Keywords = "create" }, new() { Label = "Rename" } } },
            new CfCommandGroup { Label = "View", Commands = { new() { Label = "Theme", Groups = { new CfCommandGroup { Label = "Themes", Commands = { new() { Label = "Light" }, new() { Label = "Dark" } } } } } } },
        },
    };

    [TestMethod]
    [DataRow(true)]
    [DataRow(false)]
    public Task Palette_changes_before_its_first_layout(bool opensPage) => Ui.Run(async app =>
    {
        var palette = Palette();
        palette.Opened += (_, _) => palette.DispatcherQueue.TryEnqueue(() =>
        {
            if (opensPage) palette.Choose(palette.Groups[1].Commands[0]);
            else palette.Input!.Text = "nothing";
        });
        var opener = await Opener(app);
        var shown = await Open(palette, () => palette.ShowAsync(opener));
        Assert.HasCount(opensPage ? 2 : 0, palette.Results);
        palette.Hide();
        await shown;
    });

    [TestMethod]
    public Task Dialog_right_after_another_one_keeps_the_focus() => Ui.Run(async app =>
    {
        var opener = await Opener(app);
        for (var round = 0; round < 4; round++)
        {
            var palette = Palette();
            var shown = await Open(palette, () => palette.ShowAsync(opener));
            await Task.Delay(200);
            Assert.AreSame(palette.Input, Focused(app), $"{round}");
            // The next palette opens at once, before WinUI is ready with this one.
            palette.Hide();
            await shown;
        }
        await Ui.Settle();
        Assert.AreSame(opener, Focused(app));
    });

    [TestMethod]
    public Task Palette_searches_and_runs_with_the_keys() => Ui.Run(async app =>
    {
        var opener = await Opener(app);
        var palette = Palette();
        List<string> chosen = [];
        palette.CommandChosen += (_, command) => chosen.Add(command.Label);
        var shown = await Open(palette, () => palette.ShowAsync(opener));
        Assert.AreSame(palette.Input, Focused(app));
        var list = Part<ListView>(app, "List");
        Assert.AreEqual("New note", ((CfCommand)list.SelectedItem).Label);
        await Keys.Press(app, Keys.Down);
        Assert.AreEqual("Rename", ((CfCommand)list.SelectedItem).Label);
        await Keys.Press(app, Keys.Down);
        await Keys.Press(app, Keys.Down);
        Assert.AreEqual("New note", ((CfCommand)list.SelectedItem).Label);
        palette.Input!.Text = "NOTE cre";
        await Ui.Settle();
        Assert.AreEqual("New note", palette.Results.Single().Label);
        palette.Input!.Text = "nothing";
        await Ui.Settle();
        Assert.AreEqual("No commands found", palette.Status);
        palette.Input!.Text = "theme";
        await Ui.Settle();
        await Keys.Press(app, Keys.Enter);
        Assert.AreEqual("Theme", Part<TextBlock>(app, "PageTitle").Text);
        Assert.AreEqual("", palette.Input!.Text);
        palette.GoBack();
        await Ui.Settle();
        Assert.AreEqual("Theme", ((CfCommand)list.SelectedItem).Label);
        await Keys.Press(app, Keys.Enter);
        await Keys.Press(app, Keys.Down);
        await Keys.Press(app, Keys.Enter);
        await shown.WaitAsync(TimeSpan.FromSeconds(3));
        Assert.AreEqual("Dark", chosen.Single());
        Assert.AreSame(opener, Focused(app));
    });

    [TestMethod]
    public Task Palette_loads_commands() => Ui.Run(async app =>
    {
        var opener = await Opener(app);
        var answer = new TaskCompletionSource<IReadOnlyList<CfCommandGroup>>();
        var palette = new CfCommandPalette { Search = (_, _) => answer.Task };
        var shown = await Open(palette, () => palette.ShowAsync(opener));
        Assert.AreEqual("", palette.Status);
        palette.Input!.Text = "a";
        await Ui.Settle();
        Assert.AreEqual("Loading results", palette.Status);
        await Task.Delay(200);
        answer.SetResult((CfCommandGroup[])[new() { Label = "People", Commands = { new() { Label = "Mira" } } }]);
        await Ui.Settle();
        Assert.AreEqual("Mira", palette.Results.Single().Label);
        Assert.AreEqual("", palette.Status);
        answer = new();
        answer.SetException(new InvalidOperationException());
        palette.Input!.Text = "ab";
        await Task.Delay(500);
        Assert.AreEqual("Could not load results", palette.Status);
        palette.Hide();
        await shown;
    });
}
