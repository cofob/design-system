using Cofob.DesignSystem;

namespace Cofob.Admin.UI;

/// <summary>An address without a page.</summary>
sealed partial class UnknownPage : PageView
{
    public UnknownPage(Session session) => Content = new CfEmptyState
    {
        Title = "No page has this address",
        Action = Parts.Button("Overview", () => session.Navigator.Go("/")),
    };

    internal override string Title => "No page";
}
