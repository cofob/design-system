using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>The space of the backups, by service and by kind.</summary>
static class BackupStorage
{
    const int count = 10;

    public static CfGrid Create(IReadOnlyList<Backup> backups)
    {
        (string Id, long Size)[] services =
        [
            .. backups.GroupBy(backup => backup.ServiceId).Select(group => (group.Key, group.Sum(backup => backup.Size))).OrderByDescending(own => own.Item2).Take(count),
        ];
        var largest = new StackPanel { Gap = CfGap.Sm };
        foreach (var (id, size) in services)
        {
            largest.Children.Add(new CfMeter { Label = id, Maximum = services[0].Size, Value = size, ValueText = Format.Bytes(size) });
        }
        var kinds = new CfDescriptionList { Layout = CfDescriptionLayout.SideBySide, IsDivided = true, TermWidth = 112 };
        foreach (var kind in Enum.GetValues<BackupKind>())
        {
            Backup[] own = [.. backups.Where(backup => backup.Kind == kind)];
            kinds.Children.Add(new CfDescription { Term = $"{kind}", Content = $"{Format.Number(own.Length)}, {Format.Bytes(own.Sum(backup => backup.Size))}" });
        }
        return new() { Columns = 2, MinColumnWidth = 432, Children = { Parts.Panel("Largest services", largest), Parts.Panel("Kinds", kinds) } };
    }
}
