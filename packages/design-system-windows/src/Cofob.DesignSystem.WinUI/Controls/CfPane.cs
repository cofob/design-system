using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>A part of an application that fills its space. The bar and the footer stay visible while the content scrolls.</summary>
public sealed partial class CfPane : ContentControl
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfPane), new(value, (target, _) => ((CfPane)target).Update()));

    /// <summary>The name of the pane.</summary>
    public static readonly DependencyProperty TitleProperty = Register(nameof(Title), typeof(string), "");

    /// <summary>A short text under the title.</summary>
    public static readonly DependencyProperty DescriptionProperty = Register(nameof(Description), typeof(string), "");

    /// <summary>The level of the title for assistive technology, from 1 to 6.</summary>
    public static readonly DependencyProperty HeadingLevelProperty = Register(nameof(HeadingLevel), typeof(int), 2);

    /// <summary>A picture before the title.</summary>
    public static readonly DependencyProperty LeadingProperty = Register(nameof(Leading), typeof(object), null);

    /// <summary>Fields in the bar. They fill the space between the title and the actions.</summary>
    public static readonly DependencyProperty ToolbarProperty = Register(nameof(Toolbar), typeof(object), null);

    /// <summary>Buttons at the end of the bar.</summary>
    public static readonly DependencyProperty ActionsProperty = Register(nameof(Actions), typeof(object), null);

    /// <summary>The part under the content. A CfStatusBar fills it to its edges.</summary>
    public static readonly DependencyProperty FooterProperty = Register(nameof(Footer), typeof(object), null);

    /// <summary>The pane scrolls its content. Turn it off for content that scrolls itself.</summary>
    public static readonly DependencyProperty IsScrollableProperty = Register(nameof(IsScrollable), typeof(bool), true);

    /// <summary>Creates the pane.</summary>
    public CfPane() => DefaultStyleKey = typeof(CfPane);

    /// <inheritdoc cref="TitleProperty"/>
    public string Title { get => (string)GetValue(TitleProperty); set => SetValue(TitleProperty, value); }

    /// <inheritdoc cref="DescriptionProperty"/>
    public string Description { get => (string)GetValue(DescriptionProperty); set => SetValue(DescriptionProperty, value); }

    /// <inheritdoc cref="HeadingLevelProperty"/>
    public int HeadingLevel { get => (int)GetValue(HeadingLevelProperty); set => SetValue(HeadingLevelProperty, value); }

    /// <inheritdoc cref="LeadingProperty"/>
    public object? Leading { get => GetValue(LeadingProperty); set => SetValue(LeadingProperty, value); }

    /// <inheritdoc cref="ToolbarProperty"/>
    public object? Toolbar { get => GetValue(ToolbarProperty); set => SetValue(ToolbarProperty, value); }

    /// <inheritdoc cref="ActionsProperty"/>
    public object? Actions { get => GetValue(ActionsProperty); set => SetValue(ActionsProperty, value); }

    /// <inheritdoc cref="FooterProperty"/>
    public object? Footer { get => GetValue(FooterProperty); set => SetValue(FooterProperty, value); }

    /// <inheritdoc cref="IsScrollableProperty"/>
    public bool IsScrollable { get => (bool)GetValue(IsScrollableProperty); set => SetValue(IsScrollableProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Title);

    void Update()
    {
        if (GetTemplateChild("Bar") is not Border bar) return;
        var title = (TextBlock)GetTemplateChild("TitleText");
        title.Text = Title;
        title.Visibility = Show(Title.Length > 0);
        title.SetResource(TextBlock.FontSizeProperty, Description.Length > 0 ? "CfFontMd" : "CfFontSm");
        AutomationProperties.SetHeadingLevel(title, (AutomationHeadingLevel)Math.Clamp(HeadingLevel, 0, 9));
        var description = (TextBlock)GetTemplateChild("DescriptionText");
        description.Text = Description;
        description.Visibility = Show(Description.Length > 0);
        ((UIElement)GetTemplateChild("Heading")).Visibility = Show(Title.Length > 0 || Description.Length > 0);
        bar.Visibility = Show(Title.Length > 0 || Leading is not null || Toolbar is not null || Actions is not null);

        var scroller = (ScrollViewer)GetTemplateChild("Scroller");
        scroller.VerticalScrollMode = IsScrollable ? ScrollMode.Auto : ScrollMode.Disabled;
        scroller.VerticalScrollBarVisibility = IsScrollable ? ScrollBarVisibility.Auto : ScrollBarVisibility.Disabled;

        var footer = (Border)GetTemplateChild("FooterPart");
        footer.Visibility = Show(Footer is not null);
        footer.BorderThickness = Footer is CfStatusBar or CfActionBar ? default : new(0, 1, 0, 0);
        if (Footer is CfStatusBar or CfActionBar)
        {
            footer.ClearResource(Border.PaddingProperty);
            footer.Padding = default;
        }
        else footer.SetResource(Border.PaddingProperty, "CfSpace2", space => new Thickness((double)space));

        static Visibility Show(bool value) => value ? Visibility.Visible : Visibility.Collapsed;
    }
}

