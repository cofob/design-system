using System.ComponentModel;

namespace Cofob.Gallery;

/// <summary>A row in the examples of CfFieldList.</summary>
public partial class FieldListItem : INotifyPropertyChanged
{
    public string Name
    {
        get;
        set
        {
            field = value;
            PropertyChanged?.Invoke(this, new(nameof(Name)));
        }
    } = "";

    public string Value { get; set; } = "";
    public bool? IsSecret { get; set; } = false;
    public string Error { get; set; } = "";

    public event PropertyChangedEventHandler? PropertyChanged;
}
