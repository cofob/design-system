using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>
/// A picture with the size of the text around it. Put it in an InlineUIContainer of a RichTextBlock, or next to a TextBlock
/// with the same FontSize. AutomationProperties.Name is its text. Without a name it is a decoration.
/// </summary>
public sealed partial class CfInlineEmoji : Panel
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfInlineEmoji), new(value, (target, _) => ((CfInlineEmoji)target).Show()));

    /// <summary>The address of the picture.</summary>
    public static readonly DependencyProperty SourceProperty = Register(nameof(Source), typeof(Uri), null);

    /// <summary>Shows a picture of one color in the color of the text.</summary>
    public static readonly DependencyProperty IsRepaintedProperty = Register(nameof(IsRepainted), typeof(bool), false);

    /// <summary>The size of the text. Without it, the emoji takes the size of the text block around it.</summary>
    public static readonly DependencyProperty FontSizeProperty = Register(nameof(FontSize), typeof(double), double.NaN);

    /// <summary>Creates the emoji.</summary>
    public CfInlineEmoji() => Loaded += (_, _) =>
    {
        Show();
        InvalidateMeasure();
    };

    /// <inheritdoc cref="SourceProperty"/>
    public Uri? Source { get => (Uri?)GetValue(SourceProperty); set => SetValue(SourceProperty, value); }

    /// <inheritdoc cref="IsRepaintedProperty"/>
    public bool IsRepainted { get => (bool)GetValue(IsRepaintedProperty); set => SetValue(IsRepaintedProperty, value); }

    /// <inheritdoc cref="FontSizeProperty"/>
    public double FontSize { get => (double)GetValue(FontSizeProperty); set => SetValue(FontSizeProperty, value); }

    double TextSize => double.IsNaN(FontSize)
        ? TextParent() switch { RichTextBlock text => text.FontSize, Control control => control.FontSize, _ => CfResources.Number(this, "CfFontMd") }
        : FontSize;

    FrameworkElement? TextParent()
    {
        var parent = VisualTreeHelper.GetParent(this);
        while (parent is not (null or RichTextBlock or Control)) parent = VisualTreeHelper.GetParent(parent);
        return parent as FrameworkElement;
    }

    void Show()
    {
        Children.Clear();
        if (Source is null) return;
        if (IsRepainted)
        {
            var icon = new BitmapIcon { UriSource = Source, ShowAsMonochrome = true };
            // The icon has no text color of its own in a text.
            if (TextParent() is RichTextBlock { Foreground: { } color }) icon.Foreground = color;
            Children.Add(icon);
        }
        else
        {
            Children.Add(new Image { Source = new BitmapImage(Source) { DecodePixelType = DecodePixelType.Logical, DecodePixelHeight = (int)Math.Ceiling(TextSize * 2.5) }, Stretch = Stretch.Uniform });
        }
        AutomationProperties.SetAccessibilityView(Children[0], AccessibilityView.Raw);
        InvalidateMeasure();
    }

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var size = Math.Round(TextSize * 1.25, 1);
        foreach (var child in Children) child.Measure(new(size, size));
        // A RichTextBlock puts the bottom of an element on the line of the text.
        Margin = VisualTreeHelper.GetParent(this) is RichTextBlock ? new(0, 0, 0, -Math.Round(TextSize * 0.2, 1)) : default;
        return new(size, size);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        foreach (var child in Children) child.Arrange(new(0, 0, size.Width, size.Height));
        return size;
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfInlineEmoji owner) : FrameworkElementAutomationPeer(owner)
    {
        bool HasName => AutomationProperties.GetName(owner).Length > 0;
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Image;
        protected override bool IsControlElementCore() => HasName;
        protected override bool IsContentElementCore() => HasName;
    }
}
