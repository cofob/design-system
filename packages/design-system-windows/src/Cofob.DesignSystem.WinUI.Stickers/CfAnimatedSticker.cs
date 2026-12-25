using System.Diagnostics;
using System.Runtime.InteropServices.WindowsRuntime;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;
using SkiaSharp;
using Windows.Foundation;
using Windows.UI.ViewManagement;

namespace Cofob.DesignSystem;

/// <summary>When a sticker moves.</summary>
public enum CfStickerPlayback
{
    /// <summary>
    /// While it is visible, if Windows shows animations and <see cref="CfAnimatedStickers.IsEnabled"/> is set.
    /// </summary>
    Auto,

    /// <summary>Never. It shows the first frame.</summary>
    Static,
}

/// <summary>The common part of <see cref="CfAnimatedSticker"/> and <see cref="CfAnimatedEmoji"/>.</summary>
public abstract partial class CfAnimatedPicture : Panel
{
    static readonly UISettings settings = new();
    static readonly TimeSpan frameTime = TimeSpan.FromSeconds(1 / 30d);

    /// <summary>Registers a property. A change starts the picture again.</summary>
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfAnimatedPicture), new(value, (target, _) => ((CfAnimatedPicture)target).Restart()));

    /// <summary>
    /// The address of the animation: a TGS file or an animated WebP file. Windows cannot show WebM files with a transparent
    /// background.
    /// </summary>
    public static readonly DependencyProperty SourceProperty = Register(nameof(Source), typeof(Uri), null);

    /// <summary>The address of a picture that is visible until the animation is there, and when it does not play.</summary>
    public static readonly DependencyProperty FirstFrameSourceProperty = Register(nameof(FirstFrameSource), typeof(Uri), null);

    /// <summary>When the picture moves.</summary>
    public static readonly DependencyProperty PlaybackProperty = Register(nameof(Playback), typeof(CfStickerPlayback), CfStickerPlayback.Auto);

    readonly Image image = new() { Stretch = Stretch.Fill };
    CancellationTokenSource? run;
    bool isVisible = true;
    Size drawn;
    double scale;

    private protected CfAnimatedPicture()
    {
        AutomationProperties.SetAccessibilityView(image, AccessibilityView.Raw);
        Children.Add(image);
        Loaded += (_, _) =>
        {
            // An element that moves in the tree can load twice.
            Stop();
            CfAnimatedStickers.IsEnabledChanged += OnEnabledChanged;
            XamlRoot.Changed += OnRootChanged;
            Restart();
        };
        Unloaded += (_, _) => Stop();
        SizeChanged += (_, args) =>
        {
            if (args.NewSize != drawn) Restart();
        };
        ActualThemeChanged += (_, _) => Restart();
        EffectiveViewportChanged += (_, args) =>
        {
            if (ActualWidth == 0) return;
            var visible = new Rect(0, 0, ActualWidth, ActualHeight);
            visible.Intersect(args.EffectiveViewport);
            if (visible.IsEmpty == !isVisible) return;
            isVisible = !visible.IsEmpty;
            Restart();
        };
    }

    /// <inheritdoc cref="SourceProperty"/>
    public Uri? Source { get => (Uri?)GetValue(SourceProperty); set => SetValue(SourceProperty, value); }

    /// <inheritdoc cref="FirstFrameSourceProperty"/>
    public Uri? FirstFrameSource { get => (Uri?)GetValue(FirstFrameSourceProperty); set => SetValue(FirstFrameSourceProperty, value); }

    /// <inheritdoc cref="PlaybackProperty"/>
    public CfStickerPlayback Playback { get => (CfStickerPlayback)GetValue(PlaybackProperty); set => SetValue(PlaybackProperty, value); }

    /// <summary>For tests: the setting of Windows.</summary>
    internal static bool? HasAnimations { get; set; }

    /// <summary>The number of frames that the picture showed.</summary>
    internal int FrameCount { get; private set; }

    /// <summary>The pixels of the last frame.</summary>
    internal WriteableBitmap? Bitmap => image.Source as WriteableBitmap;

    /// <summary>A color for the whole picture, or null for its own colors.</summary>
    private protected virtual SKColor? Tint => null;

    /// <summary>The first frame is there, or it is gone.</summary>
    private protected virtual void OnShown(bool isShown)
    {
    }

    void Stop()
    {
        CfAnimatedStickers.IsEnabledChanged -= OnEnabledChanged;
        XamlRoot?.Changed -= OnRootChanged;
        run?.Cancel();
    }

    private protected void Restart()
    {
        run?.Cancel();
        // A picture outside the visible part keeps its last frame.
        if (!IsLoaded || !isVisible || ActualWidth == 0 || ActualHeight == 0) return;
        run = new();
        (drawn, scale) = (new(ActualWidth, ActualHeight), XamlRoot.RasterizationScale);
        Run(run.Token);
    }

    void OnEnabledChanged(object? sender, EventArgs args) => Restart();

    void OnRootChanged(XamlRoot sender, XamlRootChangedEventArgs args)
    {
        if (!IsLoaded) return;
        InvalidateMeasure();
        if (sender.RasterizationScale != scale) Restart();
    }

    async void Run(CancellationToken token)
    {
        var pixels = new SKBitmap(new SKImageInfo(
            Math.Clamp((int)Math.Ceiling(ActualWidth * scale), 1, 2048), Math.Clamp((int)Math.Ceiling(ActualHeight * scale), 1, 2048),
            SKColorType.Bgra8888, SKAlphaType.Premul));
        StickerImage? current = null;
        try
        {
            // The element first learns if it is visible, and several changes make only one start.
            await Task.Delay(1, token);
            var plays = Playback == CfStickerPlayback.Auto && CfAnimatedStickers.IsEnabled && (HasAnimations ?? settings.AnimationsEnabled);
            var isShown = false;
            foreach (var address in (Uri?[])[FirstFrameSource, plays || FirstFrameSource is null ? Source : null])
            {
                if (address is null || await Load(address, token) is not { } next) continue;
                current?.Dispose();
                current = next;
                isShown |= await Show(next, pixels, TimeSpan.Zero, token);
            }
            // The first frame can be missing on the server.
            if (!isShown && !plays && FirstFrameSource is not null && Source is { } source && await Load(source, token) is { } animation)
            {
                current = animation;
                isShown = await Show(animation, pixels, TimeSpan.Zero, token);
            }
            if (!isShown)
            {
                image.Source = null;
                OnShown(false);
            }
            if (!plays || !isShown || current is not { Duration.Ticks: > 0 }) return;
            var clock = Stopwatch.StartNew();
            while (true)
            {
                var start = clock.Elapsed;
                await Show(current, pixels, start, token);
                var rest = frameTime - (clock.Elapsed - start);
                await Task.Delay(XamlRoot is { IsHostVisible: false } ? TimeSpan.FromSeconds(0.5) : rest > TimeSpan.FromMilliseconds(1) ? rest : TimeSpan.FromMilliseconds(1), token);
            }
        }
        catch (OperationCanceledException)
        {
        }
        catch (Exception error)
        {
            // An error of the file or of the graphics card must not end the application. The last good frame stays.
            Debug.WriteLine($"Sticker {Source}: {error.Message}");
        }
        finally
        {
            current?.Dispose();
            pixels.Dispose();
        }
    }

    /// <summary>The picture, or null after an error. The element then keeps what it has.</summary>
    static async Task<StickerImage?> Load(Uri address, CancellationToken token)
    {
        try
        {
            var bytes = await CfAnimatedStickers.Load(address, token);
            token.ThrowIfCancellationRequested();
            return await Task.Run(() => StickerImage.Read(bytes));
        }
        catch (Exception error) when (!token.IsCancellationRequested)
        {
            Debug.WriteLine($"No sticker from {address}: {error.Message}");
            return null;
        }
    }

    async Task<bool> Show(StickerImage next, SKBitmap pixels, TimeSpan time, CancellationToken token)
    {
        var color = Tint;
        // The task always ends before the bitmap and the picture go away.
        if (!await Task.Run(() => next.Draw(pixels, time, color))) return true;
        token.ThrowIfCancellationRequested();
        if (Bitmap is not { } bitmap || bitmap.PixelWidth != pixels.Width || bitmap.PixelHeight != pixels.Height)
        {
            image.Source = bitmap = new(pixels.Width, pixels.Height);
        }
        using (var stream = bitmap.PixelBuffer.AsStream()) stream.Write(pixels.GetPixelSpan());
        bitmap.Invalidate();
        if (FrameCount++ == 0 || time == TimeSpan.Zero) OnShown(true);
        return true;
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        foreach (var child in Children) child.Arrange(new(0, 0, size.Width, size.Height));
        return size;
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    /// <summary>A picture without a name is a decoration.</summary>
    sealed partial class Peer(CfAnimatedPicture owner) : FrameworkElementAutomationPeer(owner)
    {
        bool HasName => AutomationProperties.GetName(owner).Length > 0;
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Image;
        protected override bool IsControlElementCore() => HasName;
        protected override bool IsContentElementCore() => HasName;
    }
}

