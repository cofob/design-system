using System.Globalization;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;
using Windows.ApplicationModel.DataTransfer;
using Windows.Storage;

namespace Cofob.DesignSystem;

/// <summary>A file of a <see cref="CfFileUpload"/>. The application sets the progress and the error.</summary>
public sealed partial class CfUploadFile
{
    /// <summary>The name with the extension.</summary>
    public string Name { get; set; } = "";

    /// <summary>The size in bytes.</summary>
    public long Size { get; set; }

    /// <summary>The full path. It is empty if the file has none, for example in an attachment that a person drops.</summary>
    public string Path { get; set; } = "";

    /// <summary>The file, if a person dropped or pasted it.</summary>
    public StorageFile? File { get; set; }

    /// <summary>The small picture. Without it, the control loads the picture of the file.</summary>
    public ImageSource? Thumbnail { get; set; }

    /// <summary>The progress of the upload from 0 to 100, or null before the upload.</summary>
    public double? Progress { get; set => Set(ref field, value); }

    /// <summary>The error of the upload.</summary>
    public string Error { get; set => Set(ref field, value); } = "";

    internal event Action? Changed;

    void Set<T>(ref T field, T value)
    {
        field = value;
        Changed?.Invoke();
    }

    /// <summary>Reads the name and the size of a file.</summary>
    public static CfUploadFile FromPath(string path)
    {
        var info = new FileInfo(path);
        return new() { Name = info.Name, Size = info.Length, Path = path };
    }

    /// <summary>Reads the name and the size of a file.</summary>
    public static async Task<CfUploadFile> FromFileAsync(StorageFile file) => new()
    {
        Name = file.Name,
        Size = (long)(await file.GetBasicPropertiesAsync()).Size,
        Path = file.Path,
        File = file,
    };

    /// <summary>The files from the clipboard or from drag and drop, without folders.</summary>
    internal static async Task<IReadOnlyList<CfUploadFile>> ReadAsync(DataPackageView data) =>
        await Task.WhenAll((await data.GetStorageItemsAsync()).OfType<StorageFile>().Select(FromFileAsync));
}

/// <summary>Selects files with the dialog of Windows, with drag and drop, or from the clipboard. The application uploads them.</summary>
public sealed partial class CfFileUpload : Control, ICfField
{
    static DependencyProperty Register(string name, Type type, object? defaultValue, Action<CfFileUpload>? changed = null) =>
        DependencyProperty.Register(name, type, typeof(CfFileUpload), new(defaultValue, (target, _) => changed?.Invoke((CfFileUpload)target)));

    /// <summary>The label.</summary>
    public static readonly DependencyProperty HeaderProperty = Register(nameof(Header), typeof(string), "", field => field.UpdateNames());

    /// <summary>The hint in the drop area.</summary>
    public static readonly DependencyProperty DescriptionProperty = Register(nameof(Description), typeof(string), "", field => field.UpdateNames());

    /// <summary>The text of the drop area.</summary>
    public static readonly DependencyProperty PromptProperty =
        Register(nameof(Prompt), typeof(string), "Choose files or drag them here", field => field.UpdateNames());

    /// <summary>The file types: extensions such as <c>.csv</c>, and <c>image/*</c>, <c>audio/*</c>, and <c>video/*</c>, with commas. Empty text is every file.</summary>
    public static readonly DependencyProperty AcceptProperty = Register(nameof(Accept), typeof(string), "");

    /// <summary>A person can select several files.</summary>
    public static readonly DependencyProperty IsMultipleProperty = Register(nameof(IsMultiple), typeof(bool), false);

    /// <summary>The largest number of files. 0 is no limit.</summary>
    public static readonly DependencyProperty MaxFilesProperty = Register(nameof(MaxFiles), typeof(int), 0);

    /// <summary>The largest size of one file in bytes. 0 is no limit.</summary>
    public static readonly DependencyProperty MaxSizeProperty = Register(nameof(MaxSize), typeof(double), 0d);

    /// <summary>Shows a small picture of each image.</summary>
    public static readonly DependencyProperty HasThumbnailsProperty = Register(nameof(HasThumbnails), typeof(bool), false, field => field.Render());

    /// <summary>The files. A new list changes them.</summary>
    public static readonly DependencyProperty FilesProperty = Register(nameof(Files), typeof(object), null, field => field.OnFiles());

