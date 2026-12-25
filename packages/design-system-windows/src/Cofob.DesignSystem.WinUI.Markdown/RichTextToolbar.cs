using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.Media;
using Windows.System;

namespace Cofob.DesignSystem;

/// <summary>
/// The tools of a <see cref="CfRichTextEditor"/>. Tab goes to one of them, and the arrow keys go to the others. A click does not move
/// the focus out of the text.
/// </summary>
sealed partial class RichTextToolbar : Grid
{
    readonly CfRichTextEditor editor;
    readonly CfInline tools = new() { Gap = CfGap.Sm };
    readonly ContentPresenter actions = new();
    readonly Dictionary<CfRichTextTools, Control> buttons = [];
    readonly TextBlock styleName = new() { VerticalAlignment = VerticalAlignment.Center };
    readonly MenuFlyout styles = new();
    readonly TextBox address = new();
    readonly Button apply = new(), open = new(), remove = new();
    readonly Flyout form;

    public RichTextToolbar(CfRichTextEditor owner)
    {
        editor = owner;
        TabFocusNavigation = KeyboardNavigationMode.Once;
        XYFocusKeyboardNavigation = XYFocusKeyboardNavigationMode.Enabled;
        BorderThickness = new(0, 0, 0, 1);
        this.SetBrush(BorderBrushProperty, CfColor.Border).SetResource(PaddingProperty, "CfSpace1", space => new Thickness((double)space));
        Children.Add(tools);
        AddGroup(Action(CfRichTextTools.Undo, Glyph("\uE7A7"), () => editor.Undo()), Action(CfRichTextTools.Redo, Glyph("\uE7A6"), () => editor.Redo()));
        AddGroup(Styles());
        AddGroup(
            Toggle(CfRichTextTools.Bold, Glyph("\uE8DD")), Toggle(CfRichTextTools.Italic, Glyph("\uE8DB")),
            Toggle(CfRichTextTools.Code, Glyph("\uE943")), Toggle(CfRichTextTools.Link, Glyph("\uE71B")));
        AddGroup(Toggle(CfRichTextTools.BulletList, Glyph("\uE8FD")), Toggle(CfRichTextTools.NumberedList, Numbers()));
        tools.Children.Add(actions);

        Cf.SetVariant(open, CfVariant.Secondary);
        Cf.SetVariant(remove, CfVariant.Secondary);
        foreach (var button in (Button[])[apply, open, remove]) Cf.SetSize(button, CfSize.Sm);
        form = new()
        {
            Content = new StackPanel
            {
                Width = 288,
                Children = { address, new CfInline { Gap = CfGap.Sm, Margin = new(0, 12, 0, 0), Children = { apply, open, remove } } },
            },
        };
        apply.Click += (_, _) => Apply();
        address.KeyDown += (_, args) =>
        {
            if (args.Key != VirtualKey.Enter) return;
            args.Handled = true;
            Apply();
        };
        address.TextChanged += (_, _) => Cf.SetError(address, "");
        remove.Click += (_, _) =>
        {
            form.Hide();
            editor.SetLink(null);
        };
        open.Click += async (_, _) =>
        {
            if (MarkdownUrl.Absolute(address.Text, editor.LinkProtocols) is { } url) await Launcher.LaunchUriAsync(url);
        };
        form.Closed += (_, _) => editor.FocusInput();
    }

    /// <summary>The form for the address of a link.</summary>
    internal Flyout Form => form;

    internal TextBox Address => address;

    internal Control Tool(CfRichTextTools tool) => buttons[tool];

