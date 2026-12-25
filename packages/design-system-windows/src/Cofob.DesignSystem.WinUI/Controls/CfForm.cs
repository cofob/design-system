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

/// <summary>A control of the design system that can be a required field of a <see cref="CfForm"/>.</summary>
public interface ICfField
{
    /// <summary>There is no value.</summary>
    bool IsEmpty { get; }
}

/// <summary>Fields with a submit button. It checks the required fields and shows the errors at the fields.</summary>
[ContentProperty(Name = nameof(Children))]
public sealed partial class CfForm : ContentControl
{
    /// <summary>The messages. A key is the x:Name of a field. Set a new dictionary after each submit with errors.</summary>
    public static readonly DependencyProperty ErrorsProperty = DependencyProperty.Register(
        nameof(Errors), typeof(object), typeof(CfForm), new(null, (target, _) => ((CfForm)target).ShowErrors()));

    /// <summary>The title of the list of errors. Without it there is no list.</summary>
    public static readonly DependencyProperty SummaryProperty =
        DependencyProperty.Register(nameof(Summary), typeof(string), typeof(CfForm), new(""));

    /// <summary>Blocks another submit. <see cref="Action"/> sets it.</summary>
    public static readonly DependencyProperty IsPendingProperty =
        DependencyProperty.Register(nameof(IsPending), typeof(bool), typeof(CfForm), new(false));

    /// <summary>The message at a required field without a value.</summary>
    public static readonly DependencyProperty RequiredMessageProperty =
        DependencyProperty.Register(nameof(RequiredMessage), typeof(string), typeof(CfForm), new("Fill in this field."));

    /// <summary>
    /// The button submits its form. Set it on a ContentDialog for the primary button and a form in the content. The dialog then
    /// closes only if each required field has a value and <see cref="Action"/> succeeds.
    /// </summary>
    public static readonly DependencyProperty IsSubmitProperty = DependencyProperty.RegisterAttached(
        "IsSubmit", typeof(bool), typeof(CfForm), new(false, OnSubmitChanged));

    readonly CfFormSummary list = new() { Visibility = Visibility.Collapsed };
    readonly StackPanel fields = new() { Gap = CfGap.Md };
    readonly HashSet<Control> marked = [];
    ContentDialog? dialog;

    /// <summary>Creates the form.</summary>
    public CfForm()
    {
        IsTabStop = false;
        HorizontalContentAlignment = HorizontalAlignment.Stretch;
        Content = new StackPanel { Gap = CfGap.Md, Children = { list, fields } };
        KeyDown += (_, args) =>
        {
            // In a dialog, Enter presses the primary button.
            var submits = dialog is null && args.OriginalSource is TextBox { AcceptsReturn: false } or PasswordBox;
            if (args.Handled || args.Key != VirtualKey.Enter || !submits) return;
            args.Handled = true;
            Submit();
        };
        Loaded += (_, _) => ShowErrors();
    }

    /// <summary>The fields and the buttons.</summary>
    public UIElementCollection Children => fields.Children;

    /// <inheritdoc cref="ErrorsProperty"/>
    public IDictionary<string, string>? Errors { get => (IDictionary<string, string>?)GetValue(ErrorsProperty); set => SetValue(ErrorsProperty, value); }

    /// <inheritdoc cref="SummaryProperty"/>
    public string Summary { get => (string)GetValue(SummaryProperty); set => SetValue(SummaryProperty, value ?? ""); }

    /// <inheritdoc cref="IsPendingProperty"/>
    public bool IsPending { get => (bool)GetValue(IsPendingProperty); set => SetValue(IsPendingProperty, value); }

    /// <inheritdoc cref="RequiredMessageProperty"/>
    public string RequiredMessage { get => (string)GetValue(RequiredMessageProperty); set => SetValue(RequiredMessageProperty, value); }

#pragma warning disable CS1591 // The property has the documentation.
    public static bool GetIsSubmit(Control element) => (bool)element.GetValue(IsSubmitProperty);
    public static void SetIsSubmit(Control element, bool value) => element.SetValue(IsSubmitProperty, value);
#pragma warning restore CS1591

