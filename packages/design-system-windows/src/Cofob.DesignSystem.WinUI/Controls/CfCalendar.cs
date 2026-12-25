using System.Globalization;
using Microsoft.UI.Input;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Windows.Foundation;
using Windows.System;
using Windows.UI.Core;
using DayOfWeek = Windows.Globalization.DayOfWeek;

namespace Cofob.DesignSystem;

/// <summary>
/// One month with content for each day. For a date in a form, use a CalendarDatePicker. For many months without content, use a
/// CalendarView.
/// </summary>
public sealed partial class CfCalendar : Control
{
    static DependencyProperty Register(string name, object? value) =>
        DependencyProperty.Register(name, typeof(object), typeof(CfCalendar), new(value, (target, _) => ((CfCalendar)target).Update()));

    /// <summary>The selected day.</summary>
    public static readonly DependencyProperty ValueProperty = Register(nameof(Value), null);

    /// <summary>A day of the visible month. Without it, it is the month of the value or of today.</summary>
    public static readonly DependencyProperty MonthProperty = Register(nameof(Month), null);

    /// <summary>The first day that a person can select.</summary>
    public static readonly DependencyProperty MinDateProperty = Register(nameof(MinDate), null);

    /// <summary>The last day that a person can select.</summary>
    public static readonly DependencyProperty MaxDateProperty = Register(nameof(MaxDate), null);

    /// <summary>The day with a mark.</summary>
    public static readonly DependencyProperty TodayProperty = Register(nameof(Today), null);

    /// <summary>The first day of a week. Without it, it is the one of <see cref="Culture"/>.</summary>
    public static readonly DependencyProperty FirstDayOfWeekProperty = Register(nameof(FirstDayOfWeek), null);

    readonly CfCalendarDay[] days = new CfCalendarDay[42];
    readonly TextBlock[] names = new TextBlock[7];
    DateOnly? focused;

