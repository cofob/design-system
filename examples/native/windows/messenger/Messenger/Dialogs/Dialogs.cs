using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Messenger.UI;

/// <summary>The dialogs of the app. Each one returns what the person chose, or null.</summary>
static class Dialogs
{
    static async Task<bool> Ask(Session session, ContentDialog dialog, CfSize size = CfSize.Sm)
    {
        dialog.Size = size;
        return await session.Show(dialog) == ContentDialogResult.Primary;
    }

    /// <summary>A dialog with fields. It closes only if each required field has a value.</summary>
    static Task<bool> AskForm(Session session, string title, string button, CfForm form)
    {
        var dialog = new ContentDialog { Title = title, Content = form, PrimaryButtonText = button };
        CfForm.SetIsSubmit(dialog, true);
        return Ask(session, dialog);
    }

    /// <summary>A list in a dialog. One press on a row is the answer.</summary>
    static ListView Choices(string name, IEnumerable<CfListItem> items, Action<string> choose)
    {
        var list = new ListView { SelectionMode = ListViewSelectionMode.None, IsItemClickEnabled = true, MaxHeight = 360 };
        AutomationProperties.SetName(list, name);
        foreach (var item in items) list.Items.Add(item);
        list.ItemClick += (_, args) => choose((string)((FrameworkElement)args.ClickedItem).Tag);
        return list;
    }

    public static async Task<Person?> ChoosePerson(Session session, string title)
    {
        Person? chosen = null;
        var dialog = new ContentDialog { Title = title };
        dialog.Content = Choices("People", People.Contacts.Select(person => new CfListItem { Label = person.Name, Description = $"@{person.Username}", Leading = Parts.Avatar(person), Tag = person.Id }), id =>
        {
            chosen = People.Find(id);
            dialog.Hide();
        });
        await Ask(session, dialog);
        return chosen;
    }

    public static async Task<string?> ChooseEmoji(Session session)
    {
        string? chosen = null;
        var picker = new CfEmojiPicker { Groups = EmojiFlyout.Emoji, SearchLabel = "Search emoji", Height = 360 };
        var dialog = new ContentDialog { Title = "React", Content = picker };
        picker.ItemClick += (_, emoji) =>
        {
            chosen = emoji.Id;
            dialog.Hide();
        };
        await Ask(session, dialog);
        return chosen;
    }

    public static async Task Forward(Session session, string chat, IReadOnlyList<string> ids)
    {
        string? target = null;
        var dialog = new ContentDialog { Title = $"Forward {Format.Messages(ids.Count)}" };
        var chats = new ContentControl { IsTabStop = false, HorizontalContentAlignment = HorizontalAlignment.Stretch, Height = 360, VerticalContentAlignment = VerticalAlignment.Top };
        var search = new AutoSuggestBox { PlaceholderText = "Search", QueryIcon = new SymbolIcon(Symbol.Find) };
        AutomationProperties.SetName(search, "Search chats");
        search.TextChanged += (_, _) => Find();
        Find();
        dialog.Content = new StackPanel { Gap = CfGap.Sm, Children = { search, chats } };
        await Ask(session, dialog);
        if (target is null) return;
        session.Store.Forward(chat, ids, target);
        if (target == "saved") session.Toasts.Show("Saved", tone: CfTone.Success);
        else session.Navigator.Open(target);

        void Find()
        {
            CfListItem[] items =
            [
                .. session.Store.SortedChats.Where(own => own.CanWrite && own.Title.Contains(search.Text, StringComparison.OrdinalIgnoreCase))
                    .Select(own => new CfListItem { Label = own.Title, Leading = Parts.Avatar(own, session.Files, CfSize.Sm), Tag = own.Id }),
            ];
            chats.Content = items.Length == 0 ? new CfEmptyState { Title = "No results" } : Choices("Chats", items, id =>
            {
                target = id;
                dialog.Hide();
            });
        }
    }

    static CfCombobox MembersField(IEnumerable<string> without)
    {
        var field = new CfCombobox { Header = "Members", IsMultiple = true, IsRequired = true };
        foreach (var person in People.Contacts.ExceptBy(without, person => person.Id)) field.Options.Add(new() { Value = person.Id, Label = person.Name });
        return field;
    }

