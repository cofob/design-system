using System.Text.RegularExpressions;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Windows.UI.Text;

namespace Cofob.DesignSystem;

/// <summary>A file of a <see cref="CfAttachmentList"/>.</summary>
/// <param name="Id">The key of the file.</param>
/// <param name="Name">The name with the extension.</param>
/// <param name="Size">The size in bytes.</param>
/// <param name="Thumbnail">A small picture in place of the file type.</param>
/// <param name="Progress">From 0 to 100 during the upload.</param>
/// <param name="Error">Why the upload failed.</param>
public sealed partial record CfAttachment(
    string Id, string Name, long? Size = null, ImageSource? Thumbnail = null, double? Progress = null, string Error = "");

/// <summary>The files of a message.</summary>
public sealed partial class CfAttachmentList : Control
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfAttachmentList), new(value, (target, _) => ((CfAttachmentList)target).Update()));

    /// <summary>The files.</summary>
    public static readonly DependencyProperty ItemsProperty = Register(nameof(Items), typeof(object), null);

    /// <summary>The name of the list for assistive technology.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "Attachments");

    /// <summary>A click on a file calls <see cref="ItemClick"/>.</summary>
    public static readonly DependencyProperty IsItemClickEnabledProperty = Register(nameof(IsItemClickEnabled), typeof(bool), false);

    EventHandler<CfAttachment>? remove, retry;

    /// <summary>Creates the list.</summary>
    public CfAttachmentList() => DefaultStyleKey = typeof(CfAttachmentList);

#pragma warning disable CS1591 // The properties have the documentation.
    public IReadOnlyList<CfAttachment>? Items { get => (IReadOnlyList<CfAttachment>?)GetValue(ItemsProperty); set => SetValue(ItemsProperty, value); }
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }
    public bool IsItemClickEnabled { get => (bool)GetValue(IsItemClickEnabledProperty); set => SetValue(IsItemClickEnabledProperty, value); }
#pragma warning restore CS1591

    /// <summary>The name of the button that removes a file.</summary>
    public Func<string, string> RemoveLabel { get; set => Set(ref field, value); } = name => $"Remove {name}";

    /// <summary>The name of the button that uploads a file again.</summary>
    public Func<string, string> RetryLabel { get; set => Set(ref field, value); } = name => $"Retry {name}";

    /// <summary>A person opens a file.</summary>
    public event EventHandler<CfAttachment>? ItemClick;

    /// <summary>A person removes a file. Without a listener there is no button for it.</summary>
    public event EventHandler<CfAttachment>? RemoveRequested
    {
        add => Set(ref remove, remove + value);
        remove => Set(ref remove, remove - value);
    }

    /// <summary>A person starts the upload of a file with an error again. Without a listener there is no button for it.</summary>
    public event EventHandler<CfAttachment>? RetryRequested
    {
        add => Set(ref retry, retry + value);
        remove => Set(ref retry, retry - value);
    }

    void Set<T>(ref T field, T value)
    {
        field = value;
        Update();
    }

    internal bool CanRemove => remove is not null;

    internal bool CanRetry => retry is not null;

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Label, AutomationControlType.List);

    void Update()
    {
        if (GetTemplateChild("Rows") is not Panel panel) return;
        var items = Items ?? Array.Empty<CfAttachment>();
        // A row stays for its file, so that the focus stays during an upload.
        var rows = panel.Children.Cast<CfAttachmentRow>().DistinctBy(row => row.Item.Id).ToDictionary(row => row.Item.Id);
        var ids = items.Select(item => item.Id).ToHashSet();
        foreach (var (id, row) in rows)
        {
            if (!ids.Contains(id)) panel.Children.Remove(row);
        }
        for (var index = 0; index < items.Count; index++)
        {
            var item = items[index];
            if (!rows.TryGetValue(item.Id, out var row)) panel.Children.Insert(index, row = new(this, item));
            else if (panel.Children.IndexOf(row) is var position && position != index) panel.Children.Move((uint)position, (uint)index);
            row.Item = item;
            row.Update();
            AutomationProperties.SetPositionInSet(row, index + 1);
            AutomationProperties.SetSizeOfSet(row, items.Count);
        }
    }

    internal void Open(CfAttachment item) => ItemClick?.Invoke(this, item);

    internal void Retry(CfAttachment item) => retry?.Invoke(this, item);

    internal void Remove(CfAttachmentRow row)
    {
        var rows = ((Panel)GetTemplateChild("Rows")).Children;
        var index = rows.IndexOf(row);
        remove?.Invoke(this, row.Item);
        // The button with the focus is gone, so the one of the next file gets it.
        if (rows.Count > 0 && !rows.Contains(row)) ((CfAttachmentRow)rows[Math.Min(index, rows.Count - 1)]).FocusRemove();
    }
}

