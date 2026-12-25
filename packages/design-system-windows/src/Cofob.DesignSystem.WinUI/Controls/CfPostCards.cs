using System.Globalization;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;
using Windows.UI.Text;

namespace Cofob.DesignSystem;

/// <summary>An article or another page, for <see cref="CfPostCard"/>, <see cref="CfLatestPostCard"/>, and <see cref="CfSearchResultCard"/>.</summary>
public sealed partial class CfPost
{
    /// <summary>The title.</summary>
    public string Title { get; set; } = "";

    /// <summary>A short text about the page.</summary>
    public string Description { get; set; } = "";

    /// <summary>The date as text.</summary>
    public string Published { get; set; } = "";

    /// <summary>The date of the last change as text.</summary>
    public string Updated { get; set; } = "";

    /// <summary>The time to read the page, such as "4 min read".</summary>
    public string ReadingTime { get; set; } = "";

    /// <summary>The tags.</summary>
    public IList<string> Tags { get; set; } = new List<string>();

    /// <summary>A picture.</summary>
    public ImageSource? Image { get; set; }

    /// <summary>The text of the picture for assistive technology. Without it the picture is a decoration.</summary>
    public string ImageLabel { get; set; } = "";
}

/// <summary>The common part of the cards. The whole card is one link. Use NavigateUri, Click, or Command.</summary>
public abstract partial class CfPostLink : HyperlinkButton
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfPostLink), new(value, (target, _) => ((CfPostLink)target).Show()));

    /// <summary>The page.</summary>
    public static readonly DependencyProperty PostProperty = Register(nameof(Post), typeof(CfPost), null);

    /// <summary>The text before the date.</summary>
    public static readonly DependencyProperty PublishedLabelProperty = Register(nameof(PublishedLabel), typeof(string), "Published");

    /// <summary>The text before the date of the last change.</summary>
    public static readonly DependencyProperty UpdatedLabelProperty = Register(nameof(UpdatedLabel), typeof(string), "Updated");

    bool isPressed, isOver;

    /// <summary>Creates the card.</summary>
    private protected CfPostLink()
    {
        PointerEntered += (_, _) => Highlight(true);
        PointerExited += (_, _) => Highlight(false);
        GotFocus += (_, _) => Highlight(isOver);
        LostFocus += (_, _) => Highlight(isOver);
        RegisterPropertyChangedCallback(IsPressedProperty, (_, _) =>
        {
            isPressed = IsPressed;
            Highlight(isOver);
        });
    }

    /// <inheritdoc cref="PostProperty"/>
    public CfPost? Post { get => (CfPost?)GetValue(PostProperty); set => SetValue(PostProperty, value); }

    /// <inheritdoc cref="PublishedLabelProperty"/>
    public string PublishedLabel { get => (string)GetValue(PublishedLabelProperty); set => SetValue(PublishedLabelProperty, value); }

    /// <inheritdoc cref="UpdatedLabelProperty"/>
    public string UpdatedLabel { get => (string)GetValue(UpdatedLabelProperty); set => SetValue(UpdatedLabelProperty, value); }

    /// <summary>The background under the pointer and with the focus.</summary>
    private protected virtual CfColor ActiveSurface => CfColor.Surface;

    private protected TextBlock? TitleText { get; private set; }

    private protected abstract UIElement Create(CfPost post);

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Show();
    }

    private protected void Show()
    {
        if (GetTemplateChild("Root") is not Grid root) return;
        root.Children.Clear();
        TitleText = null;
        if (Post is { } post) root.Children.Add(Create(post));
    }

    void Highlight(bool over)
    {
        isOver = over;
        var isActive = over || isPressed || FocusState != FocusState.Unfocused;
        if (isActive)
        {
            this.SetBrush(BorderBrushProperty, CfColor.BorderStrong).SetBrush(BackgroundProperty, ActiveSurface);
        }
        else
        {
            this.ClearResource(BorderBrushProperty);
            this.ClearResource(BackgroundProperty);
        }
        // A click with the mouse gives the focus too, but only the keyboard shows it.
        TitleText?.TextDecorations = over || FocusState == FocusState.Keyboard ? TextDecorations.Underline : TextDecorations.None;
    }

    private protected TextBlock Title(CfPost post, bool isLarge = false) =>
        TitleText = new() { Text = post.Title, Style = Find(isLarge ? "CfPostTitleLargeStyle" : "CfPostTitleStyle") };

    private protected static Style Find(string name) => (Style)Application.Current.Resources[name];

    private protected static TextBlock Text(string text, CfSize size)
    {
        var block = new TextBlock { Text = text, Style = Find($"CfText{size}Style") };
        return block.SetBrush(TextBlock.ForegroundProperty, CfColor.TextMuted);
    }

    /// <summary>The dates and the reading time.</summary>
    private protected UIElement? Meta(CfPost post, CfSize size, bool hasDots)
    {
        var parts = ((string[])
        [
            post.Published.Length > 0 ? $"{PublishedLabel} {post.Published}" : "",
            post.Updated.Length > 0 ? $"{UpdatedLabel} {post.Updated}" : "",
            post.ReadingTime,
        ]).Where(part => part.Length > 0).ToArray();
        if (parts.Length == 0) return null;
        if (hasDots) return Text(string.Join(" · ", parts), size);
        var line = new CfInline { Gap = CfGap.Sm };
        foreach (var part in parts) line.Children.Add(Text(part, size));
        return line;
    }

    private protected static UIElement? Tags(CfPost post, string query = "")
    {
        if (post.Tags.Count == 0) return null;
        var line = new CfInline { Gap = CfGap.Sm };
        foreach (var tag in post.Tags)
        {
            // A tag with a mark in its text needs a text block.
            var text = new TextBlock { Text = tag };
            Cf.SetHighlight(text, query);
            line.Children.Add(new CfTag { Content = query.Length > 0 && tag.Contains(query, StringComparison.OrdinalIgnoreCase) ? text : tag });
        }
        return line;
    }

    private protected static StackPanel Column(string gap, params UIElement?[] parts)
    {
        var column = new StackPanel().SetResource(StackPanel.SpacingProperty, gap);
        foreach (var part in parts.OfType<UIElement>()) column.Children.Add(part);
        return column;
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfPostLink owner) : HyperlinkButtonAutomationPeer(owner)
    {
        protected override string GetNameCore() => AutomationProperties.GetName(owner) is { Length: > 0 } name ? name : owner.Post?.Title ?? "";
        protected override string GetFullDescriptionCore() => string.Join(". ", ((string[])[owner.Post?.Description ?? "", owner.Post?.ImageLabel ?? ""]).Where(text => text.Length > 0));
    }
}

