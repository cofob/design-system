using System.Collections.ObjectModel;
using System.ComponentModel;
using System.Runtime.CompilerServices;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Animation;

namespace Cofob.DesignSystem;

/// <summary>A short message at an edge of the window. A change of a property changes the open message.</summary>
public sealed partial class CfToast : INotifyPropertyChanged
{
    /// <summary>The first line.</summary>
    public string Title { get; set => Set(ref field, value); } = "";

    /// <summary>The text under the title.</summary>
    public string Description { get; set => Set(ref field, value); } = "";

    /// <summary>The color of the border. A danger message interrupts the current speech.</summary>
    public CfTone Tone { get; set => Set(ref field, value); }

    /// <summary>Shows a spinner. The message stays until this is false.</summary>
    public bool IsPending { get; set => Set(ref field, value); }

    /// <summary>The time until the message closes. The default is that of <see cref="CfToasts"/>. Zero keeps it open.</summary>
    public TimeSpan? Duration { get; set => Set(ref field, value); }

    /// <summary>The text of a button in the message.</summary>
    public string ActionLabel { get; set => Set(ref field, value); } = "";

    /// <summary>Runs after a press of the button. The message then closes.</summary>
    public Action? Action { get; set; }

    /// <inheritdoc/>
    public event PropertyChangedEventHandler? PropertyChanged;

    void Set<T>(ref T field, T value, [CallerMemberName] string name = "")
    {
        if (EqualityComparer<T>.Default.Equals(field, value)) return;
        field = value;
        PropertyChanged?.Invoke(this, new(name));
    }
}

/// <summary>The messages of a window. A <see cref="CfToastViewport"/> shows them.</summary>
public sealed partial class CfToasts
{
    /// <summary>The open messages, the oldest first.</summary>
    public ObservableCollection<CfToast> Items { get; } = [];

    /// <summary>The time until a message closes.</summary>
    public TimeSpan DefaultDuration { get; set; } = TimeSpan.FromSeconds(5);

    /// <summary>The largest number of open messages. A new one closes the oldest.</summary>
    public int Limit { get; set; } = 5;

    /// <summary>Shows a message.</summary>
    public CfToast Show(CfToast toast)
    {
        if (!Items.Contains(toast)) Items.Add(toast);
        while (Items.Count > Math.Max(1, Limit)) Items.RemoveAt(0);
        return toast;
    }

    /// <summary>Shows a message with a title.</summary>
    public CfToast Show(string title, string description = "", CfTone tone = CfTone.Default) =>
        Show(new CfToast { Title = title, Description = description, Tone = tone });

    /// <summary>Closes a message.</summary>
    public void Close(CfToast toast) => Items.Remove(toast);

    /// <summary>
    /// Shows a message while a task runs, and its result. The result is that of the task, also the exception.
    /// </summary>
    /// <param name="task">The task.</param>
    /// <param name="pending">The title while the task runs.</param>
    /// <param name="success">Changes the message after the task, for example its title.</param>
    /// <param name="error">Changes the message after the task failed.</param>
    public Task<T> ShowTask<T>(Task<T> task, string pending, Action<CfToast, T> success, Action<CfToast, Exception> error) =>
        ShowTask(task, new CfToast { Title = pending }, success, error);

    /// <summary>
    /// Shows a message while a task runs, and then its result in the same message. The message can have a button, for example to
    /// open the running task.
    /// </summary>
    public async Task<T> ShowTask<T>(Task<T> task, CfToast toast, Action<CfToast, T> success, Action<CfToast, Exception> error)
    {
        toast.IsPending = true;
        Show(toast);
        try
        {
            var result = await task;
            success(toast, result);
            Finish(CfTone.Success);
            return result;
        }
        catch (Exception exception)
        {
            error(toast, exception);
            Finish(CfTone.Danger);
            throw;
        }

        // The message shows its result also if the person closed it before.
        void Finish(CfTone tone)
        {
            if (toast.Tone == CfTone.Default) toast.Tone = tone;
            toast.IsPending = false;
            Show(toast);
        }
    }
}

/// <summary>A corner of the window.</summary>
public enum CfToastPosition
{
    /// <summary>The end of the bottom edge.</summary>
    BottomRight,

