using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.Gallery;

/// <summary>The list of the components, the switches for the theme, and the page of one component.</summary>
sealed partial class MainWindow : Window
{
    readonly CfTheme theme;
    readonly NavigationView navigation = new()
    {
        IsSettingsVisible = false,
        IsBackButtonVisible = NavigationViewBackButtonVisible.Collapsed,
        PaneDisplayMode = NavigationViewPaneDisplayMode.Left,
        OpenPaneLength = 200,
    };

    public MainWindow(CfTheme theme, string page)
    {
        this.theme = theme;
        Title = "cofob design system";
        SystemBackdrop = new MicaBackdrop();
        ExtendsContentIntoTitleBar = true;
        var titleBar = new TitleBar { Title = Title };
        SetTitleBar(titleBar);

        foreach (var item in PageNames.All) navigation.MenuItems.Add(new NavigationViewItem { Content = item.Name, Tag = item.Name });
        navigation.SelectionChanged += (_, args) => Open((string)((FrameworkElement)args.SelectedItem).Tag);
        navigation.PaneFooter = new StackPanel
        {
            Padding = new(12),
            Spacing = 8,
            Children =
            {
                Choice("Style", theme.Style, value =>
                {
                    ClosePage();
                    theme.Style = value;
                    // The style applies to controls that are created after the change.
                    Open(PageName);
                }),
                Choice("Color", theme.ColorMode, value => theme.ColorMode = value),
                Choice("Density", theme.Density, value => theme.Density = value),
            },
        };

        var root = new Grid
        {
            RowDefinitions = { new() { Height = GridLength.Auto }, new() },
            Children = { titleBar, navigation },
        };
        Grid.SetRow(navigation, 1);
        Content = root;
        theme.Register(this);
        navigation.SelectedItem = navigation.MenuItems.First(item => (string)((FrameworkElement)item).Tag == page);
    }

    public string PageName { get; private set; } = "";

    public GalleryPage Page { get; private set; } = null!;

    public void Open(string name)
    {
        PageName = name;
        Page = (GalleryPage)Activator.CreateInstance(Type.GetType($"Cofob.Gallery.Pages.{name}Page")!)!;
        AutomationProperties.SetName((ScrollViewer)Page.Content, name);
        navigation.Content = Page;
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

    static ComboBox Choice<T>(string label, T value, Action<T> change) where T : struct, Enum
    {
        var box = new ComboBox
        {
            Header = label,
            ItemsSource = Enum.GetNames<T>(),
            SelectedItem = value.ToString(),
            HorizontalAlignment = HorizontalAlignment.Stretch,
        };
        box.SelectionChanged += (_, _) => change(Enum.Parse<T>((string)box.SelectedItem));
        return box;
    }
}