    public static async Task CreateGroup(Session session)
    {
        var name = new TextBox { Header = "Name", IsRequired = true, MaxLength = 60 };
        var members = MembersField([]);
        if (await AskForm(session, "New group", "Create", new() { Children = { name, members } }))
        {
            session.Navigator.Open(session.Store.CreateGroup(name.Text.Trim(), members.SelectedValues));
        }
    }

    public static async Task AddMembers(Session session, string chat)
    {
        var members = MembersField(session.Store.Chat(chat)!.Members.Select(member => member.Id));
        if (await AskForm(session, "Add members", "Add", new() { Children = { members } })) session.Store.AddMembers(chat, members.SelectedValues.ToArray());
    }

    public static async Task<Poll?> CreatePoll(Session session)
    {
        const int most = 8;
        var question = new TextBox { Header = "Question", IsRequired = true };
        var options = new StackPanel { Gap = CfGap.Md };
        var add = new Button { Content = "Add option", Variant = CfVariant.Secondary, Size = CfSize.Sm };
        var multiple = new CheckBox { Content = "Several answers" };
        add.Click += (_, _) => AddOption().Focus(FocusState.Programmatic);
        AddOption();
        AddOption();
        if (!await AskForm(session, "New poll", "Send", new() { Children = { question, options, add, multiple } })) return null;
        return new(question.Text.Trim(), options.Children.OfType<TextBox>().Select((option, index) => new PollOption($"{index + 1}", option.Text.Trim())).ToArray(), multiple.IsChecked == true);

        TextBox AddOption()
        {
            var option = new TextBox { IsRequired = true };
            options.Children.Add(option);
            Number();
            option.UpdateLayout();
            return option;
        }

        // Two options stay, so they have no button.
        void Number()
        {
            var fields = options.Children.OfType<TextBox>().ToArray();
            for (var index = 0; index < fields.Length; index++)
            {
                var field = fields[index];
                field.Header = $"Option {index + 1}";
                field.Trailing = fields.Length <= 2 ? null : Parts.IconButton(Icons.Close, $"Remove option {index + 1}", () =>
                {
                    options.Children.Remove(field);
                    Number();
                    add.Focus(FocusState.Programmatic);
                });
            }
            add.Visibility = fields.Length < most ? Visibility.Visible : Visibility.Collapsed;
        }
    }

    public static async Task<Place?> CreatePlace(Session session)
    {
        var (name, address) = (new TextBox { Header = "Name", IsRequired = true }, new TextBox { Header = "Address", IsRequired = true });
        return await AskForm(session, "Send a place", "Send", new() { Children = { name, address } }) ? new(name.Text.Trim(), address.Text.Trim()) : null;
    }

    public static async Task ShowSticker(Session session, string id)
    {
        var panel = new StackPanel { Gap = CfGap.Md, HorizontalAlignment = HorizontalAlignment.Center, Children = { MessageView.StickerPicture(id, 256) } };
        if (Stickers.PackOf(id) is { } pack)
        {
            panel.Children.Add(new HyperlinkButton { Content = "Source of the sticker", NavigateUri = pack.Source, IsExternal = true, HorizontalAlignment = HorizontalAlignment.Center });
        }
        await Ask(session, new() { Title = Stickers.Find(id)?.Label ?? "Sticker", Content = panel });
    }

    public static async Task OpenSettings(Session session)
    {
        var dialog = new ContentDialog { Title = "Settings" };
        var deletes = false;
        dialog.Content = new SettingsView(session, () =>
        {
            deletes = true;
            dialog.Hide();
        });
        await Ask(session, dialog, CfSize.Md);
        // A window shows one dialog at a time.
        if (!deletes || !await new CfConfirmDialog
        {
            Title = "Delete all changes?",
            Description = "The chats start again with the first data.",
            PrimaryButtonText = "Delete",
            Tone = CfTone.Danger,
        }.AskAsync(session.Root)) return;
        session.Store.Reset();
        session.Simulation.Start();
    }
}
