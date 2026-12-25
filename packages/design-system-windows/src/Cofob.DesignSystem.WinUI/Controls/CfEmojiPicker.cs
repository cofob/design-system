using System.Globalization;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Data;
using Microsoft.UI.Xaml.Input;
using Windows.System;

namespace Cofob.DesignSystem;

/// <summary>An emoji or a sticker of a <see cref="CfEmojiPicker"/>.</summary>
/// <param name="Id">The key of the emoji.</param>
/// <param name="Label">The name. It is also the tooltip.</param>
/// <param name="Icon">
/// A text such as an emoji, an ImageSource, an IconSource, or a <see cref="Func{UIElement}"/> that creates an element.
/// </param>
/// <param name="Keywords">More words for the search.</param>
public sealed partial record CfEmoji(string Id, string Label, object Icon, string Keywords = "");

/// <summary>A group of a <see cref="CfEmojiPicker"/>.</summary>
/// <param name="Id">The key of the group.</param>
/// <param name="Label">The title.</param>
/// <param name="Items">The emoji.</param>
/// <param name="Detail">Creates the element at the end of the title, such as a link to the source.</param>
public sealed partial record CfEmojiGroup(string Id, string Label, IReadOnlyList<CfEmoji> Items, Func<UIElement>? Detail = null);

/// <summary>Emoji or stickers in groups with a search. Cf.Size Lg is for stickers.</summary>
public sealed partial class CfEmojiPicker : Control, ICfLook
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfEmojiPicker), new(value, (target, _) => ((CfEmojiPicker)target).Update()));

    /// <summary>The groups.</summary>
    public static readonly DependencyProperty GroupsProperty = Register(nameof(Groups), typeof(object), null);

    /// <summary>The name and the placeholder of the search.</summary>
    public static readonly DependencyProperty SearchLabelProperty = Register(nameof(SearchLabel), typeof(string), "Search");

    /// <summary>The text of a search without results.</summary>
    public static readonly DependencyProperty EmptyLabelProperty = Register(nameof(EmptyLabel), typeof(string), "Nothing found");

    TextBox? search;
    GridView? list;
    CfEmojiList[] found = [];
    double cell;

    /// <summary>Creates the picker.</summary>
    public CfEmojiPicker() => DefaultStyleKey = typeof(CfEmojiPicker);

#pragma warning disable CS1591 // The properties have the documentation.
    public IReadOnlyList<CfEmojiGroup>? Groups { get => (IReadOnlyList<CfEmojiGroup>?)GetValue(GroupsProperty); set => SetValue(GroupsProperty, value); }
    public string SearchLabel { get => (string)GetValue(SearchLabelProperty); set => SetValue(SearchLabelProperty, value); }
    public string EmptyLabel { get => (string)GetValue(EmptyLabelProperty); set => SetValue(EmptyLabelProperty, value); }
