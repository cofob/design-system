using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;
using Windows.ApplicationModel.DataTransfer;
using Windows.Foundation;
using Windows.System;

namespace Cofob.DesignSystem;

/// <summary>A card of a CfBoard.</summary>
/// <param name="Id">A text that no other card has.</param>
/// <param name="Label">The name of the card.</param>
/// <param name="Data">The data for the ItemTemplate.</param>
public sealed record CfBoardItem(string Id, string Label, object? Data = null);

/// <summary>A column of a CfBoard.</summary>
/// <param name="Id">A text that no other column has.</param>
/// <param name="Label">The title.</param>
/// <param name="Items">The cards from top to bottom.</param>
public sealed record CfBoardColumn(string Id, string Label, IReadOnlyList<CfBoardItem> Items);

/// <summary>A card that goes to a place in a column.</summary>
/// <param name="Id">The card.</param>
/// <param name="ColumnId">The new column.</param>
/// <param name="BeforeId">The card that comes after it. Without it, the card goes to the end.</param>
public sealed record CfBoardMove(string Id, string ColumnId, string? BeforeId);

/// <summary>
/// Columns with cards. In a narrow window, the columns are below each other. With <see cref="CanMoveItems"/>, a person moves a
/// card by dragging, with the menu of the card, or with Alt and the arrow keys.
/// </summary>
public sealed partial class CfBoard : Control
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfBoard), new(value, (target, _) => ((CfBoard)target).Update()));

    /// <summary>The columns.</summary>
    public static readonly DependencyProperty ColumnsProperty = Register(nameof(Columns), typeof(IReadOnlyList<CfBoardColumn>), null);

    /// <summary>The content of a card under its name. The data is <see cref="CfBoardItem.Data"/>.</summary>
    public static readonly DependencyProperty ItemTemplateProperty = Register(nameof(ItemTemplate), typeof(DataTemplate), null);

    /// <summary>A person can move the cards. Change <see cref="Columns"/> in <see cref="ItemMoved"/>.</summary>
    public static readonly DependencyProperty CanMoveItemsProperty = Register(nameof(CanMoveItems), typeof(bool), false);

    /// <summary>A click on a card raises <see cref="ItemClick"/>.</summary>
    public static readonly DependencyProperty IsItemClickEnabledProperty = Register(nameof(IsItemClickEnabled), typeof(bool), false);

    /// <summary>The text of a column without cards.</summary>
    public static readonly DependencyProperty EmptyTextProperty = Register(nameof(EmptyText), typeof(string), "");

    /// <summary>The level of the titles for assistive technology, from 1 to 9.</summary>
    public static readonly DependencyProperty HeadingLevelProperty = Register(nameof(HeadingLevel), typeof(int), 2);

    readonly Dictionary<string, Card> cards = [];
    readonly Grid columnsPanel = new();
    bool isWide;
    string? dragged;
    CfBoardMove? target;
    (CfBoardMove Move, (int Column, int Index) From, Control? Focus)? pending;

    /// <summary>Creates the board.</summary>
    public CfBoard()
    {
        DefaultStyleKey = typeof(CfBoard);
        SizeChanged += (_, args) => Arrange(args.NewSize.Width);
        KeyboardAcceleratorPlacementMode = KeyboardAcceleratorPlacementMode.Hidden;
        foreach (var key in (VirtualKey[])[VirtualKey.Up, VirtualKey.Down, VirtualKey.Left, VirtualKey.Right])
        {
            var accelerator = new KeyboardAccelerator { Key = key, Modifiers = VirtualKeyModifiers.Menu, ScopeOwner = this };
            accelerator.Invoked += (_, args) => args.Handled = MoveFocused(key);
            KeyboardAccelerators.Add(accelerator);
        }
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public IReadOnlyList<CfBoardColumn>? Columns { get => (IReadOnlyList<CfBoardColumn>?)GetValue(ColumnsProperty); set => SetValue(ColumnsProperty, value); }
    public DataTemplate? ItemTemplate { get => (DataTemplate?)GetValue(ItemTemplateProperty); set => SetValue(ItemTemplateProperty, value); }
    public bool CanMoveItems { get => (bool)GetValue(CanMoveItemsProperty); set => SetValue(CanMoveItemsProperty, value); }
    public bool IsItemClickEnabled { get => (bool)GetValue(IsItemClickEnabledProperty); set => SetValue(IsItemClickEnabledProperty, value); }
    public string EmptyText { get => (string)GetValue(EmptyTextProperty); set => SetValue(EmptyTextProperty, value ?? ""); }
    public int HeadingLevel { get => (int)GetValue(HeadingLevelProperty); set => SetValue(HeadingLevelProperty, value); }
#pragma warning restore CS1591

    /// <summary>The name of the button that moves a card. The value is the name of the card.</summary>
    public Func<string, string> MoveLabel { get; set => Set(ref field, value); } = label => $"Move {label}";

    /// <summary>The menu item that moves a card up.</summary>
    public string UpLabel { get; set; } = "Up";

    /// <summary>The menu item that moves a card down.</summary>
    public string DownLabel { get; set; } = "Down";

    /// <summary>The menu item that moves a card to a column.</summary>
    public Func<string, string> ToLabel { get; set; } = column => $"To {column}";

    /// <summary>The announcement after a move: the card, the column, the place, and the number of cards.</summary>
    public Func<string, string, int, int, string> MovedLabel { get; set; } = (label, column, place, count) => $"{label}: {column}, {place} of {count}";

    /// <summary>A person moved a card. The board shows it at its new place after a change of <see cref="Columns"/>.</summary>
    public event EventHandler<CfBoardMove>? ItemMoved;

    /// <summary>A person clicked a card.</summary>
    public event EventHandler<CfBoardItem>? ItemClick;

    /// <summary>The columns after a move, for <see cref="ItemMoved"/>.</summary>
    public static IReadOnlyList<CfBoardColumn> MoveItem(IReadOnlyList<CfBoardColumn> columns, CfBoardMove move)
    {
        var moved = columns.SelectMany(column => column.Items).FirstOrDefault(item => item.Id == move.Id);
        if (moved is null || move.BeforeId == move.Id || columns.All(column => column.Id != move.ColumnId)) return columns;
        return columns.Select(column =>
        {
            var items = column.Items.Where(item => item.Id != move.Id).ToList();
            if (column.Id == move.ColumnId)
            {
                var index = items.FindIndex(item => item.Id == move.BeforeId);
                items.Insert(index < 0 ? items.Count : index, moved);
            }
            return column with { Items = items };
        }).ToArray();
    }

    IReadOnlyList<CfBoardColumn> All => Columns ?? Array.Empty<CfBoardColumn>();

    void Set<T>(ref T field, T value)
    {
        field = value;
        Update();
    }

    (int Column, int Index)? PlaceOf(string id)
    {
        for (var column = 0; column < All.Count; column++)
        {
            for (var index = 0; index < All[column].Items.Count; index++)
            {
                if (All[column].Items[index].Id == id) return (column, index);
            }
        }
        return null;
    }

    static CfBoardMove ToStart(string id, CfBoardColumn column) => new(id, column.Id, column.Items.Count > 0 ? column.Items[0].Id : null);

    /// <summary>The move by one place, or to the start of the next column.</summary>
    internal CfBoardMove? FindMove(string id, VirtualKey key)
    {
        if (PlaceOf(id) is not var (column, index)) return null;
        var items = All[column].Items;
        switch (key)
        {
            case VirtualKey.Up:
                return index == 0 ? null : new(id, All[column].Id, items[index - 1].Id);
            case VirtualKey.Down:
                return index == items.Count - 1 ? null : new(id, All[column].Id, index + 2 < items.Count ? items[index + 2].Id : null);
            default:
                var next = column + (key == VirtualKey.Right == (FlowDirection == FlowDirection.LeftToRight) ? 1 : -1);
                return next < 0 || next >= All.Count ? null : ToStart(id, All[next]);
        }
    }

    Control? Focused => XamlRoot is null ? null : FocusManager.GetFocusedElement(XamlRoot) as Control;

    bool IsInside(DependencyObject? element)
    {
        while (element is not null && element != this) element = VisualTreeHelper.GetParent(element);
        return element is not null;
    }

    bool MoveFocused(VirtualKey key)
    {
        if (!CanMoveItems || Focused is not { } focused || focused is TextBox or PasswordBox or RichEditBox or ComboBox) return false;
        if (cards.Values.FirstOrDefault(card => IsPart(focused, card)) is not { } card) return false;
        if (FindMove(card.Item.Id, key) is { } move) Move(move, focused);
        return true;

        static bool IsPart(DependencyObject? element, Card card)
        {
            while (element is not null && element != card) element = VisualTreeHelper.GetParent(element);
            return element is not null;
        }
    }

    /// <summary>Tells the application about a move. The control gets the focus again at the new place of the card.</summary>
    internal void Move(CfBoardMove move, Control? focus)
    {
        if (PlaceOf(move.Id) is not { } from) return;
        pending = (move, from, focus);
        ItemMoved?.Invoke(this, move);
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        var scroller = (ScrollViewer)GetTemplateChild("Scroller");
        scroller.Content = columnsPanel;
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this);

    void Update()
    {
        if (GetTemplateChild("Scroller") is null) return;
        // The person can be in another part of the window when a slow answer comes.
        var wasInside = Focused is not { } focused || IsInside(focused);
        foreach (var column in columnsPanel.Children.OfType<Column>()) column.Cards.Children.Clear();
        columnsPanel.Children.Clear();
        var old = new Dictionary<string, Card>(cards);
        cards.Clear();
        foreach (var data in All)
        {
            var column = new Column(this, data);
            for (var index = 0; index < data.Items.Count; index++)
            {
                var item = data.Items[index];
                // A card stays while its data is the same, so its content stays too.
                var card = old.TryGetValue(item.Id, out var known) && known.Item == item && known.Template == ItemTemplate && known.IsLink == IsItemClickEnabled
                    ? known
                    : new Card(this, item);
                card.Update();
                AutomationProperties.SetPositionInSet(card, index + 1);
                AutomationProperties.SetSizeOfSet(card, data.Items.Count);
                cards[item.Id] = card;
                column.Cards.Children.Add(card);
            }
            columnsPanel.Children.Add(column);
        }
        Arrange(ActualWidth);
        ShowTarget(null);
        Restore(wasInside);
    }

    /// <summary>Returns the focus to a moved card and announces its new place.</summary>
    void Restore(bool canFocus)
    {
        if (pending is not var (move, from, focus) || PlaceOf(move.Id) is not { } place || place == from) return;
        pending = null;
        var column = All[place.Column];
        CfAnnounce.Say(this, MovedLabel(column.Items[place.Index].Label, column.Label, place.Index + 1, column.Items.Count), nameof(CfBoard));
        if (!canFocus || focus is null) return;
        UpdateLayout();
        // The first card with the same data can be a new element.
        var control = focus.IsLoaded || focus.Parent is not null ? focus : cards[move.Id].MoveButton;
        control.Focus(FocusState.Programmatic);
        cards[move.Id].StartBringIntoView();
    }

    /// <summary>The columns are next to each other from a width of 640, and they scroll if there is no space for 208 each.</summary>
    void Arrange(double width)
    {
        if (width == 0) return;
        isWide = width >= 640;
        columnsPanel.ColumnDefinitions.Clear();
        columnsPanel.RowDefinitions.Clear();
        var count = columnsPanel.Children.Count;
        for (var index = 0; index < count; index++)
        {
            if (isWide) columnsPanel.ColumnDefinitions.Add(new() { Width = new(1, GridUnitType.Star) });
            else columnsPanel.RowDefinitions.Add(new() { Height = GridLength.Auto });
            var column = (FrameworkElement)columnsPanel.Children[index];
            Grid.SetColumn(column, isWide ? index : 0);
            Grid.SetRow(column, isWide ? 0 : index);
        }
        var space = CfResources.Number(this, "CfSpace4");
        (columnsPanel.ColumnSpacing, columnsPanel.RowSpacing) = (space, space);
        columnsPanel.Width = isWide ? Math.Max(width, count * 208 + (count - 1) * space) : width;
    }

    /// <summary>The place at a point of a column. A wide column has several cards in a row.</summary>
    internal (CfBoardMove? Move, string? Card, Dock Side) FindDrop(string id, int column, Point point)
    {
        if (PlaceOf(id) is not var (ownColumn, ownIndex)) return default;
        var items = All[column].Items;
        var place = (Column)columnsPanel.Children[column];
        var boxes = items.Select(item => cards[item.Id].TransformToVisual(place).TransformBounds(new(default, cards[item.Id].RenderSize))).ToArray();
        var (before, inRow) = (boxes.Length, false);
        for (var index = 0; index < boxes.Length; index++)
        {
            var box = boxes[index];
            if (point.Y > box.Bottom) continue;
            var isShared = boxes.Where((other, position) => position != index && other.Top < box.Bottom && other.Bottom > box.Top).Any();
            if (point.Y < box.Top || (isShared ? point.X < box.Left + box.Width / 2 : point.Y < box.Top + box.Height / 2))
            {
                (before, inRow) = (index, isShared);
                break;
            }
            // Behind the last card of its row.
            if (isShared && (index == boxes.Length - 1 || boxes[index + 1].Top >= box.Bottom))
            {
                (before, inRow) = (index + 1, true);
                break;
            }
        }
        if (column == ownColumn && (before == ownIndex || before == ownIndex + 1)) return default;
        var move = new CfBoardMove(id, All[column].Id, before < items.Count ? items[before].Id : null);
        if (items.Count == 0) return (move, null, default);
        // At the end of a row, the line belongs to the card before it.
        var isLast = before == items.Count || inRow && before > 0 && boxes[before].Top >= boxes[before - 1].Bottom;
        return (move, items[isLast ? before - 1 : before].Id, isLast ? inRow ? Dock.Right : Dock.Bottom : inRow ? Dock.Left : Dock.Top);
    }

    void ShowTarget((CfBoardMove? Move, string? Card, Dock Side)? drop)
    {
        target = drop?.Move;
        foreach (var column in columnsPanel.Children.OfType<Column>()) column.IsTarget = target is not null && drop?.Card is null && column.Data.Id == target.ColumnId;
        foreach (var (id, card) in cards) card.ShowLine(target is not null && drop?.Card == id ? drop.Value.Side : null);
    }

    void OnDragOver(Column column, DragEventArgs args)
    {
        if (dragged is null) return;
        args.AcceptedOperation = DataPackageOperation.Move;
        args.DragUIOverride.IsCaptionVisible = false;
        args.DragUIOverride.IsGlyphVisible = false;
        args.Handled = true;
        ShowTarget(FindDrop(dragged, columnsPanel.Children.IndexOf(column), args.GetPosition(column)));
    }

    void DropCard(DragEventArgs args)
    {
        if (dragged is null) return;
        args.Handled = true;
        var move = target;
        ShowTarget(null);
        if (move is not null) Move(move, null);
    }

    internal enum Dock
    {
        Top,
        Bottom,
        Left,
        Right,
    }

    /// <summary>The title, the number of cards, and the cards.</summary>
    sealed partial class Column : Grid
    {
        readonly Border outline = new() { BorderThickness = new(2), Visibility = Visibility.Collapsed, IsHitTestVisible = false };

        public Column(CfBoard board, CfBoardColumn data)
        {
            Data = data;
            var title = new TextBlock { Text = data.Label, FontWeight = FontWeights.SemiBold, Style = Find("CfTextMdStyle"), TextWrapping = TextWrapping.Wrap };
            title.SetBrush(TextBlock.ForegroundProperty, CfColor.TextStrong);
            AutomationProperties.SetHeadingLevel(title, (AutomationHeadingLevel)Math.Clamp(board.HeadingLevel, 0, 9));
            var count = new TextBlock { Text = CfFormat.Number(data.Items.Count), Style = Find("CfTextSmStyle"), VerticalAlignment = VerticalAlignment.Center };
            count.SetBrush(TextBlock.ForegroundProperty, CfColor.TextMuted);
            Grid.SetColumn(count, 1);
            var header = new Grid
            {
                ColumnDefinitions = { new() { Width = new(1, GridUnitType.Star) }, new() { Width = GridLength.Auto } },
                Children = { title, count },
            };
            header.SetResource(ColumnSpacingProperty, "CfSpace2");
            header.SetResource(MarginProperty, "CfSpace1", side => new Thickness((double)side, 0, (double)side, CfResources.Number(board, "CfSpace3")));
            Cards = new() { Gap = CfGap.Sm, MinColumnWidth = 320, Align = CfAlign.Start };
            var stack = new StackPanel { Children = { header, new List(data.Label) { Children = { Cards } } } };
            if (data.Items.Count == 0 && board.EmptyText.Length > 0)
            {
                var empty = new TextBlock { Text = board.EmptyText, Style = Find("CfTextSmStyle"), TextWrapping = TextWrapping.Wrap };
                empty.SetBrush(TextBlock.ForegroundProperty, CfColor.TextMuted);
                stack.Children.Add(empty.SetResource(MarginProperty, "CfSpace1", space => new Thickness((double)space)));
            }
            var surface = new Border { Child = stack };
            surface.SetBrush(Border.BackgroundProperty, CfColor.Surface);
            surface.SetResource(Border.CornerRadiusProperty, "CfRadiusXl");
            surface.SetResource(Border.PaddingProperty, "CfSpace3", space => new Thickness((double)space));
            if (CfResources.IsHighContrast)
            {
                surface.BorderThickness = new(1);
                surface.SetBrush(Border.BorderBrushProperty, CfColor.Border);
            }
            outline.SetBrush(Border.BorderBrushProperty, CfColor.Focus);
            outline.SetResource(Border.CornerRadiusProperty, "CfRadiusXl");
            Children.Add(surface);
            Children.Add(outline);
            AllowDrop = board.CanMoveItems;
            DragOver += (_, args) => board.OnDragOver(this, args);
            DragLeave += (_, _) => board.ShowTarget(null);
            Drop += (_, args) => board.DropCard(args);
        }

        public CfBoardColumn Data { get; }

        public CfGrid Cards { get; }

        public bool IsTarget { set => outline.Visibility = value ? Visibility.Visible : Visibility.Collapsed; }

        protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Data.Label);
    }

    sealed partial class List(string label) : Grid
    {
        protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => label, AutomationControlType.List);
    }

    static Style Find(string name) => (Style)Application.Current.Resources[name];

    /// <summary>The surface with the content, the button, and the line that shows where a card goes.</summary>
    sealed partial class Card : Grid
    {
        readonly CfBoard board;
        readonly Border surface = new() { BorderThickness = new(1) };
        readonly Rectangle line = new() { Visibility = Visibility.Collapsed, IsHitTestVisible = false };

        public Card(CfBoard board, CfBoardItem item)
        {
            (this.board, Item, Template, IsLink) = (board, item, board.ItemTemplate, board.IsItemClickEnabled);
            var content = new StackPanel();
            content.SetResource(StackPanel.SpacingProperty, "CfSpace1");
            if (IsLink || Template is null)
            {
                var label = new TextBlock { Text = item.Label, Style = Find("CfTextMdStyle"), TextWrapping = TextWrapping.Wrap };
                label.SetBrush(TextBlock.ForegroundProperty, IsLink ? CfColor.TextStrong : CfColor.Text);
                if (IsLink)
                {
                    label.FontWeight = FontWeights.Medium;
                    // The label starts at the same place as the other texts of the card.
                    var link = new HyperlinkButton { Content = label, Padding = default, BorderThickness = default, HorizontalAlignment = HorizontalAlignment.Left };
                    AutomationProperties.SetName(link, item.Label);
                    link.Click += (_, _) => board.ItemClick?.Invoke(board, item);
                    PointerEntered += (_, _) => label.TextDecorations = Windows.UI.Text.TextDecorations.Underline;
                    PointerExited += (_, _) => label.TextDecorations = Windows.UI.Text.TextDecorations.None;
                    // The whole card is the target of the link.
                    Tapped += (_, args) =>
                    {
                        if (!IsControl(args.OriginalSource as DependencyObject)) board.ItemClick?.Invoke(board, item);
                    };
                    content.Children.Add(link);
                }
                else content.Children.Add(label);
            }
            if (Template is not null) content.Children.Add(new ContentPresenter { Content = item.Data ?? item, ContentTemplate = Template });
            MoveButton = new()
            {
                Content = Grip(),
                IsIconOnly = true,
                Variant = CfVariant.Ghost,
                Size = CfSize.Xs,
                VerticalAlignment = VerticalAlignment.Top,
            };
            MoveButton.SetResource(MarginProperty, "CfLineMd", height => new Thickness(0, ((double)height - 24) / 2, 0, 0));
            MoveButton.Click += (_, _) => OpenMenu();
            Grid.SetColumn(MoveButton, 1);
            var parts = new Grid
            {
                ColumnDefinitions = { new() { Width = new(1, GridUnitType.Star) }, new() { Width = GridLength.Auto } },
                Children = { content, MoveButton },
            };
            parts.SetResource(ColumnSpacingProperty, "CfSpace1");
            surface.Child = parts;
            surface.SetBrush(Border.BackgroundProperty, CfColor.SurfaceRaised).SetBrush(Border.BorderBrushProperty, CfColor.Border);
            surface.SetResource(Border.CornerRadiusProperty, "CfRadiusLg");
            line.SetBrush(Shape.FillProperty, CfColor.Focus);
            Children.Add(surface);
            Children.Add(line);
            DragStarting += (_, args) =>
            {
                args.Data.SetData("application/x-cf-board", item.Id);
                args.Data.RequestedOperation = DataPackageOperation.Move;
                board.dragged = item.Id;
                Opacity = 0.5;
            };
            DropCompleted += (_, _) =>
            {
                board.dragged = null;
                Opacity = 1;
                board.ShowTarget(null);
            };
        }

        public CfBoardItem Item { get; }

        public DataTemplate? Template { get; }

        public bool IsLink { get; }

        public Button MoveButton { get; }

        /// <summary>The button of the card and the space follow the properties of the board.</summary>
        public void Update()
        {
            CanDrag = board.CanMoveItems;
            MoveButton.Visibility = board.CanMoveItems ? Visibility.Visible : Visibility.Collapsed;
            AutomationProperties.SetName(MoveButton, board.MoveLabel(Item.Label));
            AutomationProperties.SetAcceleratorKey(MoveButton, "Alt+Up, Alt+Down, Alt+Left, Alt+Right");
            surface.SetResource(Border.PaddingProperty, "CfSpace3", space =>
                new Thickness((double)space, (double)space, board.CanMoveItems ? CfResources.Number(board, "CfSpace1") : (double)space, (double)space));
        }

        public void ShowLine(Dock? side)
        {
            line.Visibility = side is null ? Visibility.Collapsed : Visibility.Visible;
            if (side is null) return;
            var isRow = side is Dock.Left or Dock.Right;
            (line.Width, line.Height) = isRow ? (2d, double.NaN) : (double.NaN, 2d);
            line.HorizontalAlignment = side switch { Dock.Left => HorizontalAlignment.Left, Dock.Right => HorizontalAlignment.Right, _ => HorizontalAlignment.Stretch };
            line.VerticalAlignment = side switch { Dock.Top => VerticalAlignment.Top, Dock.Bottom => VerticalAlignment.Bottom, _ => VerticalAlignment.Stretch };
            var outside = -(CfResources.Number(this, "CfSpace2") / 2 + 1);
            line.Margin = side switch { Dock.Left => new(outside, 0, 0, 0), Dock.Top => new(0, outside, 0, 0), Dock.Right => new(0, 0, outside, 0), _ => new(0, 0, 0, outside) };
        }

        bool IsControl(DependencyObject? element)
        {
            while (element is not null and not ButtonBase && element != this) element = VisualTreeHelper.GetParent(element);
            return element is ButtonBase;
        }

        /// <summary>Six dots.</summary>
        static Viewbox Grip()
        {
            var dots = new Canvas { Width = 24, Height = 24 };
            foreach (var x in (int[])[9, 15])
            {
                foreach (var y in (int[])[5, 12, 19]) dots.Children.Add(CfDraw.Dot(new(x, y), 3.2).SetBrush(Shape.FillProperty, CfColor.TextMuted));
            }
            return new Viewbox { Child = dots }.SetResource(WidthProperty, "CfIcon4").SetResource(HeightProperty, "CfIcon4");
        }

        void OpenMenu()
        {
            var menu = new MenuFlyout();
            CfBoardMove? chosen = null;
            Add(board.UpLabel, "Alt+\u2191", board.FindMove(Item.Id, VirtualKey.Up));
            Add(board.DownLabel, "Alt+\u2193", board.FindMove(Item.Id, VirtualKey.Down));
            foreach (var column in board.All)
            {
                if (column.Items.All(item => item.Id != Item.Id)) Add(board.ToLabel(column.Label), "", ToStart(Item.Id, column));
            }
            if (menu.Items.Count == 0) return;
            // The button gets the focus back first.
            menu.Closed += (_, _) => DispatcherQueue.TryEnqueue(() =>
            {
                if (chosen is not null) board.Move(chosen, MoveButton);
            });
            menu.ShowAt(MoveButton);

            void Add(string text, string keys, CfBoardMove? move)
            {
                if (move is null) return;
                var item = new MenuFlyoutItem { Text = text, KeyboardAcceleratorTextOverride = keys };
                item.Click += (_, _) => chosen = move;
                menu.Items.Add(item);
            }
        }

        protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Item.Label, AutomationControlType.ListItem);
    }
}
