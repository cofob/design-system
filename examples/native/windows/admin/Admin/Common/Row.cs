using System.Collections.ObjectModel;
using System.ComponentModel;

namespace Cofob.Admin.UI;

/// <summary>What a table shows of an item. A change updates the cells, so the row keeps its place, its focus, and its selection.</summary>
public abstract partial class Row(string id) : INotifyPropertyChanged
{
    public event PropertyChangedEventHandler? PropertyChanged;

    public string Id => id;

    /// <summary>All values are new.</summary>
    protected void Changed() => PropertyChanged?.Invoke(this, new(""));
}

static class Rows
{
    /// <summary>Shows items in a list. A row stays while its item is in the list.</summary>
    public static void Show<TRow, TItem>(ObservableCollection<TRow> rows, IReadOnlyList<TItem> items, Func<string, TRow> create, Action<TRow, TItem> show)
        where TRow : Row where TItem : IItem
    {
        for (var index = rows.Count - 1; index >= 0; index--) if (items.All(item => item.Id != rows[index].Id)) rows.RemoveAt(index);
        for (var index = 0; index < items.Count; index++)
        {
            var item = items[index];
            var place = index;
            while (place < rows.Count && rows[place].Id != item.Id) place++;
            if (place < rows.Count)
            {
                show(rows[place], item);
                if (place != index) rows.Move(place, index);
                continue;
            }
            var row = create(item.Id);
            show(row, item);
            rows.Insert(index, row);
        }
    }
}
