using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Windows.System;

namespace Cofob.DesignSystem;

/// <summary>
/// Shows one of some panels. The items are CfTab. For pages of the application use a SelectorBar, and for documents that a
/// person opens and closes a TabView.
/// </summary>
public sealed partial class CfTabs : ItemsControl
{
    static DependencyProperty Register(string name, Type type, object? value, PropertyChangedCallback? changed = null) =>
        DependencyProperty.Register(name, type, typeof(CfTabs), new(value, changed ?? ((target, _) => ((CfTabs)target).Update())));

    /// <summary>The index of the tab whose panel is visible.</summary>
    public static readonly DependencyProperty SelectedIndexProperty = Register(nameof(SelectedIndex), typeof(int), 0, (target, _) => ((CfTabs)target).OnSelected());

    /// <summary>Puts the tabs over the panel or before it.</summary>
    public static readonly DependencyProperty OrientationProperty = Register(nameof(Orientation), typeof(Orientation), Orientation.Horizontal);

    /// <summary>The arrow keys only move the focus. Enter or Space selects the tab. Use it for panels that load slowly.</summary>
    public static readonly DependencyProperty IsManualProperty = Register(nameof(IsManual), typeof(bool), false);

    /// <summary>The panel scrolls when the control has not enough height. Turn it off for content that scrolls itself.</summary>
    public static readonly DependencyProperty IsScrollableProperty = Register(nameof(IsScrollable), typeof(bool), true);

    /// <summary>Controls with the same key select the tab with the same name together.</summary>
    public static readonly DependencyProperty SyncKeyProperty = Register(nameof(SyncKey), typeof(string), "");

    /// <summary>The loaded controls of a thread. Those with a SyncKey look for each other here.</summary>
    [ThreadStatic] static List<CfTabs>? loaded;

    static List<CfTabs> Others => loaded ??= [];

    /// <summary>Creates the control.</summary>
    public CfTabs()
    {
        DefaultStyleKey = typeof(CfTabs);
        Items.VectorChanged += (_, _) => Update();
        Loaded += (_, _) =>
        {
            Others.Add(this);
            Update();
        };
        Unloaded += (_, _) => Others.Remove(this);
    }

    /// <inheritdoc cref="SelectedIndexProperty"/>
    public int SelectedIndex { get => (int)GetValue(SelectedIndexProperty); set => SetValue(SelectedIndexProperty, value); }

    /// <inheritdoc cref="OrientationProperty"/>
    public Orientation Orientation { get => (Orientation)GetValue(OrientationProperty); set => SetValue(OrientationProperty, value); }

    /// <inheritdoc cref="IsManualProperty"/>
    public bool IsManual { get => (bool)GetValue(IsManualProperty); set => SetValue(IsManualProperty, value); }

    /// <inheritdoc cref="IsScrollableProperty"/>
    public bool IsScrollable { get => (bool)GetValue(IsScrollableProperty); set => SetValue(IsScrollableProperty, value); }

    /// <inheritdoc cref="SyncKeyProperty"/>
    public string SyncKey { get => (string)GetValue(SyncKeyProperty); set => SetValue(SyncKeyProperty, value); }

    /// <summary>The selected tab.</summary>
    public CfTab? SelectedTab => SelectedIndex >= 0 && SelectedIndex < Items.Count ? Tabs[SelectedIndex] : null;

    /// <summary>Another tab is selected, by a person or by the application.</summary>
    public event EventHandler? SelectionChanged;

    internal CfTab[] Tabs => Items.Select((item, index) => item as CfTab ?? ContainerFromIndex(index) as CfTab).OfType<CfTab>().ToArray();

    /// <inheritdoc/>
    protected override bool IsItemItsOwnContainerOverride(object item) => item is CfTab;

    /// <inheritdoc/>
    protected override DependencyObject GetContainerForItemOverride() => new CfTab();

