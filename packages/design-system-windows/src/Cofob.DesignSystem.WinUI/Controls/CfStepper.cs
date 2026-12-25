using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>The steps of a process. The children are CfStep.</summary>
public sealed partial class CfStepper : Panel
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfStepper), new(value, (target, _) => ((CfStepper)target).Update()));

    /// <summary>The index of the current step. The steps before it are complete.</summary>
    public static readonly DependencyProperty CurrentIndexProperty = Register(nameof(CurrentIndex), typeof(int), 0);

    /// <summary>Puts the steps next to each other or under each other.</summary>
    public static readonly DependencyProperty OrientationProperty = Register(nameof(Orientation), typeof(Orientation), Orientation.Horizontal);

    /// <summary>A person can select a step.</summary>
    public static readonly DependencyProperty IsClickEnabledProperty = Register(nameof(IsClickEnabled), typeof(bool), false);

    /// <summary>What assistive technology reads for a complete step.</summary>
    public static readonly DependencyProperty CompleteLabelProperty = Register(nameof(CompleteLabel), typeof(string), "Completed");

    /// <summary>What assistive technology reads for a step with an error.</summary>
    public static readonly DependencyProperty ErrorLabelProperty = Register(nameof(ErrorLabel), typeof(string), "Error");

    readonly HashSet<CfStep> known = [];

    /// <summary>Creates the stepper.</summary>
    public CfStepper() => Loaded += (_, _) => Update();

    /// <inheritdoc cref="CurrentIndexProperty"/>
    public int CurrentIndex { get => (int)GetValue(CurrentIndexProperty); set => SetValue(CurrentIndexProperty, value); }

    /// <inheritdoc cref="OrientationProperty"/>
    public Orientation Orientation { get => (Orientation)GetValue(OrientationProperty); set => SetValue(OrientationProperty, value); }

    /// <inheritdoc cref="IsClickEnabledProperty"/>
    public bool IsClickEnabled { get => (bool)GetValue(IsClickEnabledProperty); set => SetValue(IsClickEnabledProperty, value); }

    /// <inheritdoc cref="CompleteLabelProperty"/>
    public string CompleteLabel { get => (string)GetValue(CompleteLabelProperty); set => SetValue(CompleteLabelProperty, value); }

    /// <inheritdoc cref="ErrorLabelProperty"/>
    public string ErrorLabel { get => (string)GetValue(ErrorLabelProperty); set => SetValue(ErrorLabelProperty, value); }

    /// <summary>A person selected a step. CurrentIndex has its index.</summary>
    public event EventHandler? CurrentIndexChanged;

    bool IsVertical => Orientation == Orientation.Vertical;

    CfStep[] Steps => Children.OfType<CfStep>().ToArray();

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var steps = Steps;
        if (!known.SetEquals(steps)) Update();
        if (steps.Length == 0) return default;
        double width = 0, height = 0;
        foreach (var step in steps)
        {
            step.Measure(new(IsVertical ? available.Width : available.Width / steps.Length, double.PositiveInfinity));
            width = Math.Max(width, step.DesiredSize.Width);
            height = IsVertical ? height + step.DesiredSize.Height : Math.Max(height, step.DesiredSize.Height);
        }
        return new(IsVertical ? width : double.IsInfinity(available.Width) ? width * steps.Length : available.Width, height);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var steps = Steps;
        double top = 0;
        for (var index = 0; index < steps.Length; index++)
        {
            // Whole pixels, so that the lines of two steps touch.
            var (start, end) = (Math.Round(size.Width * index / steps.Length), Math.Round(size.Width * (index + 1) / steps.Length));
            steps[index].Arrange(IsVertical ? new(0, top, size.Width, steps[index].DesiredSize.Height) : new(start, 0, end - start, size.Height));
            top += steps[index].DesiredSize.Height;
        }
        return size;
    }

    void Update()
    {
        var steps = Steps;
        known.IntersectWith(steps);
        for (var index = 0; index < steps.Length; index++)
        {
            var step = steps[index];
            if (known.Add(step)) step.Click += OnClick;
            Cf.UseStyle(step, IsVertical ? "CfStepVerticalStyle" : "CfStepStyle");
            step.Place(this, index, steps.Length);
        }
        InvalidateMeasure();
    }

    void OnClick(object sender, RoutedEventArgs args)
    {
        var index = Array.IndexOf(Steps, (CfStep)sender);
        if (!IsClickEnabled || index < 0 || index == CurrentIndex) return;
        CurrentIndex = index;
        CurrentIndexChanged?.Invoke(this, EventArgs.Empty);
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, null, AutomationControlType.List);
}

