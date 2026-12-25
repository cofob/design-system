using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>An answer of a <see cref="CfPoll"/>.</summary>
/// <param name="Id">The key of the answer.</param>
/// <param name="Label">The text.</param>
/// <param name="Votes">The votes of the other people.</param>
public sealed partial record CfPollOption(string Id, string Label, int Votes = 0);

/// <summary>A question with answers. It shows the votes after the person has answered.</summary>
public sealed partial class CfPoll : Control
{
    static int groups;

    static DependencyProperty Register(string name, Type type, object? value, Action<CfPoll>? changed = null) =>
        DependencyProperty.Register(name, type, typeof(CfPoll), new(value, (target, _) => (changed ?? (poll => poll.Update()))((CfPoll)target)));

    /// <summary>The question.</summary>
    public static readonly DependencyProperty QuestionProperty = Register(nameof(Question), typeof(string), "");

    /// <summary>The answers.</summary>
    public static readonly DependencyProperty OptionsProperty = Register(nameof(Options), typeof(object), null);

    /// <summary>The IDs of the answers of the person. An empty list shows the fields.</summary>
    public static readonly DependencyProperty ValueProperty = Register(nameof(Value), typeof(object), null, poll =>
    {
        // "Change vote" starts with the last answers.
        if (poll.Value.Count > 0) poll.draft = [.. poll.Value];
        poll.Update();
    });

    /// <summary>A person can choose more than one answer.</summary>
    public static readonly DependencyProperty IsMultipleProperty = Register(nameof(IsMultiple), typeof(bool), false);

    /// <summary>Shows the votes and takes no more of them.</summary>
    public static readonly DependencyProperty IsClosedProperty = Register(nameof(IsClosed), typeof(bool), false);

    /// <summary>The button that sends the answers.</summary>
    public static readonly DependencyProperty VoteLabelProperty = Register(nameof(VoteLabel), typeof(string), "Vote");

    /// <summary>The button that shows the fields again.</summary>
    public static readonly DependencyProperty ChangeLabelProperty = Register(nameof(ChangeLabel), typeof(string), "Change vote");

    /// <summary>The text of a closed poll.</summary>
    public static readonly DependencyProperty ClosedLabelProperty = Register(nameof(ClosedLabel), typeof(string), "Closed");

    readonly string group = $"CfPoll{groups++}";
    HashSet<string> draft = [];
    string status = "";

    /// <summary>Creates the poll.</summary>
    public CfPoll() => DefaultStyleKey = typeof(CfPoll);

#pragma warning disable CS1591 // The properties have the documentation.
    public string Question { get => (string)GetValue(QuestionProperty); set => SetValue(QuestionProperty, value); }
    public IReadOnlyList<CfPollOption>? Options { get => (IReadOnlyList<CfPollOption>?)GetValue(OptionsProperty); set => SetValue(OptionsProperty, value); }
    public IReadOnlyList<string> Value { get => (IReadOnlyList<string>?)GetValue(ValueProperty) ?? Array.Empty<string>(); set => SetValue(ValueProperty, value); }
    public bool IsMultiple { get => (bool)GetValue(IsMultipleProperty); set => SetValue(IsMultipleProperty, value); }
    public bool IsClosed { get => (bool)GetValue(IsClosedProperty); set => SetValue(IsClosedProperty, value); }
    public string VoteLabel { get => (string)GetValue(VoteLabelProperty); set => SetValue(VoteLabelProperty, value); }
    public string ChangeLabel { get => (string)GetValue(ChangeLabelProperty); set => SetValue(ChangeLabelProperty, value); }
    public string ClosedLabel { get => (string)GetValue(ClosedLabelProperty); set => SetValue(ClosedLabelProperty, value); }
#pragma warning restore CS1591

    /// <summary>The text for a number of votes.</summary>
    public Func<int, string> VotesLabel
    {
        get;
        set
        {
            field = value;
            Update();
        }
    } = count => count == 1 ? "1 vote" : $"{CfFormat.Number(count)} votes";

    /// <summary>The person votes, or starts to change the vote. The new value is empty then.</summary>
    public event EventHandler<IReadOnlyList<string>>? ValueChanged;

    /// <summary>The votes with the vote of the person, and the part of each answer in percent.</summary>
    internal static (int Total, int[] Shares) Results(IReadOnlyList<CfPollOption> options, IReadOnlyList<string> value)
    {
        var votes = options.Select(option => option.Votes + (value.Contains(option.Id) ? 1 : 0)).ToArray();
        var total = votes.Sum();
        return (total, votes.Select(count => total == 0 ? 0 : (int)Math.Round(count * 100d / total, MidpointRounding.AwayFromZero)).ToArray());
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        ((Button)GetTemplateChild("Vote")).Click += (_, _) => Vote();
        status = "";
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Question);

    void Vote()
    {
        IReadOnlyList<string> next = Value.Count > 0
            ? Array.Empty<string>()
            : (Options ?? Array.Empty<CfPollOption>()).Select(option => option.Id).Where(draft.Contains).ToArray();
        Value = next;
        ValueChanged?.Invoke(this, next);
    }

