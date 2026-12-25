import CofobDesign
import SwiftUI

/// The page of one component. Add a line to a group for each new page.
struct GalleryPage: Identifiable, Sendable {
  let name: String
  let content: @MainActor @Sendable () -> AnyView

  var id: String { name }

  init(_ name: String, @ViewBuilder content: @escaping @MainActor @Sendable () -> some View) {
    self.name = name
    self.content = { AnyView(content()) }
  }

  static let all = foundations + layout + actions + forms

  static let foundations = [
    GalleryPage("ThemeProvider") { ThemeProviderPage() },
    GalleryPage("ThemeToggle") { ThemeTogglePage() },
    GalleryPage("Heading") { HeadingPage() },
    GalleryPage("Text") { TextPage() },
    GalleryPage("Link") { LinkPage() },
    GalleryPage("Code") { CodePage() },
    GalleryPage("Highlight") { HighlightPage() },
    GalleryPage("BlueLine") { BlueLinePage() },
  ]

  static let layout = [
    GalleryPage("Container") { ContainerPage() },
    GalleryPage("Section") { SectionPage() },
    GalleryPage("Stack") { StackPage() },
    GalleryPage("Inline") { InlinePage() },
    GalleryPage("Grid") { GridPage() },
    GalleryPage("Split") { SplitPage() },
    GalleryPage("Separator") { SeparatorPage() },
  ]

  static let actions = [
    GalleryPage("Button") { ButtonPage() },
    GalleryPage("IconButton") { IconButtonPage() },
    GalleryPage("ButtonGroup") { ButtonGroupPage() },
    GalleryPage("CopyButton") { CopyButtonPage() },
    GalleryPage("Spinner") { SpinnerPage() },
    GalleryPage("ToggleGroup") { ToggleGroupPage() },
  ]

  static let forms = [
    GalleryPage("Form") { FormPage() },
    GalleryPage("Field") { FieldPage() },
    GalleryPage("Fieldset") { FieldsetPage() },
    GalleryPage("FieldLayout") { FieldLayoutPage() },
    GalleryPage("FieldRow") { FieldRowPage() },
    GalleryPage("FieldList") { FieldListPage() },
    GalleryPage("TextField") { TextFieldPage() },
    GalleryPage("Textarea") { TextareaPage() },
    GalleryPage("PasswordInput") { PasswordInputPage() },
    GalleryPage("SearchField") { SearchFieldPage() },
    GalleryPage("NumberField") { NumberFieldPage() },
    GalleryPage("DateField") { DateFieldPage() },
    GalleryPage("TimeField") { TimeFieldPage() },
    GalleryPage("Select") { SelectPage() },
    GalleryPage("Combobox") { ComboboxPage() },
    GalleryPage("Listbox") { ListboxPage() },
    GalleryPage("TagsInput") { TagsInputPage() },
    GalleryPage("FileUpload") { FileUploadPage() },
    GalleryPage("ColorField") { ColorFieldPage() },
    GalleryPage("Checkbox") { CheckboxPage() },
    GalleryPage("CheckboxGroup") { CheckboxGroupPage() },
    GalleryPage("Radio") { RadioPage() },
    GalleryPage("RadioGroup") { RadioGroupPage() },
    GalleryPage("SegmentedControl") { SegmentedControlPage() },
    GalleryPage("Slider") { SliderPage() },
    GalleryPage("Switch") { SwitchPage() },
  ]
}

/// One example with its title.
struct Example<Content: View>: View {
  let title: LocalizedStringKey
  let content: Content

  init(_ title: LocalizedStringKey, @ViewBuilder content: () -> Content) {
    self.title = title
    self.content = content()
  }

  var body: some View {
    VStack(alignment: .leading, spacing: 12) {
      Text(title)
        .cfFont(\.fontLg, weight: .semibold)
        .foregroundStyle(.cf(\.textStrong))
        .accessibilityAddTraits(.isHeader)
      content
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

/// The examples of a page, one below the other.
struct Examples<Content: View>: View {
  var maxWidth = 640.0
  @ViewBuilder let content: Content

  var body: some View {
    VStack(alignment: .leading, spacing: 32) { content }
      .frame(maxWidth: maxWidth, alignment: .leading)
      .padding(24)
      .frame(maxWidth: .infinity, alignment: .topLeading)
      .background(.cf(\.canvas))
  }
}

/// A box for the examples of layouts.
struct Box<Content: View>: View {
  let padding: Double
  let fillsHeight: Bool
  let content: Content

  init(padding: Double = 24, fillsHeight: Bool = false, @ViewBuilder content: () -> Content) {
    self.padding = padding
    self.fillsHeight = fillsHeight
    self.content = content()
  }

  var body: some View {
    let shape = RoundedRectangle(cornerRadius: 8)
    VStack(alignment: .leading, spacing: 0) { content }
      .cfText()
      .padding(padding)
      .frame(maxWidth: .infinity, maxHeight: fillsHeight ? .infinity : nil, alignment: .topLeading)
      .background(.cf(\.surfaceRaised), in: shape)
      .overlay { shape.strokeBorder(.cf(\.border)) }
  }
}

extension Box where Content == Text {
  init(_ title: LocalizedStringKey, padding: Double = 24, fillsHeight: Bool = false) {
    self.init(padding: padding, fillsHeight: fillsHeight) { Text(title) }
  }
}

extension URL {
  static let example = URL(string: "https://example.com")!
}