    /// <summary>Creates the calendar.</summary>
    public CfCalendar()
    {
        DefaultStyleKey = typeof(CfCalendar);
        Loaded += (_, _) => Update();
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public DateOnly? Value { get => (DateOnly?)GetValue(ValueProperty); set => SetValue(ValueProperty, value); }
    public DateOnly? Month { get => (DateOnly?)GetValue(MonthProperty); set => SetValue(MonthProperty, value); }
    public DateOnly? MinDate { get => (DateOnly?)GetValue(MinDateProperty); set => SetValue(MinDateProperty, value); }
    public DateOnly? MaxDate { get => (DateOnly?)GetValue(MaxDateProperty); set => SetValue(MaxDateProperty, value); }
    public DateOnly? Today { get => (DateOnly?)GetValue(TodayProperty); set => SetValue(TodayProperty, value); }
    public DayOfWeek? FirstDayOfWeek { get => (DayOfWeek?)GetValue(FirstDayOfWeekProperty); set => SetValue(FirstDayOfWeekProperty, value); }
#pragma warning restore CS1591

    /// <summary>The culture of the names and the numbers. The default is the language of the application.</summary>
    public CultureInfo Culture { get; set => Set(ref field, value); } = CultureInfo.CurrentUICulture;

    /// <summary>Returns false for a day that a person cannot select.</summary>
    public Func<DateOnly, bool>? IsDateEnabled { get; set => Set(ref field, value); }

    /// <summary>The content under the number of a day: a text, an element, or nothing.</summary>
    public Func<DateOnly, object?>? DayContent { get; set => Set(ref field, value); }

    /// <summary>The name of the button that shows the month before.</summary>
    public string PreviousLabel { get; set => Set(ref field, value); } = "Previous month";

    /// <summary>The name of the button that shows the month after.</summary>
    public string NextLabel { get; set => Set(ref field, value); } = "Next month";

    /// <summary>What assistive technology reads at <see cref="Today"/>.</summary>
    public string TodayLabel { get; set => Set(ref field, value); } = "Today";

    /// <summary>A person selected a day.</summary>
    public event EventHandler? ValueChanged;

    /// <summary>A person went to another month.</summary>
    public event EventHandler? MonthChanged;

    void Set<T>(ref T field, T value)
    {
        field = value;
        Update();
    }

    /// <summary>Shows the days again after new data for <see cref="DayContent"/> or <see cref="IsDateEnabled"/>.</summary>
    public void Refresh() => Update();

    static DateOnly First(DateOnly date) => new(date.Year, date.Month, 1);

    /// <summary>The first day of the visible month.</summary>
    internal DateOnly Visible => First(Month ?? Value ?? Clamp(Today ?? DateOnly.FromDateTime(DateTime.Now)));

    DateOnly Clamp(DateOnly date) => date < MinDate ? MinDate.Value : date > MaxDate ? MaxDate.Value : date;

    bool CanSelect(DateOnly date) => Clamp(date) == date && (IsDateEnabled?.Invoke(date) ?? true);

    int StartOfWeek => FirstDayOfWeek is { } day ? (int)day : (int)Culture.DateTimeFormat.FirstDayOfWeek;

    int DaysFromStart(DateOnly date) => ((int)date.DayOfWeek - StartOfWeek + 7) % 7;

    /// <summary>The day that Tab reaches: the last one with the focus, the value, today, or the first day.</summary>
    internal DateOnly TabStop => ((DateOnly?[])[focused, Value, Today]).FirstOrDefault(date => date is { } day && First(day) == Visible) ?? Clamp(Visible);

    /// <summary>The day that a key moves to.</summary>
    internal DateOnly? Next(DateOnly date, VirtualKey key, bool isShift)
    {
        var forward = FlowDirection == FlowDirection.LeftToRight ? 1 : -1;
        try
        {
            DateOnly? next = key switch
            {
                VirtualKey.Left => date.AddDays(-forward),
                VirtualKey.Right => date.AddDays(forward),
                VirtualKey.Up => date.AddDays(-7),
                VirtualKey.Down => date.AddDays(7),
                VirtualKey.Home => date.AddDays(-DaysFromStart(date)),
                VirtualKey.End => date.AddDays(6 - DaysFromStart(date)),
                VirtualKey.PageUp => date.AddMonths(isShift ? -12 : -1),
                VirtualKey.PageDown => date.AddMonths(isShift ? 12 : 1),
                _ => null,
            };
            return next is { } day ? Clamp(day) : null;
        }
        catch (ArgumentOutOfRangeException)
        {
            // The first or the last day that Windows knows.
            return date;
        }
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        var grid = (Grid)GetTemplateChild("Days");
        for (var column = 0; column < 7; column++)
        {
            grid.ColumnDefinitions.Add(new() { Width = new(1, GridUnitType.Star) });
            grid.Children.Add(names[column] = new() { Style = (Style)Application.Current.Resources["CfCalendarNameStyle"] });
            Grid.SetColumn(names[column], column);
        }
        for (var row = 0; row < 7; row++) grid.RowDefinitions.Add(new() { Height = GridLength.Auto });
        for (var index = 0; index < days.Length; index++)
        {
            var day = days[index] = new();
            Grid.SetRow(day, index / 7 + 1);
            Grid.SetColumn(day, index % 7);
            day.Click += (_, _) => Select(day);
            grid.Children.Add(day);
        }
        grid.KeyDown += OnGridKeyDown;
        ((ButtonBase)GetTemplateChild("Previous")).Click += (_, _) => Show(Visible.AddMonths(-1));
        ((ButtonBase)GetTemplateChild("Next")).Click += (_, _) => Show(Visible.AddMonths(1));
        Update();
    }

    /// <summary>The calendar is not wider than 320 without content in its days.</summary>
    double Limit(double width) => DayContent is null ? Math.Min(width, 320 * CfResources.Number(this, "CfDensityScale")) : width;

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available) => base.MeasureOverride(new(Limit(available.Width), available.Height));

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        base.ArrangeOverride(new(Limit(size.Width), size.Height));
        return size;
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Title);

    string Title => Visible.ToString(Culture.DateTimeFormat.YearMonthPattern, Culture);

    void Show(DateOnly month)
    {
        if (First(month) == Visible) return;
        Month = First(month);
        MonthChanged?.Invoke(this, EventArgs.Empty);
        CfAnnounce.Say(this, Title, nameof(CfCalendar));
    }

    void Select(CfCalendarDay day)
    {
        if (day.IsBlocked) return;
        focused = day.Date;
        // The month stays after the value changes.
        Month = Visible;
        if (Value == day.Date) return;
        Value = day.Date;
        ValueChanged?.Invoke(this, EventArgs.Empty);
    }

    void OnGridKeyDown(object sender, KeyRoutedEventArgs args)
    {
        if (args.OriginalSource is not CfCalendarDay day || IsDown(VirtualKey.Control) || IsDown(VirtualKey.Menu)) return;
        if (Next(day.Date, args.Key, IsDown(VirtualKey.Shift)) is not { } next) return;
        args.Handled = true;
        focused = next;
        Show(next);
        Update();
        days.First(other => other.Visibility == Visibility.Visible && other.Date == next).Focus(FocusState.Keyboard);

        static bool IsDown(VirtualKey key) => InputKeyboardSource.GetKeyStateForCurrentThread(key).HasFlag(CoreVirtualKeyStates.Down);
    }

    void Update()
    {
        if (GetTemplateChild("TitleText") is not TextBlock title) return;
        InvalidateMeasure();
        var (month, hasContent, format) = (Visible, DayContent is not null, Culture.DateTimeFormat);
        title.Text = Title;
        Arrow("Previous", PreviousLabel, MinDate is not { } min || First(min) < month);
        Arrow("Next", NextLabel, MaxDate is not { } max || First(max) > month);
        for (var column = 0; column < 7; column++)
        {
            var day = (StartOfWeek + column) % 7;
            names[column].Text = format.AbbreviatedDayNames[day];
            names[column].TextAlignment = hasContent ? TextAlignment.Left : TextAlignment.Center;
            names[column].SetResource(TextBlock.PaddingProperty, "CfSpace1", space => new Thickness(hasContent ? CfResources.Number(this, "CfSpace1_5") : 0, (double)space, 0, (double)space));
            AutomationProperties.SetName(names[column], format.DayNames[day]);
        }
        var tabStop = TabStop;
        var start = DaysFromStart(month);
        for (var index = 0; index < days.Length; index++)
        {
            var day = days[index];
            var number = index - start;
            var isInMonth = number >= 0 && number < DateTime.DaysInMonth(month.Year, month.Month);
            day.Visibility = isInMonth ? Visibility.Visible : Visibility.Collapsed;
            if (!isInMonth) continue;
            var date = month.AddDays(number);
            day.Show(date, CfFormat.Number(date.Day, "0", Culture), hasContent, hasContent ? DayContent!(date) : null, date == Value, date == Today, !CanSelect(date));
            day.IsTabStop = date == tabStop || day.FocusState != FocusState.Unfocused;
            var text = date.ToString("D", Culture);
            AutomationProperties.SetName(day, day.Text.Length > 0 ? $"{text}, {day.Text}" : text);
            AutomationProperties.SetItemStatus(day, date == Today ? TodayLabel : "");
        }

        void Arrow(string part, string label, bool isEnabled)
        {
            var button = (Button)GetTemplateChild(part);
            AutomationProperties.SetName(button, label);
            ToolTipService.SetToolTip(button, label);
            button.IsEnabled = isEnabled;
        }
    }
}

