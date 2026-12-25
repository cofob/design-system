namespace Cofob.Gallery;

/// <summary>The pictures of a page. The gallery takes them, and the tests compare them.</summary>
/// <param name="Name">The name of the component in the manifest.</param>
/// <param name="Sizes">The sizes follow the density.</param>
/// <param name="States">There is a picture of the states of a control with its own template.</param>
/// <param name="Popup">There is a picture of the lists that the page opens.</param>
/// <param name="Dark">The control draws itself and has no picture of its states, so the dark picture is a baseline.</param>
/// <param name="Rtl">There is a right-to-left picture. A page with states always has one.</param>
/// <param name="Dense">The layout changes with the density, so the dense picture is a baseline.</param>
public record PageNames(
    string Name, bool Sizes = true, bool States = false, bool Popup = false, bool Dark = false, bool Rtl = false, bool Dense = false)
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
        new("Highlight", Sizes: false, Dark: true),
        new("Container", Sizes: false),
        new("Section"),
        new("Stack"),
        new("Inline"),
        new("Grid"),
        new("Split"),
        new("Separator", Sizes: false, Dark: true),
        new("Button", States: true, Dense: true),
        new("IconButton", States: true),
        new("ButtonGroup"),
        new("CopyButton"),
        new("BlueLine", Sizes: false, Dark: true),
        new("Spinner", Dark: true),
        new("Form"),
        new("Field"),
        new("Fieldset"),
        new("FieldLayout", Dense: true),
        new("FieldRow"),
        new("FieldList"),
        new("TextField", States: true, Dense: true),
        new("Textarea", States: true),
        new("PasswordInput", States: true),
        new("SearchField"),
        new("NumberField", States: true),
        new("DateField", States: true),
        new("TimeField", States: true),
        new("ColorField", States: true, Popup: true),
        new("Select", States: true, Popup: true),
        new("Checkbox", States: true, Dense: true),
        new("Switch", States: true),
        new("Radio", States: true),
        new("RadioGroup"),
        new("CheckboxGroup"),
        new("Combobox", States: true, Popup: true),
        new("Listbox", States: true, Dense: true),
        new("TagsInput", States: true),
        new("SegmentedControl", States: true),
        new("ToggleGroup", States: true),
        new("Slider", States: true),
        new("FileUpload", States: true, Dense: true),
        new("Badge", Dark: true),
        new("StatusIndicator", Dark: true, Rtl: true),
        new("Tag", Dark: true, Rtl: true),
        new("Alert", Dark: true, Rtl: true, Dense: true),
        new("Card", States: true),
        new("EmptyState", Dark: true),
        new("DescriptionList", Dark: true, Rtl: true),
        new("Stat", Dark: true, Rtl: true),
        new("Swatch", Rtl: true),
        new("FormatNumber", Sizes: false),
        new("FormatBytes", Sizes: false),
        new("RelativeTime", Sizes: false),
        new("Timeline", Dark: true, Rtl: true),
        new("Kbd", Dark: true, Rtl: true),
        new("Progress", Dark: true, Rtl: true),
        new("Meter", Dark: true, Rtl: true),
        new("CircularProgress", Dark: true, Rtl: true),
        new("Skeleton", Dark: true),
        new("ResponsiveImage", Sizes: false, Dark: true),
        new("Avatar", Dark: true),
        new("Panel", Dark: true, Rtl: true, Dense: true),
        new("StatusBar", Dark: true),
        new("ActionBar"),
        new("Splitter", Rtl: true),
        new("Navbar", Dark: true, Rtl: true),
        new("Sidebar", Dark: true, Rtl: true),
        new("Breadcrumbs", Dark: true, Rtl: true),
        new("Pagination", States: true),
        new("PageLinks", States: true),
        new("Stepper", Dark: true, Rtl: true),
        new("Tabs", States: true, Dense: true),
        new("TabNav", Dark: true, Rtl: true),
        new("Dialog", Sizes: false, Popup: true),
        new("ConfirmDialog", Sizes: false, Popup: true),
        new("Drawer", Sizes: false, Popup: true),
        new("Popover", Sizes: false, Popup: true),
        new("DropdownMenu", States: true, Popup: true),
        new("ContextMenu", Sizes: false, Popup: true),
        new("MenuBar", States: true),
        new("Tooltip", Sizes: false, Popup: true),
        new("ToastProvider", Dark: true, Rtl: true),
        new("ToastViewport", Sizes: false),
        new("CommandPalette", Sizes: false, Popup: true),
        new("Accordion", Dark: true, Rtl: true),
        new("Disclosure", Sizes: false),
        new("Table", States: true, Dense: true),
        new("TableSortHeader", Sizes: false),
        new("TableSelection", Dark: true),
        new("TableCheckbox"),
        new("TableSkeleton", Dark: true),
        new("TableEmpty", Sizes: false),
        new("List", States: true, Dense: true),
        new("Tree", States: true, Dense: true),
        new("Log", Dark: true, Rtl: true),
        new("Prose", Dark: true, Rtl: true),
        new("CodeBlock", Dark: true, Rtl: true, Dense: true),
        new("Markdown", Rtl: true),
        new("TerminalCodeBlock", Dark: true),
        new("TableOfContents", Dark: true, Rtl: true),
        new("InlineEmoji", Sizes: false),
        new("Figure", Rtl: true),
        new("PostCard", Dark: true, Rtl: true),
        new("LatestPostCard", Dark: true, Rtl: true),
        new("SearchResultCard", Dark: true, Rtl: true),
        new("Sparkline", Dark: true),
        new("LineChart", Dark: true, Rtl: true),
        new("UptimeBar", Dark: true, Rtl: true),
        new("Board", Dark: true, Rtl: true, Dense: true),
        new("Calendar", Dark: true, Rtl: true, Dense: true),
        new("MediaGrid", Sizes: false),
        new("Lightbox", Popup: true),
        new("LinkPreview", Dark: true),
        new("AttachmentList", Dark: true, Rtl: true, Dense: true),
        new("MessageQuote", Dark: true, Rtl: true),
        new("ChatThread", Dark: true, Rtl: true, Dense: true),
        new("MessageComposer", Dark: true, Rtl: true, Dense: true),
        new("Reactions", Dark: true),
        new("Poll", Dark: true, Rtl: true),
        new("EmojiPicker", Sizes: false),
        new("Sticker", Dark: true),
        new("AnimatedSticker", Sizes: false),
        new("AnimatedEmoji", Sizes: false),
        new("AnimatedStickerToggle", Sizes: false),
        new("AudioPlayer", Dark: true, Dense: true),
        new("VideoPlayer", Dark: true),
        new("AsciinemaPlayer", Sizes: false),
        new("RichTextEditor", Dark: true, Rtl: true, Dense: true),
        new("VoiceRecorder", Dark: true, Rtl: true),
    ];

    /// <summary>The pictures of the whole window: the page, the style, and the color or a narrow window.</summary>
    public static readonly string[] Showroom =
    [
        "showroom.Start.cofob.light.png",
        "showroom.Button.cofob.dark.png",
        "showroom.Button.system.light.png",
        "showroom.Table.cofob.narrow.png",
        "showroom.Foundations.cofob.light.png",
    ];

    /// <summary>The names of the pictures, such as text-field.cofob.light.dense.png.</summary>
    public IEnumerable<string> Pictures =>
        from style in (string[])["cofob", "system"]
        from kind in (string[])
        [
            "light", "dark",
            .. Sizes ? (string[])["light.comfortable", "light.dense"] : [],
            .. States ? (string[])["states"] : [],
            .. States || Rtl ? (string[])["rtl"] : [],
            .. Popup ? (string[])["popup"] : [],
        ]
        select $"{FileName}.{style}.{kind}.png";

    /// <summary>
    /// The pictures in the folder Baselines. Git keeps each of them forever, so it has only those that show something new:
    /// the picture of the states has both color modes, and the unit tests measure the sizes of each density.
    /// </summary>
    public IEnumerable<string> Baselines => Pictures.Where(picture => picture[(FileName.Length + 1)..^4] switch
    {
        "cofob.light" or "system.light" => true,
        "cofob.rtl" => true,
        "cofob.dark" => Dark,
        "cofob.light.dense" => Dense,
        var kind => kind.EndsWith("states") || kind.EndsWith("popup"),
    });

    /// <summary>TextField becomes text-field, as in the web pictures.</summary>
    string FileName =>
        string.Concat(Name.Select((letter, index) => index > 0 && char.IsUpper(letter) ? $"-{letter}" : $"{letter}")).ToLowerInvariant();
}