    /// <summary>A person submitted the form, and each required field has a value. A text of spaces is no value.</summary>
    public event EventHandler? Submitted;

    /// <summary>
    /// Sends the values, after a submit without an empty required field. The form is pending until the task ends, and the submit
    /// button shows it. A dialog closes only if the result is true. For an error, set <see cref="Errors"/> and return false.
    /// </summary>
    public Func<Task<bool>>? Action { get; set; }

    /// <summary>Checks the required fields, and raises <see cref="Submitted"/> if each one has a value.</summary>
    public async void Submit()
    {
        if (Check()) await Send(Submitters());
    }

    /// <summary>Shows the empty required fields.</summary>
    bool Check()
    {
        if (IsPending) return false;
        var missing = Fields().Where(field => AutomationProperties.GetIsRequiredForForm(field) && field.IsEnabled && IsEmpty(field)).ToArray();
        if (missing.Length == 0)
        {
            Errors = null;
            Show([]);
            return true;
        }
        Show([.. missing.Select(field => (field, RequiredMessage))]);
        return false;
    }

    async Task<bool> Send(ButtonBase[] buttons)
    {
        Submitted?.Invoke(this, EventArgs.Empty);
        if (Action is not { } action) return true;
        IsPending = true;
        foreach (var button in buttons) Cf.SetIsLoading(button, true);
        try
        {
            return await action();
        }
        finally
        {
            IsPending = false;
            foreach (var button in buttons) Cf.SetIsLoading(button, false);
        }
    }

    ButtonBase[] Submitters()
    {
        return [.. Walk(fields).Where(GetIsSubmit)];

        static IEnumerable<ButtonBase> Walk(DependencyObject root) => Enumerable.Range(0, VisualTreeHelper.GetChildrenCount(root))
            .Select(index => VisualTreeHelper.GetChild(root, index)).SelectMany(child => child is ButtonBase button ? Enumerable.Repeat(button, 1) : Walk(child));
    }

    IEnumerable<Control> Fields()
    {
        return Walk(fields);

        static IEnumerable<Control> Walk(DependencyObject root)
        {
            for (var index = 0; index < VisualTreeHelper.GetChildrenCount(root); index++)
            {
                var child = VisualTreeHelper.GetChild(root, index);
                if (child is Control control && (IsField(control) || control.Name.Length > 0 && control is CfGroup)) yield return control;
                if (child is Control known && IsField(known)) continue;
                foreach (var field in Walk(child)) yield return field;
            }
        }
    }

    static bool IsField(Control control) => control is TextBox or PasswordBox or AutoSuggestBox or NumberBox or ComboBox or CalendarDatePicker
        or TimePicker or Slider or CheckBox or RadioButtons or ToggleSwitch or RichEditBox or ICfField;

    static bool IsEmpty(Control field) => field switch
    {
        TextBox text => string.IsNullOrWhiteSpace(text.Text),
        PasswordBox password => password.Password.Length == 0,
        AutoSuggestBox search => search.Text.Length == 0,
        NumberBox number => double.IsNaN(number.Value),
        ComboBox combo => combo.SelectedIndex < 0 && string.IsNullOrEmpty(combo.Text),
        CalendarDatePicker date => date.Date is null,
        TimePicker time => time.SelectedTime is null,
        CheckBox check => check.IsChecked != true,
        RadioButtons radios => radios.SelectedIndex < 0,
        ICfField own => own.IsEmpty,
        _ => false,
    };

    void ShowErrors()
    {
        if (!IsLoaded) return;
        var errors = Errors ?? new Dictionary<string, string>();
        Show([.. Fields().Where(field => errors.ContainsKey(field.Name)).Select(field => (field, errors[field.Name]))]);
    }