    /// <summary>The text of the button that removes a file.</summary>
    public static readonly DependencyProperty RemoveTextProperty = Register(nameof(RemoveText), typeof(string), "Remove", field => field.Render());

    /// <summary>The text of the button that starts an upload again.</summary>
    public static readonly DependencyProperty RetryTextProperty = Register(nameof(RetryText), typeof(string), "Retry", field => field.Render());

    /// <summary>The text after an upload.</summary>
    public static readonly DependencyProperty UploadedTextProperty = Register(nameof(UploadedText), typeof(string), "Uploaded", field => field.Render());

    /// <summary>The name of the list for assistive technology.</summary>
    public static readonly DependencyProperty FilesLabelProperty = Register(nameof(FilesLabel), typeof(string), "Selected files", field => field.UpdateNames());

    /// <summary>The error if there are too many files.</summary>
    public static readonly DependencyProperty LimitTextProperty = Register(nameof(LimitText), typeof(string), "Some files exceed the upload limit.");

    static readonly Dictionary<string, string[]> groups = new()
    {
        ["image"] = [".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".svg", ".heic", ".heif", ".avif", ".tif", ".tiff", ".ico"],
        ["audio"] = [".mp3", ".wav", ".flac", ".m4a", ".aac", ".ogg", ".opus", ".wma"],
        ["video"] = [".mp4", ".mov", ".webm", ".mkv", ".avi", ".m4v", ".wmv"],
    };

    Button? zone;
    CfUploadList? list;
    string problem = "";
    EventHandler<CfUploadFile>? retry;

    /// <summary>Creates the field.</summary>
    public CfFileUpload()
    {
        DefaultStyleKey = typeof(CfFileUpload);
        RegisterPropertyChangedCallback(Cf.ErrorProperty, (_, _) => UpdateError());
        RegisterPropertyChangedCallback(CfTemplate.ErrorVisibilityProperty, (_, _) => UpdateError());
        RegisterPropertyChangedCallback(Cf.IsRequiredProperty, (_, _) => UpdateNames());
        IsEnabledChanged += (_, _) => UpdateOpacity();
        AllowDrop = true;
        DragOver += (_, args) =>
        {
            if (!IsEnabled || !args.DataView.Contains(StandardDataFormats.StorageItems)) return;
            args.AcceptedOperation = DataPackageOperation.Copy;
            ShowDragging(true);
        };
        DragLeave += (_, _) => ShowDragging(false);
        Drop += async (_, args) =>
        {
            ShowDragging(false);
            await AddItems(args.DataView);
        };
        var paste = new KeyboardAccelerator { Key = Windows.System.VirtualKey.V, Modifiers = Windows.System.VirtualKeyModifiers.Control, ScopeOwner = this };
        paste.Invoked += async (_, args) =>
        {
            var data = Clipboard.GetContent();
            if (!data.Contains(StandardDataFormats.StorageItems)) return;
            args.Handled = true;
            await AddItems(data);
        };
        KeyboardAccelerators.Add(paste);
        KeyboardAcceleratorPlacementMode = KeyboardAcceleratorPlacementMode.Hidden;
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public string Header { get => (string)GetValue(HeaderProperty); set => SetValue(HeaderProperty, value); }
    public string Description { get => (string)GetValue(DescriptionProperty); set => SetValue(DescriptionProperty, value); }
    public string Prompt { get => (string)GetValue(PromptProperty); set => SetValue(PromptProperty, value); }
    public string Accept { get => (string)GetValue(AcceptProperty); set => SetValue(AcceptProperty, value); }
    public bool IsMultiple { get => (bool)GetValue(IsMultipleProperty); set => SetValue(IsMultipleProperty, value); }
    public int MaxFiles { get => (int)GetValue(MaxFilesProperty); set => SetValue(MaxFilesProperty, value); }
    public double MaxSize { get => (double)GetValue(MaxSizeProperty); set => SetValue(MaxSizeProperty, value); }
    public bool HasThumbnails { get => (bool)GetValue(HasThumbnailsProperty); set => SetValue(HasThumbnailsProperty, value); }
    public IList<CfUploadFile> Files { get => (IList<CfUploadFile>?)GetValue(FilesProperty) ?? []; set => SetValue(FilesProperty, value); }
    public string RemoveText { get => (string)GetValue(RemoveTextProperty); set => SetValue(RemoveTextProperty, value); }
    public string RetryText { get => (string)GetValue(RetryTextProperty); set => SetValue(RetryTextProperty, value); }
    public string UploadedText { get => (string)GetValue(UploadedTextProperty); set => SetValue(UploadedTextProperty, value); }
    public string FilesLabel { get => (string)GetValue(FilesLabelProperty); set => SetValue(FilesLabelProperty, value); }
    public string LimitText { get => (string)GetValue(LimitTextProperty); set => SetValue(LimitTextProperty, value); }
#pragma warning restore CS1591

    /// <summary>The error for files with a wrong type or size.</summary>
    public Func<int, string> RejectedLabel { get; set; } = count => count == 1 ? "1 file was not accepted." : $"{count} files were not accepted.";

    /// <summary>Selects the files in place of the dialog of Windows, for example with a camera.</summary>
    public Func<Task<IReadOnlyList<CfUploadFile>>>? ChooseFiles { get; set; }

    /// <summary>The files changed.</summary>
    public event EventHandler? FilesChanged;

    /// <summary>A person starts the upload of a file with an error again. Without a listener there is no button for it.</summary>
    public event EventHandler<CfUploadFile>? RetryRequested
    {
        add
        {
            retry += value;
            Render();
        }
        remove
        {
            retry -= value;
            Render();
        }
    }

    bool ICfField.IsEmpty => Files.Count == 0;

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        zone = (CfDropZone)GetTemplateChild("Zone");
        list = (CfUploadList)GetTemplateChild("Files");
        zone.Click += async (_, _) => await Choose();
        AutomationProperties.GetDescribedBy(zone).Add(GetTemplateChild("Message"));
        UpdateNames();
        UpdateError();
        UpdateOpacity();
        Render();
    }

    void UpdateOpacity() => Opacity = IsEnabled ? 1 : CfResources.Number(this, "CfDisabledOpacity");

    async Task Choose()
    {
        if (ChooseFiles is not null) Add(await ChooseFiles());
        else Add((await PickFiles()).Select(CfUploadFile.FromPath).ToArray());
    }

    async Task<string[]> PickFiles()
    {
        var picker = new Microsoft.Windows.Storage.Pickers.FileOpenPicker(XamlRoot.ContentIslandEnvironment.AppWindowId);
        var types = Extensions();
        foreach (var type in types.Length == 0 ? ["*"] : types) picker.FileTypeFilter.Add(type);
        if (IsMultiple) return [.. (await picker.PickMultipleFilesAsync()).Select(file => file.Path)];
        return await picker.PickSingleFileAsync() is { } picked ? [picked.Path] : [];
    }

    async Task AddItems(DataPackageView data)
    {
        if (!IsEnabled || !data.Contains(StandardDataFormats.StorageItems)) return;
        Add(await CfUploadFile.ReadAsync(data));
    }

    /// <summary>The extensions of the accepted types. An empty list is every file.</summary>
    string[] Extensions()
    {
        var types = Accept.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries).Select(type => type.ToLowerInvariant()).ToArray();
        if (types.Any(type => type is "*" or "*/*")) return [];
        return [.. types.SelectMany(type => type.EndsWith("/*") && groups.TryGetValue(type[..^2], out var group) ? group : [type]).Distinct()];
    }

