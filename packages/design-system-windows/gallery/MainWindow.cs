using Cofob.DesignSystem;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Windows.System;

namespace Cofob.Gallery;

/// <summary>
/// The showroom app: the documentation, the components, the search, and the theme. The tests of the examples open it without the
/// documentation.
/// </summary>
sealed partial class MainWindow : Window
{
    /// <summary>A narrower window shows the pages and the theme only after a press.</summary>
    const double WideWidth = 1080;

    readonly CfTheme theme;
    readonly DocPages? documentation;

    /// <summary>The documentation is missing, and the pages say how to make it.</summary>
    readonly bool hasHint;

    /// <summary>The names of the pages in their groups. The first group has no title.</summary>
    readonly (string Title, string[] Pages)[] groups;

    NavigationView navigation = null!;
    TitleBar titleBar = null!;
    bool? isWide;

    public MainWindow(CfTheme theme, string? page, bool hasDocumentation)
    {
        this.theme = theme;
        hasHint = hasDocumentation && Docs.Current is null;
        if (!hasDocumentation || Docs.Current is not { } docs)
        {
            groups = [("", [.. PageNames.All.Select(own => own.Name)])];
        }
        else
        {
            documentation = new(docs, Go);
            groups =
            [
                ("", documentation.Names),
                .. docs.Groups.Select(group => (group.Title, group.Components.Where(component => component.IsDone).Select(component => component.Name).ToArray())),
            ];
        }
        Title = "cofob design system";
        SystemBackdrop = new MicaBackdrop();
        ExtendsContentIntoTitleBar = true;
        AppWindow.TitleBar.PreferredHeightOption = TitleBarHeightOption.Tall;
        Build();
        var isKnown = page is not null && (groups.Any(group => group.Pages.Contains(page)) || documentation is not null && Docs.Current!.Component(page) is not null);
        Go(isKnown ? page! : groups[0].Pages[0]);
    }

    public string PageName { get; private set; } = "";

    public GalleryPage Page { get; private set; } = null!;

    /// <summary>Another page is open.</summary>
    public event Action<string>? Opened;

    /// <summary>The style applies to controls that are created after its change, so all of them are created again.</summary>
    void Build()
    {
        navigation = new()
        {
            IsSettingsVisible = false,
            IsBackButtonVisible = NavigationViewBackButtonVisible.Collapsed,
            IsPaneToggleButtonVisible = false,
            OpenPaneLength = 224,
            // The items have no icons, so there is no compact list.
            CompactModeThresholdWidth = 900,
            ExpandedModeThresholdWidth = 900,
        };
        AutomationProperties.SetName(navigation, "Pages");
        foreach (var (title, pages) in groups)
        {
            if (title.Length > 0) navigation.MenuItems.Add(new NavigationViewItemHeader { Content = title });
            foreach (var page in pages) navigation.MenuItems.Add(new NavigationViewItem { Content = page, Tag = page });
        }
        navigation.SelectionChanged += (_, args) =>
        {
            if (args.SelectedItem is FrameworkElement { Tag: string page } && page != PageName) Open(page);
        };

        navigation.Loaded += (_, _) => ShowSelected();

        titleBar = new() { Title = Title, Content = Search() };
        titleBar.PaneToggleRequested += (_, _) => navigation.IsPaneOpen = !navigation.IsPaneOpen;
        navigation.DisplayModeChanged += (_, args) => titleBar.IsPaneToggleButtonVisible = args.DisplayMode == NavigationViewDisplayMode.Minimal;
        SetTitleBar(titleBar);

        var root = new Grid
        {
            RowDefinitions = { new() { Height = GridLength.Auto }, new() },
            Children = { titleBar, navigation },
        };
        Grid.SetRow(navigation, 1);
        isWide = null;
        root.SizeChanged += (_, args) =>
        {
            if (isWide == args.NewSize.Width >= WideWidth) return;
            isWide = args.NewSize.Width >= WideWidth;
            titleBar.RightHeader = isWide == true ? ThemeControls(Orientation.Horizontal) : new Button
            {
                Content = "Theme",
                Variant = CfVariant.Secondary,
                Size = CfSize.Sm,
                Flyout = new Flyout { Content = ThemeControls(Orientation.Vertical) },
            };
        };
        Content = root;
        theme.Register(this);
    }

    /// <summary>The style can change only while no control of the page is in the window.</summary>
    public void SetStyle(CfStyle style, string? page)
    {
        // Before its first frame, the window has no root.
        if (Content.XamlRoot is { } root) foreach (var popup in VisualTreeHelper.GetOpenPopupsForXamlRoot(root)) popup.IsOpen = false;
        ClosePage();
        Content = null;
        theme.Style = style;
        Build();
        if (page is not null) Go(page);
    }

