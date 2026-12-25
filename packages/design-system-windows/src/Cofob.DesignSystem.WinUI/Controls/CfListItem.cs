using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Media;
using Windows.System;

namespace Cofob.DesignSystem;

/// <summary>The content of an item in a ListView or a TreeView: a label, a description, and content at both ends.</summary>
public sealed partial class CfListItem : Control
{
    static DependencyProperty Register(string name, Type type, object? defaultValue) =>
        DependencyProperty.Register(name, type, typeof(CfListItem), new(defaultValue, (target, _) => ((CfListItem)target).Update()));

    /// <summary>The text.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "");

    /// <summary>The text under the label.</summary>
    public static readonly DependencyProperty DescriptionProperty = Register(nameof(Description), typeof(string), "");

    /// <summary>An icon or a picture before the label.</summary>
    public static readonly DependencyProperty LeadingProperty = Register(nameof(Leading), typeof(object), null);

    /// <summary>
    /// A short text, a badge, or other content at the end. Assistive technology reads the text, or the AutomationProperties.Name of
    /// the content.
    /// </summary>
    public static readonly DependencyProperty TrailingProperty = DependencyProperty.Register(
        nameof(Trailing), typeof(object), typeof(CfListItem), new(null, FollowName));

    /// <summary>A short text at the end of the first line, such as a time. The item then has two lines that do not wrap.</summary>
    public static readonly DependencyProperty MetaProperty = Register(nameof(Meta), typeof(string), "");

    /// <summary>
    /// An icon before <see cref="Meta"/>, such as the status of a message. Assistive technology reads its AutomationProperties.Name.
    /// </summary>
    public static readonly DependencyProperty MetaIconProperty = DependencyProperty.Register(
        nameof(MetaIcon), typeof(object), typeof(CfListItem), new(null, FollowName));

    /// <summary>Marks each place in the label and the description that is equal to this text.</summary>
    public static readonly DependencyProperty HighlightProperty = Register(nameof(Highlight), typeof(string), "");

    /// <summary>Shows the item in a weak color.</summary>
    public static readonly DependencyProperty IsMutedProperty = Register(nameof(IsMuted), typeof(bool), false);

    /// <summary>Shows the content at the end only under the pointer, or if the item has the focus.</summary>
    public static readonly DependencyProperty HidesTrailingProperty = Register(nameof(HidesTrailing), typeof(bool), false);

    /// <summary>Shows a field for a new label. The field sets it to false when it closes.</summary>
    public static readonly DependencyProperty IsRenamingProperty =
        DependencyProperty.Register(nameof(IsRenaming), typeof(bool), typeof(CfListItem), new(false, (target, _) => ((CfListItem)target).ShowField()));

    /// <summary>The name of the field for a new label.</summary>
    public static readonly DependencyProperty RenameLabelProperty = Register(nameof(RenameLabel), typeof(string), "New name");

    readonly Dictionary<DependencyObject, long> names = [];
    SelectorItem? item;
    ListView? list;
    bool isActive;
    string itemName = "";

    /// <summary>Creates the content.</summary>
    public CfListItem()
    {
        DefaultStyleKey = typeof(CfListItem);
        IsEnabledChanged += (_, _) => Update();
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }
    public string Description { get => (string)GetValue(DescriptionProperty); set => SetValue(DescriptionProperty, value); }
    public object? Leading { get => GetValue(LeadingProperty); set => SetValue(LeadingProperty, value); }
    public object? Trailing { get => GetValue(TrailingProperty); set => SetValue(TrailingProperty, value); }
    public string Meta { get => (string)GetValue(MetaProperty); set => SetValue(MetaProperty, value); }
    public object? MetaIcon { get => GetValue(MetaIconProperty); set => SetValue(MetaIconProperty, value); }
    public string Highlight { get => (string)GetValue(HighlightProperty); set => SetValue(HighlightProperty, value); }
    public bool IsMuted { get => (bool)GetValue(IsMutedProperty); set => SetValue(IsMutedProperty, value); }
    public bool HidesTrailing { get => (bool)GetValue(HidesTrailingProperty); set => SetValue(HidesTrailingProperty, value); }
    public bool IsRenaming { get => (bool)GetValue(IsRenamingProperty); set => SetValue(IsRenamingProperty, value); }
    public string RenameLabel { get => (string)GetValue(RenameLabelProperty); set => SetValue(RenameLabelProperty, value); }
#pragma warning restore CS1591

