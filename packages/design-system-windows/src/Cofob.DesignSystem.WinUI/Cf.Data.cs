using System.Collections;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>The lines of a list.</summary>
public enum CfListVariant
{
    /// <summary>No lines.</summary>
    Plain,

    /// <summary>A line between two rows.</summary>
    Divided,

    /// <summary>A line between two rows, and a border around the list.</summary>
    Bordered,
}

/// <summary>A step of an item in a tree.</summary>
public enum CfTreeMove
{
    /// <summary>Before the item above it.</summary>
    Up,

    /// <summary>After the item under it.</summary>
    Down,

    /// <summary>Into the item above it, as the last child.</summary>
    Into,

    /// <summary>Out of its parent, after it.</summary>
    Out,
}

public static partial class Cf
{
    /// <summary>
    /// Rows to read, without a selection. Each row is a <see cref="CfListItem"/>. With IsItemClickEnabled a person can press the
    /// rows, and the labels look like links.
    /// </summary>
    public static readonly DependencyProperty ListVariantProperty = Register("ListVariant", typeof(object), null, OnListVariantChanged);

    static readonly DependencyProperty HasRowsProperty = Register("HasRows", typeof(bool), false);

#pragma warning disable CS1591 // The properties have the documentation.
    public static CfListVariant? GetListVariant(ListView element) => (CfListVariant?)element.GetValue(ListVariantProperty);
    public static void SetListVariant(ListView element, CfListVariant? value) => element.SetValue(ListVariantProperty, value);
#pragma warning restore CS1591

    static void OnListVariantChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        if (target is not ListView list || args.NewValue is not CfListVariant variant) return;
        list.Style = CfTable.Resource($"CfList{variant}Style");
        if ((bool)list.GetValue(HasRowsProperty)) return;
        list.SetValue(HasRowsProperty, true);
        list.ContainerContentChanging += (_, change) =>
        {
            if (!change.InRecycleQueue && change.ItemContainer is ListViewItem row) DecorateRow(list, row, change.ItemIndex);
        };
        // A new first row takes the place of the old one, which then needs a line.
        list.Items.VectorChanged += (_, _) => list.DispatcherQueue.TryEnqueue(() =>
        {
            foreach (var row in list.ItemsPanelRoot?.Children.OfType<ListViewItem>().ToArray() ?? [])
            {
                if (list.IndexFromContainer(row) is >= 0 and var index) DecorateRow(list, row, index);
            }
        });
    }

    static void DecorateRow(ListView list, ListViewItem row, int index)
    {
        row.BorderThickness = new(0, index > 0 && GetListVariant(list) != CfListVariant.Plain ? 1 : 0, 0, 0);
        if (list.IsItemClickEnabled) row.SetBrush(CfTemplate.HoverBackgroundProperty, CfColor.SurfaceMuted);
        else row.ClearResource(CfTemplate.HoverBackgroundProperty);
    }

    /// <summary>
    /// Moves the selected item of a tree by one step, for a menu or a button. The tree needs an ItemsSource with lists that can
    /// change. The result is false if there is no place for the step.
    /// </summary>
    public static bool MoveSelected(this TreeView tree, CfTreeMove move)
    {
        if (tree.SelectedItem is not { } item || tree.ContainerFromItem(item) is not TreeViewItem container) return false;
        if (tree.NodeFromContainer(container) is not { } node) return false;
        var list = ListOf(tree, node.Parent);
        var index = list?.IndexOf(item) ?? -1;
        if (list is null || index < 0) return false;
        var (target, place) = move switch
        {
            CfTreeMove.Up => (list, index - 1),
            CfTreeMove.Down => (list, index + 1),
            CfTreeMove.Into when index > 0 => Into(node.Parent.Children[index - 1]),
            CfTreeMove.Out when node.Parent is { Parent: not null } parent => (ListOf(tree, parent.Parent), parent.Parent.Children.IndexOf(parent) + 1),
            _ => (null, -1),
        };
        if (target is null || place < 0 || place > target.Count || (ReferenceEquals(target, list) && place >= list.Count)) return false;
        list.RemoveAt(index);
        target.Insert(place, item);
        tree.SelectedItem = item;
        return true;

        (IList? List, int Place) Into(TreeViewNode above)
        {
            var children = ListOf(tree, above);
            if (children is not null) above.IsExpanded = true;
            return (children, children?.Count ?? -1);
        }
    }

    /// <summary>The list that has the children of a node. The node over the first level has no parent.</summary>
    static IList? ListOf(TreeView tree, TreeViewNode node) =>
        (node.Parent is null ? tree.ItemsSource : (tree.ContainerFromNode(node) as TreeViewItem)?.ItemsSource) as IList;
}