    /// <summary>Marks the fields and moves the focus to the list or to the first field.</summary>
    void Show((Control Field, string Message)[] errors)
    {
        foreach (var field in marked.Except(errors.Select(error => error.Field)).ToArray())
        {
            Cf.SetError(field, "");
            marked.Remove(field);
        }
        foreach (var (field, message) in errors)
        {
            Cf.SetError(field, message);
            marked.Add(field);
        }
        var hasList = Summary.Length > 0 && errors.Length > 0;
        list.Visibility = hasList ? Visibility.Visible : Visibility.Collapsed;
        if (hasList) list.Show(Summary, errors);
        // The window must not take the focus from another one, and an error that is there from the start is no answer.
        if (errors.Length == 0 || !HasFocus()) return;
        if (hasList) list.Focus(FocusState.Programmatic);
        else Focus(errors[0].Field);
    }

    bool HasFocus()
    {
        for (var element = XamlRoot is null ? null : FocusManager.GetFocusedElement(XamlRoot) as DependencyObject; element is not null; element = VisualTreeHelper.GetParent(element))
        {
            if (element == this || element == dialog) return true;
        }
        return false;
    }

    internal static void Focus(Control field) => (CfField.FirstControl(field) ?? field).Focus(FocusState.Programmatic);

    static void OnSubmitChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        if (target is ContentDialog dialog)
        {
            dialog.Loaded -= Find;
            dialog.PrimaryButtonClick -= Press;
            dialog.Closing -= Stay;
            if (!(bool)args.NewValue) return;
            dialog.DefaultButton = ContentDialogButton.Primary;
            dialog.Loaded += Find;
            dialog.PrimaryButtonClick += Press;
            dialog.Closing += Stay;
            return;
        }
        if (target is not ButtonBase button) return;
        button.Click -= Click;
        if ((bool)args.NewValue) button.Click += Click;

        static void Click(object sender, RoutedEventArgs args)
        {
            var parent = (DependencyObject?)sender;
            while (parent is not null and not CfForm) parent = VisualTreeHelper.GetParent(parent);
            (parent as CfForm)?.Submit();
        }

        static void Find(object sender, RoutedEventArgs args) => FormOf(sender)?.dialog = (ContentDialog)sender;

        static async void Press(ContentDialog dialog, ContentDialogButtonClickEventArgs args)
        {
            if (FormOf(dialog) is not { } form) return;
            if (!form.Check())
            {
                args.Cancel = true;
                return;
            }
            var deferral = args.GetDeferral();
            var close = Cf.DialogPart(dialog, "CloseButton") as Button;
            if (form.Action is not null) close?.IsEnabled = false;
            try
            {
                args.Cancel = !await form.Send(Cf.DialogPart(dialog, "PrimaryButton") is Button primary ? [primary] : []);
            }
            finally
            {
                close?.IsEnabled = true;
                deferral.Complete();
            }
        }

        static void Stay(ContentDialog dialog, ContentDialogClosingEventArgs args) => args.Cancel = FormOf(dialog)?.IsPending == true;

        static CfForm? FormOf(object dialog) => ((ContentDialog)dialog).Content as CfForm;
    }
}

/// <summary>The list of the errors of a <see cref="CfForm"/>. Each one is a link to its field.</summary>
public sealed partial class CfFormSummary : ContentControl
{
    /// <summary>Creates the list.</summary>
    public CfFormSummary()
    {
        DefaultStyleKey = typeof(CfFormSummary);
        AutomationProperties.SetLiveSetting(this, AutomationLiveSetting.Assertive);
    }

    internal void Show(string title, (Control Field, string Message)[] errors)
    {
        AutomationProperties.SetName(this, title);
        var lines = new StackPanel { Gap = CfGap.Xs };
        lines.Children.Add(new TextBlock { Text = title, FontWeight = Microsoft.UI.Text.FontWeights.SemiBold, Style = (Style)Application.Current.Resources["CfTextMdStyle"] }
            .SetBrush(TextBlock.ForegroundProperty, CfColor.TextStrong));
        foreach (var (field, message) in errors)
        {
            var link = new HyperlinkButton { Content = message, Underline = CfUnderline.Always, MinHeight = 0 };
            link.SetBrush(ForegroundProperty, CfColor.Text);
            link.Click += (_, _) => CfForm.Focus(field);
            lines.Children.Add(link);
        }
        Content = lines;
        FrameworkElementAutomationPeer.CreatePeerForElement(this).RaiseAutomationEvent(AutomationEvents.LiveRegionChanged);
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this);
}