    /// <summary>Adds the files that fit the type and the limits.</summary>
    internal void Add(IReadOnlyList<CfUploadFile> incoming)
    {
        if (incoming.Count == 0 || !IsEnabled) return;
        var types = Extensions();
        var accepted = incoming.Where(file =>
            (types.Length == 0 || types.Contains(Path.GetExtension(file.Name).ToLowerInvariant())) && (MaxSize <= 0 || file.Size <= MaxSize)).ToArray();
        var requested = IsMultiple ? [.. Files, .. accepted] : accepted.Take(1).ToArray();
        var next = IsMultiple && MaxFiles > 0 ? requested.Take(MaxFiles).ToArray() : requested;
        var rejected = incoming.Count - accepted.Length;
        if (accepted.Length > 0) Files = next;
        problem = rejected > 0 ? RejectedLabel(rejected)
            : next.Length < requested.Length || !IsMultiple && accepted.Length > 1 ? LimitText
            : "";
        UpdateError();
    }

    void OnFiles()
    {
        problem = "";
        UpdateError();
        Render();
        FilesChanged?.Invoke(this, EventArgs.Empty);
    }

    void Render()
    {
        if (list is null) return;
        var files = Files;
        foreach (var row in list.Children.Cast<CfUploadRow>().Where(row => !files.Contains(row.File)).ToArray())
        {
            row.Forget();
            list.Children.Remove(row);
        }
        for (var index = 0; index < files.Count; index++)
        {
            var file = files[index];
            var row = list.Children.Cast<CfUploadRow>().FirstOrDefault(row => row.File == file);
            if (row is null) list.Children.Insert(index, new CfUploadRow(this, file));
            else
            {
                var position = list.Children.IndexOf(row);
                if (position != index) list.Children.Move((uint)position, (uint)index);
                row.Update();
            }
            AutomationProperties.SetPositionInSet(list.Children[index], index + 1);
            AutomationProperties.SetSizeOfSet(list.Children[index], files.Count);
        }
        list.Visibility = files.Count > 0 ? Visibility.Visible : Visibility.Collapsed;
    }