    void Update()
    {
        if (GetTemplateChild("Rows") is not StackPanel panel) return;
        var options = Options ?? Array.Empty<CfPollOption>();
        var hasVoted = Value.Count > 0;
        var isShown = hasVoted || IsClosed;
        var (total, shares) = Results(options, Value);
        ((TextBlock)GetTemplateChild("QuestionText")).Text = Question;
        panel.Children.Clear();
        for (var index = 0; index < options.Count; index++)
        {
            var isChosen = isShown ? Value.Contains(options[index].Id) : draft.Contains(options[index].Id);
            panel.Children.Add(isShown ? Result(options[index], shares[index], isChosen) : Field(options[index], isChosen));
        }

        var text = VotesLabel(total) + (IsClosed ? $" · {ClosedLabel}" : "");
        ((TextBlock)GetTemplateChild("Status")).Text = text;
        if (status.Length > 0 && status != text) CfAnnounce.Say(this, text, "CfPoll");
        status = text;
        var button = (Button)GetTemplateChild("Vote");
        button.Content = hasVoted ? ChangeLabel : VoteLabel;
        Cf.SetVariant(button, hasVoted ? CfVariant.Ghost : CfVariant.Secondary);
        // The text of a ghost button is at the end of the poll.
        if (hasVoted) button.SetResource(MarginProperty, "CfSpace3", space => new Thickness(0, 0, -(double)space, 0));
        else button.ClearResource(MarginProperty);
        button.Visibility = IsClosed ? Visibility.Collapsed : Visibility.Visible;
        CheckButton();
    }

    void CheckButton() =>
        ((Button)GetTemplateChild("Vote")).IsEnabled = Value.Count > 0 || (Options ?? Array.Empty<CfPollOption>()).Any(option => draft.Contains(option.Id));

    ToggleButton Mark(bool isChosen) => IsMultiple
        ? new CheckBox { IsChecked = isChosen, MinWidth = 0 }
        : new RadioButton { IsChecked = isChosen, GroupName = group, MinWidth = 0 };

    ToggleButton Field(CfPollOption option, bool isChosen)
    {
        var field = Mark(isChosen);
        field.Content = new TextBlock { Text = option.Label, TextWrapping = TextWrapping.Wrap };
        field.SetResource(MinHeightProperty, "CfRowHeightMd");
        AutomationProperties.SetName(field, option.Label);
        field.Checked += (_, _) =>
        {
            if (!IsMultiple) draft.Clear();
            draft.Add(option.Id);
            CheckButton();
        };
        field.Unchecked += (_, _) =>
        {
            if (IsMultiple) draft.Remove(option.Id);
            CheckButton();
        };
        return field;
    }

    Grid Result(CfPollOption option, int share, bool isChosen)
    {
        var percent = CfFormat.Number(share / 100d, "P0");
        var mark = Mark(isChosen);
        mark.IsEnabled = false;
        mark.VerticalAlignment = VerticalAlignment.Center;
        AutomationProperties.SetName(mark, $"{option.Label} {percent}");
        var label = new TextBlock { Text = option.Label, TextWrapping = TextWrapping.Wrap, VerticalAlignment = VerticalAlignment.Center };
        label.SetResource(TextBlock.LineHeightProperty, "CfLineMd");
        var part = new TextBlock { Text = percent, VerticalAlignment = VerticalAlignment.Center };
        part.SetResource(TextBlock.FontSizeProperty, "CfFontSm").SetBrush(TextBlock.ForegroundProperty, CfColor.TextMuted);
        Microsoft.UI.Xaml.Documents.Typography.SetNumeralAlignment(part, FontNumeralAlignment.Tabular);
        AutomationProperties.SetAccessibilityView(label, AccessibilityView.Raw);
        AutomationProperties.SetAccessibilityView(part, AccessibilityView.Raw);
        var bar = new CfPollBar { Share = share };
        bar.SetResource(MarginProperty, "CfSpace1", space => new Thickness(0, (double)space, 0, 0));
        var row = new Grid
        {
            ColumnDefinitions = { new() { Width = GridLength.Auto }, new(), new() { Width = GridLength.Auto } },
            RowDefinitions = { new() { Height = GridLength.Auto }, new() { Height = GridLength.Auto } },
            Children = { mark, label, part, bar },
        };
        row.SetResource(MinHeightProperty, "CfRowHeightMd");
        row.SetResource(Grid.ColumnSpacingProperty, "CfSpace2");
        row.SetResource(Grid.PaddingProperty, "CfSpace1", space => new Thickness(0, (double)space, 0, (double)space));
        Grid.SetColumn(label, 1);
        Grid.SetColumn(part, 2);
        Grid.SetRow(bar, 1);
        Grid.SetColumn(bar, 1);
        Grid.SetColumnSpan(bar, 2);
        return row;
    }
}

/// <summary>The line under an answer of a <see cref="CfPoll"/>.</summary>
public sealed partial class CfPollBar : Panel
{
    readonly Border track = new(), fill = new();

    internal CfPollBar()
    {
        track.SetBrush(Border.BackgroundProperty, CfColor.Border);
        fill.SetBrush(Border.BackgroundProperty, CfColor.Accent);
        Children.Add(track);
        Children.Add(fill);
        AutomationProperties.SetAccessibilityView(this, AccessibilityView.Raw);
    }

    internal int Share { get; init; }

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var height = 4 * CfResources.Number(this, "CfDensityScale");
        foreach (var child in Children) child.Measure(new(0, height));
        return new(0, height);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        track.CornerRadius = fill.CornerRadius = new(size.Height / 2);
        track.Arrange(new(0, 0, size.Width, size.Height));
        fill.Arrange(new(0, 0, size.Width * Share / 100, size.Height));
        return size;
    }
}
