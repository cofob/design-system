namespace Cofob.Gallery;

/// <summary>The pictures of a page. The gallery takes them, and the tests compare them.</summary>
/// <param name="Name">The name of the component in the manifest.</param>
/// <param name="Sizes">The sizes follow the density.</param>
/// <param name="States">There is a picture of the states of a control with its own template.</param>
/// <param name="Popup">There is a picture of the lists that the page opens.</param>
public record PageNames(string Name, bool Sizes = true, bool States = false, bool Popup = false)
{
    public static readonly PageNames[] All =
    [
        new("ThemeProvider", Sizes: false),
        new("ThemeToggle"),
        new("AppShell", Sizes: false),
        new("Heading"),
        new("Text"),
        new("Link", States: true),
        new("Code", States: true),
        new("Highlight", Sizes: false),
        new("Container", Sizes: false),
        new("Section"),
        new("Stack"),
        new("Inline"),
        new("Grid"),
        new("Split"),
        new("Separator", Sizes: false),
        new("Button", States: true),
        new("IconButton", States: true),
        new("ButtonGroup"),
        new("CopyButton"),
        new("BlueLine", Sizes: false),
        new("Spinner"),
        new("Form"),
        new("Field"),
        new("Fieldset"),
        new("FieldLayout"),
        new("FieldRow"),
        new("FieldList"),
        new("TextField", States: true),
        new("Textarea", States: true),
        new("PasswordInput", States: true),
        new("SearchField"),
        new("NumberField", States: true),
        new("DateField", States: true),
        new("TimeField", States: true),
        new("ColorField", States: true, Popup: true),
        new("Select", States: true, Popup: true),
        new("Checkbox", States: true),
        new("Switch", States: true),
        new("Radio", States: true),
        new("RadioGroup"),
        new("CheckboxGroup"),
        new("Combobox", States: true, Popup: true),
        new("Listbox", States: true),
        new("TagsInput", States: true),
        new("SegmentedControl", States: true),
        new("ToggleGroup", States: true),
        new("Slider", States: true),
        new("FileUpload", States: true),
    ];

    /// <summary>The names of the pictures, such as text-field.cofob.light.dense.png.</summary>
    public IEnumerable<string> Pictures =>
        from style in (string[])["cofob", "system"]
        from kind in (string[])
        [
            "light", "dark",
            .. Sizes ? (string[])["light.comfortable", "light.dense"] : [],
            .. States ? (string[])["states", "rtl"] : [],
            .. Popup ? (string[])["popup"] : [],
        ]
        select $"{FileName}.{style}.{kind}.png";

    /// <summary>TextField becomes text-field, as in the web pictures.</summary>
    string FileName =>
        string.Concat(Name.Select((letter, index) => index > 0 && char.IsUpper(letter) ? $"-{letter}" : $"{letter}")).ToLowerInvariant();
}
