using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem;

/// <summary>The settings for all animated stickers and emoji. The application saves them.</summary>
public static class CfAnimatedStickers
{
    /// <summary>
    /// Connects a ToggleSwitch with <see cref="IsEnabled"/>, so that a person can stop all animations.
    /// </summary>
    public static readonly DependencyProperty IsSwitchProperty = DependencyProperty.RegisterAttached(
        "IsSwitch", typeof(bool), typeof(CfAnimatedStickers), new(false, OnIsSwitchChanged));

    static readonly DependencyProperty connectionProperty = DependencyProperty.RegisterAttached(
        "Connection", typeof(object), typeof(CfAnimatedStickers), new(null));

    /// <inheritdoc cref="IsSwitchProperty"/>
    public static bool GetIsSwitch(ToggleSwitch element) => (bool)element.GetValue(IsSwitchProperty);

    /// <inheritdoc cref="IsSwitchProperty"/>
    public static void SetIsSwitch(ToggleSwitch element, bool value) => element.SetValue(IsSwitchProperty, value);

    /// <summary>Plays the animations. Without it, stickers and emoji show their first frame.</summary>
    public static bool IsEnabled
    {
        get;
        set
        {
            if (field == value) return;
            field = value;
            IsEnabledChanged?.Invoke(null, EventArgs.Empty);
        }
    } = true;

    /// <summary>The value of <see cref="IsEnabled"/> changed.</summary>
    public static event EventHandler? IsEnabledChanged;

    /// <summary>
    /// Gets the file of an address, or throws an exception. The default gets it over HTTPS and keeps it on the disk of the
    /// computer. An application can use its own HTTP client.
    /// </summary>
    public static Func<Uri, CancellationToken, Task<byte[]>> Load { get; set; } = new StickerLoader().LoadAsync;

    static void OnIsSwitchChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        if (target is not ToggleSwitch element) return;
        if (element.GetValue(connectionProperty) is not Connection connection) element.SetValue(connectionProperty, connection = new(element));
        connection.IsActive = (bool)args.NewValue;
    }

    /// <summary>The setting lives longer than the switch, so the switch listens only while it is in the window.</summary>
    sealed class Connection
    {
        readonly ToggleSwitch element;
        bool isListening;

        public Connection(ToggleSwitch element)
        {
            this.element = element;
            element.Loaded += (_, _) => Update();
            element.Unloaded += (_, _) => Listen(false);
            element.Toggled += (_, _) =>
            {
                if (IsActive) IsEnabled = element.IsOn;
            };
        }

        public bool IsActive
        {
            get;
            set
            {
                field = value;
                Update();
            }
        }

        void Update()
        {
            if (IsActive) element.IsOn = IsEnabled;
            Listen(IsActive && element.IsLoaded);
        }

        void Listen(bool value)
        {
            if (value == isListening) return;
            isListening = value;
            if (value) IsEnabledChanged += OnChanged;
            else IsEnabledChanged -= OnChanged;
        }

        void OnChanged(object? sender, EventArgs args) => element.IsOn = IsEnabled;
    }
}