    internal bool CanRetry => retry is not null;

    internal static bool IsImage(CfUploadFile file) => groups["image"].Contains(Path.GetExtension(file.Name).ToLowerInvariant());

    internal void Remove(CfUploadFile file)
    {
        Files = Files.Where(entry => entry != file).ToArray();
        // The button with the focus is gone.
        zone?.Focus(FocusState.Programmatic);
    }

    internal void Retry(CfUploadFile file)
    {
        // The button disappears when the upload starts.
        zone?.Focus(FocusState.Programmatic);
        retry?.Invoke(this, file);
    }

    void ShowDragging(bool dragging)
    {
        if (zone is not null) VisualStateManager.GoToState(zone, dragging ? "PointerOver" : "Normal", false);
    }

    void UpdateNames()
    {
        if (zone is null || list is null) return;
        ((UIElement)GetTemplateChild("Hint")).Visibility = Description.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
        var name = AutomationProperties.GetName(this) is { Length: > 0 } own ? own : Header;
        AutomationProperties.SetName(zone, $"{name} {Prompt}".Trim());
        AutomationProperties.SetHelpText(zone, Description);
        AutomationProperties.SetIsRequiredForForm(zone, Cf.GetIsRequired(this));
        AutomationProperties.SetName(list, FilesLabel);
    }

    void UpdateError()
    {
        if (zone is null) return;
        var error = problem.Length > 0 ? problem : Cf.GetError(this);
        ((CfFieldMessage)GetTemplateChild("Message")).Error = error;
        var hasError = error.Length > 0 || CfTemplate.GetErrorVisibility(this) == Visibility.Visible;
        CfTemplate.SetErrorVisibility(zone, hasError ? Visibility.Visible : Visibility.Collapsed);
        AutomationProperties.SetIsDataValidForForm(zone, !hasError);
    }

    /// <summary>The error that the field shows.</summary>
    internal string ShownError => problem.Length > 0 ? problem : Cf.GetError(this);

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Header);
}

/// <summary>The files of a <see cref="CfFileUpload"/>.</summary>
public sealed partial class CfUploadList : StackPanel
{
    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => null, AutomationControlType.List);
}

/// <summary>The drop area of a <see cref="CfFileUpload"/>. Its dashed border has the radius of the tokens.</summary>
public sealed partial class CfDropZone : Button
{
    /// <summary>Creates the area.</summary>
    public CfDropZone() => DefaultStyleKey = typeof(CfDropZone);

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        foreach (var part in (string[])["Line", "ErrorLine", "ActiveLine"])
        {
            var line = (Microsoft.UI.Xaml.Shapes.Rectangle)GetTemplateChild(part);
            line.RadiusX = line.RadiusY = CornerRadius.TopLeft;
        }
    }
}

/// <summary>One file of a <see cref="CfFileUpload"/>.</summary>
public sealed partial class CfUploadRow : Control
{
    readonly CfFileUpload owner;

    internal CfUploadRow(CfFileUpload owner, CfUploadFile file)
    {
        DefaultStyleKey = typeof(CfUploadRow);
        this.owner = owner;
        File = file;
        file.Changed += OnChanged;
    }

    internal CfUploadFile File { get; }

    internal void Forget() => File.Changed -= OnChanged;

