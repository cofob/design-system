using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Animation;
using Microsoft.UI.Xaml.Shapes;
using Windows.UI.Text;

namespace Cofob.DesignSystem;

/// <summary>A message of a <see cref="CfChatThread"/> with the lines over it. The template of the thread uses it.</summary>
public sealed partial class CfChatRow : StackPanel
{
    CfChatThread? thread;
    CfChatEntry? entry;
    Func<UIElement>? shown;
    UIElement? content;

    /// <summary>Creates the row.</summary>
    public CfChatRow()
    {
        Tapped += (_, args) =>
        {
            if (entry?.State.IsSelected is null || args.Handled) return;
            thread!.ToggleSelection(entry.Id);
            args.Handled = true;
        };
    }

    /// <summary>The bubble, for tests.</summary>
    internal Border? Bubble { get; private set; }

    internal void Show(CfChatThread owner, CfChatEntry item)
    {
        (thread, entry) = (owner, item);
        var state = item.State;
        var message = state.Message;
        Release();
        Children.Clear();
        Bubble = null;
        if (state.Date is { } date) Add(Pill(date));
        if (state.IsUnread) Add(Pill(owner.Labels.NewMessages, true));
        if (message.Variant == CfMessageVariant.Event)
        {
            var pill = Pill(message.Text);
            pill.SetResource(Border.CornerRadiusProperty, "CfRadiusLg");
            if (message.Content is { } create) pill.Child = Content(create);
            Add(pill);
        }
        else
        {
            Add(Body(state), state.StartsGroup);
        }

        void Add(FrameworkElement element, bool isApart = true)
        {
            if (!state.IsFirst || Children.Count > 0)
            {
                element.SetResource(MarginProperty, isApart ? "CfSpace3" : "CfSpace1", space => new Thickness(0, (double)space, 0, 0));
            }
            Children.Add(element);
        }
    }

    /// <summary>The list uses the row for another message.</summary>
    internal void Clear()
    {
        Release();
        Children.Clear();
        (entry, shown, content) = (null, null, null);
    }

    /// <summary>An element can be in one place only.</summary>
    void Release()
    {
        switch ((content as FrameworkElement)?.Parent)
        {
            case Panel panel: panel.Children.Remove(content); break;
            case Border border: border.Child = null; break;
        }
    }

    UIElement Content(Func<UIElement> create)
    {
        if (content is null || shown != create) (shown, content) = (create, create());
        return content;
    }

    static Border Pill(string text, bool isNew = false)
    {
        var label = new TextBlock { Text = text, TextAlignment = TextAlignment.Center, TextWrapping = TextWrapping.Wrap };
        label.SetResource(TextBlock.FontSizeProperty, "CfFontXs")
            .SetResource(TextBlock.LineHeightProperty, "CfCodeBlockLabelLine")
            .SetBrush(TextBlock.ForegroundProperty, isNew ? CfColor.Accent : CfColor.TextMuted);
        if (isNew) label.FontWeight = Microsoft.UI.Text.FontWeights.SemiBold;
        return new Border { Child = label, HorizontalAlignment = isNew ? HorizontalAlignment.Stretch : HorizontalAlignment.Center }
            .SetResource(Border.CornerRadiusProperty, "CfChatPillRadius")
            .SetResource(Border.PaddingProperty, "CfChatPillPadding")
            .SetBrush(Border.BackgroundProperty, isNew ? CfColor.AccentSoft : CfColor.SurfaceRaised);
    }

    Grid Body(CfChatRowState state)
    {
        var message = state.Message;
        var row = new Grid
        {
            ColumnDefinitions = { new() { Width = GridLength.Auto }, new() { Width = GridLength.Auto }, new(), new() { Width = GridLength.Auto } },
        };
        row.SetResource(Grid.ColumnSpacingProperty, "CfSpace2");
        var mark = new Border { Margin = new(-4), Opacity = state.IsSelected == true || state.IsMarked ? 1 : 0 };
        mark.SetResource(Border.CornerRadiusProperty, "CfRadiusLg").SetBrush(Border.BackgroundProperty, CfColor.AccentSoft);
        Grid.SetColumnSpan(mark, 4);
        row.Children.Add(mark);
        if (state.IsSelected is { } isSelected)
        {
            // Without a background a tap between the parts would not select the message.
            row.Background = new SolidColorBrush(Microsoft.UI.Colors.Transparent);
            var box = new CheckBox { IsChecked = isSelected, MinWidth = 0, VerticalAlignment = VerticalAlignment.Center };
            AutomationProperties.SetName(box, string.Join(", ",
                ((string[])[$"{thread!.Labels.Select}: {message.Author}", thread.TimeOf(message)]).Where(part => part.Length > 0)));
            box.Checked += (_, _) => thread.ToggleSelection(message.Id);
            box.Unchecked += (_, _) => thread.ToggleSelection(message.Id);
            // The box changes the selection itself.
            box.Tapped += (_, args) => args.Handled = true;
            row.Children.Add(box);
        }
        var showsAuthor = thread!.Shows(message);
        if (showsAuthor)
        {
            var avatar = new PersonPicture
            {
                DisplayName = message.Author,
                ProfilePicture = message.Avatar,
                VerticalAlignment = VerticalAlignment.Bottom,
                Opacity = state.EndsGroup ? 1 : 0,
            };
            if (thread.IsNarrow) Cf.SetSize(avatar, CfSize.Sm);
            AutomationProperties.SetAccessibilityView(avatar, AccessibilityView.Raw);
            Grid.SetColumn(avatar, message.IsOwn ? 3 : 1);
            row.Children.Add(avatar);
        }
        var group = Message(state, showsAuthor && state.StartsGroup);
        Grid.SetColumn(group, 2);
        row.Children.Add(group);
        return row;
    }

