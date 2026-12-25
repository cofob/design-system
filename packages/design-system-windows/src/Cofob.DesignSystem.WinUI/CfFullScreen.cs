using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>
/// Moves the child of a border to a layer over the window, and lets the window fill the screen. The child goes back at the end,
/// also when the system ends the full screen. Call <see cref="Exit"/> for Escape and when the border leaves the window.
/// </summary>
public sealed partial class CfFullScreen
{
    Popup? layer;
    Border? place;
    XamlRoot? root;
    AppWindow? window;
    AppWindowPresenter? presenter;

    /// <summary>The element is over the window.</summary>
    public bool IsOn => layer is not null;

    /// <summary>The element moved.</summary>
    public event EventHandler? Changed;

    /// <summary>Tests do not change the window.</summary>
    internal static bool ChangesWindow { get; set; } = true;

    /// <summary>Shows the child of a border on the whole screen.</summary>
    public void Enter(Border source)
    {
        ArgumentNullException.ThrowIfNull(source);
        if (IsOn || source.Child is not FrameworkElement element || source.XamlRoot is null) return;
        (place, root) = (source, source.XamlRoot);
        place.Child = null;
        layer = new()
        {
            XamlRoot = root,
            Child = new Grid
            {
                Background = new SolidColorBrush(Microsoft.UI.Colors.Black),
                RequestedTheme = source.ActualTheme,
                FlowDirection = source.FlowDirection,
                Children = { element },
            },
        };
        root.Changed += OnRootChanged;
        Resize();
        layer.IsOpen = true;
        if (ChangesWindow)
        {
            window = AppWindow.GetFromWindowId(root.ContentIslandEnvironment.AppWindowId);
            presenter = window.Presenter;
            window.SetPresenter(AppWindowPresenterKind.FullScreen);
            window.Changed += OnWindowChanged;
        }
        Changed?.Invoke(this, EventArgs.Empty);
    }

    /// <summary>Goes back to the window.</summary>
    public void Exit()
    {
        if (layer is null) return;
        root!.Changed -= OnRootChanged;
        var panel = (Grid)layer.Child;
        var element = panel.Children[0];
        panel.Children.Clear();
        layer.IsOpen = false;
        place!.Child = element;
        (layer, place, root) = (null, null, null);
        if (window is not null)
        {
            window.Changed -= OnWindowChanged;
            if (window.Presenter.Kind == AppWindowPresenterKind.FullScreen) window.SetPresenter(presenter);
            (window, presenter) = (null, null);
        }
        Changed?.Invoke(this, EventArgs.Empty);
    }

    /// <summary>The system can end the full screen too.</summary>
    void OnWindowChanged(AppWindow sender, AppWindowChangedEventArgs args)
    {
        if (args.DidPresenterChange && sender.Presenter.Kind != AppWindowPresenterKind.FullScreen) Exit();
    }

    void OnRootChanged(XamlRoot sender, XamlRootChangedEventArgs args) => Resize();

    void Resize()
    {
        if (layer?.Child is Grid content) (content.Width, content.Height) = (root!.Size.Width, root.Size.Height);
    }
}
