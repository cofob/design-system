using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>A part of the page of a service.</summary>
public partial class ServiceTab : UserControl
{
    internal virtual void Update(Service service)
    {
    }

    internal virtual bool FocusSearch() => false;

    internal virtual void Close()
    {
    }
}
