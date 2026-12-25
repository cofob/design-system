using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem;

/// <summary>The surface of a card.</summary>
public enum CfCardVariant
{
    /// <summary>A border and a raised surface.</summary>
    Default,

    /// <summary>A shadow without a border.</summary>
    Elevated,

    /// <summary>A strong border without a surface.</summary>
    Outlined,
}

/// <summary>
/// A surface for one group of content. For a card that opens something, use a Button or a HyperlinkButton with
/// <c>CfCardButtonStyle</c>.
/// </summary>
public sealed partial class CfCard : ContentControl
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfCard), new(value, (target, _) => ((CfCard)target).Update()));

    /// <summary>The surface.</summary>
    public static readonly DependencyProperty VariantProperty = Register(nameof(Variant), typeof(CfCardVariant), CfCardVariant.Default);

    /// <summary>The space inside the card: None, Sm, Md, or Lg.</summary>
    public static readonly DependencyProperty InsetProperty = Register(nameof(Inset), typeof(CfGap), CfGap.Md);

    /// <summary>The part over the content.</summary>
    public static readonly DependencyProperty HeaderProperty = Register(nameof(Header), typeof(object), null);

    /// <summary>The part under the content.</summary>
    public static readonly DependencyProperty FooterProperty = Register(nameof(Footer), typeof(object), null);

    /// <summary>Creates the card.</summary>
    public CfCard() => DefaultStyleKey = typeof(CfCard);

    /// <inheritdoc cref="VariantProperty"/>
    public CfCardVariant Variant { get => (CfCardVariant)GetValue(VariantProperty); set => SetValue(VariantProperty, value); }

    /// <inheritdoc cref="InsetProperty"/>
    public CfGap Inset { get => (CfGap)GetValue(InsetProperty); set => SetValue(InsetProperty, value); }

    /// <inheritdoc cref="HeaderProperty"/>
    public object? Header { get => GetValue(HeaderProperty); set => SetValue(HeaderProperty, value); }

    /// <inheritdoc cref="FooterProperty"/>
    public object? Footer { get => GetValue(FooterProperty); set => SetValue(FooterProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this);

    void Update()
    {
        if (GetTemplateChild("Root") is not Grid root) return;
        VisualStateManager.GoToState(this, Variant.ToString(), false);
        var key = Inset switch
        {
            CfGap.None => "CfSpace0",
            CfGap.Xs or CfGap.Sm => "CfSpace3",
            CfGap.Md => "CfSpace5",
            _ => "CfSpace8",
        };
        root.SetResource(Grid.PaddingProperty, key, space => new Thickness((double)space));
        ((FrameworkElement)GetTemplateChild("HeaderPart")).SetResource(MarginProperty, key, space => new Thickness(0, 0, 0, (double)space));
        ((FrameworkElement)GetTemplateChild("FooterPart")).SetResource(MarginProperty, key, space => new Thickness(0, (double)space, 0, 0));
    }
}

/// <summary>Says that there is no content, and what a person can do.</summary>
public sealed partial class CfEmptyState : ContentControl
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfEmptyState), new(value));

    /// <summary>An icon over the title.</summary>
    public static readonly DependencyProperty IconProperty = Register(nameof(Icon), typeof(IconElement), null);

    /// <summary>What is empty.</summary>
    public static readonly DependencyProperty TitleProperty = Register(nameof(Title), typeof(string), "");

    /// <summary>When there will be content.</summary>
    public static readonly DependencyProperty DescriptionProperty = Register(nameof(Description), typeof(string), "");

    /// <summary>A button under the texts.</summary>
    public static readonly DependencyProperty ActionProperty = Register(nameof(Action), typeof(object), null);

    /// <summary>Creates the state.</summary>
    public CfEmptyState() => DefaultStyleKey = typeof(CfEmptyState);

    /// <inheritdoc cref="IconProperty"/>
    public IconElement? Icon { get => (IconElement?)GetValue(IconProperty); set => SetValue(IconProperty, value); }

    /// <inheritdoc cref="TitleProperty"/>
    public string Title { get => (string)GetValue(TitleProperty); set => SetValue(TitleProperty, value); }

    /// <inheritdoc cref="DescriptionProperty"/>
    public string Description { get => (string)GetValue(DescriptionProperty); set => SetValue(DescriptionProperty, value); }

    /// <inheritdoc cref="ActionProperty"/>
    public object? Action { get => GetValue(ActionProperty); set => SetValue(ActionProperty, value); }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Title);
}