    /// <summary>A person entered a new label. The application saves it and changes <see cref="Label"/>.</summary>
    public event EventHandler<string>? Renamed;

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        if (item is null)
        {
            DependencyObject? parent = this;
            while (parent is not null and not SelectorItem) parent = VisualTreeHelper.GetParent(parent);
            item = parent as SelectorItem;
            item?.RegisterPropertyChangedCallback(SelectorItem.IsSelectedProperty, (_, _) => Update());
            if (item is not null) Follow(item);
        }
        var field = (TextBox)GetTemplateChild("Field");
        field.KeyDown += (_, args) =>
        {
            args.Handled = true;
            if (args.Key is VirtualKey.Enter or VirtualKey.Escape) EndRenaming(args.Key == VirtualKey.Enter, true);
        };
        field.LostFocus += (_, _) => EndRenaming(true, false);
        Update();
        ShowField();
    }

    /// <summary>The list and the state of the item change parts of the content.</summary>
    void Follow(SelectorItem owner)
    {
        list = ItemsControl.ItemsControlFromItemContainer(owner) as ListView;
        if (list is not null && Cf.GetListVariant(list) is null) list = null;
        list?.RegisterPropertyChangedCallback(ListViewBase.IsItemClickEnabledProperty, (_, _) => Update());
        owner.PointerEntered += (_, _) => Activate(true);
        owner.PointerExited += (_, _) => Activate(false);
        owner.GotFocus += (_, _) => Activate(true);
        owner.LostFocus += (_, _) => Activate(false);

        void Activate(bool value)
        {
            isActive = value;
            if (GetTemplateChild("Trailing") is ContentPresenter trailing) trailing.Opacity = HidesTrailing && !isActive ? 0 : 1;
        }
    }

    void ShowField()
    {
        if (GetTemplateChild("Field") is not TextBox field) return;
        field.Visibility = IsRenaming ? Visibility.Visible : Visibility.Collapsed;
        ((TextBlock)GetTemplateChild("Label")).Opacity = IsRenaming ? 0 : 1;
        if (!IsRenaming) return;
        field.Text = Label;
        AutomationProperties.SetName(field, RenameLabel);
        field.UpdateLayout();
        field.Focus(FocusState.Programmatic);
        field.SelectAll();
    }

    /// <summary>Enter and a new focus save the label. Escape keeps the old one.</summary>
    internal void EndRenaming(bool saves, bool returnsFocus)
    {
        if (!IsRenaming) return;
        var text = ((TextBox)GetTemplateChild("Field")).Text.Trim();
        IsRenaming = false;
        if (returnsFocus) item?.Focus(FocusState.Keyboard);
        if (saves && text.Length > 0 && text != Label) Renamed?.Invoke(this, text);
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    /// <summary>WinUI gives an item with a control in it no name.</summary>
    void NameItem()
    {
        if (item is null || AutomationProperties.GetName(item) != itemName) return;
        itemName = ToString();
        AutomationProperties.SetName(item, itemName);
    }

    void Update()
    {
        NameItem();
        if (GetTemplateChild("Label") is not TextBlock label) return;
        var description = (TextBlock)GetTemplateChild("Description");
        var meta = (TextBlock)GetTemplateChild("Meta");
        var trailing = (ContentPresenter)GetTemplateChild("Trailing");
        var selected = item is { IsSelected: true };
        var hasMeta = Meta.Length > 0;
        // The label has the weight of the item, which changes with the selection.
        if (hasMeta) label.FontWeight = FontWeights.SemiBold;
        else label.ClearValue(TextBlock.FontWeightProperty);
        description.Visibility = Show(Description.Length > 0);
        meta.Visibility = Show(hasMeta);
        foreach (var text in (TextBlock[])[label, description])
        {
            text.TextWrapping = hasMeta ? TextWrapping.NoWrap : TextWrapping.Wrap;
            text.TextTrimming = hasMeta ? TextTrimming.CharacterEllipsis : TextTrimming.None;
        }
        Cf.SetHighlight(label, Highlight);
        Cf.SetHighlight(description, Highlight);
        var metaIcon = (ContentPresenter)GetTemplateChild("MetaIcon");
        metaIcon.Content = MetaIcon;
        metaIcon.Visibility = Show(MetaIcon is not null);
        trailing.Content = Trailing;
        trailing.Visibility = Show(Trailing is not null and not "");
        Grid.SetRow(trailing, hasMeta ? 1 : 0);
        // A part in two rows makes both of them higher, also the empty one.
        var rows = Description.Length > 0 || hasMeta ? 2 : 1;
        Grid.SetRowSpan(trailing, hasMeta ? 1 : rows);
        foreach (var name in (string[])["LeadingIcon", "Leading"]) Grid.SetRowSpan((FrameworkElement)GetTemplateChild(name), rows);
        var icon = Leading as IconElement;
        var box = (Viewbox)GetTemplateChild("LeadingIcon");
        var leading = (ContentPresenter)GetTemplateChild("Leading");
        if (box.Child != icon) box.Child = icon;
        leading.Content = icon is null ? Leading : null;
        box.Visibility = Show(icon is not null);
        leading.Visibility = Show(icon is null && Leading is not null);

        // An item of a list is weak as a whole. WinUI does not do this for an item of a tree.
        Opacity = item is TreeViewItem && !IsEnabled ? CfResources.Number(this, "CfDisabledOpacity") : 1;
        trailing.Opacity = HidesTrailing && !isActive ? 0 : 1;
        VisualStateManager.GoToState(this, list is null ? "Choice" : list.IsItemClickEnabled ? "Link" : "Row", false);
        if (list is not null && icon is not null) icon.SetBrush(IconElement.ForegroundProperty, CfColor.TextMuted);

        // The item gives its color to the label. The other parts have their own color while the item is not selected.
        if (IsMuted) label.SetBrush(TextBlock.ForegroundProperty, CfColor.TextSubtle);
        else label.ClearResource(TextBlock.ForegroundProperty);
        if (selected || IsMuted) trailing.ClearResource(ContentPresenter.ForegroundProperty);
        else trailing.SetBrush(ContentPresenter.ForegroundProperty, CfColor.TextMuted);
        if (selected)
        {
            meta.ClearResource(TextBlock.ForegroundProperty);
            metaIcon.ClearResource(ContentPresenter.ForegroundProperty);
        }
        else
        {
            meta.SetBrush(TextBlock.ForegroundProperty, CfColor.TextMuted);
            metaIcon.SetBrush(ContentPresenter.ForegroundProperty, CfColor.TextMuted);
        }
        if (IsMuted) trailing.SetBrush(ContentPresenter.ForegroundProperty, CfColor.TextSubtle);

        static Visibility Show(bool value) => value ? Visibility.Visible : Visibility.Collapsed;
    }

    /// <summary>All texts. They are the name of the item in the list.</summary>
    public override string ToString() => string.Join(", ", ((string?[])[Label, Description, NameOf(MetaIcon), Meta, NameOf(Trailing)]).Where(text => !string.IsNullOrEmpty(text)));

    static string? NameOf(object? part) => part as string ?? (part as DependencyObject is { } element && AutomationProperties.GetName(element) is { Length: > 0 } name
        ? name : (part as CfPill)?.Content as string);

    /// <summary>The names of the parts can change without another part.</summary>
    static void FollowName(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        var item = (CfListItem)target;
        if (args.OldValue is DependencyObject old && item.names.Remove(old, out var token)) old.UnregisterPropertyChangedCallback(AutomationProperties.NameProperty, token);
        if (args.NewValue is DependencyObject next) item.names[next] = next.RegisterPropertyChangedCallback(AutomationProperties.NameProperty, (_, _) => item.NameItem());
        item.Update();
    }

    sealed partial class Peer(CfListItem owner) : FrameworkElementAutomationPeer(owner)
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Text;
        protected override string GetNameCore() => owner.ToString();

        // The texts are the name. A button or a switch in the row stays a part of its own.
        protected override IList<AutomationPeer> GetChildrenCore() =>
            (base.GetChildrenCore() ?? (IEnumerable<AutomationPeer>)[]).Where(peer => peer is FrameworkElementAutomationPeer { Owner: Control { IsTabStop: true } }).ToList();
    }
}