    // An upload can report its progress from another thread.
    void OnChanged()
    {
        if (DispatcherQueue.HasThreadAccess) Update();
        else DispatcherQueue.TryEnqueue(Update);
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        var bar = (ProgressBar)GetTemplateChild("Progress");
        var height = CfResources.Number(this, "CfSpace1_5");
        CfTemplate.SetTrackHeight(bar, height);
        bar.CornerRadius = new(height / 2);
        ((Button)GetTemplateChild("Remove")).Click += (_, _) => owner.Remove(File);
        ((Button)GetTemplateChild("Retry")).Click += (_, _) => owner.Retry(File);
        Update();
        if (owner.HasThumbnails && CfFileUpload.IsImage(File)) _ = ShowThumbnail();
    }

    internal void Update()
    {
        if (GetTemplateChild("Remove") is not Button remove) return;
        var retry = (Button)GetTemplateChild("Retry");
        var failed = File.Error.Length > 0;
        var progress = failed ? null : File.Progress;
        ((Microsoft.UI.Xaml.Documents.Run)GetTemplateChild("FileName")).Text = File.Name;
        var isUploaded = progress >= 100;
        ((Microsoft.UI.Xaml.Documents.Run)GetTemplateChild("Meta")).Text = isUploaded ? $"{FormatBytes(File.Size)} {owner.UploadedText}" : FormatBytes(File.Size);
        var bar = (ProgressBar)GetTemplateChild("Progress");
        bar.Visibility = progress is not null && !isUploaded ? Visibility.Visible : Visibility.Collapsed;
        bar.Value = progress ?? 0;
        AutomationProperties.SetName(bar, File.Name);
        ((CfFieldMessage)GetTemplateChild("Error")).Error = File.Error;
        ((UIElement)GetTemplateChild("ErrorBorder")).Visibility = failed ? Visibility.Visible : Visibility.Collapsed;
        remove.Content = owner.RemoveText;
        retry.Content = owner.RetryText;
        AutomationProperties.SetName(remove, $"{owner.RemoveText} {File.Name}");
        AutomationProperties.SetName(retry, $"{owner.RetryText} {File.Name}");
        var canRetry = failed && owner.CanRetry;
        retry.Visibility = canRetry ? Visibility.Visible : Visibility.Collapsed;
        // Two buttons are under the text.
        var actions = (FrameworkElement)GetTemplateChild("Actions");
        Grid.SetRow(actions, canRetry ? 1 : 0);
        Grid.SetColumn(actions, canRetry ? 0 : 2);
        Grid.SetColumnSpan(actions, canRetry ? 3 : 1);
    }

    async Task ShowThumbnail()
    {
        var source = File.Thumbnail;
        try
        {
            if (source is null)
            {
                if ((File.File ?? (File.Path.Length > 0 ? await StorageFile.GetFileFromPathAsync(File.Path) : null)) is not { } file) return;
                using var stream = await file.OpenReadAsync();
                if (Path.GetExtension(File.Name).Equals(".svg", StringComparison.OrdinalIgnoreCase))
                {
                    var svg = new SvgImageSource();
                    if (await svg.SetSourceAsync(stream) != SvgImageSourceLoadStatus.Success) return;
                    source = svg;
                }
                else
                {
                    var bitmap = new BitmapImage { DecodePixelHeight = 80 };
                    await bitmap.SetSourceAsync(stream);
                    source = bitmap;
                }
            }
        }
        catch (Exception)
        {
            // Windows cannot read every picture. The row is complete without it.
            return;
        }
        ((ImageBrush)GetTemplateChild("Picture")).ImageSource = source;
        ((UIElement)GetTemplateChild("Thumbnail")).Visibility = Visibility.Visible;
    }

    /// <summary>Sizes in units of 1000, as in the web package.</summary>
    internal static string FormatBytes(long size)
    {
        if (size < 1000) return size == 1 ? "1 byte" : $"{size} bytes";
        string[] units = ["kB", "MB", "GB", "TB", "PB"];
        double amount = size / 1000d;
        var unit = 0;
        while (unit < units.Length - 1 && Math.Round(amount, 1) >= 1000)
        {
            amount /= 1000;
            unit++;
        }
        return $"{Math.Round(amount, 1).ToString("0.#", CultureInfo.CurrentCulture)} {units[unit]}";
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => File.Name, AutomationControlType.ListItem);
}
