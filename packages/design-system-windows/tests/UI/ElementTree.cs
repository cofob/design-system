using FlaUI.Core;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Exceptions;

namespace Cofob.DesignSystem.UITests;

/// <summary>
/// Reads the tree of the elements as a screen reader does. A tree without an end would stop the process of the tests in the scan
/// of Axe, without a word about the element.
/// </summary>
static class ElementTree
{
    const int deepest = 64, most = 5000;

    /// <summary>Fails with the path if an element is in itself. WinUI sets some parents in the first turn, so there are two.</summary>
    public static void Check(AutomationElement root)
    {
        var walker = root.Automation.TreeWalkerFactory.GetControlViewWalker();
        for (var turn = 0; turn < 2; turn++) Visit(walker, root, []);
    }

    static void Visit(ITreeWalker walker, AutomationElement element, List<(string Id, AutomationElement Element)> path)
    {
        var id = IdOf(element);
        var first = id.Length == 0 ? -1 : path.FindIndex(parent => parent.Id == id);
        path.Add((id, element));
        if (first >= 0) Assert.Fail($"An element is in itself:\n{Describe(path)}");
        if (path.Count > deepest) Assert.Fail($"The tree is deeper than {deepest}:\n{Describe(path)}");
        try
        {
            var count = 0;
            for (var child = walker.GetFirstChild(element); child is not null; child = walker.GetNextSibling(child))
            {
                if (++count > most) Assert.Fail($"An element has more than {most} children:\n{Describe(path)}");
                Visit(walker, child, path);
            }
        }
        catch (Exception error) when (IsGone(error))
        {
            // The app removed the element while the test read it.
        }
        path.RemoveAt(path.Count - 1);
    }

    static string IdOf(AutomationElement element) => Read(() => string.Join('.', element.Properties.RuntimeId.ValueOrDefault ?? []));

    static string Describe(List<(string Id, AutomationElement Element)> path) => string.Join('\n', path.Select(part =>
        $"{part.Id} {Read(() => part.Element.Properties.ClassName.ValueOrDefault ?? "")} \"{Read(() => part.Element.Properties.Name.ValueOrDefault ?? "")}\""));

    static string Read(Func<string> value)
    {
        try
        {
            return value();
        }
        catch (Exception error) when (IsGone(error))
        {
            return "";
        }
    }

    static bool IsGone(Exception error) => error is ElementNotAvailableException || error.HResult == unchecked((int)0x80040201);
}
