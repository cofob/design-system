using System.Collections.ObjectModel;
using System.ComponentModel;
using System.Runtime.CompilerServices;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>The fields of a variable.</summary>
public sealed partial class VariableRow(Variable variable) : INotifyPropertyChanged
{
    public event PropertyChangedEventHandler? PropertyChanged;

    public string Key { get; set => Set(ref field, value); } = variable.Key;

    public string Value { get; set => Set(ref field, value); } = variable.Value;

    public bool? IsSecret
    {
        get;
        set
        {
            Set(ref field, value);
            PropertyChanged?.Invoke(this, new(nameof(TextVisibility)));
            PropertyChanged?.Invoke(this, new(nameof(SecretVisibility)));
        }
    } = variable.IsSecret;

    public string Error { get; set => Set(ref field, value); } = "";

    public Visibility TextVisibility => IsSecret == true ? Visibility.Collapsed : Visibility.Visible;

    public Visibility SecretVisibility => IsSecret == true ? Visibility.Visible : Visibility.Collapsed;

    internal Variable Variable => new(variable.Id, Key.Trim(), Value, IsSecret == true);

    void Set<T>(ref T field, T value, [CallerMemberName] string name = "")
    {
        if (EqualityComparer<T>.Default.Equals(field, value)) return;
        field = value;
        PropertyChanged?.Invoke(this, new(name));
    }
}

/// <summary>The variables of a service. A person changes several of them and saves them together.</summary>
sealed partial class VariablesTab : ServiceTab
{
    readonly Session session;
    readonly string serviceId;
    readonly ObservableCollection<VariableRow> rows = [];
    IReadOnlyList<Variable>? saved;

    public VariablesTab(Session session, string serviceId)
    {
        (this.session, this.serviceId) = (session, serviceId);
        InitializeComponent();
        List.ItemsSource = rows;
        List.CreateItem = () => Listen(new(new($"{Guid.NewGuid():N}", "", "", false)));
        List.ItemLabel = number => rows.ElementAtOrDefault(number - 1) is { Key.Length: > 0 } row ? row.Key : $"Variable {number}";
        rows.CollectionChanged += (_, _) => ShowChanges();
        Form.Action = Send;
        Read();
    }

    Variable[] Current => [.. rows.Select(row => row.Variable)];

    async void Read()
    {
        Load.Show("Loading", () => LoadView.Lines("variables"));
        try
        {
            saved = await session.Store.Api.Send(server => server.GetVariables(serviceId));
        }
        catch (ApiError error)
        {
            Load.Show(error, () => LoadView.Failure("variables", error.Message, Read));
            return;
        }
        Load.Visibility = Visibility.Collapsed;
        Form.Visibility = Visibility.Visible;
        Fill();
    }

    VariableRow Listen(VariableRow row)
    {
        row.PropertyChanged += (_, args) =>
        {
            if (args.PropertyName == nameof(VariableRow.Key)) row.Error = "";
            if (args.PropertyName != nameof(VariableRow.Error)) ShowChanges();
        };
        return row;
    }

    void Fill()
    {
        rows.Clear();
        foreach (var variable in saved!) rows.Add(Listen(new(variable)));
        ShowChanges();
    }

    void ShowChanges()
    {
        if (saved is null) return;
        var count = Validation.CountChanges(saved, Current);
        Changes.Text = count switch { 0 => "No changes", 1 => "1 change", _ => $"{count} changes" };
        Save.IsEnabled = Discard.IsEnabled = count > 0;
        None.Visibility = rows.Count == 0 ? Visibility.Visible : Visibility.Collapsed;
        session.Navigator.Guard = count == 0 ? null : () => session.Ask(
            "Leave without saving?", "The changes to the variables are lost.", "Leave", CfTone.Danger, "Stay");
    }

    void DiscardChanges(object sender, RoutedEventArgs args)
    {
        // The button is off after this, so the focus goes to the fields.
        Fill();
        Failure.IsOpen = false;
        Failure.Visibility = Visibility.Collapsed;
        List.UpdateLayout();
        FocusKeeper.Return(List, "");
    }

    async Task<bool> Send()
    {
        var next = Current;
        var errors = Validation.Check(next);
        for (var index = 0; index < next.Length; index++) rows[index].Error = errors.GetValueOrDefault(next[index].Id) ?? "";
        if (errors.Count > 0)
        {
            FocusKeeper.Controls(List).OfType<TextBox>().First(box => box.Error.Length > 0).Focus(FocusState.Programmatic);
            return false;
        }
        Failure.IsOpen = false;
        Failure.Visibility = Visibility.Collapsed;
        try
        {
            saved = await session.Store.Api.Send(server => server.SetVariables(serviceId, next));
        }
        catch (ApiError error)
        {
            Failure.Message = error.Message;
            Failure.IsOpen = true;
            Failure.Visibility = Visibility.Visible;
            return false;
        }
        // The form turns its button on after this.
        DispatcherQueue.TryEnqueue(ShowChanges);
        session.Toasts.Show(new CfToast
        {
            Title = "Variables saved",
            Description = "The next deployment uses them.",
            Tone = CfTone.Success,
            ActionLabel = "Deploy",
            Action = () => session.Store.Deploy(serviceId),
        });
        return true;
    }
}