    void AddGroup(params Control[] children)
    {
        var group = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 2 };
        foreach (var child in children)
        {
            // The text keeps the focus and the selection.
            child.AllowFocusOnInteraction = false;
            child.SetBrush(Control.ForegroundProperty, CfColor.TextMuted);
            group.Children.Add(child);
        }
        tools.Children.Add(group);
    }

    static FontIcon Glyph(string glyph) => new() { Glyph = glyph };

    /// <summary>The font of Windows has no icon for a list with numbers.</summary>
    static PathIcon Numbers() => new()
    {
        Data = (Geometry)XamlBindingHelper.ConvertValue(typeof(Geometry),
            "M7,2H16V3.2H7Z M7,7.4H16V8.6H7Z M7,12.8H16V14H7Z M1.6,.6H3V4.6H2V1.6H1Z "
            + "M.8,6H3.6V8.5H1.8V9.1H3.6V10H.8V7.6H2.6V6.9H.8Z M.8,11.4H3.6V15.4H.8V14.5H2.6V13.8H1.2V13H2.6V12.3H.8Z"),
    };

    Button Action(CfRichTextTools tool, IconElement icon, Action run)
    {
        var button = new Button { Content = icon };
        Cf.SetIsIconOnly(button, true);
        Cf.SetVariant(button, CfVariant.Ghost);
        Cf.SetSize(button, CfSize.Sm);
        button.Click += (_, _) => run();
        buttons.Add(tool, button);
        return button;
    }

    ToggleButton Toggle(CfRichTextTools tool, IconElement icon)
    {
        var button = new ToggleButton
        {
            Content = icon,
            Style = (Style)Application.Current.Resources["CfToggleItemSmStyle"],
            Background = new SolidColorBrush(Microsoft.UI.Colors.Transparent),
            BorderThickness = new(0),
        };
        button.Click += (_, _) =>
        {
            editor.Toggle(tool);
            // The button changes itself first, but the text says what is on.
            button.IsChecked = editor.IsActive(tool);
        };
        buttons.Add(tool, button);
        return button;
    }

    DropDownButton Styles()
    {
        var button = new DropDownButton { Content = styleName, Flyout = styles };
        Cf.SetVariant(button, CfVariant.Ghost);
        Cf.SetSize(button, CfSize.Sm);
        // The name changes, and the tools after it must not move.
        styleName.SetResource(MinWidthProperty, "CfDensityScale", scale => (double)scale * 72);
        styles.Opening += (_, _) => FillStyles();
        buttons.Add(CfRichTextTools.Headings, button);
        return button;
    }

    void FillStyles()
    {
        styles.Items.Clear();
        foreach (var level in editor.HeadingLevels.Prepend(0))
        {
            var item = new RadioMenuFlyoutItem
            {
                Text = NameOf(level),
                GroupName = "Styles",
                IsChecked = level == editor.HeadingLevel && !editor.IsActive(CfRichTextTools.BulletList) && !editor.IsActive(CfRichTextTools.NumberedList),
            };
            item.Click += (_, _) => editor.SetHeading(level);
            styles.Items.Add(item);
        }
    }

    string NameOf(int level) => level == 0 ? editor.Labels.Paragraph : editor.Labels.HeadingLevel(level);

    public void EditLink()
    {
        address.Text = editor.LinkUrl ?? "";
        Cf.SetError(address, "");
        remove.Visibility = open.Visibility = editor.LinkUrl is null ? Visibility.Collapsed : Visibility.Visible;
        var button = buttons[CfRichTextTools.Link];
        form.ShowAt(Visibility == Visibility.Visible && button.Visibility == Visibility.Visible ? button : editor.Input);
    }

    internal void Apply()
    {
        if (MarkdownUrl.Complete(address.Text, editor.LinkProtocols) is not { } url)
        {
            Cf.SetError(address, editor.Labels.InvalidUrl);
            return;
        }
        form.Hide();
        editor.SetLink(url);
    }

    public void Update()
    {
        var labels = editor.Labels;
        AutomationProperties.SetName(this, labels.Toolbar);
        var formats = editor.Formats | CfRichTextTools.Undo | CfRichTextTools.Redo;
        foreach (var (tool, button) in buttons)
        {
            button.Visibility = editor.Tools.HasFlag(tool) && formats.HasFlag(tool) ? Visibility.Visible : Visibility.Collapsed;
            if (button is ToggleButton toggle) toggle.IsChecked = editor.IsActive(tool);
        }
        foreach (var group in tools.Children.OfType<StackPanel>())
        {
            group.Visibility = group.Children.Any(child => child.Visibility == Visibility.Visible) ? Visibility.Visible : Visibility.Collapsed;
        }
        actions.Content = editor.Actions;
        actions.Visibility = editor.Actions is null ? Visibility.Collapsed : Visibility.Visible;
        Visibility = !editor.IsReadOnly && tools.Children.Any(child => child.Visibility == Visibility.Visible) ? Visibility.Visible : Visibility.Collapsed;

        Name(CfRichTextTools.Undo, labels.Undo);
        Name(CfRichTextTools.Redo, labels.Redo);
        Name(CfRichTextTools.Bold, labels.Bold);
        Name(CfRichTextTools.Italic, labels.Italic);
        Name(CfRichTextTools.Code, labels.Code);
        Name(CfRichTextTools.Link, labels.Link);
        Name(CfRichTextTools.BulletList, labels.BulletList);
        Name(CfRichTextTools.NumberedList, labels.NumberedList);
        styleName.Text = NameOf(editor.HeadingLevel);
        AutomationProperties.SetName(buttons[CfRichTextTools.Headings], $"{labels.Heading}, {styleName.Text}");
        Enable(CfRichTextTools.Undo, editor.CanUndo);
        Enable(CfRichTextTools.Redo, editor.CanRedo);
        address.Header = labels.Url;
        (apply.Content, open.Content, remove.Content) = (labels.Apply, labels.Open, labels.Remove);

        void Name(CfRichTextTools tool, string name)
        {
            var button = buttons[tool];
            if (AutomationProperties.GetName(button) == name) return;
            AutomationProperties.SetName(button, name);
            ToolTipService.SetToolTip(button, name);
        }

        void Enable(CfRichTextTools tool, bool isEnabled)
        {
            var button = buttons[tool];
            if (button.IsEnabled == isEnabled) return;
            // A button that is off loses the focus to any other control.
            if (!isEnabled && button.FocusState != FocusState.Unfocused) editor.FocusInput();
            button.IsEnabled = isEnabled;
        }
    }

    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(RichTextToolbar owner) : FrameworkElementAutomationPeer(owner)
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.ToolBar;
    }
}