/// <summary>One step of a CfStepper. The content is its name. With a NavigateUri it is a link.</summary>
public sealed partial class CfStep : HyperlinkButton
{
    /// <summary>A short text under the name.</summary>
    public static readonly DependencyProperty DescriptionProperty = DependencyProperty.Register(
        nameof(Description), typeof(string), typeof(CfStep), new("", (target, _) => ((CfStep)target).Update()));

    /// <summary>The step failed.</summary>
    public static readonly DependencyProperty HasErrorProperty = DependencyProperty.Register(
        nameof(HasError), typeof(bool), typeof(CfStep), new(false, (target, _) => ((CfStep)target).Update()));

    CfStepper? owner;
    int index, count;

    /// <summary>Creates the step.</summary>
    public CfStep() => DefaultStyleKey = typeof(CfStep);

    /// <inheritdoc cref="DescriptionProperty"/>
    public string Description { get => (string)GetValue(DescriptionProperty); set => SetValue(DescriptionProperty, value); }

    /// <inheritdoc cref="HasErrorProperty"/>
    public bool HasError { get => (bool)GetValue(HasErrorProperty); set => SetValue(HasErrorProperty, value); }

    bool IsAction => NavigateUri is not null || owner?.IsClickEnabled == true;

    bool IsComplete => owner is not null && index < owner.CurrentIndex;

    internal void Place(CfStepper stepper, int position, int steps)
    {
        (owner, index, count) = (stepper, position, steps);
        AutomationProperties.SetPositionInSet(this, position + 1);
        AutomationProperties.SetSizeOfSet(this, steps);
        Update();
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    void Update()
    {
        IsTabStop = IsHitTestVisible = IsAction;
        if (owner is null || GetTemplateChild("Number") is not TextBlock number) return;
        var isCurrent = index == owner.CurrentIndex;
        number.Text = HasError ? "!" : IsComplete ? "✓" : CfFormat.Number(index + 1);
        VisualStateManager.GoToState(this, HasError ? "Failed" : isCurrent ? "Current" : IsComplete ? "Complete" : "Upcoming", false);
        var description = (TextBlock)GetTemplateChild("DescriptionText");
        description.Text = Description;
        description.Visibility = Show(Description.Length > 0);
        Line("LineBefore", index > 0, index - 1 < owner.CurrentIndex);
        Line("LineAfter", index < count - 1, IsComplete);

        void Line(string name, bool isVisible, bool isComplete)
        {
            if (GetTemplateChild(name) is not Border line) return;
            line.Visibility = Show(isVisible);
            line.SetBrush(Border.BackgroundProperty, isComplete ? CfColor.Accent : CfColor.Border);
        }

        static Visibility Show(bool value) => value ? Visibility.Visible : Visibility.Collapsed;
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfStep step) : HyperlinkButtonAutomationPeer(step), Microsoft.UI.Xaml.Automation.Provider.ISelectionItemProvider
    {
        string State => step.HasError ? step.owner?.ErrorLabel ?? "" : step.IsComplete ? step.owner?.CompleteLabel ?? "" : "";

        protected override AutomationControlType GetAutomationControlTypeCore() => step.IsAction ? AutomationControlType.Hyperlink : AutomationControlType.ListItem;
        protected override string GetNameCore() =>
            string.Join(": ", ((string[])[State, step.Content as string ?? base.GetNameCore()]).Where(text => text.Length > 0));
        protected override string GetHelpTextCore() => step.Description;
        protected override object? GetPatternCore(PatternInterface patternInterface) => patternInterface switch
        {
            PatternInterface.SelectionItem => this,
            PatternInterface.Invoke when !step.IsAction => null,
            _ => base.GetPatternCore(patternInterface),
        };

        public bool IsSelected => step.owner?.CurrentIndex == step.index;
        public Microsoft.UI.Xaml.Automation.Provider.IRawElementProviderSimple? SelectionContainer => null;
        public void AddToSelection() => Select();
        public void RemoveFromSelection() { }
        public void Select()
        {
            if (step.IsAction) ((Microsoft.UI.Xaml.Automation.Provider.IInvokeProvider)this).Invoke();
        }
    }
}
