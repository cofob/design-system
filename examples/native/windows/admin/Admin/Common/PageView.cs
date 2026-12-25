using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>A page in the window. It stays while its path stays.</summary>
public partial class PageView : UserControl
{
    /// <summary>The title of the window.</summary>
    internal virtual string Title => "";

    /// <summary>Shows the new state or the new address.</summary>
    internal virtual void Update()
    {
    }

    /// <summary>Moves the focus to the search field. The result is false on a page without one.</summary>
    internal virtual bool FocusSearch() => false;

    /// <summary>Loads the data of the page again.</summary>
    internal virtual void Reload()
    {
    }

    /// <summary>Another page is open.</summary>
    internal virtual void Close()
    {
    }
}