/// <summary>A preview of an article in a list.</summary>
public sealed partial class CfPostCard : CfPostLink
{
    /// <summary>Creates the card.</summary>
    public CfPostCard() => DefaultStyleKey = typeof(CfPostCard);

    private protected override CfColor ActiveSurface => CfColor.SurfaceMuted;

    private protected override UIElement Create(CfPost post)
    {
        var description = post.Description.Length > 0 ? Text(post.Description, CfSize.Md) : null;
        var content = Column("CfSpace3", Meta(post, CfSize.Sm, false), Title(post, true), description, Tags(post));
        return new CfPostColumns(new() { Children = { content } }, post.Image, 256, true);
    }
}

/// <summary>A large link to the newest article.</summary>
public sealed partial class CfLatestPostCard : CfPostLink
{
    static DependencyProperty Register(string name, string value) =>
        DependencyProperty.Register(name, typeof(string), typeof(CfLatestPostCard), new(value, (target, _) => ((CfLatestPostCard)target).Show()));

    /// <summary>The short text over the title.</summary>
    public static readonly DependencyProperty EyebrowProperty = Register(nameof(Eyebrow), "Latest post");

    /// <summary>The text at the end.</summary>
    public static readonly DependencyProperty ReadLabelProperty = Register(nameof(ReadLabel), "Read article");

    /// <summary>Creates the card.</summary>
    public CfLatestPostCard() => DefaultStyleKey = typeof(CfLatestPostCard);

    /// <inheritdoc cref="EyebrowProperty"/>
    public string Eyebrow { get => (string)GetValue(EyebrowProperty); set => SetValue(EyebrowProperty, value); }

    /// <inheritdoc cref="ReadLabelProperty"/>
    public string ReadLabel { get => (string)GetValue(ReadLabelProperty); set => SetValue(ReadLabelProperty, value); }

    private protected override UIElement Create(CfPost post)
    {
        var eyebrow = Text(Eyebrow.ToUpper(CultureInfo.CurrentCulture), CfSize.Xs).SetBrush(TextBlock.ForegroundProperty, CfColor.Accent);
        (eyebrow.FontWeight, eyebrow.CharacterSpacing) = (FontWeights.Bold, 80);
        AutomationProperties.SetName(eyebrow, Eyebrow);
        eyebrow.SetResource(MarginProperty, "CfSpace2", space => new Thickness(0, 0, 0, (double)space));
        var content = Column("CfSpace0", eyebrow, Title(post));
        if (post.Description.Length > 0)
        {
            var description = Text(post.Description, CfSize.Sm);
            description.MaxLines = 3;
            Add(description, "CfSpace2");
        }
        if (Meta(post, CfSize.Xs, true) is FrameworkElement meta) Add(meta, "CfSpace3");
        var read = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 4 };
        var label = Text(ReadLabel, CfSize.Md).SetBrush(TextBlock.ForegroundProperty, CfColor.Accent);
        label.FontWeight = FontWeights.SemiBold;
        read.Children.Add(label);
        var arrow = new FontIcon { Glyph = "\uE72A", FontSize = 12, MirroredWhenRightToLeft = true }.SetBrush(IconElement.ForegroundProperty, CfColor.Accent);
        AutomationProperties.SetAccessibilityView(arrow, AccessibilityView.Raw);
        read.Children.Add(arrow);
        read.VerticalAlignment = VerticalAlignment.Bottom;
        read.SetResource(MarginProperty, "CfSpace3", value => new Thickness(0, (double)value, 0, 0));
        Grid.SetRow(read, 1);
        // Next to a picture, the last line is at the bottom.
        var parts = new Grid { RowDefinitions = { new() { Height = GridLength.Auto }, new() }, Children = { content, read } };
        return new CfPostColumns(parts, post.Image, 288, false);