    /// <inheritdoc/>
    protected override void PrepareContainerForItemOverride(DependencyObject element, object item)
    {
        base.PrepareContainerForItemOverride(element, item);
        Update();
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    internal void Select(CfTab tab)
    {
        if (Array.IndexOf(Tabs, tab) is var index and >= 0) SelectedIndex = index;
    }

    void OnSelected()
    {
        Update();
        if (SyncKey.Length > 0 && SelectedTab?.Header is { } header)
        {
            foreach (var other in Others.Where(other => other != this && other.SyncKey == SyncKey).ToArray())
            {
                var index = Array.FindIndex(other.Tabs, tab => tab.IsEnabled && Equals(tab.Header, header));
                if (index >= 0) other.SelectedIndex = index;
            }
        }
        SelectionChanged?.Invoke(this, EventArgs.Empty);
    }

    void Update()
    {
        var tabs = Tabs;
        var selected = SelectedTab;
        for (var index = 0; index < tabs.Length; index++)
        {
            var tab = tabs[index];
            tab.Owner = this;
            tab.IsVertical = Orientation == Orientation.Vertical;
            tab.IsChecked = tab == selected;
            tab.IsTabStop = tab == (selected is { IsEnabled: true } ? selected : tabs.FirstOrDefault(other => other.IsEnabled));
            AutomationProperties.SetPositionInSet(tab, index + 1);
            AutomationProperties.SetSizeOfSet(tab, tabs.Length);
        }
        if (GetTemplateChild("Presenter") is not CfTabPanel presenter) return;
        VisualStateManager.GoToState(this, Orientation.ToString(), false);
        if (ItemsPanelRoot is StackPanel strip) strip.Orientation = Orientation;
        if (presenter.Content != selected?.Content) presenter.Content = selected?.Content;
        presenter.Tab = selected;
        if (ReadLocalValue(PaddingProperty) != DependencyProperty.UnsetValue) presenter.ClearResource(ContentPresenter.PaddingProperty);
        else presenter.SetResource(ContentPresenter.PaddingProperty, Orientation == Orientation.Vertical ? "CfTabsPaddingVertical" : "CfTabsPadding");
        var scroller = (ScrollViewer)GetTemplateChild("Scroller");
        scroller.VerticalScrollMode = IsScrollable ? ScrollMode.Auto : ScrollMode.Disabled;
        scroller.VerticalScrollBarVisibility = IsScrollable ? ScrollBarVisibility.Auto : ScrollBarVisibility.Disabled;
    }

    /// <summary>The arrow keys, Home, and End move the focus over the enabled tabs.</summary>
    internal bool Press(CfTab from, VirtualKey key)
    {
        var tabs = Tabs.Where(tab => tab.IsEnabled).ToList();
        var index = tabs.IndexOf(from);
        if (index < 0) return false;
        var forward = FlowDirection == FlowDirection.LeftToRight ? 1 : -1;
        int? next = (key, Orientation) switch
        {
            (VirtualKey.Right, Orientation.Horizontal) => index + forward,
            (VirtualKey.Left, Orientation.Horizontal) => index - forward,
            (VirtualKey.Down, Orientation.Vertical) => index + 1,
            (VirtualKey.Up, Orientation.Vertical) => index - 1,
            (VirtualKey.Home, _) => 0,
            (VirtualKey.End, _) => tabs.Count - 1,
            _ => null,
        };
        if (next is null) return false;
        var tab = tabs[(next.Value + tabs.Count) % tabs.Count];
        foreach (var other in tabs) other.IsTabStop = other == tab;
        tab.Focus(FocusState.Keyboard);
        tab.StartBringIntoView();
        if (!IsManual) Select(tab);
        return true;
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfTabs owner) : FrameworkElementAutomationPeer(owner), ISelectionProvider
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Tab;

        /// <summary>
        /// The tabs, and then the panel. The ScrollViewer around the tabs must not be here: WinUI replaces the ScrollViewer in the
        /// template of an ItemsControl with the control when it looks for the parent of a tab, and the control would then be in itself.
        /// </summary>
        protected override IList<AutomationPeer> GetChildrenCore() =>
            owner.Tabs.Where(tab => tab.Visibility == Visibility.Visible).Select(CreatePeerForElement)
                .Concat((base.GetChildrenCore() ?? (IEnumerable<AutomationPeer>)[]).Where(peer => peer is not FrameworkElementAutomationPeer { Owner: ScrollViewer { Name: "StripScroller" } }))
                .ToList();

        protected override AutomationOrientation GetOrientationCore() =>
            owner.Orientation == Orientation.Vertical ? AutomationOrientation.Vertical : AutomationOrientation.Horizontal;
        protected override object? GetPatternCore(PatternInterface patternInterface) =>
            patternInterface == PatternInterface.Selection ? this : base.GetPatternCore(patternInterface);

        public bool CanSelectMultiple => false;
        public bool IsSelectionRequired => true;
        public IRawElementProviderSimple[] GetSelection() =>
            owner.SelectedTab is { } tab ? new[] { ProviderFromPeer(CreatePeerForElement(tab)) } : Array.Empty<IRawElementProviderSimple>();
    }
}

/// <summary>One tab of a CfTabs. The content is its panel.</summary>
public sealed partial class CfTab : ToggleButton
{
    /// <summary>The name of the tab.</summary>
    public static readonly DependencyProperty HeaderProperty = DependencyProperty.Register(
        nameof(Header), typeof(object), typeof(CfTab), new(null));

    /// <summary>Creates the tab.</summary>
    public CfTab() => DefaultStyleKey = typeof(CfTab);

    /// <inheritdoc cref="HeaderProperty"/>
    public object? Header { get => GetValue(HeaderProperty); set => SetValue(HeaderProperty, value); }

    internal CfTabs? Owner { get; set; }

    internal bool IsVertical
    {
        get;
        set
        {
            field = value;
            VisualStateManager.GoToState(this, value ? "Vertical" : "Horizontal", false);
        }
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        IsVertical = IsVertical;
    }

    /// <inheritdoc/>
    protected override void OnToggle() => Owner?.Select(this);

    /// <inheritdoc/>
    protected override void OnKeyDown(KeyRoutedEventArgs args)
    {
        if (Owner?.Press(this, args.Key) == true) args.Handled = true;
        else base.OnKeyDown(args);
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer()
    {
        var peer = new Peer(this);
        if (Owner is { } owner) peer.SetParent(FrameworkElementAutomationPeer.CreatePeerForElement(owner));
        return peer;
    }

    sealed partial class Peer(CfTab tab) : FrameworkElementAutomationPeer(tab), ISelectionItemProvider
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.TabItem;
        protected override string GetNameCore() =>
            AutomationProperties.GetName(tab) is { Length: > 0 } name ? name : tab.Header as string ?? base.GetNameCore();
        protected override object? GetPatternCore(PatternInterface patternInterface) =>
            patternInterface == PatternInterface.SelectionItem ? this : base.GetPatternCore(patternInterface);

        public bool IsSelected => tab.IsChecked == true;
        public IRawElementProviderSimple? SelectionContainer =>
            tab.Owner is { } owner && CreatePeerForElement(owner) is { } peer ? ProviderFromPeer(peer) : null;
        public void AddToSelection() => Select();
        public void RemoveFromSelection() { }
        public void Select() => tab.Owner?.Select(tab);
    }
}

/// <summary>The panel of the selected tab. It has the name of the tab.</summary>
public sealed partial class CfTabPanel : ContentPresenter
{
    internal CfTab? Tab { get; set; }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Tab?.Header as string, AutomationControlType.Pane);
}
