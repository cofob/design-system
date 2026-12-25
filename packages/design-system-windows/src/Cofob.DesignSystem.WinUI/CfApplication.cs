using Cofob.DesignSystem.Cofob_DesignSystem_WinUI_XamlTypeInfo;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.XamlTypeInfo;

namespace Cofob.DesignSystem
{
    /// <summary>
    /// The base class of an application that is written in C# without XAML. It loads the resources of WinUI and of the
    /// design system. An application with an App.xaml adds <see cref="CfTheme"/> there and does not need this class.
    /// </summary>
    public abstract partial class CfApplication : Application, IXamlMetadataProvider
    {
        readonly IXamlMetadataProvider[] providers =
        [(IXamlMetadataProvider)(object)new XamlMetaDataProvider(), new XamlControlsXamlMetaDataProvider()];

        /// <summary>The look, the density, and the color mode of the application.</summary>
        public CfTheme Theme { get; private set; } = null!;

        /// <summary>Sets <see cref="Theme"/> before the first window opens. The default is <c>new CfTheme()</c>.</summary>
        protected virtual CfTheme CreateTheme() => new();

        /// <summary>Creates the first window.</summary>
        protected abstract void Start(LaunchActivatedEventArgs args);

        /// <inheritdoc/>
        protected sealed override void OnLaunched(LaunchActivatedEventArgs args)
        {
            Resources.MergedDictionaries.Add(new XamlControlsResources());
            Theme = CreateTheme();
            Resources.MergedDictionaries.Add(Theme);
            Start(args);
        }

        IXamlType? IXamlMetadataProvider.GetXamlType(Type type) =>
            providers.Select(provider => provider.GetXamlType(type)).FirstOrDefault(found => found is not null);

        IXamlType? IXamlMetadataProvider.GetXamlType(string fullName) =>
            providers.Select(provider => provider.GetXamlType(fullName)).FirstOrDefault(found => found is not null);

        XmlnsDefinition[] IXamlMetadataProvider.GetXmlnsDefinitions() => [];
    }
}

namespace Cofob.DesignSystem.Cofob_DesignSystem_WinUI_XamlTypeInfo
{
    /// <summary>
    /// The XAML compiler generates the members after it has read the code, so the code needs this declaration.
    /// </summary>
    public sealed partial class XamlMetaDataProvider;
}
