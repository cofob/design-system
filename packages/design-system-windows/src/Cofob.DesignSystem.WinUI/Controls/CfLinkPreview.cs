using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;
using Windows.UI.Text;

namespace Cofob.DesignSystem;

/// <summary>
/// The title, the text, and the picture of a linked page. The whole card is one link. Use NavigateUri, Click, or Command.
/// </summary>
public sealed partial class CfLinkPreview : HyperlinkButton
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfLinkPreview), new(value, (target, _) => ((CfLinkPreview)target).Update()));

    /// <summary>The title of the page.</summary>
    public static readonly DependencyProperty TitleProperty = Register(nameof(Title), typeof(string), "");

    /// <summary>A short text about the page. The card shows two lines of it.</summary>
    public static readonly DependencyProperty DescriptionProperty = Register(nameof(Description), typeof(string), "");

    /// <summary>The name of the website.</summary>
    public static readonly DependencyProperty SiteProperty = Register(nameof(Site), typeof(string), "");

    /// <summary>A picture that is twice as wide as high.</summary>
    public static readonly DependencyProperty SourceProperty = Register(nameof(Source), typeof(ImageSource), null);

    /// <summary>Creates the card.</summary>
    public CfLinkPreview()
    {
        DefaultStyleKey = typeof(CfLinkPreview);
        PointerEntered += (_, _) => Highlight(true);
        PointerExited += (_, _) => Highlight(false);
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public string Title { get => (string)GetValue(TitleProperty); set => SetValue(TitleProperty, value); }
    public string Description { get => (string)GetValue(DescriptionProperty); set => SetValue(DescriptionProperty, value); }
    public string Site { get => (string)GetValue(SiteProperty); set => SetValue(SiteProperty, value); }
    public ImageSource? Source { get => (ImageSource?)GetValue(SourceProperty); set => SetValue(SourceProperty, value); }
#pragma warning restore CS1591

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        if (GetTemplateChild("Media") is FrameworkElement media) media.Height = (double.IsFinite(available.Width) ? Math.Min(available.Width, MaxWidth) : MaxWidth) / 2;
        return base.MeasureOverride(available);
    }

    void Highlight(bool isOver)
    {
        if (isOver) this.SetBrush(BorderBrushProperty, CfColor.BorderStrong);
        else this.ClearResource(BorderBrushProperty);
        if (GetTemplateChild("TitleText") is TextBlock title) title.TextDecorations = isOver ? TextDecorations.Underline : TextDecorations.None;
    }

    void Update()
    {
        if (GetTemplateChild("Picture") is not Image picture) return;
        picture.Source = Source;
        ((UIElement)GetTemplateChild("Media")).Visibility = Source is null ? Visibility.Collapsed : Visibility.Visible;
        Show("TitleText", Title);
        Show("DescriptionText", Description);
        Show("SiteText", Site);

        void Show(string part, string text)
        {
            var block = (TextBlock)GetTemplateChild(part);
            block.Text = text;
            block.Visibility = text.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
        }
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfLinkPreview owner) : HyperlinkButtonAutomationPeer(owner)
    {
        protected override string GetNameCore() => AutomationProperties.GetName(owner) is { Length: > 0 } name ? name
            : string.Join(", ", ((string[])[owner.Title, owner.Description, owner.Site]).Where(text => text.Length > 0));
    }
}
