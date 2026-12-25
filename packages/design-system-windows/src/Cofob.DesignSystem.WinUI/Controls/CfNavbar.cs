using System.Collections.ObjectModel;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Markup;

namespace Cofob.DesignSystem;

/// <summary>
/// A link to a page of the application, in a CfNavbar. Use NavigateUri for a web page, and Click for a page of the
/// application.
/// </summary>
public partial class CfNavLink : HyperlinkButton
{
    /// <summary>The page of the link is open.</summary>
    public static readonly DependencyProperty IsCurrentProperty = DependencyProperty.Register(
        nameof(IsCurrent), typeof(bool), typeof(CfNavLink), new(false, (target, _) => ((CfNavLink)target).UpdateState()));

    /// <summary>Creates the link.</summary>
    public CfNavLink() => DefaultStyleKey = typeof(CfNavLink);

    /// <inheritdoc cref="IsCurrentProperty"/>
    public bool IsCurrent { get => (bool)GetValue(IsCurrentProperty); set => SetValue(IsCurrentProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        UpdateState();
    }

    /// <summary>The link is in the menu of a narrow bar.</summary>
    internal bool IsInMenu
    {
        get;
        set
        {
            field = value;
            UpdateState();
        }
    }

    void UpdateState()
    {
        VisualStateManager.GoToState(this, IsCurrent ? IsInMenu ? "CurrentInMenu" : "Current" : "Other", false);
        VisualStateManager.GoToState(this, IsInMenu ? "Menu" : "Bar", false);
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    /// <summary>Assistive technology reads the current page as the selected one.</summary>
    sealed partial class Peer(CfNavLink owner) : HyperlinkButtonAutomationPeer(owner), ISelectionItemProvider
    {
        protected override object? GetPatternCore(PatternInterface patternInterface) =>
            patternInterface == PatternInterface.SelectionItem ? this : base.GetPatternCore(patternInterface);

        public bool IsSelected => owner.IsCurrent;
        public IRawElementProviderSimple? SelectionContainer => null;
        public void AddToSelection() => Select();
        public void RemoveFromSelection() { }
        public void Select() => ((IInvokeProvider)this).Invoke();
    }
}

/// <summary>
/// A name, links, and actions in one line. In a narrow window the links and the actions are in a menu. Use it as the
/// Content of a TitleBar or at the top of a page.
/// </summary>
[ContentProperty(Name = nameof(Items))]
public sealed partial class CfNavbar : Control
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfNavbar), new(value, (target, _) => ((CfNavbar)target).Update()));

    /// <summary>The name of the application, or a link to its first page.</summary>
    public static readonly DependencyProperty BrandProperty = Register(nameof(Brand), typeof(object), null);

    /// <summary>Buttons after the links.</summary>
    public static readonly DependencyProperty ActionsProperty = Register(nameof(Actions), typeof(object), null);

    /// <summary>
    /// The width under which the links are in the menu. 0 is never. Without a number the bar uses the menu when the links
    /// have not enough space.
    /// </summary>
    public static readonly DependencyProperty CollapseWidthProperty = Register(nameof(CollapseWidth), typeof(double), double.NaN);

    /// <summary>The menu is open. It has no effect in a wide bar.</summary>
    public static readonly DependencyProperty IsMenuOpenProperty = Register(nameof(IsMenuOpen), typeof(bool), false);

    /// <summary>The name of the menu button for assistive technology.</summary>
    public static readonly DependencyProperty MenuLabelProperty = Register(nameof(MenuLabel), typeof(string), "Menu");

    readonly StackPanel navigation = new();
    readonly StackPanel links = new();
    readonly ContentPresenter actions = new() { HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Center };
    readonly Border line = new() { Height = 1 };
    readonly Flyout menu = new() { Placement = FlyoutPlacementMode.BottomEdgeAlignedRight };
    Border? place;
    Button? button;
    double natural;

    /// <summary>Creates the bar.</summary>
    public CfNavbar()
    {
        DefaultStyleKey = typeof(CfNavbar);
        navigation.Children.Add(links);
        navigation.Children.Add(line);
        navigation.Children.Add(actions);
        line.SetBrush(Border.BackgroundProperty, CfColor.Border);
        Items.CollectionChanged += (_, _) =>
        {
            links.Children.Clear();
            foreach (var item in Items)
            {
                links.Children.Add(item);
                item.Click -= CloseMenu;
                item.Click += CloseMenu;
            }
            Update();
        };
        menu.Opened += (_, _) => IsMenuOpen = true;
        menu.Closed += (_, _) => IsMenuOpen = false;
        SizeChanged += (_, _) => Update();
        Loaded += (_, _) => Update();
    }

    /// <summary>The links.</summary>
    public ObservableCollection<CfNavLink> Items { get; } = [];

    /// <inheritdoc cref="BrandProperty"/>
    public object? Brand { get => GetValue(BrandProperty); set => SetValue(BrandProperty, value); }

    /// <inheritdoc cref="ActionsProperty"/>
    public object? Actions { get => GetValue(ActionsProperty); set => SetValue(ActionsProperty, value); }

    /// <inheritdoc cref="CollapseWidthProperty"/>
    public double CollapseWidth { get => (double)GetValue(CollapseWidthProperty); set => SetValue(CollapseWidthProperty, value); }

    /// <inheritdoc cref="IsMenuOpenProperty"/>
    public bool IsMenuOpen { get => (bool)GetValue(IsMenuOpenProperty); set => SetValue(IsMenuOpenProperty, value); }

    /// <inheritdoc cref="MenuLabelProperty"/>
    public string MenuLabel { get => (string)GetValue(MenuLabelProperty); set => SetValue(MenuLabelProperty, value); }

    /// <summary>The links are in the menu.</summary>
    public bool IsCollapsed { get; private set; }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        place?.Child = null;
        place = GetTemplateChild("Navigation") as Border;
        button = GetTemplateChild("MenuButton") as Button;
        button?.Click += (_, _) => IsMenuOpen = true;
        menu.Content = null;
        IsCollapsed = false;
        place?.Child = navigation;
        Arrange(false);
        Update();
    }

    void CloseMenu(object sender, RoutedEventArgs args) => menu.Hide();

    void Update()
    {
        if (place is null || button is null) return;
        actions.Content = Actions;
        actions.Visibility = Show(Actions is not null);
        AutomationProperties.SetName(button, MenuLabel);
        ToolTipService.SetToolTip(button, MenuLabel);
        if (!IsCollapsed)
        {
            place.Measure(new(double.PositiveInfinity, double.PositiveInfinity));
            natural = place.DesiredSize.Width;
        }
        if (ActualWidth > 0)
        {
            var brand = (FrameworkElement)GetTemplateChild("BrandPart");
            brand.Measure(new(double.PositiveInfinity, double.PositiveInfinity));
            var collapsed = double.IsNaN(CollapseWidth)
                ? brand.DesiredSize.Width + natural + CfResources.Number(this, "CfSpace4") + Padding.Left + Padding.Right > ActualWidth + 0.5
                : ActualWidth < CollapseWidth;
            if (collapsed != IsCollapsed) Arrange(collapsed);
        }
        if (IsMenuOpen && IsCollapsed && IsLoaded && !menu.IsOpen) menu.ShowAt(button);
        if ((!IsMenuOpen || !IsCollapsed) && menu.IsOpen) menu.Hide();
    }

    /// <summary>Moves the links and the actions between the bar and the menu.</summary>
    void Arrange(bool collapsed)
    {
        if (collapsed != IsCollapsed)
        {
            if (collapsed)
            {
                place!.Child = null;
                menu.Content = navigation;
            }
            else
            {
                menu.Hide();
                menu.Content = null;
                place!.Child = navigation;
            }
        }
        IsCollapsed = collapsed;
        button!.Visibility = Show(collapsed);
        place!.Visibility = Show(!collapsed);
        line.Visibility = Show(collapsed && Actions is not null);
        links.Orientation = navigation.Orientation = collapsed ? Orientation.Vertical : Orientation.Horizontal;
        links.SetResource(StackPanel.SpacingProperty, collapsed ? "CfSpace0" : "CfSpace3");
        navigation.SetResource(StackPanel.SpacingProperty, collapsed ? "CfSpace3" : "CfSpace4");
        foreach (var link in Items) link.IsInMenu = collapsed;
    }

    static Visibility Show(bool value) => value ? Visibility.Visible : Visibility.Collapsed;

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfLandmarkPeer(this);
}

/// <summary>A group that assistive technology lists as navigation.</summary>
sealed partial class CfLandmarkPeer(FrameworkElement owner) : FrameworkElementAutomationPeer(owner)
{
    /// <inheritdoc/>
    protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Group;

    /// <inheritdoc/>
    protected override AutomationLandmarkType GetLandmarkTypeCore() => AutomationLandmarkType.Navigation;
}
