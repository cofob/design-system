import CofobDesign
import SwiftUI

/// The page of one component. Add a line to a group for each new page.
struct GalleryPage: Identifiable, Sendable {
  let name: String
  /// The page is a whole window and has its own scroll view.
  private(set) var isWindow = false
  let content: @MainActor @Sendable () -> AnyView

  var id: String { name }

  init(_ name: String, @ViewBuilder content: @escaping @MainActor @Sendable () -> some View) {
    self.name = name
    self.content = { AnyView(content()) }
  }

  func asWindow() -> Self {
    var page = self
    page.isWindow = true
    return page
  }

  static let all =
    foundations + layout + actions + forms + status + content + media + players + chat + data + records
    + articles + navigation + overlays

  static let articles = [
    GalleryPage("Prose") { ProsePage() },
    GalleryPage("CodeBlock") { CodeBlockPage() },
    GalleryPage("TerminalCodeBlock") { TerminalCodeBlockPage() },
    GalleryPage("Markdown") { MarkdownPage() },
  ]

  static let players = [
    GalleryPage("RichTextEditor") { RichTextEditorPage() },
    GalleryPage("AudioPlayer") { AudioPlayerPage() },
    GalleryPage("VideoPlayer") { VideoPlayerPage() },
    GalleryPage("AsciinemaPlayer") { AsciinemaPlayerPage() },
  ]

  static let records = [
    GalleryPage("Sparkline") { SparklinePage() },
    GalleryPage("LineChart") { LineChartPage() },
    GalleryPage("UptimeBar") { UptimeBarPage() },
    GalleryPage("Calendar") { CalendarPage() },
    GalleryPage("Board") { BoardPage() },
    GalleryPage("PostCard") { PostCardPage() },
    GalleryPage("LatestPostCard") { LatestPostCardPage() },
    GalleryPage("SearchResultCard") { SearchResultCardPage() },
  ]

  static let foundations = [
    GalleryPage("ThemeProvider") { ThemeProviderPage() },
    GalleryPage("ThemeToggle") { ThemeTogglePage() },
    GalleryPage("Heading") { HeadingPage() },
    GalleryPage("Text") { TextPage() },
    GalleryPage("Link") { LinkPage() },
    GalleryPage("Code") { CodePage() },
    GalleryPage("Kbd") { KbdPage() },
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
    GalleryPage("Panel") { PanelPage() },
    GalleryPage("StatusBar") { StatusBarPage() },
    GalleryPage("ActionBar") { ActionBarPage() },
    GalleryPage("Splitter") { SplitterPage() },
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

  static let status = [
    GalleryPage("Badge") { BadgePage() },
    GalleryPage("StatusIndicator") { StatusIndicatorPage() },
    GalleryPage("Tag") { TagPage() },
    GalleryPage("Alert") { AlertPage() },
    GalleryPage("EmptyState") { EmptyStatePage() },
    GalleryPage("Progress") { ProgressPage() },
    GalleryPage("CircularProgress") { CircularProgressPage() },
    GalleryPage("Meter") { MeterPage() },
    GalleryPage("Skeleton") { SkeletonPage() },
    GalleryPage("ToastProvider") { ToastProviderPage() },
    GalleryPage("ToastViewport") { ToastViewportPage() },
  ]

  static let content = [
    GalleryPage("Card") { CardPage() },
    GalleryPage("Avatar") { AvatarPage() },
    GalleryPage("ResponsiveImage") { ResponsiveImagePage() },
    GalleryPage("Stat") { StatPage() },
    GalleryPage("Swatch") { SwatchPage() },
    GalleryPage("Timeline") { TimelinePage() },
    GalleryPage("FormatNumber") { FormatNumberPage() },
    GalleryPage("FormatBytes") { FormatBytesPage() },
    GalleryPage("RelativeTime") { RelativeTimePage() },
  ]

  static let media = [
    GalleryPage("Figure") { FigurePage() },
    GalleryPage("MediaGrid") { MediaGridPage() },
    GalleryPage("Lightbox") { LightboxPage() },
    GalleryPage("Sticker") { StickerPage() },
    GalleryPage("AnimatedSticker") { AnimatedStickerPage() },
    GalleryPage("AnimatedEmoji") { AnimatedEmojiPage() },
    GalleryPage("AnimatedStickerToggle") { AnimatedStickerTogglePage() },
    GalleryPage("InlineEmoji") { InlineEmojiPage() },
  ]

  static let chat = [
    GalleryPage("ChatThread") { ChatThreadPage() },
    GalleryPage("MessageComposer") { MessageComposerPage() },
    GalleryPage("MessageQuote") { MessageQuotePage() },
    GalleryPage("Reactions") { ReactionsPage() },
    GalleryPage("Poll") { PollPage() },
    GalleryPage("LinkPreview") { LinkPreviewPage() },
    GalleryPage("AttachmentList") { AttachmentListPage() },
    GalleryPage("EmojiPicker") { EmojiPickerPage() },
    GalleryPage("VoiceRecorder") { VoiceRecorderPage() },
  ]

  static let data = [
    GalleryPage("Log") { LogPage() },
    GalleryPage("DescriptionList") { DescriptionListPage() },
    GalleryPage("List") { ListPage() },
    GalleryPage("Tree") { TreePage() },
    GalleryPage("Table") { TablePage() },
    GalleryPage("TableSortHeader") { TableSortHeaderPage() },
    GalleryPage("TableSelection") { TableSelectionPage() },
    GalleryPage("TableCheckbox") { TableCheckboxPage() },
    GalleryPage("TableSkeleton") { TableSkeletonPage() },
    GalleryPage("TableEmpty") { TableEmptyPage() },
    GalleryPage("Disclosure") { DisclosurePage() },
    GalleryPage("Accordion") { AccordionPage() },
  ]

  static let overlays = [
    GalleryPage("Popover") { PopoverPage() },
    GalleryPage("Tooltip") { TooltipPage() },
    GalleryPage("Dialog") { DialogPage() },
    GalleryPage("ConfirmDialog") { ConfirmDialogPage() },
    GalleryPage("Drawer") { DrawerPage() }.asWindow(),
    GalleryPage("DropdownMenu") { DropdownMenuPage() },
    GalleryPage("ContextMenu") { ContextMenuPage() },
    GalleryPage("CommandPalette") { CommandPalettePage() },
  ]
  static let navigation = [
    GalleryPage("TableOfContents") { TableOfContentsPage() },
    GalleryPage("Navbar") { NavbarPage() },
    GalleryPage("Breadcrumbs") { BreadcrumbsPage() },
    GalleryPage("Tabs") { TabsPage() },
    GalleryPage("TabNav") { TabNavPage() },
    GalleryPage("Stepper") { StepperPage() },
    GalleryPage("Pagination") { PaginationPage() },
    GalleryPage("PageLinks") { PageLinksPage() },
    GalleryPage("Sidebar") { SidebarPage() },
    GalleryPage("MenuBar") { MenuBarPage() },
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

  @Environment(\.isWindowPage) private var isWindowPage

  var body: some View {
    if isWindowPage { ScrollView { examples }.accessibilityIdentifier("page") } else { examples }
  }

  private var examples: some View {
    VStack(alignment: .leading, spacing: 32) { content }
      .frame(maxWidth: maxWidth, alignment: .leading)
      .padding(24)
      .frame(maxWidth: .infinity, alignment: .topLeading)
      .background(.cf(\.canvas))
  }
}

extension EnvironmentValues {
  /// The examples of the page scroll below its other parts.
  @Entry var isWindowPage = false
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