    /// <summary>The bubble and the buttons next to it.</summary>
    Grid Message(CfChatRowState state, bool showsName)
    {
        var message = state.Message;
        var (isOwn, isPlain) = (message.IsOwn, message.Variant == CfMessageVariant.Plain);
        var parts = new StackPanel();
        if (showsName)
        {
            var name = new TextBlock { Text = message.Author, FontWeight = Microsoft.UI.Text.FontWeights.Bold, TextWrapping = TextWrapping.Wrap };
            if (isOwn) name.HorizontalAlignment = HorizontalAlignment.Right;
            name.SetResource(TextBlock.FontSizeProperty, "CfFontSm")
                .SetResource(TextBlock.LineHeightProperty, "CfLineSm")
                .SetResource(MarginProperty, "CfSpace1", space => new Thickness(0, 0, 0, (double)space))
                .SetBrush(TextBlock.ForegroundProperty, CfColor.Accent);
            parts.Children.Add(name);
        }
        if (message.Content is { } create)
        {
            parts.Children.Add(Content(create));
        }
        else if (message.Text.Length > 0)
        {
            // A tap selects the message, so the text cannot also be selected.
            var text = new TextBlock { Text = message.Text, TextWrapping = TextWrapping.Wrap, IsTextSelectionEnabled = state.IsSelected is null };
            parts.Children.Add(text.SetResource(TextBlock.FontSizeProperty, "CfFontMd").SetResource(TextBlock.LineHeightProperty, "CfLineMd")
                .SetBrush(TextBlock.ForegroundProperty, CfColor.Text));
        }
        if (message.Link is { } link)
        {
            parts.Children.Add(new HyperlinkButton
            {
                NavigateUri = link,
                Content = new TextBlock { Text = message.LinkLabel ?? link.OriginalString, TextWrapping = TextWrapping.Wrap },
                HorizontalAlignment = HorizontalAlignment.Left,
            });
        }
        if (Meta(message) is { } meta) parts.Children.Add(meta);

        Bubble = new Border { Child = parts };
        if (!isPlain)
        {
            Bubble.SetResource(Border.PaddingProperty, "CfChatBubblePadding").SetBrush(Border.BackgroundProperty, isOwn ? CfColor.AccentSoft : CfColor.SurfaceRaised)
                .SetResource(Border.CornerRadiusProperty, "CfRadiusXl", large =>
                {
                    var (wide, small) = ((CornerRadius)large, (CornerRadius)CfResources.Find(this, "CfRadiusSm"));
                    var (top, end, start) = (state.StartsGroup, state.EndsGroup && !isOwn, state.EndsGroup && isOwn);
                    // The corner next to the picture of the author is small.
                    return new CornerRadius(top ? wide.TopLeft : small.TopLeft, top ? wide.TopLeft : small.TopLeft,
                        end ? wide.TopLeft : small.TopLeft, start ? wide.TopLeft : small.TopLeft);
                });
        }
        var group = new Grid
        {
            MaxWidth = 608,
            HorizontalAlignment = isOwn ? HorizontalAlignment.Right : HorizontalAlignment.Left,
            Children = { Bubble },
        };
        // The star gives the bubble the rest of the width, so that its text wraps.
        if (thread!.Actions?.Invoke(message) is not { } actions) return group;
        group.SetResource(Grid.ColumnSpacingProperty, "CfSpace1");
        group.ColumnDefinitions.Add(new() { Width = isOwn ? GridLength.Auto : new(1, GridUnitType.Star) });
        group.ColumnDefinitions.Add(new() { Width = isOwn ? new(1, GridUnitType.Star) : GridLength.Auto });
        var side = new Border { Child = actions, VerticalAlignment = VerticalAlignment.Top };
        Grid.SetColumn(Bubble, isOwn ? 1 : 0);
        Grid.SetColumn(side, isOwn ? 0 : 1);
        group.Children.Add(side);
        return group;
    }

