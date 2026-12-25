using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Input;
using Windows.System;

namespace Cofob.Gallery.Pages;

public sealed partial class TagPage : GalleryPage
{
    public TagPage() => InitializeComponent();

    protected override void Ready()
    {
        if (Topics.Children.Count > 0) return;
        foreach (var topic in (string[])["layout", "color", "motion"]) Topics.Children.Add(Create(topic));
        Tags.Children.Add(Create("release", CfTone.Accent));
    }

    static CfTag Create(string text, CfTone tone = CfTone.Default)
    {
        var tag = new CfTag { Content = text, IsRemovable = true, RemoveLabel = $"Remove {text}", Tone = tone };
        tag.Removed += (_, _) => ((CfInline)tag.Parent).Children.Remove(tag);
        return tag;
    }

    void AddTag(object sender, KeyRoutedEventArgs args)
    {
        if (args.Key != VirtualKey.Enter) return;
        var text = Input.Text.Trim();
        if (text.Length > 0 && Tags.Children.OfType<CfTag>().All(tag => (string)tag.Content != text)) Tags.Children.Add(Create(text, CfTone.Accent));
        Input.Text = "";
    }
}
