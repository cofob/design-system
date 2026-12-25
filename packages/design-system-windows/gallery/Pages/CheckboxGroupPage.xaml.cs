namespace Cofob.Gallery.Pages;

public sealed partial class CheckboxGroupPage : GalleryPage
{
    public CheckboxGroupPage() => InitializeComponent();

    void ShowColumns(object? sender, EventArgs e) =>
        Visible.Text = $"Visible: {(Columns.SelectedValues.Count > 0 ? string.Join(", ", Columns.SelectedValues) : "none")}";

    void Order(object? sender, EventArgs e) => Pizza.Errors = Toppings.SelectedValues.Count == 0
        ? new Dictionary<string, string> { ["Toppings"] = "Select at least one topping." }
        : null;
}