/// <summary>A day of a CfCalendar. The calendar creates it.</summary>
public sealed partial class CfCalendarDay : ToggleButton
{
    bool isOver;
    bool isToday;
    string number = "";
    bool hasContent;
    object? content;

    /// <summary>Creates the day.</summary>
    public CfCalendarDay()
    {
        DefaultStyleKey = typeof(CfCalendarDay);
        PointerEntered += (_, _) => Highlight(true);
        PointerExited += (_, _) => Highlight(false);
    }

    internal DateOnly Date { get; private set; }

    /// <summary>A person can move to the day but not select it.</summary>
    internal bool IsBlocked { get; private set; }

    internal string Text => content as string ?? "";

    internal void Show(DateOnly date, string text, bool withContent, object? data, bool isSelected, bool today, bool isBlocked)
    {
        (Date, number, hasContent, content, isToday, IsBlocked) = (date, text, withContent, data, today, isBlocked);
        IsChecked = isSelected;
        Update();
    }

    void Highlight(bool over)
    {
        isOver = over;
        Update();
    }

    /// <summary>The calendar selects the day.</summary>
    protected override void OnToggle()
    {
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    void Update()
    {
        if (GetTemplateChild("Number") is not TextBlock text) return;
        var isSelected = IsChecked == true;
        text.Text = number;
        text.FontWeight = isToday ? FontWeights.Bold : isSelected ? FontWeights.SemiBold : FontWeights.Normal;
        text.TextDecorations = isToday ? Windows.UI.Text.TextDecorations.Underline : Windows.UI.Text.TextDecorations.None;
        var alignment = hasContent ? HorizontalAlignment.Left : HorizontalAlignment.Center;
        text.HorizontalAlignment = alignment;
        text.SetBrush(TextBlock.ForegroundProperty, isSelected ? CfColor.Accent : IsBlocked ? CfColor.TextMuted : CfColor.TextStrong);
        var parts = (StackPanel)GetTemplateChild("Parts");
        parts.VerticalAlignment = hasContent ? VerticalAlignment.Top : VerticalAlignment.Center;
        parts.SetResource(StackPanel.PaddingProperty, "CfSpace1_5", space => new Thickness(hasContent ? (double)space : 0));
        if (hasContent) this.SetResource(MinHeightProperty, "CfDensityScale", scale => 72 * (double)scale);
        else this.SetResource(MinHeightProperty, "CfControlHeightMd");
        var place = (ContentPresenter)GetTemplateChild("Body");
        if (place.Content != content) place.Content = content;
        place.Visibility = content is null or "" ? Visibility.Collapsed : Visibility.Visible;
        place.SetBrush(ContentPresenter.ForegroundProperty, IsBlocked ? CfColor.TextMuted : CfColor.Text);
        var surface = (Border)GetTemplateChild("Surface");
        CfColor? color = isSelected || isOver && !IsBlocked ? CfColor.AccentSoft : place.Visibility == Visibility.Visible && !IsBlocked ? CfColor.SurfaceMuted : null;
        if (color is { } background) surface.SetBrush(Border.BackgroundProperty, background);
        else surface.ClearResource(Border.BackgroundProperty);
        ((UIElement)GetTemplateChild("Ring")).Visibility = isSelected ? Visibility.Visible : Visibility.Collapsed;
    }

    sealed partial class Peer(CfCalendarDay owner) : ToggleButtonAutomationPeer(owner)
    {
        protected override bool IsEnabledCore() => base.IsEnabledCore() && !owner.IsBlocked;
    }
}
