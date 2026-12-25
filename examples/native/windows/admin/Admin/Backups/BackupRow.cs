using Microsoft.UI.Xaml;

namespace Cofob.Admin.UI;

/// <summary>A backup in the table.</summary>
public sealed partial class BackupRow(string id) : Row(id)
{
    Backup? backup;
    bool hasService = true;

    public string ServiceId => backup?.ServiceId ?? "";

    public Visibility LinkVisibility => Visible(hasService);

    /// <summary>The service does not exist any more.</summary>
    public Visibility DeletedVisibility => Visible(!hasService);

    public DateTimeOffset? CreatedAt => backup is null ? null : Format.Ago(backup.CreatedAt);

    public string Kind => $"{backup?.Kind}";

    public string Size => Format.Bytes(backup?.Size ?? 0);

    public double Progress => backup?.Restore?.Progress ?? 0;

    public string ProgressLabel => $"Restoring {backup?.Restore?.TargetId}";

    public Visibility ProgressVisibility => Visible(backup?.Restore is not null);

    public Visibility ActionsVisibility => Visible(backup?.Restore is null);

    public string RestoreLabel => $"Restore {ServiceId}, {Date}";

    public string DeleteLabel => $"Delete {ServiceId}, {Date}";

    public string Language => Format.Culture.Name;

    string Date => backup is null ? "" : Format.DateAndTime(backup.CreatedAt);

    static Visibility Visible(bool value) => value ? Visibility.Visible : Visibility.Collapsed;

    internal void Show(Backup next, bool serviceExists)
    {
        if (backup == next && hasService == serviceExists) return;
        (backup, hasService) = (next, serviceExists);
        Changed();
    }
}
