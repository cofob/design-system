using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;
using Windows.System;

namespace Cofob.DesignSystem;

/// <summary>A picture of a <see cref="CfLightbox"/>.</summary>
/// <param name="Source">The full picture. The viewer loads it when it or the one next to it is open.</param>
/// <param name="Label">The text of the picture for assistive technology.</param>
/// <param name="Caption">A text under the picture.</param>
public sealed partial record CfLightboxImage(ImageSource Source, string Label = "", string Caption = "");

/// <summary>
/// Pictures in the full window. Open it with ShowAsync. The arrow keys and a swipe show the next picture. Two fingers, a double
/// tap, the wheel with Ctrl, and the keys + and - change the size.
/// </summary>
public sealed partial class CfLightbox : ContentDialog
{
    static DependencyProperty Register(string name, Type type, object? value, PropertyChangedCallback? changed = null) =>
        DependencyProperty.Register(name, type, typeof(CfLightbox), new(value, changed));

    /// <summary>The pictures.</summary>
    public static readonly DependencyProperty ImagesProperty =
        Register(nameof(Images), typeof(object), null, (target, _) => ((CfLightbox)target).CreatePages());

    /// <summary>The position of the open picture.</summary>
    public static readonly DependencyProperty IndexProperty = Register(nameof(Index), typeof(int), 0, (target, _) => ((CfLightbox)target).ShowPage());

    /// <summary>The name of the viewer for assistive technology.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "Image viewer");

    /// <summary>The name of the button that shows the picture before.</summary>
    public static readonly DependencyProperty PreviousLabelProperty = Register(nameof(PreviousLabel), typeof(string), "Previous image");

    /// <summary>The name of the button that shows the picture after.</summary>
    public static readonly DependencyProperty NextLabelProperty = Register(nameof(NextLabel), typeof(string), "Next image");

    FlipView? pages;
    bool isCreating;
    XamlRoot? root;

    /// <summary>Creates the viewer.</summary>
    public CfLightbox()
    {
        DefaultStyleKey = typeof(CfLightbox);
        Cf.SetCloseLabel(this, "Close");
        Opened += (_, _) =>
        {
            AutomationProperties.SetName(this, Label);
            root = XamlRoot;
            root.Changed += OnRootChanged;
            Place();
        };
        Closed += (_, _) =>
        {
            root?.Changed -= OnRootChanged;
            root = null;
        };
        PreviewKeyDown += OnPreviewKeyDown;
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public IReadOnlyList<CfLightboxImage>? Images { get => (IReadOnlyList<CfLightboxImage>?)GetValue(ImagesProperty); set => SetValue(ImagesProperty, value); }
    public int Index { get => (int)GetValue(IndexProperty); set => SetValue(IndexProperty, value); }
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }
    public string PreviousLabel { get => (string)GetValue(PreviousLabelProperty); set => SetValue(PreviousLabelProperty, value); }
    public string NextLabel { get => (string)GetValue(NextLabelProperty); set => SetValue(NextLabelProperty, value); }
#pragma warning restore CS1591

    /// <summary>A person went to another picture.</summary>
    public event EventHandler? IndexChanged;

    int Count => Images?.Count ?? 0;

    int Position => Math.Clamp(Index, 0, Math.Max(0, Count - 1));

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        pages = (FlipView)GetTemplateChild("Pages");
        // A swipe, the wheel, or assistive technology selects a page.
        pages.SelectionChanged += (_, _) =>
        {
            if (!isCreating && pages.SelectedIndex >= 0 && pages.SelectedIndex != Position) Go(pages.SelectedIndex);
        };
        Name("Previous", PreviousLabel).Click += (_, _) => Step(-1);
        Name("Next", NextLabel).Click += (_, _) => Step(1);
        CreatePages();
        Place();

