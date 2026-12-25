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
interface ICfField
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

    /// <summary>Blocks another submit.</summary>
    public static readonly DependencyProperty IsPendingProperty =
        DependencyProperty.Register(nameof(IsPending), typeof(bool), typeof(CfForm), new(false));

    /// <summary>The message at a required field without a value.</summary>
    public static readonly DependencyProperty RequiredMessageProperty =
        DependencyProperty.Register(nameof(RequiredMessage), typeof(string), typeof(CfForm), new("Fill in this field."));

    /// <summary>The button submits its form.</summary>
    public static readonly DependencyProperty IsSubmitProperty = DependencyProperty.RegisterAttached(
        "IsSubmit", typeof(bool), typeof(CfForm), new(false, OnSubmitChanged));

    readonly CfFormSummary list = new() { Visibility = Visibility.Collapsed };
    readonly StackPanel fields = new() { Gap = CfGap.Md };
    readonly HashSet<Control> marked = [];

    /// <summary>Creates the form.</summary>
    public CfForm()
    {
        IsTabStop = false;
        HorizontalContentAlignment = HorizontalAlignment.Stretch;
        Content = new StackPanel { Gap = CfGap.Md, Children = { list, fields } };
        KeyDown += (_, args) =>
        {
            var submits = args.OriginalSource is TextBox { AcceptsReturn: false } or PasswordBox;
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
    public static bool GetIsSubmit(ButtonBase element) => (bool)element.GetValue(IsSubmitProperty);
    public static void SetIsSubmit(ButtonBase element, bool value) => element.SetValue(IsSubmitProperty, value);
#pragma warning restore CS1591

    /// <summary>A person submitted the form, and each required field has a value.</summary>
    public event EventHandler? Submitted;

    /// <summary>Checks the required fields and raises <see cref="Submitted"/>.</summary>
    public void Submit()
    {
        if (IsPending) return;
        var missing = Fields().Where(field => AutomationProperties.GetIsRequiredForForm(field) && field.IsEnabled && IsEmpty(field)).ToArray();
        if (missing.Length == 0)
        {
            Errors = null;
            Show([]);
            Submitted?.Invoke(this, EventArgs.Empty);
            return;
        }
        Show([.. missing.Select(field => (field, RequiredMessage))]);
    }

    /// <summary>The fields in the order of the form. A field in another field, such as the text of a NumberBox, is not one.</summary>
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
        TextBox text => text.Text.Length == 0,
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
            if (element == this) return true;
        }
        return false;
    }

    internal static void Focus(Control field) => (CfField.FirstControl(field) ?? field).Focus(FocusState.Programmatic);

    static void OnSubmitChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        if (target is not ButtonBase button) return;
        button.Click -= Click;
        if ((bool)args.NewValue) button.Click += Click;

        static void Click(object sender, RoutedEventArgs args)
        {
            var parent = (DependencyObject?)sender;
            while (parent is not null and not CfForm) parent = VisualTreeHelper.GetParent(parent);
            (parent as CfForm)?.Submit();
        }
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
            var link = new HyperlinkButton { Content = message, Underline = CfUnderline.Always, Padding = new(0), MinHeight = 0 };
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