/// <summary>
/// An animated sticker. It shows the first frame if Windows shows no animations, or if a person turned off
/// <see cref="CfAnimatedStickers"/>. AutomationProperties.Name says what the sticker shows.
/// </summary>
public sealed partial class CfAnimatedSticker : CfAnimatedPicture
{
    /// <summary>An element that is visible until the first frame is there.</summary>
    public static readonly DependencyProperty PlaceholderProperty = DependencyProperty.Register(
        nameof(Placeholder), typeof(UIElement), typeof(CfAnimatedSticker), new(null, (target, _) => ((CfAnimatedSticker)target).ShowPlaceholder()));

    readonly Border place = new();

    /// <summary>Creates the sticker.</summary>
    public CfAnimatedSticker()
    {
        AutomationProperties.SetAccessibilityView(place, AccessibilityView.Raw);
        Children.Add(place);
        // The size follows the width of the window.
        Loaded += (_, _) => InvalidateMeasure();
    }

    /// <inheritdoc cref="PlaceholderProperty"/>
    public UIElement? Placeholder { get => (UIElement?)GetValue(PlaceholderProperty); set => SetValue(PlaceholderProperty, value); }

    void ShowPlaceholder() => place.Child = Placeholder;

    private protected override void OnShown(bool isShown) => place.Visibility = isShown ? Visibility.Collapsed : Visibility.Visible;

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var side = Math.Clamp((XamlRoot?.Size.Width ?? 500) * 0.32, 128, 160) * CfResources.Number(this, "CfDensityScale");
        var size = new Size(Math.Min(side, available.Width), Math.Min(side, available.Height));
        foreach (var child in Children) child.Measure(size);
        return size;
    }
}

