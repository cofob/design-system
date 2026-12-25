# Cofob.DesignSystem.WinUI

Styles, tokens, and controls of the cofob design system for WinUI 3. It needs Windows 11 24H2 (10.0.26100), .NET 11, and
the Windows App SDK 2.7.

## Setup

Add `CfTheme` after `XamlControlsResources` in `App.xaml`:

```xml
<ResourceDictionary.MergedDictionaries>
    <XamlControlsResources xmlns="using:Microsoft.UI.Xaml.Controls" />
    <cf:CfTheme xmlns:cf="using:Cofob.DesignSystem" Style="Cofob" Density="Compact" />
</ResourceDictionary.MergedDictionaries>
```

Call `Register(window)` after you set the content of a window. The window then follows `ColorMode` and `Density`.

An application without XAML extends `CfApplication`:

```csharp
sealed partial class App : CfApplication
{
    protected override void Start(LaunchActivatedEventArgs args)
    {
        var window = new Window { Content = new Button { Content = "Delete", Variant = CfVariant.Danger } };
        Theme.Register(window);
        window.Activate();
    }
}
```

## Theme

| Property    | Values                            | Change at run time                            |
| ----------- | --------------------------------- | --------------------------------------------- |
| `Style`     | `Cofob`, `System`                 | Only for controls that are created afterwards |
| `Density`   | `Comfortable`, `Compact`, `Dense` | Yes                                           |
| `ColorMode` | `System`, `Light`, `Dark`         | Yes                                           |

`System` keeps the templates of WinUI and changes the colors, the font, and the sizes. The default density is `Compact`.
`Cf.Density` sets the density of one element with its children, or of a flyout.

The theme also sets the color resources of WinUI, so controls without a style of their own get the colors. In a contrast
theme, the controls use the system colors.

A `ContentDialog` does not get the color mode of the window. Set `RequestedTheme` to the `ActualTheme` of the content.

## Controls

Use the controls of WinUI. The properties in the last column come from the class `Cf`. In C# they are also properties of
the control: `button.IsLoading = true`.

| Component   | Control        | WinUI properties                           | `Cf` properties                                        |
| ----------- | -------------- | ------------------------------------------ | ------------------------------------------------------ |
| `Button`    | `Button`       | `Content`, `IsEnabled`                     | `Variant`, `Size`, `IsLoading`, `StartIcon`, `EndIcon` |
| `TextField` | `TextBox`      | `Header`, `Description`, `PlaceholderText` | `Size`, `Error`, `IsRequired`, `Leading`, `Trailing`   |
| `Switch`    | `ToggleSwitch` | `Header`, `IsOn`                           | `Size`, `Description`, `Error`                         |

While `IsLoading` is true, do not set `IsEnabled`. In the style `System`, `Size` changes only the text of a switch.

## Development

```sh
dotnet build Cofob.DesignSystem.slnx -c Release
dotnet test --solution Cofob.DesignSystem.slnx -c Release
dotnet run --project gallery -c Release
```

The tests open the gallery outside the screen. They use no mouse and no keyboard. The screenshot test compares with
`tests/UI/Baselines`. Take new baselines only from the artifact of the GitHub job.

To test the package without the project:

```sh
dotnet pack src/Cofob.DesignSystem.WinUI -c Release -o artifacts -p:Version=0.0.0-test
dotnet run --project tests/Package -c Release -p:CfPackageVersion=0.0.0-test
```

`tools/native-tokens` generates `Tokens.xaml`, `SystemColors.xaml`, and the density files. After an update of the
Windows App SDK, run `node tools/native-tokens/windows/read-winui.mjs [NuGet folder]` and then
`node tools/native-tokens/generate.mjs`.
