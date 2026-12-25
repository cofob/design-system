using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Markup;

namespace Cofob.Admin.UI;

/// <summary>The title of a page with its buttons, the content, and panels beside it. In a small window, the panels are under it.</summary>
[ContentProperty(Name = nameof(Body))]
public sealed partial class PageLayout : UserControl
{
    const double wide = 1200;

    readonly TextBlock heading = new() { Heading = 1, HeadingSize = CfHeadingSize.Lg, TextWrapping = TextWrapping.Wrap };
    readonly ContentPresenter before = new() { Visibility = Visibility.Collapsed };
    readonly ContentPresenter status = new() { VerticalAlignment = VerticalAlignment.Center };
    readonly ContentPresenter actions = new() { VerticalAlignment = VerticalAlignment.Center };
    readonly ContentPresenter body = new();
    readonly ContentPresenter side = new() { Visibility = Visibility.Collapsed };
    readonly Grid columns = new()
    {
        ColumnDefinitions = { new() { Width = new(1, GridUnitType.Star) }, new() { Width = GridLength.Auto } },
        RowDefinitions = { new() { Height = GridLength.Auto }, new() { Height = GridLength.Auto } },
        ColumnSpacing = 24,
        RowSpacing = 24,
    };

    public PageLayout()
    {
        columns.Children.Add(body);
        columns.Children.Add(side);
        var title = new CfInline { Align = CfAlign.Center, Children = { heading, status } };
        var page = new StackPanel
        {
            MaxWidth = 1760,
            Padding = new(32, 24, 32, 32),
            Gap = CfGap.Lg,
            Children =
            {
                new StackPanel
                {
                    Gap = CfGap.Sm,
                    Children = { before, new CfInline { Justify = CfJustify.Between, Align = CfAlign.Center, Children = { title, actions } } },
                },
                columns,
            },
        };
        Content = new ScrollViewer { Content = page };
        SizeChanged += (_, args) => Place(args.NewSize.Width);
    }

    /// <summary>There is space for the panels beside the content.</summary>
    public bool IsWide { get; private set; }

    /// <summary>IsWide changed.</summary>
    public event EventHandler? IsWideChanged;

    public string Title { get => heading.Text; set => heading.Text = value; }

    /// <summary>The path to the page.</summary>
    public object? Before
    {
        get => before.Content;
        set
        {
            before.Content = value;
            before.Visibility = value is null ? Visibility.Collapsed : Visibility.Visible;
        }
    }

    public object? Status { get => status.Content; set => status.Content = value; }

    /// <summary>The buttons of the page.</summary>
    public object? Actions { get => actions.Content; set => actions.Content = value; }

    public object? Body { get => body.Content; set => body.Content = value; }

    /// <summary>The panels beside the content.</summary>
    public object? Side
    {
        get => side.Content;
        set
        {
            side.Content = value;
            side.Visibility = value is null ? Visibility.Collapsed : Visibility.Visible;
        }
    }

    void Place(double width)
    {
        var isWide = width >= wide;
        side.Width = isWide ? 440 : double.NaN;
        Grid.SetColumn(side, isWide ? 1 : 0);
        Grid.SetRow(side, isWide ? 0 : 1);
        Grid.SetColumnSpan(body, isWide ? 1 : 2);
        Grid.SetColumnSpan(side, isWide ? 1 : 2);
        if (isWide == IsWide) return;
        IsWide = isWide;
        IsWideChanged?.Invoke(this, EventArgs.Empty);
    }
}
