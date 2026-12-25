using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>
/// The content, the description, and the error of a CheckBox or a RadioButton. The styles use it as the
/// ContentTemplate.
/// </summary>
public sealed partial class CfChoiceContent : Control
{
    ToggleButton? choice;

    /// <summary>The template of the choice shows the error in another place if this is false.</summary>
    public bool IsErrorShown { get; set; } = true;

    /// <summary>Creates the content.</summary>
    public CfChoiceContent() => DefaultStyleKey = typeof(CfChoiceContent);

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        if (choice is null)
        {
            DependencyObject? parent = this;
            while (parent is not null and not ToggleButton) parent = VisualTreeHelper.GetParent(parent);
            choice = parent as ToggleButton;
            foreach (var property in (DependencyProperty[])[ContentControl.ContentProperty, Cf.DescriptionProperty, Cf.ErrorProperty])
            {
                choice?.RegisterPropertyChangedCallback(property, (_, _) => Update());
            }
        }
        Update();
    }

    void Update()
    {
        if (choice is null) return;
        ((ContentPresenter)GetTemplateChild("Label")).Content = choice.Content;
        ((CfFieldMessage)GetTemplateChild("Description")).Hint = Cf.GetDescription(choice);
        ((CfFieldMessage)GetTemplateChild("Error")).Error = IsErrorShown ? Cf.GetError(choice) : "";
    }
}

/// <summary>The label and the description of a group. The templates of the groups use it.</summary>
public sealed partial class CfGroupLabel : Control
{
    /// <summary>The label.</summary>
    public static readonly DependencyProperty HeaderProperty = DependencyProperty.Register(
        nameof(Header), typeof(string), typeof(CfGroupLabel), new("", (target, _) => ((CfGroupLabel)target).Update()));

    /// <summary>The description.</summary>
    public static readonly DependencyProperty DescriptionProperty = DependencyProperty.Register(
        nameof(Description), typeof(string), typeof(CfGroupLabel), new("", (target, _) => ((CfGroupLabel)target).Update()));

    /// <summary>Visible if the group is required.</summary>
    public static readonly DependencyProperty RequiredVisibilityProperty = DependencyProperty.Register(
        nameof(RequiredVisibility), typeof(Visibility), typeof(CfGroupLabel), new(Visibility.Collapsed));

    /// <summary>Creates the label.</summary>
    public CfGroupLabel()
    {
        DefaultStyleKey = typeof(CfGroupLabel);
        Update();
    }

    /// <inheritdoc cref="HeaderProperty"/>
    public string Header { get => (string)GetValue(HeaderProperty); set => SetValue(HeaderProperty, value); }

    /// <inheritdoc cref="DescriptionProperty"/>
    public string Description { get => (string)GetValue(DescriptionProperty); set => SetValue(DescriptionProperty, value); }

    /// <inheritdoc cref="RequiredVisibilityProperty"/>
    public Visibility RequiredVisibility { get => (Visibility)GetValue(RequiredVisibilityProperty); set => SetValue(RequiredVisibilityProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    void Update()
    {
        Visibility = Header is "" && Description is "" ? Visibility.Collapsed : Visibility.Visible;
        if (GetTemplateChild("Label") is UIElement label) label.Visibility = Header is "" ? Visibility.Collapsed : Visibility.Visible;
    }
}

/// <summary>Shows the text of a PasswordBox. The template of the PasswordBox uses it.</summary>
public sealed partial class CfRevealButton : ToggleButton
{
    PasswordBox? password;

    /// <summary>Creates the button.</summary>
    public CfRevealButton()
    {
        DefaultStyleKey = typeof(CfRevealButton);
        Checked += (_, _) => Reveal(PasswordRevealMode.Visible);
        Unchecked += (_, _) => Reveal(PasswordRevealMode.Hidden);
        Loaded += (_, _) =>
        {
            if (password is not null) return;
            DependencyObject? parent = this;
            while (parent is not null and not PasswordBox) parent = VisualTreeHelper.GetParent(parent);
            password = parent as PasswordBox;
            password?.RegisterPropertyChangedCallback(Cf.RevealLabelProperty, (_, _) => UpdateName());
            UpdateName();
        };
    }

    void UpdateName()
    {
        if (password is not null) AutomationProperties.SetName(this, Cf.GetRevealLabel(password));
    }

    void Reveal(PasswordRevealMode mode)
    {
        if (password is not null) password.PasswordRevealMode = mode;
    }
}

/// <summary>The value of a Slider at the end of its Header. The template of the Slider uses it.</summary>
public sealed partial class CfSliderValue : Control
{
    Slider? slider;

    /// <summary>Creates the text.</summary>
    public CfSliderValue()
    {
        DefaultStyleKey = typeof(CfSliderValue);
        // The template comes while the parent measures. Hidden then, the text would keep its line until the next layout.
        Loaded += (_, _) =>
        {
            Visibility = Visibility.Visible;
            Update();
            (VisualTreeHelper.GetParent(this) as UIElement)?.InvalidateMeasure();
        };
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        if (slider is null)
        {
            DependencyObject? parent = this;
            while (parent is not null and not Slider) parent = VisualTreeHelper.GetParent(parent);
            slider = parent as Slider;
            foreach (var property in (DependencyProperty[])[RangeBase.ValueProperty, Cf.ShowValueProperty, Cf.ValueFormatProperty, Slider.HeaderProperty])
            {
                slider?.RegisterPropertyChangedCallback(property, (_, _) => Update());
            }
        }
        Update();
    }

    void Update()
    {
        if (slider is null || GetTemplateChild("Text") is not TextBlock text) return;
        // Without a label there is no line for the value.
        Visibility = Cf.GetShowValue(slider) && slider.Header is not null ? Visibility.Visible : Visibility.Collapsed;
        // Steps of 0.1 have small errors such as 0.30000000000000004.
        text.Text = Math.Round(slider.Value, 10).ToString(Cf.GetValueFormat(slider), System.Globalization.CultureInfo.CurrentCulture);
    }
}
