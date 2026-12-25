import { argb, constants, metrics, notice, pascal } from "./names.mjs";

const directory = "packages/design-system-windows/src/Cofob.DesignSystem.WinUI";
const dictionary = (content) => `<!-- ${notice} -->
<ResourceDictionary
    xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
${content}
</ResourceDictionary>
`;

// The high contrast dictionary is not here: it uses the system colors of the contrast theme.
export function emitWindows(tokens) {
  const colors = Object.keys(tokens.themes.light);
  const theme = (key, values) => `        <ResourceDictionary x:Key="${key}">
${colors
  .map(
    (name) => `            <Color x:Key="Cf${pascal(name)}Color">#${argb(values[name])}</Color>
            <SolidColorBrush x:Key="Cf${pascal(name)}Brush" Color="#${argb(values[name])}" />`,
  )
  .join("\n")}
        </ResourceDictionary>`;
  const files = {
    [`${directory}/Themes/Tokens.xaml`]: dictionary(`    <ResourceDictionary.ThemeDictionaries>
${theme("Light", tokens.themes.light)}
${theme("Default", tokens.themes.dark)}
    </ResourceDictionary.ThemeDictionaries>
${constants(tokens)
  .map(([name, value]) => `    <x:Double x:Key="Cf${pascal(name)}">${value}</x:Double>`)
  .join("\n")}`),
  };
  for (const [step, values] of Object.entries(tokens.density)) {
    const { fonts, numbers } = metrics(values);
    files[`${directory}/Themes/Density.${pascal(step)}.xaml`] = dictionary(
      [
        ...fonts.flatMap(([name, { small, large }]) => [
          `    <x:Double x:Key="Cf${pascal(name)}">${small}</x:Double>`,
          ...(small === large ? [] : [`    <x:Double x:Key="Cf${pascal(name)}Wide">${large}</x:Double>`]),
        ]),
        ...numbers.map(([name, value]) =>
          name.startsWith("radius")
            ? `    <CornerRadius x:Key="Cf${pascal(name)}">${value}</CornerRadius>`
            : `    <x:Double x:Key="Cf${pascal(name)}">${value}</x:Double>`,
        ),
      ].join("\n"),
    );
  }
  return files;
}