    /// <summary>The start of the bottom edge.</summary>
    BottomLeft,

    /// <summary>The end of the top edge.</summary>
    TopRight,

    /// <summary>The start of the top edge.</summary>
    TopLeft,
}

/// <summary>
/// Shows the messages of <see cref="CfToasts"/> in a corner. Put it over the content of the window, as the last child of a Grid.
/// A message does not close while the pointer or the focus is on it. Escape closes the message with the focus.
/// </summary>
public sealed partial class CfToastViewport : StackPanel
{
    static DependencyProperty Register(string name, Type type, object? defaultValue, PropertyChangedCallback? changed = null) =>
        DependencyProperty.Register(name, type, typeof(CfToastViewport), new(defaultValue, changed));

    /// <summary>The messages.</summary>
    public static readonly DependencyProperty ToastsProperty = Register(nameof(Toasts), typeof(object), null,
        (target, args) => ((CfToastViewport)target).OnToasts(args.OldValue as CfToasts));

    /// <summary>The corner of the window.</summary>
    public static readonly DependencyProperty PositionProperty =
        Register(nameof(Position), typeof(object), null, (target, _) => ((CfToastViewport)target).Place());

    /// <summary>The name of the group of messages.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "Notifications");

    /// <summary>The name of the button that closes a message.</summary>
    public static readonly DependencyProperty CloseLabelProperty = Register(nameof(CloseLabel), typeof(string), "Dismiss notification");

    WeakReference<Control>? before;

    /// <summary>Creates the place for the messages.</summary>
    public CfToastViewport()
    {
        MaxWidth = 384;
        this.SetResource(SpacingProperty, "CfSpace2").SetResource(MarginProperty, "CfToastMargin");
        ChildrenTransitions = [new RepositionThemeTransition()];
        Place();
        Loaded += (_, _) => Watch(Toasts, true);
        Unloaded += (_, _) => Watch(Toasts, false);
        GettingFocus += (_, args) =>
        {
            if (args.OldFocusedElement is Control old && !IsInside(old)) before = new(old);
        };
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public CfToasts? Toasts { get => (CfToasts?)GetValue(ToastsProperty); set => SetValue(ToastsProperty, value); }
    public CfToastPosition Position { get => (CfToastPosition)(GetValue(PositionProperty) ?? CfToastPosition.BottomRight); set => SetValue(PositionProperty, value); }
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }
    public string CloseLabel { get => (string)GetValue(CloseLabelProperty); set => SetValue(CloseLabelProperty, value); }
#pragma warning restore CS1591

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Label);

    void OnToasts(CfToasts? old)
    {
        Watch(old, false);
        if (IsLoaded) Watch(Toasts, true);
    }

    void Watch(CfToasts? toasts, bool on)
    {
        if (toasts is null) return;
        toasts.Items.CollectionChanged -= Render;
        if (on) toasts.Items.CollectionChanged += Render;
        Render(null, null);
    }

    void Place()
    {
        VerticalAlignment = Position is CfToastPosition.TopLeft or CfToastPosition.TopRight ? VerticalAlignment.Top : VerticalAlignment.Bottom;
        HorizontalAlignment = Position is CfToastPosition.TopLeft or CfToastPosition.BottomLeft ? HorizontalAlignment.Left : HorizontalAlignment.Right;
    }

    void Render(object? sender, object? args)
    {
        var toasts = Toasts?.Items ?? [];
        var cards = Children.Cast<CfToastCard>().ToArray();
        foreach (var old in cards.Where(card => !toasts.Contains(card.Toast)))
        {
            var index = Children.IndexOf(old);
            var hadFocus = IsInside(FocusManager.GetFocusedElement(XamlRoot) as DependencyObject, old);
            old.Stop();
            Children.Remove(old);
            if (!hadFocus) continue;
            if (Children.Count > 0) ((CfToastCard)Children[Math.Min(index, Children.Count - 1)]).FocusClose();
            else if (before?.TryGetTarget(out var target) == true && target.IsLoaded) target.Focus(FocusState.Programmatic);
        }
        foreach (var toast in toasts.Where(toast => cards.All(card => card.Toast != toast))) Children.Add(new CfToastCard(this, toast));
    }

    bool IsInside(DependencyObject? element, DependencyObject? root = null)
    {
        for (; element is not null; element = VisualTreeHelper.GetParent(element))
        {
            if (element == (root ?? this)) return true;
        }
        return false;
    }
}