    /// <summary>The time and the status.</summary>
    StackPanel? Meta(CfChatMessage message)
    {
        var labels = thread!.Labels;
        var row = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Right };
        if (message.IsEdited) Add(labels.Edited);
        if (thread.TimeOf(message) is { Length: > 0 } time) Add(time);
        var hasFailed = message.Status == CfMessageStatus.Failed;
        if (message.Status != CfMessageStatus.None) Add(labels.Of(message.Status), hasFailed ? CfColor.Danger : CfColor.TextMuted);
        if (hasFailed && thread.CanRetry)
        {
            var text = new TextBlock { Text = labels.Retry, FontWeight = Microsoft.UI.Text.FontWeights.SemiBold, TextDecorations = TextDecorations.Underline };
            text.SetResource(TextBlock.FontSizeProperty, "CfFontXs").SetBrush(TextBlock.ForegroundProperty, CfColor.Accent);
            var retry = new Button { Style = (Style)Application.Current.Resources["CfChatRetryStyle"], Content = text };
            AutomationProperties.SetName(retry, labels.Retry);
            retry.Click += (_, _) => thread.Retry(message);
            row.Children.Add(retry);
        }
        if (row.Children.Count == 0) return null;
        return row.SetResource(StackPanel.SpacingProperty, "CfSpace2")
            .SetResource(MarginProperty, message.Content is null ? "CfSpace1" : "CfSpace2", space => new Thickness(0, (double)space, 0, 0));

        void Add(string text, CfColor color = CfColor.TextMuted)
        {
            var part = new TextBlock { Text = text, VerticalAlignment = VerticalAlignment.Center };
            row.Children.Add(part.SetResource(TextBlock.FontSizeProperty, "CfFontXs").SetResource(TextBlock.LineHeightProperty, "CfCodeBlockLabelLine")
                .SetBrush(TextBlock.ForegroundProperty, color));
        }
    }
}

/// <summary>The line about the people who write now.</summary>
public sealed partial class CfChatTyping : Grid
{
    readonly TextBlock label = new() { TextWrapping = TextWrapping.Wrap, VerticalAlignment = VerticalAlignment.Center };
    readonly StackPanel dots = new() { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
    readonly CfLoop loop;

    /// <summary>Creates the line.</summary>
    public CfChatTyping()
    {
        for (var index = 0; index < 3; index++)
        {
            var dot = new Ellipse();
            dots.Children.Add(dot.SetResource(WidthProperty, "CfDensityScale", scale => 4.8 * (double)scale)
                .SetResource(HeightProperty, "CfDensityScale", scale => 4.8 * (double)scale).SetBrush(Shape.FillProperty, CfColor.TextMuted));
        }
        dots.SetResource(StackPanel.SpacingProperty, "CfDensityScale", scale => 3.2 * (double)scale);
        label.SetResource(TextBlock.FontSizeProperty, "CfFontXs").SetResource(TextBlock.LineHeightProperty, "CfCodeBlockLabelLine")
            .SetBrush(TextBlock.ForegroundProperty, CfColor.TextMuted);
        ColumnDefinitions.Add(new() { Width = GridLength.Auto });
        ColumnDefinitions.Add(new());
        SetColumn(label, 1);
        Children.Add(dots);
        Children.Add(label);
        HorizontalAlignment = HorizontalAlignment.Left;
        this.SetResource(ColumnSpacingProperty, "CfSpace2").SetResource(CornerRadiusProperty, "CfChatPillRadius").SetResource(PaddingProperty, "CfChatPillPadding")
            .SetResource(MarginProperty, "CfSpace3", space => new Thickness(0, (double)space, 0, 0))
            .SetBrush(BackgroundProperty, CfColor.SurfaceRaised);
        Visibility = Visibility.Collapsed;
        loop = new(this, Fade);
    }

    internal string Text
    {
        get => label.Text;
        set
        {
            label.Text = value;
            Visibility = value.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
            loop.IsOn = value.Length > 0;
        }
    }

    /// <summary>The dots get weak one after the other.</summary>
    Storyboard Fade()
    {
        var storyboard = new Storyboard();
        for (var index = 0; index < dots.Children.Count; index++)
        {
            var start = 0.15 * index;
            CfLoop.Add(storyboard, dots.Children[index], "Opacity", (0, 1), (start, 1), (start + 0.45, 0.3), (start + 0.9, 1), (1.2, 1));
        }
        return storyboard;
    }
}
