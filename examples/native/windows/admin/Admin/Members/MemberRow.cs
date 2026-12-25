using Microsoft.UI.Xaml;

namespace Cofob.Admin.UI;

/// <summary>A member or an invitation in the table.</summary>
public sealed partial class MemberRow(string id) : Row(id)
{
    Member? member;

    public string Name => member?.Name ?? "";

    public string Email => member?.Email ?? "";

    /// <summary>The name of an invitation is its address.</summary>
    public Visibility EmailVisibility => Visible(member is { IsInvited: false });

    /// <summary>A dot at the picture, or nothing.</summary>
    public object? Online => member is { IsOnline: true } ? true : null;

    /// <summary>The index of the role.</summary>
    public int Role => (int)(member?.Role ?? 0);

    public string RoleLabel => $"Role of {Name}";

    public string AllServices => member is { ServiceIds.Count: 0 } ? "All" : "";

    public string ServiceCount => $"{member?.ServiceIds.Count}";

    public string Services => string.Join(", ", member?.ServiceIds ?? Array.Empty<string>());

    public string ServicesLabel => $"{Texts.Services(member?.ServiceIds.Count ?? 0)} of {Name}";

    public Visibility ServicesVisibility => Visible(member is { ServiceIds.Count: > 0 });

    public string TwoFactor => member is { IsInvited: false, HasTwoFactor: true } ? "On" : "";

    public Visibility NoTwoFactor => Visible(member is { IsInvited: false, HasTwoFactor: false });

    public string State => member switch { { IsInvited: true } => "Invited", { IsOnline: true } => "Online", _ => "" };

    public DateTimeOffset? ActiveAt => member is null ? null : Format.Ago(member.LastActiveAt);

    public Visibility TimeVisibility => Visible(member is { IsInvited: true } or { IsOnline: false });

    public string RemoveLabel => member is { IsInvited: true } ? $"Withdraw the invitation for {Email}" : $"Remove {Name}";

    public string Language => Format.Culture.Name;

    static Visibility Visible(bool value) => value ? Visibility.Visible : Visibility.Collapsed;

    internal Member Member => member!;

    internal void Show(Member next)
    {
        if (member == next) return;
        member = next;
        Changed();
    }
}