    /// <summary>Finds a page by its name and its description.</summary>
    AutoSuggestBox Search()
    {
        var box = new AutoSuggestBox
        {
            Width = 300,
            PlaceholderText = "Search (Ctrl+K)",
            QueryIcon = new SymbolIcon(Symbol.Find),
            ItemTemplate = (DataTemplate)Application.Current.Resources["CfOptionTemplate"],
            UpdateTextOnSelect = false,
            Size = CfSize.Sm,
        };
        AutomationProperties.SetName(box, "Search");
        var shortcut = new KeyboardAccelerator { Key = VirtualKey.K, Modifiers = VirtualKeyModifiers.Control };
        shortcut.Invoked += (_, args) => args.Handled = box.Focus(FocusState.Keyboard);
        box.KeyboardAccelerators.Add(shortcut);
        box.KeyboardAcceleratorPlacementMode = KeyboardAcceleratorPlacementMode.Hidden;
        box.TextChanged += (_, args) =>
        {
            if (args.Reason == AutoSuggestionBoxTextChangeReason.UserInput) box.ItemsSource = Find(box.Text);
        };
        box.QuerySubmitted += (_, args) =>
        {
            if ((args.ChosenSuggestion as CfOption ?? Find(args.QueryText).FirstOrDefault()) is not { } found) return;
            box.Text = "";
            Go(found.Value);
            Page.Focus(FocusState.Programmatic);
        };
        return box;
    }

    /// <summary>The pages with the words in their name come first, then those with the words in their description.</summary>
    CfOption[] Find(string text)
    {
        var words = text.Trim();
        if (words.Length == 0) return [];
        // The components that Windows does not have are not in the groups.
        var pages = groups.SelectMany(group => group.Pages)
            .Concat(documentation is null ? [] : Docs.Current!.Components.Where(component => !component.IsDone).Select(component => component.Name))
            .Select(name => new CfOption { Value = name, Label = name, Description = About(name) }).ToArray();
        var named = pages.Where(page => page.Label.Contains(words, StringComparison.OrdinalIgnoreCase))
            .OrderByDescending(page => page.Label.StartsWith(words, StringComparison.OrdinalIgnoreCase)).ToArray();
        return [.. named, .. pages.Except(named).Where(page => page.Description.Contains(words, StringComparison.OrdinalIgnoreCase))];

        static string About(string name) => Docs.Current?.Component(name) switch
        {
            null => "",
            { IsDone: false } => "Not available on Windows.",
            var component => string.Concat(component.Description.Select(span => span.Text)),
        };
    }

    StackPanel ThemeControls(Orientation orientation) => new()
    {
        Orientation = orientation,
        Spacing = 8,
        MinWidth = 160,
        VerticalAlignment = VerticalAlignment.Center,
        Children =
        {
            Choice("Style", theme.Style, value => DispatcherQueue.TryEnqueue(() =>
            {
                SetStyle(value, PageName);
                titleBar.Loaded += (_, _) => (titleBar.RightHeader as Panel)?.Children.OfType<ComboBox>().First().Focus(FocusState.Programmatic);
            })),
            Choice("Color", theme.ColorMode, value => theme.ColorMode = value),
            Choice("Density", theme.Density, value => theme.Density = value),
        },
    };

    static ComboBox Choice<T>(string label, T value, Action<T> change) where T : struct, Enum
    {
        var box = new ComboBox
        {
            ItemsSource = Enum.GetNames<T>(),
            SelectedItem = value.ToString(),
            HorizontalAlignment = HorizontalAlignment.Stretch,
            Size = CfSize.Sm,
        };
        AutomationProperties.SetName(box, label);
        ToolTipService.SetToolTip(box, label);
        box.SelectionChanged += (_, _) => change(Enum.Parse<T>((string)box.SelectedItem));
        return box;
    }

    /// <summary>Opens a page and selects it in the list.</summary>
    public void Go(string name)
    {
        Open(name);
        navigation.SelectedItem = navigation.MenuItems.FirstOrDefault(item => (item as FrameworkElement)?.Tag as string == name);
        ShowSelected();
    }

    /// <summary>The list is long, and a link or the search can open a page at its end. The items there do not exist before.</summary>
    void ShowSelected()
    {
        if (!navigation.IsLoaded || navigation.MenuItems.IndexOf(navigation.SelectedItem) is not (>= 0 and var index)) return;
        if (Shots.Descendants(navigation).OfType<ItemsRepeater>().FirstOrDefault(list => list.Name == "MenuItemsHost") is not { } list) return;
        var item = list.GetOrCreateElement(index);
        list.UpdateLayout();
        item.StartBringIntoView(new() { AnimationDesired = false });
    }

    public void Open(string name)
    {
        PageName = name;
        Page = documentation?.Create(name) ?? GalleryPage.CreatePage(name);
        if (hasHint)
        {
            Page.Panel.Children.Insert(0, new TextBlock
            {
                Text = "Run \"npm run docs:native\" and build the gallery again to see the documentation.",
                TextWrapping = TextWrapping.Wrap,
            });
        }
        AutomationProperties.SetName((ScrollViewer)Page.Content, name);
        navigation.Content = Page;
        Opened?.Invoke(name);
    }

    /// <summary>The style can change only while no control of the page is in the window.</summary>
    public void ClosePage() => navigation.Content = null;

    /// <summary>Tests use the window without disturbing the person at the computer.</summary>
    public void ShowInBackground(int width, int height, bool isOnScreen)
    {
        AppWindow.IsShownInSwitchers = false;
        AppWindow.MoveAndResize(isOnScreen ? new(0, 0, width, height) : new(-20000, -20000, width, height));
        AppWindow.Show(activateWindow: false);
    }
}
