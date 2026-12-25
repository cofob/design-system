using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Markup;

namespace Cofob.DesignSystem;

/// <summary>An emoji of a <see cref="CfReactions"/> with the number of people who chose it.</summary>
/// <param name="Id">The key of the reaction.</param>
/// <param name="Label">The name of the emoji for assistive technology.</param>
/// <param name="Icon">
/// A text such as an emoji, an ImageSource, an IconSource, or a <see cref="Func{UIElement}"/> that creates an element.
/// </param>
/// <param name="Count">How many people chose it.</param>
/// <param name="IsSelected">The person of this application chose it.</param>
/// <param name="Title">The tooltip, for example the names of the people.</param>
public sealed partial record CfReaction(string Id, string Label, object Icon, int Count, bool IsSelected = false, string Title = "");

/// <summary>Emoji with the number of people who chose them.</summary>
[ContentProperty(Name = nameof(Content))]
public sealed partial class CfReactions : Control
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfReactions), new(value, (target, _) => ((CfReactions)target).Update()));

    /// <summary>The reactions.</summary>
    public static readonly DependencyProperty ItemsProperty = Register(nameof(Items), typeof(object), null);

    /// <summary>The name of the list for assistive technology.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "Reactions");

    /// <summary>The content after the reactions, such as a button that opens a CfEmojiPicker.</summary>
    public static readonly DependencyProperty ContentProperty = Register(nameof(Content), typeof(object), null);

    EventHandler<CfReaction>? toggled;

    /// <summary>Creates the list.</summary>
    public CfReactions() => DefaultStyleKey = typeof(CfReactions);

#pragma warning disable CS1591 // The properties have the documentation.
    public IReadOnlyList<CfReaction>? Items { get => (IReadOnlyList<CfReaction>?)GetValue(ItemsProperty); set => SetValue(ItemsProperty, value); }
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }
    public object? Content { get => GetValue(ContentProperty); set => SetValue(ContentProperty, value); }
#pragma warning restore CS1591

    /// <summary>A person adds or removes a reaction. Set new items here. Without a listener the reactions are text.</summary>
    public event EventHandler<CfReaction>? Toggled
    {
        add => Set(toggled + value);
        remove => Set(toggled - value);
    }

    void Set(EventHandler<CfReaction>? value)
    {
        toggled = value;
        Update();
    }

    internal bool CanToggle => toggled is not null;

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
        var items = Items ?? Array.Empty<CfReaction>();
        // A button stays for its reaction, so that the focus stays.
        var buttons = panel.Children.OfType<CfReactionButton>().DistinctBy(button => button.Item.Id).ToDictionary(button => button.Item.Id);
        var ids = items.Select(item => item.Id).ToHashSet();
        foreach (var (id, button) in buttons)
        {
            if (!ids.Contains(id)) panel.Children.Remove(button);
        }
        for (var index = 0; index < items.Count; index++)
        {
            if (!buttons.TryGetValue(items[index].Id, out var button)) panel.Children.Insert(index, button = new(this, items[index]));
            else if (panel.Children.IndexOf(button) is var position && position != index) panel.Children.Move((uint)position, (uint)index);
            button.Item = items[index];
            button.Update();
        }
        var content = (ContentPresenter)GetTemplateChild("Trailing");
        content.Content = Content;
        content.Visibility = Content is null ? Visibility.Collapsed : Visibility.Visible;
    }

    internal void Toggle(CfReactionButton button)
    {
        var children = ((Panel)GetTemplateChild("Rows")).Children;
        var index = children.IndexOf(button);
        var hasFocus = button.FocusState != FocusState.Unfocused;
        toggled?.Invoke(this, button.Item);
        // The button with the focus is gone, so the next one gets it.
        if (!hasFocus || children.Contains(button)) return;
        var rest = children.OfType<CfReactionButton>().ToArray();
        if (rest.Length > 0) rest[Math.Min(index, rest.Length - 1)].Focus(FocusState.Programmatic);
    }
}

/// <summary>One emoji of a <see cref="CfReactions"/>.</summary>
public sealed partial class CfReactionButton : ToggleButton
{
    readonly CfReactions owner;
    object? shown;

    internal CfReactionButton(CfReactions owner, CfReaction item)
    {
        DefaultStyleKey = typeof(CfReactionButton);
        (this.owner, Item) = (owner, item);
        // WinUI draws an ellipse if the radius is larger than half of the height.
        SizeChanged += (_, args) => CornerRadius = new(args.NewSize.Height / 2);
    }

    internal CfReaction Item { get; set; }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        shown = null;
        Update();
    }

    /// <summary>The items of the list have the state.</summary>
    protected override void OnToggle()
    {
        if (owner.CanToggle) owner.Toggle(this);
    }

    internal void Update()
    {
        IsChecked = Item.IsSelected;
        IsTabStop = owner.CanToggle;
        ToolTipService.SetToolTip(this, Item.Title.Length > 0 ? Item.Title : null);
        AutomationProperties.SetName(this, $"{Item.Label} {CfFormat.Number(Item.Count)}");
        this.SetBrush(BackgroundProperty, Item.IsSelected ? CfColor.AccentSoft : CfColor.SurfaceMuted);
        this.SetBrush(ForegroundProperty, Item.IsSelected ? CfColor.Accent : CfColor.Text);
        this.SetBrush(BorderBrushProperty, Item.IsSelected ? CfColor.Accent : CfColor.Border);
        FontWeight = Item.IsSelected ? Microsoft.UI.Text.FontWeights.SemiBold : Microsoft.UI.Text.FontWeights.Normal;
        if (GetTemplateChild("Icon") is not ContentPresenter icon) return;
        ((TextBlock)GetTemplateChild("Count")).Text = CfFormat.Number(Item.Count);
        if (Equals(shown, Item.Icon)) return;
        shown = Item.Icon;
        icon.Content = CfIcons.Create(shown, "CfFontMd");
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfReactionButton owner) : ToggleButtonAutomationPeer(owner)
    {
        CfReactionButton Button => (CfReactionButton)Owner;

        protected override object? GetPatternCore(PatternInterface pattern) =>
            pattern == PatternInterface.Toggle && !Button.owner.CanToggle ? null : base.GetPatternCore(pattern);

        protected override AutomationControlType GetAutomationControlTypeCore() =>
            Button.owner.CanToggle ? AutomationControlType.Button : AutomationControlType.Text;

        protected override string GetClassNameCore() => nameof(CfReactionButton);

        protected override string GetHelpTextCore() => Button.Item.Title;
    }
}