        ButtonBase Name(string part, string label)
        {
            var button = (ButtonBase)GetTemplateChild(part);
            AutomationProperties.SetName(button, label);
            ToolTipService.SetToolTip(button, label);
            return button;
        }
    }

    void OnRootChanged(XamlRoot sender, XamlRootChangedEventArgs args) => Place();

    /// <summary>The viewer fills the window.</summary>
    void Place()
    {
        if (XamlRoot is null || GetTemplateChild("BackgroundElement") is not FrameworkElement surface) return;
        (surface.Width, surface.Height) = (XamlRoot.Size.Width, XamlRoot.Size.Height);
        ((FrameworkElement)GetTemplateChild("DetailsScroller")).MaxHeight = XamlRoot.Size.Height * 0.3;
    }

    void CreatePages()
    {
        if (pages is null) return;
        // The list selects its first page itself. That is not a choice of the person.
        isCreating = true;
        pages.ItemsSource = (Images ?? Array.Empty<CfLightboxImage>()).Select(image => new Page(this, image)).ToList();
        ShowPage();
        isCreating = false;
    }

    /// <summary>Shows the next picture, and the first one after the last one.</summary>
    internal void Step(int step)
    {
        if (Count > 1) Go((Position + step + Count) % Count);
    }

    void Go(int index)
    {
        Index = index;
        var (image, counter) = (Images![index], $"{index + 1} / {Count}");
        CfAnnounce.Say(this, string.Join(", ", ((string[])[image.Label, image.Caption == image.Label ? "" : image.Caption, counter]).Where(text => text.Length > 0)), nameof(CfLightbox));
        IndexChanged?.Invoke(this, EventArgs.Empty);
    }

    void ShowPage()
    {
        if (pages is null || Count == 0) return;
        var index = Position;
        var list = (List<Page>)pages.ItemsSource;
        for (var other = 0; other < Count; other++)
        {
            var distance = Math.Abs(other - index);
            if (Math.Min(distance, Count - distance) <= 1) list[other].Load();
            // A picture is not large when a person comes back to it.
            if (other != index) list[other].ResetZoom();
        }
        pages.SelectedIndex = index;
        var caption = (TextBlock)GetTemplateChild("CaptionText");
        caption.Text = Images![index].Caption;
        caption.Visibility = caption.Text.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
        ((TextBlock)GetTemplateChild("CounterText")).Text = $"{index + 1} / {Count}";
        foreach (var part in (string[])["CounterText", "Previous", "Next"]) ((UIElement)GetTemplateChild(part)).Visibility = Count > 1 ? Visibility.Visible : Visibility.Collapsed;
    }

    void OnPreviewKeyDown(object sender, KeyRoutedEventArgs args)
    {
        if (pages is null || Count == 0) return;
        var page = ((List<Page>)pages.ItemsSource)[Position];
        var forward = FlowDirection == FlowDirection.LeftToRight ? 1 : -1;
        args.Handled = true;
        switch (args.Key)
        {
            // The arrow keys move a large picture.
            case VirtualKey.Left when !page.IsZoomed: Step(-forward); break;
            case VirtualKey.Right when !page.IsZoomed: Step(forward); break;
            case VirtualKey.Add or (VirtualKey)187: page.Zoom(1.5f); break;
            case VirtualKey.Subtract or (VirtualKey)189: page.Zoom(1 / 1.5f); break;
            case VirtualKey.Number0 or VirtualKey.NumberPad0: page.ResetZoom(); break;
            default: args.Handled = false; break;
        }
    }

    /// <summary>One picture that a person can make larger.</summary>
    internal sealed partial class Page : UserControl
    {
        readonly CfLightboxImage data;
        readonly Image picture = new() { HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
        readonly ProgressRing ring = new() { HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
        readonly Grid place = new() { Background = new SolidColorBrush(Microsoft.UI.Colors.Transparent) };
        readonly ScrollViewer scroller = new()
        {
            ZoomMode = ZoomMode.Enabled,
            MinZoomFactor = 1,
            MaxZoomFactor = 6,
            HorizontalScrollMode = ScrollMode.Auto,
            HorizontalScrollBarVisibility = ScrollBarVisibility.Auto,
            VerticalScrollBarVisibility = ScrollBarVisibility.Auto,
        };

        public Page(CfLightbox owner, CfLightboxImage data)
        {
            this.data = data;
            AutomationProperties.SetName(this, data.Label);
            AutomationProperties.SetName(picture, data.Label);
            place.Children.Add(picture);
            place.Children.Add(ring);
            scroller.Content = place;
            Content = scroller;
            SizeChanged += (_, _) => Fit();
            picture.ImageOpened += (_, _) => Finish();
            picture.ImageFailed += (_, _) => Finish();
            picture.Tapped += (_, args) => args.Handled = true;
            place.Tapped += (_, _) => owner.Hide();
            picture.DoubleTapped += (_, args) =>
            {
                var point = args.GetPosition(place);
                ZoomTo(IsZoomed ? 1 : 2.5f, point.X, point.Y);
                args.Handled = true;
            };
        }

        public bool IsZoomed => scroller.ZoomFactor > 1.01f;

        public void Load() => picture.Source ??= data.Source;

        void Finish()
        {
            place.Children.Remove(ring);
            Fit();
        }

        /// <summary>The picture is not larger than the window or than its own size.</summary>
        void Fit()
        {
            (place.Width, place.Height) = (ActualWidth, ActualHeight);
            var bitmap = data.Source as BitmapImage;
            picture.MaxWidth = bitmap?.PixelWidth > 0 ? Math.Min(ActualWidth, bitmap.PixelWidth) : ActualWidth;
            picture.MaxHeight = bitmap?.PixelHeight > 0 ? Math.Min(ActualHeight, bitmap.PixelHeight) : ActualHeight;
        }

        public void Zoom(float factor) => ZoomTo(scroller.ZoomFactor * factor, Middle(scroller.HorizontalOffset, ActualWidth), Middle(scroller.VerticalOffset, ActualHeight));

        double Middle(double offset, double size) => (offset + size / 2) / scroller.ZoomFactor;

        /// <summary>Changes the size around a point of the picture.</summary>
        void ZoomTo(float factor, double x, double y)
        {
            factor = Math.Clamp(factor, 1, 6);
            // The point stays at its place in the window.
            var (left, top) = (x * scroller.ZoomFactor - scroller.HorizontalOffset, y * scroller.ZoomFactor - scroller.VerticalOffset);
            scroller.ChangeView(x * factor - left, y * factor - top, factor, !CfRing.AnimationsEnabled);
        }

        public void ResetZoom()
        {
            if (IsZoomed) scroller.ChangeView(0, 0, 1, true);
        }
    }
}