/// <summary>
/// An animated emoji with the size of the text around it. Put it into a RichTextBlock with an InlineUIContainer, or next to a
/// text. AutomationProperties.Name is its text for assistive technology.
/// </summary>
public sealed partial class CfAnimatedEmoji : CfAnimatedPicture
{
    /// <summary>Shows a picture of one color in the color of the text.</summary>
    public static readonly DependencyProperty IsRepaintedProperty = DependencyProperty.Register(
        nameof(IsRepainted), typeof(bool), typeof(CfAnimatedEmoji), new(false, (target, _) => ((CfAnimatedEmoji)target).Restart()));

    /// <summary>The size of the text. Without it, the emoji takes the size of the text block around it.</summary>
    public static readonly DependencyProperty FontSizeProperty = DependencyProperty.Register(
        nameof(FontSize), typeof(double), typeof(CfAnimatedEmoji), new(double.NaN, (target, _) => ((CfAnimatedEmoji)target).InvalidateMeasure()));

    /// <summary>Creates the emoji.</summary>
    public CfAnimatedEmoji() => Loaded += (_, _) => InvalidateMeasure();

    /// <inheritdoc cref="IsRepaintedProperty"/>
    public bool IsRepainted { get => (bool)GetValue(IsRepaintedProperty); set => SetValue(IsRepaintedProperty, value); }

    /// <inheritdoc cref="FontSizeProperty"/>
    public double FontSize { get => (double)GetValue(FontSizeProperty); set => SetValue(FontSizeProperty, value); }

    /// <summary>The text or the control around the emoji.</summary>
    FrameworkElement? TextParent()
    {
        var parent = VisualTreeHelper.GetParent(this);
        while (parent is not (null or RichTextBlock or Control)) parent = VisualTreeHelper.GetParent(parent);
        return parent as FrameworkElement;
    }

    double TextSize => !double.IsNaN(FontSize) ? FontSize
        : TextParent() switch { RichTextBlock text => text.FontSize, Control control => control.FontSize, _ => CfResources.Number(this, "CfFontMd") };

    private protected override SKColor? Tint
    {
        get
        {
            if (!IsRepainted) return null;
            var brush = TextParent() switch { RichTextBlock text => text.Foreground, Control control => control.Foreground, _ => null };
            var color = (brush as SolidColorBrush ?? (SolidColorBrush)CfResources.Find(this, "CfTextBrush")).Color;
            return new(color.R, color.G, color.B, color.A);
        }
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
}
