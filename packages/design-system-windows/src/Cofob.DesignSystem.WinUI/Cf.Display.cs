using System.Globalization;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem;

public static partial class Cf
{
    /// <summary>
    /// Shows the distance from this time to now in a TextBlock and keeps it current. The tooltip has the date. The
    /// Language of the TextBlock sets another language than that of the application.
    /// </summary>
    public static readonly DependencyProperty RelativeTimeProperty = Register("RelativeTime", typeof(object), null, OnRelativeTimeChanged);

#pragma warning disable CS1591 // The properties have the documentation.
    public static DateTimeOffset? GetRelativeTime(TextBlock element) => (DateTimeOffset?)element.GetValue(RelativeTimeProperty);
    public static void SetRelativeTime(TextBlock element, DateTimeOffset? value) => element.SetValue(RelativeTimeProperty, value);
#pragma warning restore CS1591

    static void OnRelativeTimeChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        if (target is not TextBlock text) return;
        text.Loaded -= Watch;
        text.Unloaded -= Forget;
        // IsLoaded is still false while the Loaded event runs.
        var watched = Watching.Remove(text) || text.IsLoaded;
        if (args.NewValue is null) return;
        text.Loaded += Watch;
        text.Unloaded += Forget;
        Refresh(text);
        if (watched) Watch(text, null!);

        static void Watch(object sender, RoutedEventArgs args)
        {
            Watching.Add((TextBlock)sender);
            Tick();
        }

        static void Forget(object sender, RoutedEventArgs args) => Watching.Remove((TextBlock)sender);
    }

    // All texts of a window share one timer.
    [ThreadStatic] static HashSet<TextBlock>? watching;
    [ThreadStatic] static DispatcherQueueTimer? timer;

    static HashSet<TextBlock> Watching => watching ??= [];

    static void Tick()
    {
        timer?.Stop();
        if (Watching.Count == 0) return;
        // An hour is the longest wait, so that a changed clock does no harm.
        var delay = Watching.Min(Refresh);
        timer = DispatcherQueue.GetForCurrentThread().CreateTimer();
        timer.IsRepeating = false;
        timer.Tick += (_, _) => Tick();
        timer.Interval = TimeSpan.FromMilliseconds(Math.Clamp(delay.TotalMilliseconds, 50, 3_600_000));
        timer.Start();
    }

    static TimeSpan Refresh(TextBlock text)
    {
        var (value, now) = ((DateTimeOffset)text.GetValue(RelativeTimeProperty), DateTimeOffset.Now);
        var culture = text.ReadLocalValue(FrameworkElement.LanguageProperty) is string language ? CultureInfo.GetCultureInfo(language) : CultureInfo.CurrentUICulture;
        text.Text = CfFormat.RelativeTime(value, now, culture);
        ToolTipService.SetToolTip(text, CfFormat.DateAndTime(value, culture));
        return CfFormat.RelativeTimeDelay(value, now);
    }
}
