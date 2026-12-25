using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>The number of characters in a TextBox and its MaxLength. The templates of a TextBox use it.</summary>
public sealed partial class CfCharacterCounter : Control
{
    /// <summary>The time without a new character before the rest is announced.</summary>
    internal static TimeSpan Pause { get; set; } = TimeSpan.FromSeconds(1);

    readonly DispatcherTimer timer = new();
    TextBox? textBox;

    /// <summary>Creates the counter.</summary>
    public CfCharacterCounter()
    {
        DefaultStyleKey = typeof(CfCharacterCounter);
        timer.Tick += (_, _) =>
        {
            timer.Stop();
            Announced = Message;
            CfAnnounce.Say(textBox!, Announced, nameof(CfCharacterCounter));
        };
        Unloaded += (_, _) => timer.Stop();
    }

    /// <summary>The last announcement.</summary>
    internal string Announced { get; private set; } = "";

    bool IsShown => textBox is { MaxLength: > 0 } && Cf.GetShowCount(textBox);

    /// <summary>The announcement if a tenth or less of the characters is left.</summary>
    string Message
    {
        get
        {
            if (!IsShown) return "";
            var left = textBox!.MaxLength - textBox.Text.Length;
            return left <= textBox.MaxLength / 10 ? $"{Cf.GetCountLabel(textBox)}: {left}" : "";
        }
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        if (textBox is null)
        {
            DependencyObject? parent = this;
            while (parent is not null and not TextBox) parent = VisualTreeHelper.GetParent(parent);
            if (parent is not TextBox found) return;
            textBox = found;
            textBox.TextChanged += (_, _) =>
            {
                Update();
                timer.Stop();
                if (Message.Length == 0) return;
                timer.Interval = Pause;
                timer.Start();
            };
            textBox.RegisterPropertyChangedCallback(TextBox.MaxLengthProperty, (_, _) => Update());
            textBox.RegisterPropertyChangedCallback(Cf.ShowCountProperty, (_, _) => Update());
        }
        Update();
    }

    void Update()
    {
        if (GetTemplateChild("Count") is not TextBlock count) return;
        count.Visibility = IsShown ? Visibility.Visible : Visibility.Collapsed;
        count.Text = $"{textBox!.Text.Length}/{textBox.MaxLength}";
    }
}
