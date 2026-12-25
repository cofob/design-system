using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Markup;

namespace Cofob.DesignSystem;

/// <summary>The sorted column of a <see cref="CfTable"/>.</summary>
/// <param name="Key">The <see cref="CfTableColumn.Key"/> of the column.</param>
/// <param name="IsDescending">The largest value is first.</param>
public sealed record CfTableSort(string Key, bool IsDescending = false);

/// <summary>A column of a <see cref="CfTable"/>. The content of its cells comes from the first of Cell, CellTemplate, and Path.</summary>
[ContentProperty(Name = nameof(CellTemplate))]
public sealed partial class CfTableColumn
{
    internal event Action? Changed;

    /// <summary>The label.</summary>
    public string Header { get; set => Set(ref field, value); } = "";

    /// <summary>The name of the column in <see cref="CfTableSort"/>. Without it, the header is the name.</summary>
    public string Key { get => field.Length > 0 ? field : Header; set; } = "";

    /// <summary>The path of a property of the item.</summary>
    public string Path { get; set; } = "";

    /// <summary>The content of a cell. Its data context is the item.</summary>
    public DataTemplate? CellTemplate { get; set; }

    /// <summary>Gives the text or the element of a cell for an item.</summary>
    public Func<object, object?>? Cell { get; set; }

    /// <summary>
    /// A star value takes a part of the free space. Auto is the width of the widest cell that was on the screen, so use it only
    /// for cells with almost the same width.
    /// </summary>
    public GridLength Width { get; set => Set(ref field, value); } = new(1, GridUnitType.Star);

    /// <summary>The smallest width.</summary>
    public double MinWidth { get; set => Set(ref field, value); } = 48;

    /// <summary>Numbers are at the end of the cell.</summary>
    public bool IsNumeric { get; set => Set(ref field, value); }

    /// <summary>The cell names its row, for example the name of a file.</summary>
    public bool IsRowHeader { get; set => Set(ref field, value); }

    /// <summary>The header is a button that sorts.</summary>
    public bool CanSort { get; set => Set(ref field, value); }

    /// <summary>The value that sorts the items. Without it, the application sorts them after <see cref="CfTable.SortChanged"/>.</summary>
    public Func<object, IComparable?>? SortBy { get; set; }

    void Set<T>(ref T field, T value)
    {
        if (EqualityComparer<T>.Default.Equals(field, value)) return;
        field = value;
        Changed?.Invoke();
    }
}