/// <summary>One message.</summary>
sealed partial class CfToastCard : Control
{
    readonly CfToastViewport owner;
    readonly DispatcherQueueTimer timer;
    bool isOver;
    bool isAnnounced;

    public CfToastCard(CfToastViewport owner, CfToast toast)
    {
        (this.owner, Toast) = (owner, toast);
        DefaultStyleKey = typeof(CfToastCard);
        if (CfRing.AnimationsEnabled)
        {
            Transitions = [new EntranceThemeTransition { FromHorizontalOffset = 0, FromVerticalOffset = owner.VerticalAlignment == VerticalAlignment.Top ? -12 : 12 }];
        }
        timer = DispatcherQueue.CreateTimer();
        timer.IsRepeating = false;
        timer.Tick += (_, _) => Expire();
        toast.PropertyChanged += OnChanged;
        PointerEntered += (_, _) => isOver = true;
        PointerExited += (_, _) => isOver = false;
        KeyDown += (_, args) =>
        {
            if (args.Key != Windows.System.VirtualKey.Escape) return;
            args.Handled = true;
            Close();
        };
    }

    public CfToast Toast { get; }

    public void Stop()
    {
        timer.Stop();
        Toast.PropertyChanged -= OnChanged;
    }

    public void FocusClose() => (GetTemplateChild("Close") as Button)?.Focus(FocusState.Programmatic);

    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        ((Button)GetTemplateChild("Close")).Click += (_, _) => Close();
        ((Button)GetTemplateChild("Action")).Click += (_, _) =>
        {
            Toast.Action?.Invoke();
            Close();
        };
        Update();
    }

    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Toast.Title);

    void Close() => owner.Toasts?.Close(Toast);

    void OnChanged(object? sender, PropertyChangedEventArgs args) => DispatcherQueue.TryEnqueue(Update);

    void Update()
    {
        if (GetTemplateChild("Title") is not TextBlock title) return;
        title.Text = Toast.Title;
        var description = (TextBlock)GetTemplateChild("Description");
        description.Text = Toast.Description;
        description.Visibility = Show(Toast.Description.Length > 0);
        ((UIElement)GetTemplateChild("Spinner")).Visibility = Show(Toast.IsPending);
        var action = (Button)GetTemplateChild("Action");
        action.Content = Toast.ActionLabel;
        action.Visibility = Show(Toast.ActionLabel.Length > 0);
        AutomationProperties.SetName((Button)GetTemplateChild("Close"), owner.CloseLabel);
        this.SetBrush(BorderBrushProperty, CfTones.Colors(Toast.Tone).Border);
        timer.Stop();
        var duration = Toast.Duration ?? owner.Toasts?.DefaultDuration ?? TimeSpan.Zero;
        if (duration > TimeSpan.Zero && !Toast.IsPending)
        {
            timer.Interval = duration;
            timer.Start();
        }
        // The first message comes before the element is in the tree of assistive technology.
        if (isAnnounced || IsLoaded) Announce();
        else Loaded += (_, _) => Announce();

        static Visibility Show(bool value) => value ? Visibility.Visible : Visibility.Collapsed;
    }

    void Announce()
    {
        isAnnounced = true;
        CfAnnounce.Say(owner, string.Join(". ", ((string[])[Toast.Title, Toast.Description]).Where(text => text.Length > 0)),
            $"CfToast{Toast.GetHashCode()}", Toast.Tone == CfTone.Danger);
    }

    /// <summary>A person who reads or uses the message has more time.</summary>
    void Expire()
    {
        if (isOver || HasFocus())
        {
            timer.Interval = TimeSpan.FromSeconds(1);
            timer.Start();
        }
        else Close();
    }

    bool HasFocus()
    {
        for (var element = FocusManager.GetFocusedElement(XamlRoot) as DependencyObject; element is not null; element = VisualTreeHelper.GetParent(element))
        {
            if (element == this) return true;
        }
        return false;
    }
}