/// <summary>The bar of a pane: a picture, the title, the fields, and the actions. The fields fill the space.</summary>
public sealed partial class CfPaneBar : Panel
{
    double Space => CfResources.Number(this, "CfSpace2");

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        double used = 0, height = 0;
        // The fields and the title get what the other parts leave.
        foreach (var index in (int[])[0, 3, 2, 1])
        {
            Children[index].Measure(new(Math.Max(0, available.Width - used), available.Height));
            var size = Children[index].DesiredSize;
            if (size.Width > 0) used += size.Width + Space;
            height = Math.Max(height, size.Height);
        }
        return new(Math.Min(available.Width, Math.Max(0, used - Space)), height);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var width = Children.Select(child => child.DesiredSize.Width).ToArray();
        var grows = width[2] > 0 ? 2 : 1;
        width[grows] = Math.Max(0, size.Width - width.Where((value, index) => index != grows && value > 0).Sum(value => value + Space));
        double left = 0;
        for (var index = 0; index < width.Length; index++)
        {
            Children[index].Arrange(new(left, 0, width[index], size.Height));
            if (width[index] > 0) left += width[index] + Space;
        }
        return size;
    }
}

/// <summary>Short facts in one line at the bottom of an application. Items without enough space are not visible.</summary>
[ContentProperty(Name = nameof(Children))]
public sealed partial class CfStatusBar : Control
{
    /// <summary>Items at the end of the line.</summary>
    public static readonly DependencyProperty EndProperty = DependencyProperty.Register(
        nameof(End), typeof(object), typeof(CfStatusBar), new(null));

    readonly CfLinePanel items = new();

    /// <summary>Creates the bar.</summary>
    public CfStatusBar() => DefaultStyleKey = typeof(CfStatusBar);

    /// <summary>The items at the start.</summary>
    public UIElementCollection Children => items.Children;

    /// <inheritdoc cref="EndProperty"/>
    public object? End { get => GetValue(EndProperty); set => SetValue(EndProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        if (GetTemplateChild("Start") is Border start) start.Child = items;
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, null, AutomationControlType.StatusBar);
}

/// <summary>One line. An item that does not fit is not visible, but the first one always is.</summary>
sealed partial class CfLinePanel : Panel
{
    int visible;

    double Space => CfResources.Number(this, "CfSpace4");

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        double width = 0, height = 0;
        visible = 0;
        var fits = true;
        foreach (var child in Children)
        {
            // The other controls have the size of the running text.
            if (child is CfStatusIndicator indicator && indicator.ReadLocalValue(Control.FontSizeProperty) == DependencyProperty.UnsetValue)
            {
                indicator.SetResource(Control.FontSizeProperty, "CfFontXs");
            }
            child.Measure(available);
            var next = width + (visible > 0 ? Space : 0) + child.DesiredSize.Width;
            fits &= visible == 0 || next <= available.Width + 0.5;
            if (!fits) continue;
            visible++;
            width = next;
            height = Math.Max(height, child.DesiredSize.Height);
        }
        return new(width, height);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        Clip = new RectangleGeometry { Rect = new(0, 0, size.Width, size.Height) };
        double left = 0;
        for (var index = 0; index < Children.Count; index++)
        {
            var child = Children[index];
            // The rest is under the line and outside the clip.
            var top = index < visible ? (size.Height - child.DesiredSize.Height) / 2 : size.Height + 1;
            child.Arrange(new(index < visible ? left : 0, top, child.DesiredSize.Width, child.DesiredSize.Height));
            left += child.DesiredSize.Width + Space;
        }
        return size;
    }
}

/// <summary>
/// The buttons of a form or a page, with a text at the start. Put it under the ScrollViewer, so that it stays visible.
/// </summary>
public sealed partial class CfActionBar : ContentControl
{
    /// <summary>The buttons at the end.</summary>
    public static readonly DependencyProperty ActionsProperty = DependencyProperty.Register(
        nameof(Actions), typeof(object), typeof(CfActionBar), new(null));

    /// <summary>Creates the bar.</summary>
    public CfActionBar() => DefaultStyleKey = typeof(CfActionBar);

    /// <inheritdoc cref="ActionsProperty"/>
    public object? Actions { get => GetValue(ActionsProperty); set => SetValue(ActionsProperty, value); }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this);
}
