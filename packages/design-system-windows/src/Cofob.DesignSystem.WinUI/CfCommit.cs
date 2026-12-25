using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;

namespace Cofob.DesignSystem;

/// <summary>The end of a change, for example to save a value or to add it to the undo history.</summary>
public static class CfCommit
{
    /// <summary>Calls the action once after a person drags the thumb or uses the keys.</summary>
    public static void OnCommit(this Slider slider, Action<double> action) =>
        Listen(slider, () => slider.Value, action, changed => slider.ValueChanged += (_, _) => changed());

    /// <summary>Calls the action once after a person drags the label, uses the buttons or the keys, or types a number. NaN is an empty field.</summary>
    public static void OnCommit(this NumberBox box, Action<double> action) =>
        Listen(box, () => box.Value, action, changed => box.ValueChanged += (_, _) => changed());

    static void Listen(Control control, Func<double> value, Action<double> action, Action<Action> onChange)
    {
        var last = value();
        bool isOver = false, isPressed = false;
        CfFieldFrame? frame = null;

        onChange(() =>
        {
            // The code of the application changed the value.
            if (!isOver && !isPressed && frame is not { IsScrubbing: true } && !HasFocus(control)) last = value();
        });
        control.PointerEntered += (_, _) => isOver = true;
        control.PointerExited += (_, _) => isOver = false;
        // Parts of the control handle these events.
        control.AddHandler(UIElement.PointerPressedEvent, new PointerEventHandler((_, _) => isPressed = true), true);
        control.AddHandler(UIElement.PointerReleasedEvent, new PointerEventHandler((_, _) => End()), true);
        control.AddHandler(UIElement.PointerCaptureLostEvent, new PointerEventHandler((_, _) => End()), true);
        control.AddHandler(UIElement.KeyUpEvent, new KeyEventHandler((_, _) => Commit()), true);
        control.LostFocus += (_, _) => Commit();
        control.Loaded += (_, _) =>
        {
            if (frame is not null || CfField.Find<CfFieldFrame>(control) is not { } found) return;
            frame = found;
            frame.ScrubEnded += Commit;
        };

        void End()
        {
            isPressed = false;
            Commit();
        }

        void Commit()
        {
            if (isPressed || frame is { IsScrubbing: true } || last.Equals(value())) return;
            last = value();
            action(last);
        }
    }

    static bool HasFocus(Control control)
    {
        for (var element = control.XamlRoot is null ? null : FocusManager.GetFocusedElement(control.XamlRoot) as DependencyObject; element is not null; element = Microsoft.UI.Xaml.Media.VisualTreeHelper.GetParent(element))
        {
            if (element == control) return true;
        }
        return false;
    }
}