/// <summary>One file of a <see cref="CfAttachmentList"/>.</summary>
public sealed partial class CfAttachmentRow : Control
{
    readonly CfAttachmentList owner;

    internal CfAttachmentRow(CfAttachmentList owner, CfAttachment item)
    {
        DefaultStyleKey = typeof(CfAttachmentRow);
        this.owner = owner;
        Item = item;
    }

    internal CfAttachment Item { get; set; }

    internal void FocusRemove() => (GetTemplateChild("Remove") as Control)?.Focus(FocusState.Programmatic);

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        var open = (Button)GetTemplateChild("Open");
        open.Click += (_, _) => owner.Open(Item);
        open.PointerEntered += (_, _) => Highlight(true);
        open.PointerExited += (_, _) => Highlight(false);
        ((Button)GetTemplateChild("Remove")).Click += (_, _) => owner.Remove(this);
        ((Button)GetTemplateChild("Retry")).Click += (_, _) => owner.Retry(Item);
        var bar = (ProgressBar)GetTemplateChild("Progress");
        var height = 4 * CfResources.Number(this, "CfDensityScale");
        CfTemplate.SetTrackHeight(bar, height);
        bar.CornerRadius = new(height / 2);
        Update();
    }

    void Highlight(bool isOver)
    {
        var name = (TextBlock)GetTemplateChild("NameText");
        name.SetBrush(TextBlock.ForegroundProperty, isOver ? CfColor.Accent : CfColor.TextStrong);
        name.TextDecorations = isOver ? TextDecorations.Underline : TextDecorations.None;
    }

    internal void Update()
    {
        if (GetTemplateChild("NameText") is not TextBlock name) return;
        var hasError = Item.Error.Length > 0;
        var progress = hasError ? null : Item.Progress;
        var details = hasError ? Item.Error : progress is null && Item.Size is { } size ? CfUploadRow.FormatBytes(size) : "";
        name.Text = Item.Name;
        var text = (TextBlock)GetTemplateChild("DetailsText");
        text.Text = details;
        text.SetBrush(TextBlock.ForegroundProperty, hasError ? CfColor.Danger : CfColor.TextMuted);
        Show(text, details.Length > 0);
        var content = (FrameworkElement)GetTemplateChild("Details");
        content.SetResource(MaxWidthProperty, "CfDensityScale", scale => 224 * (double)scale);
        var bar = (ProgressBar)GetTemplateChild("Progress");
        Show(bar, progress is not null);
        bar.Value = progress ?? 0;
        AutomationProperties.SetName(bar, Item.Name);
        this.SetBrush(BorderBrushProperty, hasError ? CfColor.Danger : CfColor.Border);

        ((ImageBrush)GetTemplateChild("Picture")).ImageSource = Item.Thumbnail;
        Show((UIElement)GetTemplateChild("Thumbnail"), Item.Thumbnail is not null);
        Show((UIElement)GetTemplateChild("Type"), Item.Thumbnail is null);
        ((TextBlock)GetTemplateChild("TypeText")).Text = Extension(Item.Name);

        var open = (Button)GetTemplateChild("Open");
        Show(open, owner.IsItemClickEnabled);
        AutomationProperties.SetName(open, details.Length > 0 ? $"{Item.Name}, {details}" : Item.Name);
        var canRetry = hasError && owner.CanRetry;
        Button("Retry", canRetry, owner.RetryLabel);
        Button("Remove", owner.CanRemove, owner.RemoveLabel);
        content.SetResource(MarginProperty, "CfSpace2", space => new Thickness(0, 0, canRetry || owner.CanRemove ? 0 : (double)space, 0));

        void Button(string part, bool isVisible, Func<string, string> label)
        {
            var button = (Button)GetTemplateChild(part);
            Show(button, isVisible);
            AutomationProperties.SetName(button, label(Item.Name));
            ToolTipService.SetToolTip(button, label(Item.Name));
        }

        static void Show(UIElement element, bool isVisible) => element.Visibility = isVisible ? Visibility.Visible : Visibility.Collapsed;
    }

    /// <summary>Up to four letters of the extension.</summary>
    internal static string Extension(string name) => LastPart().Match(name) is { Success: true } match ? match.Groups[1].Value.ToUpperInvariant() : "";

    [GeneratedRegex(@"\.([A-Za-z\d]{1,4})$")]
    private static partial Regex LastPart();

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Item.Name, AutomationControlType.ListItem);
}
