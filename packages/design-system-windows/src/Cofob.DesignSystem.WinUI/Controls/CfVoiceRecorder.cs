using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Shapes;
using Windows.Foundation;
using Windows.System;
using DispatcherQueuePriority = Microsoft.UI.Dispatching.DispatcherQueuePriority;

namespace Cofob.DesignSystem;

/// <summary>The state of a <see cref="CfVoiceRecorder"/>.</summary>
public enum CfVoiceRecorderStatus
{
    /// <summary>Waits for the microphone or for the permission.</summary>
    Waiting,

    /// <summary>Records.</summary>
    Recording,

    /// <summary>There is no microphone or no permission.</summary>
    Unavailable,
}

/// <summary>
/// Shows the recording of a voice message. It does not use the microphone: the application records, and sets
/// <see cref="Status"/>, <see cref="Duration"/>, and <see cref="Levels"/>.
/// </summary>
public sealed partial class CfVoiceRecorder : Control
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfVoiceRecorder), new(value, (target, _) => ((CfVoiceRecorder)target).Update()));

    /// <summary>What the recorder does.</summary>
    public static readonly DependencyProperty StatusProperty = Register(nameof(Status), typeof(CfVoiceRecorderStatus), CfVoiceRecorderStatus.Waiting);

    /// <summary>The time since the start.</summary>
    public static readonly DependencyProperty DurationProperty = Register(nameof(Duration), typeof(TimeSpan), TimeSpan.Zero);

    /// <summary>The volume of the voice from 0 to 1, the newest one at the end. The recorder shows the last ones.</summary>
    public static readonly DependencyProperty LevelsProperty = Register(nameof(Levels), typeof(object), null);

    /// <summary>The name for assistive technology.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "Voice message");

    /// <summary>The text before the recording.</summary>
    public static readonly DependencyProperty WaitingTextProperty = Register(nameof(WaitingText), typeof(string), "Waiting for the microphone");

    /// <summary>The text without a microphone.</summary>
    public static readonly DependencyProperty UnavailableTextProperty = Register(nameof(UnavailableText), typeof(string), "The microphone is not available.");

    /// <summary>The button that discards the recording.</summary>
    public static readonly DependencyProperty CancelLabelProperty = Register(nameof(CancelLabel), typeof(string), "Cancel");

    /// <summary>The button that sends the recording.</summary>
    public static readonly DependencyProperty SendLabelProperty = Register(nameof(SendLabel), typeof(string), "Send");

    string status = "";

    /// <summary>Creates the recorder.</summary>
    public CfVoiceRecorder()
    {
        DefaultStyleKey = typeof(CfVoiceRecorder);
        // The button that opened the recorder is often gone.
        Loaded += (_, _) => TakeFocus();
        RegisterPropertyChangedCallback(VisibilityProperty, (_, _) => TakeFocus());
        KeyDown += (_, args) =>
        {
            if (args.Key != VirtualKey.Escape || Cancel is null) return;
            args.Handled = true;
            Cancel(this, EventArgs.Empty);
        };
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public CfVoiceRecorderStatus Status { get => (CfVoiceRecorderStatus)GetValue(StatusProperty); set => SetValue(StatusProperty, value); }
    public TimeSpan Duration { get => (TimeSpan)GetValue(DurationProperty); set => SetValue(DurationProperty, value); }
    public IReadOnlyList<double>? Levels { get => (IReadOnlyList<double>?)GetValue(LevelsProperty); set => SetValue(LevelsProperty, value); }
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }
    public string WaitingText { get => (string)GetValue(WaitingTextProperty); set => SetValue(WaitingTextProperty, value); }
    public string UnavailableText { get => (string)GetValue(UnavailableTextProperty); set => SetValue(UnavailableTextProperty, value); }
    public string CancelLabel { get => (string)GetValue(CancelLabelProperty); set => SetValue(CancelLabelProperty, value); }
    public string SendLabel { get => (string)GetValue(SendLabelProperty); set => SetValue(SendLabelProperty, value); }
#pragma warning restore CS1591

    /// <summary>The person sends the recording.</summary>
    public event EventHandler? Send;

    /// <summary>The person pressed the button or Escape. Stop the recording and remove the recorder.</summary>
    public event EventHandler? Cancel;

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        ((Button)GetTemplateChild("Send")).Click += (_, _) => Send?.Invoke(this, EventArgs.Empty);
        ((Button)GetTemplateChild("Cancel")).Click += (_, _) => Cancel?.Invoke(this, EventArgs.Empty);
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Label);

    /// <summary>A button can take the focus only after the layout.</summary>
    void TakeFocus()
    {
        if (Visibility == Visibility.Visible) DispatcherQueue.TryEnqueue(DispatcherQueuePriority.Low, () => (GetTemplateChild("Cancel") as Button)?.Focus(FocusState.Programmatic));
    }

    void Update()
    {
        if (GetTemplateChild("StatusText") is not TextBlock text) return;
        var isRecording = Status == CfVoiceRecorderStatus.Recording;
        text.Text = isRecording ? "" : Status == CfVoiceRecorderStatus.Waiting ? WaitingText : UnavailableText;
        text.SetBrush(TextBlock.ForegroundProperty, Status == CfVoiceRecorderStatus.Unavailable ? CfColor.Danger : CfColor.Text);
        text.Visibility = isRecording ? Visibility.Collapsed : Visibility.Visible;
        ((UIElement)GetTemplateChild("Recording")).Visibility = isRecording ? Visibility.Visible : Visibility.Collapsed;
        ((TextBlock)GetTemplateChild("TimeText")).Text = CfMediaControl.Format(Duration);
        ((CfVoiceLevels)GetTemplateChild("LevelsPanel")).Levels = Levels;
        ((Button)GetTemplateChild("Cancel")).Content = CancelLabel;
        var send = (Button)GetTemplateChild("Send");
        send.IsEnabled = isRecording;
        AutomationProperties.SetName(send, SendLabel);
        ToolTipService.SetToolTip(send, SendLabel);
        if (text.Text.Length > 0 && text.Text != status) CfAnnounce.Say(this, text.Text, nameof(CfVoiceRecorder));
        status = text.Text;
    }
}

/// <summary>The last levels of a <see cref="CfVoiceRecorder"/> as lines, the newest one at the end.</summary>
public sealed partial class CfVoiceLevels : Panel
{
    const double step = 5;

    /// <summary>Creates the lines.</summary>
    public CfVoiceLevels() => AutomationProperties.SetAccessibilityView(this, AccessibilityView.Raw);

    internal IReadOnlyList<double>? Levels
    {
        get;
        set
        {
            field = value;
            InvalidateMeasure();
        }
    }

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var height = 28 * CfResources.Number(this, "CfDensityScale");
        var count = double.IsFinite(available.Width) ? Math.Min(Levels?.Count ?? 0, (int)(available.Width / step)) : 0;
        while (Children.Count < count) Children.Add(new Rectangle().SetBrush(Shape.FillProperty, CfColor.Accent));
        while (Children.Count > count) Children.RemoveAt(Children.Count - 1);
        foreach (var child in Children) child.Measure(new(2, height));
        InvalidateArrange();
        return new(0, height);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        for (var index = 0; index < Children.Count; index++)
        {
            var level = Levels![^(index + 1)];
            var height = Math.Max(2, Math.Clamp(double.IsFinite(level) ? level : 0, 0, 1) * size.Height);
            Children[index].Arrange(new(size.Width - index * step - 2, (size.Height - height) / 2, 2, height));
        }
        return size;
    }
}
