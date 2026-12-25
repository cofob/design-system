using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Media.Animation;

namespace Cofob.DesignSystem;

/// <summary>A control that draws Cf.Size and Cf.Tone itself.</summary>
interface ICfLook
{
    /// <summary>Applies the size and the tone.</summary>
    void UpdateLook();
}

/// <summary>The colors of a tone.</summary>
static class CfTones
{
    /// <summary>The colors of the text, the surface, and the border.</summary>
    public static (CfColor Text, CfColor Surface, CfColor Border) Colors(CfTone tone) => tone switch
    {
        CfTone.Accent => (CfColor.Accent, CfColor.AccentSoft, CfColor.Accent),
        CfTone.Info => (CfColor.Info, CfColor.InfoSurface, CfColor.InfoBorder),
        CfTone.Success => (CfColor.Success, CfColor.SuccessSurface, CfColor.SuccessBorder),
        CfTone.Warning => (CfColor.Warning, CfColor.WarningSurface, CfColor.WarningBorder),
        CfTone.Danger => (CfColor.Danger, CfColor.DangerSurface, CfColor.DangerBorder),
        _ => (CfColor.TextMuted, CfColor.SurfaceMuted, CfColor.Border),
    };

    /// <summary>The color of a line or a bar in a chart.</summary>
    public static CfColor Chart(CfTone tone) =>
        tone is CfTone.Default or CfTone.Muted or CfTone.Subtle ? CfColor.TextSubtle : Colors(tone).Text;
}

/// <summary>An animation without an end. It runs only while the element is loaded and Windows shows animations.</summary>
sealed class CfLoop
{
    readonly FrameworkElement owner;
    readonly Func<Storyboard?> create;
    Storyboard? running;

    public CfLoop(FrameworkElement owner, Func<Storyboard?> create)
    {
        (this.owner, this.create) = (owner, create);
        owner.Loaded += (_, _) => Update();
        owner.Unloaded += (_, _) => Stop();
    }

    public bool IsOn
    {
        get;
        set
        {
            field = value;
            Update();
        }
    }

    /// <summary>Starts the animation again, after a change of the size.</summary>
    public void Update()
    {
        Stop();
        if (!IsOn || !owner.IsLoaded || !CfRing.AnimationsEnabled) return;
        running = create();
        if (running is null) return;
        running.RepeatBehavior = RepeatBehavior.Forever;
        running.Begin();
    }

    void Stop()
    {
        running?.Stop();
        running = null;
    }

    /// <summary>Adds the values of a property at some seconds. The speed is lower at each value.</summary>
    public static void Add(Storyboard storyboard, DependencyObject target, string property, params (double Seconds, double Value)[] frames)
    {
        var animation = new DoubleAnimationUsingKeyFrames();
        foreach (var (seconds, value) in frames)
        {
            animation.KeyFrames.Add(new EasingDoubleKeyFrame
            {
                KeyTime = TimeSpan.FromSeconds(seconds),
                Value = value,
                EasingFunction = new SineEase { EasingMode = EasingMode.EaseInOut },
            });
        }
        Storyboard.SetTarget(animation, target);
        Storyboard.SetTargetProperty(animation, property);
        storyboard.Children.Add(animation);
    }

    /// <summary>The opacity goes to 1 and back.</summary>
    public static Storyboard Pulse(UIElement target, double low, double seconds)
    {
        var storyboard = new Storyboard();
        Add(storyboard, target, "Opacity", (0, low), (seconds / 2, 1), (seconds, low));
        return storyboard;
    }
}
