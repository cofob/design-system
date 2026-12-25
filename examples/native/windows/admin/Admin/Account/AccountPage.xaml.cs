using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>The profile of the member and the settings of the app.</summary>
sealed partial class AccountPage : PageView
{
    readonly Session session;
    bool isUpdating;

    public AccountPage(Session session)
    {
        this.session = session;
        InitializeComponent();
        foreach (var (_, name) in Settings.Locales) LocaleBox.Items.Add(name);
        foreach (var zone in TimeZones(Store.Settings.TimeZone)) ZoneBox.Options.Add(new() { Value = zone, Label = zone.Replace('_', ' ') });
        ShowSettings();
        ThemeChoice.SelectionChanged += (_, _) => Change(own => own with { Theme = Enum.Parse<Theme>(ThemeChoice.SelectedValue!) });
        DensityChoice.SelectionChanged += (_, _) => Change(own => own with { Density = Enum.Parse<Density>(DensityChoice.SelectedValue!) });
        LocaleBox.SelectionChanged += (_, _) => Change(own => own with { Locale = Settings.Locales[LocaleBox.SelectedIndex].Id });
        ZoneBox.SelectionChanged += (_, _) =>
        {
            if (ZoneBox.SelectedValue.Length > 0) Change(own => own with { TimeZone = ZoneBox.SelectedValue });
        };
        Kinds.SelectionChanged += (_, _) => Change(own => own with { Notifications = Kinds.SelectedValues.Select(Enum.Parse<NotificationKind>).ToArray() });
        FailingSwitch.Toggled += (_, _) => Change(own => own with { IsFailing = FailingSwitch.IsOn });
        Delay.ValueChanged += (_, _) => Change(own => own with { Delay = (int)Delay.Value });
    }

    Store Store => session.Store;

    internal override string Title => "Account";

    internal override void Reload() => _ = Store.Members.Load();

    internal override void Update()
    {
        ShowSettings();
        Profile.Show("profile", [Store.Members], () => "Ready", () => Store.Me is { } member ? new ProfileForm(session, member) : new CfEmptyState { Title = "You are not a member" });
    }

    /// <summary>The menu of the window and the command palette change settings too.</summary>
    void ShowSettings()
    {
        isUpdating = true;
        var settings = Store.Settings;
        ThemeChoice.SelectedValue = $"{settings.Theme}";
        DensityChoice.SelectedValue = $"{settings.Density}";
        LocaleBox.SelectedIndex = Settings.Locales.ToList().FindIndex(locale => locale.Id == settings.Locale);
        ZoneBox.SelectedValue = settings.TimeZone;
        string[] kinds = [.. settings.Notifications.Select(kind => $"{kind}")];
        if (!Kinds.SelectedValues.ToHashSet().SetEquals(kinds)) Kinds.SelectedValues = kinds;
        FailingSwitch.IsOn = settings.IsFailing;
        Delay.Value = settings.Delay;
        Example.Text = $"{Format.DateAndTime(Store.Now)}, {CfFormat.Number(1_234_567.89, "#,##0.##", Format.Culture)}, {Format.Bytes(1_530_000_000)}";
        isUpdating = false;
    }

    void Change(Func<Settings, Settings> change)
    {
        if (!isUpdating) Store.Change(change);
    }

    /// <summary>The time zones of Windows with their international names.</summary>
    static IEnumerable<string> TimeZones(string current)
    {
        var zones = TimeZoneInfo.GetSystemTimeZones().Select(zone => TimeZoneInfo.TryConvertWindowsIdToIanaId(zone.Id, out var name) ? name : null).OfType<string>();
        return ((string[])["UTC"]).Concat(zones.Append(current).Where(zone => zone is not ("UTC" or "Etc/UTC")).Distinct().Order(StringComparer.Ordinal));
    }
}

/// <summary>The name and the address of the member.</summary>
sealed partial class ProfileForm : UserControl
{
    public ProfileForm(Session session, Member member)
    {
        // The names of the fields are the names of the errors.
        var name = new TextBox { Name = "Name", Header = "Name", Text = member.Name, IsRequired = true };
        var email = new TextBox { Name = "Email", Header = "Email", Text = member.Email, IsRequired = true, IsSpellCheckEnabled = false };
        var save = new Button { Content = "Save", HorizontalAlignment = Microsoft.UI.Xaml.HorizontalAlignment.Left };
        CfForm.SetIsSubmit(save, true);
        var form = new CfForm { Children = { new CfGrid { Columns = 2, MinColumnWidth = 256, Gap = CfGap.Md, Children = { name, email } }, save } };
        form.Action = async () =>
        {
            var next = (session.Store.Me ?? member) with { Name = name.Text.Trim(), Email = email.Text.Trim() };
            var errors = new Dictionary<string, string>();
            if (next.Name.Length == 0) errors["Name"] = "Enter your name.";
            if (!Validation.IsEmail(next.Email)) errors["Email"] = "Enter an address such as ines@example.com.";
            form.Errors = errors;
            if (errors.Count > 0 || !await session.Store.UpdateMember(next)) return false;
            session.Toasts.Show("Profile saved", tone: CfTone.Success);
            return true;
        };
        Content = form;
    }
}
