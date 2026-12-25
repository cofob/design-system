using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

public static partial class Cf
{
    /// <summary>
    /// The name of the button in the corner of a ContentDialog that opens with <see cref="ShowAsync"/>. With empty text there
    /// is no button.
    /// </summary>
    public static readonly DependencyProperty CloseLabelProperty = Register("CloseLabel", typeof(string), "Close dialog");

#pragma warning disable CS1591 // The properties have the documentation.
    public static string GetCloseLabel(ContentDialog element) => (string)element.GetValue(CloseLabelProperty);
    public static void SetCloseLabel(ContentDialog element, string? value) => element.SetValue(CloseLabelProperty, value ?? "");
#pragma warning restore CS1591

    /// <summary>
    /// Opens a dialog in the window of an element. The dialog gets the color mode, the density, and the direction of the
    /// element, a Cf.Description under a title of text, and the button of <see cref="CloseLabelProperty"/>. A window shows one
    /// dialog at a time.
    /// </summary>
    /// <param name="dialog">The dialog.</param>
    /// <param name="owner">The element that opens the dialog. It gets the focus back if the element with the focus is gone.</param>
    public static async Task<ContentDialogResult> ShowAsync(this ContentDialog dialog, FrameworkElement owner)
    {
        dialog.XamlRoot = owner.XamlRoot;
        dialog.FlowDirection = owner.FlowDirection;
        SetDensity(dialog, DensityOf(owner));
        void FollowTheme(FrameworkElement sender, object? args) => dialog.RequestedTheme = owner.ActualTheme;
        FollowTheme(owner, null);
        CfDialogTitle.Apply(dialog);
        var label = GetCloseLabel(dialog);
        // The dialog of WinUI has no button in the corner, and a dialog without a button closes only with the keyboard.
        if (CfTheme.Current.Style == CfStyle.System && dialog is not CfDrawer and not CfCommandPalette and not CfLightbox && label.Length > 0
            && dialog.PrimaryButtonText.Length + dialog.SecondaryButtonText.Length + dialog.CloseButtonText.Length == 0)
        {
            dialog.CloseButtonText = "Close";
        }
        CfTemplate.SetDismissVisibility(dialog, label.Length > 0 ? Visibility.Visible : Visibility.Collapsed);
        if (CfTemplate.GetDismissCommand(dialog) is null)
        {
            var hide = new XamlUICommand();
            hide.ExecuteRequested += (_, _) => dialog.Hide();
            CfTemplate.SetDismissCommand(dialog, hide);
        }
        owner.ActualThemeChanged += FollowTheme;
        // A dialog that closed just before gives the focus back late, and takes it from this one. So this brings it back.
        Control? last = null;
        void KeepFocus(object? sender, FocusManagerGotFocusEventArgs args)
        {
            if (!IsBehindDialog(args.NewFocusedElement, owner.XamlRoot)) last = args.NewFocusedElement as Control ?? last;
            else dialog.DispatcherQueue.TryEnqueue(() =>
            {
                if (OpenDialog == dialog) last?.Focus(FocusState.Programmatic);
            });
        }
        void Release(ContentDialog sender, ContentDialogClosingEventArgs args) => FocusManager.GotFocus -= KeepFocus;
        FocusManager.GotFocus += KeepFocus;
        dialog.Closing += Release;
        OpenDialog = dialog;
        try
        {
            return await dialog.ShowAsync();
        }
        finally
        {
            owner.ActualThemeChanged -= FollowTheme;
            FocusManager.GotFocus -= KeepFocus;
            dialog.Closing -= Release;
            if (OpenDialog == dialog) OpenDialog = null;
            // The focus belongs to the next dialog if there is one.
            if (OpenDialog is null && owner is Control { IsLoaded: true } control && !HasVisibleFocus(owner.XamlRoot)) control.Focus(FocusState.Programmatic);
        }
    }

    /// <summary>The dialog that opened last, for the pictures of the gallery.</summary>
    internal static ContentDialog? OpenDialog { get; private set; }

    /// <summary>The element is in the page and not in a dialog, a list, or a menu.</summary>
    static bool IsBehindDialog(DependencyObject? element, XamlRoot root)
    {
        while (element is not null && element != root.Content) element = VisualTreeHelper.GetParent(element);
        return element is not null;
    }

    /// <summary>A menu that opened the dialog closes with it, and then no element has the focus.</summary>
    static bool HasVisibleFocus(XamlRoot root) => FocusManager.GetFocusedElement(root) is FrameworkElement { IsLoaded: true, ActualHeight: > 0 } element
        && element is not ScrollViewer and not Popup;