#pragma warning restore CS1591

    /// <summary>A person chooses an emoji.</summary>
    public event EventHandler<CfEmoji>? ItemClick;

    bool IsLarge => Cf.GetSize(this) == CfSize.Lg;

    void ICfLook.UpdateLook()
    {
        found = [];
        Update();
    }

    /// <summary>The emoji with all words of the search in the label or the keywords.</summary>
    internal static IEnumerable<CfEmoji> Filter(IEnumerable<CfEmoji> items, string query)
    {
        var compare = CultureInfo.CurrentCulture.CompareInfo;
        var words = query.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
        return items.Where(item => words.All(word =>
            compare.IndexOf($"{item.Label} {item.Keywords}", word, CompareOptions.IgnoreCase | CompareOptions.IgnoreNonSpace) >= 0));
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        search = (TextBox)GetTemplateChild("Search");
        list = (GridView)GetTemplateChild("List");
        search.TextChanged += (_, _) => Update();
        search.KeyDown += OnSearchKey;
        list.ItemClick += (_, args) => ItemClick?.Invoke(this, (CfEmoji)args.ClickedItem);
        list.KeyDown += OnListKey;
        list.SizeChanged += (_, _) => Place();
        list.Loaded += (_, _) => Place();
        list.ContainerContentChanging += (_, args) =>
        {
            if (args.InRecycleQueue || args.Item is not CfEmoji emoji) return;
            AutomationProperties.SetName(args.ItemContainer, emoji.Label);
            ToolTipService.SetToolTip(args.ItemContainer, emoji.Label);
            args.ItemContainer.ContentTemplateRoot.SetValue(CfEmojiView.IsLargeProperty, IsLarge);
        };
        found = [];
        Update();
    }

    void Update()
    {
        if (search is null || list is null) return;
        search.PlaceholderText = SearchLabel;
        AutomationProperties.SetName(search, SearchLabel);
        AutomationProperties.SetName(list, AutomationProperties.GetName(this));
        var next = (Groups ?? Array.Empty<CfEmojiGroup>()).Select(group => new CfEmojiList(group, Filter(group.Items, search.Text)))
            .Where(group => group.Count > 0).ToArray();
        // The same results keep the position of the list.
        if (next.Length == 0 || next.Length != found.Length || !next.Zip(found).All(pair => pair.First.Group == pair.Second.Group && pair.First.SequenceEqual(pair.Second)))
        {
            list.ItemsSource = new CollectionViewSource { IsSourceGrouped = true, Source = next }.View;
        }
        found = next;
        list.Visibility = next.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
        var empty = (TextBlock)GetTemplateChild("Empty");
        var isEmpty = next.Length == 0;
        if (isEmpty && empty.Visibility == Visibility.Collapsed) CfAnnounce.Say(this, EmptyLabel, "CfEmojiPicker");
        empty.Text = EmptyLabel;
        empty.Visibility = isEmpty ? Visibility.Visible : Visibility.Collapsed;
        Place();
    }

    /// <summary>As many equal columns as there is space for.</summary>
    void Place()
    {
        if (list?.ItemsPanelRoot is not ItemsWrapGrid grid || list.ActualWidth <= 0) return;
        cell = IsLarge ? 72 * CfResources.Number(this, "CfDensityScale") : CfResources.Number(this, "CfControlHeightMd");
        grid.ItemHeight = cell;
        grid.ItemWidth = Math.Floor(list.ActualWidth / Math.Max(1, Math.Floor(list.ActualWidth / cell)) * 100) / 100;
    }

    void OnSearchKey(object sender, KeyRoutedEventArgs args)
    {
        if (found.Length == 0) return;
        var first = found[0].OfType<CfEmoji>().First();
        if (args.Key == VirtualKey.Down)
        {
            args.Handled = true;
            list!.ScrollIntoView(first);
            (list.ContainerFromItem(first) as Control)?.Focus(FocusState.Keyboard);
        }
        else if (args.Key == VirtualKey.Enter && search!.Text.Trim().Length > 0)
        {
            args.Handled = true;
            ItemClick?.Invoke(this, first);
        }
    }

    /// <summary>The list does not use Up in its first line.</summary>
    void OnListKey(object sender, KeyRoutedEventArgs args)
    {
        if (args.Key != VirtualKey.Up || args.Handled) return;
        args.Handled = search!.Focus(FocusState.Keyboard);
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this);
}

sealed partial class CfEmojiList(CfEmojiGroup group, IEnumerable<CfEmoji> items) : List<object>(items)
{
    public CfEmojiGroup Group { get; } = group;

    public override string ToString() => Group.Label;
}

/// <summary>The picture of an emoji in a <see cref="CfEmojiPicker"/>.</summary>
public sealed partial class CfEmojiView : Grid
{
    internal static readonly DependencyProperty IsLargeProperty = DependencyProperty.Register(
        "IsLarge", typeof(bool), typeof(CfEmojiView), new(false, (target, _) => ((CfEmojiView)target).Update()));

    /// <summary>Creates the view.</summary>
    public CfEmojiView() => DataContextChanged += (_, _) => Update();

    void Update()
    {
        Children.Clear();
        if (DataContext is not CfEmoji emoji) return;
        if (CfIcons.Create(emoji.Icon, "CfEmojiSize") is not { } icon) return;
        Padding = new((bool)GetValue(IsLargeProperty) ? CfResources.Number(this, "CfSpace1") : 0);
        Children.Add(icon);
    }
}

/// <summary>The title of a group in a <see cref="CfEmojiPicker"/>.</summary>
public sealed partial class CfEmojiHeader : Grid
{
    /// <summary>Creates the title.</summary>
    public CfEmojiHeader() => DataContextChanged += (_, _) => Update();

    void Update()
    {
        Children.Clear();
        if (DataContext is not CfEmojiList { Group: { } group }) return;
        if (ColumnDefinitions.Count == 0)
        {
            ColumnDefinitions.Add(new());
            ColumnDefinitions.Add(new() { Width = GridLength.Auto });
        }
        var label = new TextBlock { Text = group.Label, FontWeight = Microsoft.UI.Text.FontWeights.Medium };
        label.SetResource(TextBlock.FontSizeProperty, "CfFontSm").SetResource(TextBlock.LineHeightProperty, "CfLineSm")
            .SetBrush(TextBlock.ForegroundProperty, CfColor.TextMuted);
        AutomationProperties.SetHeadingLevel(label, AutomationHeadingLevel.Level3);
        Children.Add(label);
        if (group.Detail?.Invoke() is not FrameworkElement detail) return;
        SetColumn(detail, 1);
        Children.Add(detail);
    }
}