        void Add(FrameworkElement part, string space) =>
            content.Children.Add(part.SetResource(MarginProperty, space, value => new Thickness(0, (double)value, 0, 0)));
    }
}

/// <summary>A result of a search with marks on the words of the query.</summary>
public sealed partial class CfSearchResultCard : CfPostLink
{
    /// <summary>The text that has marks in the title, the description, and the tags.</summary>
    public static readonly DependencyProperty QueryProperty = DependencyProperty.Register(
        nameof(Query), typeof(string), typeof(CfSearchResultCard), new("", (target, _) => ((CfSearchResultCard)target).Show()));

    /// <summary>Creates the card.</summary>
    public CfSearchResultCard() => DefaultStyleKey = typeof(CfSearchResultCard);

    /// <inheritdoc cref="QueryProperty"/>
    public string Query { get => (string)GetValue(QueryProperty); set => SetValue(QueryProperty, value ?? ""); }

    private protected override UIElement Create(CfPost post)
    {
        var title = Title(post);
        Cf.SetHighlight(title, Query);
        TextBlock? description = null;
        if (post.Description.Length > 0)
        {
            description = Text(post.Description, CfSize.Sm);
            Cf.SetHighlight(description, Query);
        }
        return Column("CfSpace2", Meta(post, CfSize.Xs, true), title, description, Tags(post, Query))
            .SetResource(StackPanel.PaddingProperty, "CfCardPadding");
    }
}

/// <summary>The picture is next to the content if there is space for two columns, or over or under it.</summary>
sealed partial class CfPostColumns : Panel
{
    readonly Grid content;
    readonly Image? picture;
    readonly double narrow;
    readonly bool isPictureFirst;

    public CfPostColumns(Grid content, ImageSource? source, double narrow, bool isPictureFirst)
    {
        (this.content, this.narrow, this.isPictureFirst) = (content, narrow, isPictureFirst);
        Children.Add(content);
        if (source is null) return;
        picture = new() { Source = source, Stretch = Stretch.UniformToFill, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
        AutomationProperties.SetAccessibilityView(picture, AccessibilityView.Raw);
        Children.Add(new Grid { Children = { picture } });
        picture.ImageOpened += (_, _) => InvalidateMeasure();
    }

    bool HasColumns(double width) => picture is not null && width >= narrow * 2;

    (double Text, double Picture) Heights(double width)
    {
        if (picture is null) return (content.DesiredSize.Height, 0);
        var least = CfResources.Number(this, "CfPostPictureHeight");
        if (HasColumns(width)) return (content.DesiredSize.Height, Math.Max(least, content.DesiredSize.Height));
        var natural = picture.Source is Microsoft.UI.Xaml.Media.Imaging.BitmapSource { PixelWidth: > 0 } source ? width * source.PixelHeight / source.PixelWidth : least;
        return (content.DesiredSize.Height, Math.Max(least, natural));
    }

    protected override Size MeasureOverride(Size available)
    {
        var width = double.IsFinite(available.Width) ? available.Width : narrow * 2;
        var part = HasColumns(width) ? width / 2 : width;
        var side = Math.Round(Math.Clamp(width * 0.04, CfResources.Number(this, "CfSpace4"), CfResources.Number(this, "CfSpace6")));
        content.Padding = new(side);
        content.Measure(new(part, double.PositiveInfinity));
        var (text, image) = Heights(width);
        if (picture is not null) Children[1].Measure(new(part, image));
        return new(width, HasColumns(width) ? Math.Max(text, image) : text + image);
    }

    protected override Size ArrangeOverride(Size size)
    {
        var (text, image) = Heights(size.Width);
        if (HasColumns(size.Width))
        {
            var half = size.Width / 2;
            // The text of a card in a list is in the middle of the picture.
            content.Arrange(new(isPictureFirst ? half : 0, isPictureFirst ? (size.Height - text) / 2 : 0, half, isPictureFirst ? text : size.Height));
            Place(new(isPictureFirst ? 0 : half, 0, half, size.Height));
        }
        else
        {
            content.Arrange(new(0, isPictureFirst ? image : 0, size.Width, text));
            Place(new(0, isPictureFirst ? 0 : text, size.Width, image));
        }
        return size;

        void Place(Rect place)
        {
            if (picture is null) return;
            Children[1].Arrange(place);
            Children[1].Clip = new RectangleGeometry { Rect = new(0, 0, place.Width, place.Height) };
        }
    }
}
