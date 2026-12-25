using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>The error of a request, over the table of its data. A table that has data from before stays.</summary>
public sealed partial class FailureBar : UserControl
{
    readonly InfoBar bar = new() { Severity = InfoBarSeverity.Error, IsClosable = false };
    IResource? resource;

    public FailureBar()
    {
        bar.ActionButton = Parts.Button("Try again", () => _ = resource?.Load(), CfVariant.Secondary, CfSize.Sm);
        Content = bar;
        Visibility = Visibility.Collapsed;
    }

    internal void Show(string name, IResource next, CfTable table)
    {
        resource = next;
        bar.Title = $"The {name} did not load";
        bar.Message = next.Error ?? "";
        bar.IsOpen = next.Error is not null;
        Visibility = next.Error is null ? Visibility.Collapsed : Visibility.Visible;
        table.Visibility = next.HasData || next.Error is null ? Visibility.Visible : Visibility.Collapsed;
        table.IsLoading = !next.HasData;
    }
}