    static FrameworkElement? Part(DependencyObject root, string name)
    {
        for (var index = 0; index < VisualTreeHelper.GetChildrenCount(root); index++)
        {
            var child = VisualTreeHelper.GetChild(root, index);
            if (child is FrameworkElement element && element.Name == name) return element;
            if (Part(child, name) is { } found) return found;
        }
        return null;
    }

    /// <summary>Finds a part of an open dialog. WinUI moves the parts of a dialog into a popup.</summary>
    internal static FrameworkElement? DialogPart(ContentDialog dialog, string name) =>
        Part(dialog, name) ?? VisualTreeHelper.GetOpenPopupsForXamlRoot(dialog.XamlRoot).Select(popup => Part(popup.Child, name)).FirstOrDefault(part => part is not null);

    static CfDensity? DensityOf(DependencyObject? element)
    {
        for (; element is not null; element = VisualTreeHelper.GetParent(element))
        {
            if (GetDensity(element) is { } density) return density;
        }
        return null;
    }

    static readonly DependencyProperty HasMenuSizeProperty = Register("HasMenuSize", typeof(bool), false);

    /// <summary>Menus and dialogs take their size when they open.</summary>
    static void ApplyOverlaySize(DependencyObject target)
    {
        switch (target)
        {
            case ContentDialog dialog:
                dialog.Resources["ContentDialogMaxWidth"] = GetSize(dialog) switch { CfSize.Lg => 896.0, CfSize.Md => 576.0, _ => 416.0 };
                break;
            case MenuFlyout menu when !(bool)menu.GetValue(HasMenuSizeProperty):
                menu.SetValue(HasMenuSizeProperty, true);
                menu.Opening += (_, _) => SizeItems(menu.Items, GetSize(menu));
                break;
            case MenuBar bar when !(bool)bar.GetValue(HasMenuSizeProperty):
                bar.SetValue(HasMenuSizeProperty, true);
                bar.Loaded += (_, _) => SizeBar(bar);
                break;
            case MenuBar { IsLoaded: true } bar:
                SizeBar(bar);
                break;
        }
    }

    static void SizeBar(MenuBar bar)
    {
        if (CfTheme.Current.Style == CfStyle.System) return;
        var size = GetSize(bar);
        foreach (var item in bar.Items)
        {
            item.SetResource(FrameworkElement.MinHeightProperty, $"CfControlHeight{size}")
                .SetResource(Control.PaddingProperty, $"CfMenuBarItemPadding{size}")
                .SetResource(Control.FontSizeProperty, $"CfFont{size}");
            SizeItems(item.Items, size);
        }
    }

    static void SizeItems(IEnumerable<MenuFlyoutItemBase> items, CfSize size)
    {
        // The menus of WinUI have one size.
        if (CfTheme.Current.Style == CfStyle.System) return;
        foreach (var item in items)
        {
            if (item is CfMenuHeader) item.SetResource(Control.PaddingProperty, $"CfMenuLabelPadding{size}");
            if (item is MenuFlyoutSeparator) continue;
            item.SetResource(FrameworkElement.MinHeightProperty, $"CfRowHeight{size}")
                .SetResource(Control.PaddingProperty, $"CfMenuItemPadding{size}")
                .SetResource(Control.FontSizeProperty, $"CfFont{size}");
            if (item is MenuFlyoutSubItem menu) SizeItems(menu.Items, size);
        }
    }

    /// <summary>The presenter of a menu exists only while the menu is open.</summary>
    static void ApplyDensityToMenu(MenuFlyout menu)
    {
        for (DependencyObject? element = menu.Items.FirstOrDefault(); element is not null; element = VisualTreeHelper.GetParent(element))
        {
            if (element is MenuFlyoutPresenter presenter) ApplyDensity(presenter, GetDensity(menu));
        }
    }
}

/// <summary>The title of a dialog and the text under it.</summary>
sealed partial class CfDialogTitle : StackPanel
{
    readonly string title;

    CfDialogTitle(string title, string description)
    {
        this.title = title;
        Children.Add(new TextBlock { Text = title, TextWrapping = TextWrapping.Wrap });
        Children.Add(new TextBlock { Text = description, TextWrapping = TextWrapping.Wrap, FontWeight = Microsoft.UI.Text.FontWeights.Normal }
            .SetResource(TextBlock.FontSizeProperty, "CfFontMd")
            .SetResource(MarginProperty, "CfDialogDescriptionMargin")
            .SetBrush(TextBlock.ForegroundProperty, CfColor.TextMuted));
    }

    public static void Apply(ContentDialog dialog)
    {
        var title = dialog.Title is CfDialogTitle own ? own.title : dialog.Title as string;
        if (title is null) return;
        var description = Cf.GetDescription(dialog);
        dialog.Title = description.Length > 0 ? new CfDialogTitle(title, description) : title;
        AutomationProperties.SetName(dialog, title);
        AutomationProperties.SetFullDescription(dialog, description);
    }
}
