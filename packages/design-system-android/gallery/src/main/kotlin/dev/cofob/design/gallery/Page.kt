package dev.cofob.design.gallery

import androidx.compose.runtime.Composable
import dev.cofob.design.CfSize
import dev.cofob.design.gallery.pages.AccordionPage
import dev.cofob.design.gallery.pages.ActionBarPage
import dev.cofob.design.gallery.pages.AlertPage
import dev.cofob.design.gallery.pages.AnimatedEmojiPage
import dev.cofob.design.gallery.pages.AnimatedStickerPage
import dev.cofob.design.gallery.pages.AnimatedStickerTogglePage
import dev.cofob.design.gallery.pages.AppShellPage
import dev.cofob.design.gallery.pages.AsciinemaPlayerPage
import dev.cofob.design.gallery.pages.AttachmentListPage
import dev.cofob.design.gallery.pages.AudioPlayerPage
import dev.cofob.design.gallery.pages.AvatarPage
import dev.cofob.design.gallery.pages.BadgePage
import dev.cofob.design.gallery.pages.BlueLinePage
import dev.cofob.design.gallery.pages.BoardPage
import dev.cofob.design.gallery.pages.BreadcrumbsPage
import dev.cofob.design.gallery.pages.ButtonGroupPage
import dev.cofob.design.gallery.pages.ButtonPage
import dev.cofob.design.gallery.pages.CalendarPage
import dev.cofob.design.gallery.pages.CardPage
import dev.cofob.design.gallery.pages.ChatThreadPage
import dev.cofob.design.gallery.pages.CheckboxGroupPage
import dev.cofob.design.gallery.pages.CheckboxPage
import dev.cofob.design.gallery.pages.CircularProgressPage
import dev.cofob.design.gallery.pages.CodeBlockPage
import dev.cofob.design.gallery.pages.CodePage
import dev.cofob.design.gallery.pages.ColorFieldPage
import dev.cofob.design.gallery.pages.ComboboxPage
import dev.cofob.design.gallery.pages.CommandPalettePage
import dev.cofob.design.gallery.pages.ConfirmDialogPage
import dev.cofob.design.gallery.pages.ContainerPage
import dev.cofob.design.gallery.pages.ContextMenuPage
import dev.cofob.design.gallery.pages.CopyButtonPage
import dev.cofob.design.gallery.pages.DateFieldPage
import dev.cofob.design.gallery.pages.DescriptionListPage
import dev.cofob.design.gallery.pages.DialogPage
import dev.cofob.design.gallery.pages.DisclosurePage
import dev.cofob.design.gallery.pages.DrawerPage
import dev.cofob.design.gallery.pages.DropdownMenuPage
import dev.cofob.design.gallery.pages.EmojiPickerPage
import dev.cofob.design.gallery.pages.EmptyStatePage
import dev.cofob.design.gallery.pages.FieldLayoutPage
import dev.cofob.design.gallery.pages.FieldListPage
import dev.cofob.design.gallery.pages.FieldPage
import dev.cofob.design.gallery.pages.FieldRowPage
import dev.cofob.design.gallery.pages.FieldsetPage
import dev.cofob.design.gallery.pages.FigurePage
import dev.cofob.design.gallery.pages.FileUploadPage
import dev.cofob.design.gallery.pages.FormPage
import dev.cofob.design.gallery.pages.FormatBytesPage
import dev.cofob.design.gallery.pages.FormatNumberPage
import dev.cofob.design.gallery.pages.GridPage
import dev.cofob.design.gallery.pages.HeadingPage
import dev.cofob.design.gallery.pages.HighlightPage
import dev.cofob.design.gallery.pages.IconButtonPage
import dev.cofob.design.gallery.pages.InlineEmojiPage
import dev.cofob.design.gallery.pages.InlinePage
import dev.cofob.design.gallery.pages.KbdPage
import dev.cofob.design.gallery.pages.LatestPostCardPage
import dev.cofob.design.gallery.pages.LightboxPage
import dev.cofob.design.gallery.pages.LineChartPage
import dev.cofob.design.gallery.pages.LinkPage
import dev.cofob.design.gallery.pages.LinkPreviewPage
import dev.cofob.design.gallery.pages.ListPage
import dev.cofob.design.gallery.pages.ListboxPage
import dev.cofob.design.gallery.pages.LogPage
import dev.cofob.design.gallery.pages.MarkdownPage
import dev.cofob.design.gallery.pages.MediaGridPage
import dev.cofob.design.gallery.pages.MessageComposerPage
import dev.cofob.design.gallery.pages.MessageQuotePage
import dev.cofob.design.gallery.pages.MeterPage
import dev.cofob.design.gallery.pages.NavbarPage
import dev.cofob.design.gallery.pages.NumberFieldPage
import dev.cofob.design.gallery.pages.PageLinksPage
import dev.cofob.design.gallery.pages.PaginationPage
import dev.cofob.design.gallery.pages.PanelPage
import dev.cofob.design.gallery.pages.PasswordInputPage
import dev.cofob.design.gallery.pages.PollPage
import dev.cofob.design.gallery.pages.PopoverPage
import dev.cofob.design.gallery.pages.PostCardPage
import dev.cofob.design.gallery.pages.ProgressPage
import dev.cofob.design.gallery.pages.ProsePage
import dev.cofob.design.gallery.pages.RadioGroupPage
import dev.cofob.design.gallery.pages.RadioPage
import dev.cofob.design.gallery.pages.ReactionsPage
import dev.cofob.design.gallery.pages.RelativeTimePage
import dev.cofob.design.gallery.pages.ResponsiveImagePage
import dev.cofob.design.gallery.pages.RichTextEditorPage
import dev.cofob.design.gallery.pages.SearchFieldPage
import dev.cofob.design.gallery.pages.SearchResultCardPage
import dev.cofob.design.gallery.pages.SectionPage
import dev.cofob.design.gallery.pages.SegmentedControlPage
import dev.cofob.design.gallery.pages.SelectPage
import dev.cofob.design.gallery.pages.SeparatorPage
import dev.cofob.design.gallery.pages.SidebarPage
import dev.cofob.design.gallery.pages.SkeletonPage
import dev.cofob.design.gallery.pages.SliderPage
import dev.cofob.design.gallery.pages.SparklinePage
import dev.cofob.design.gallery.pages.SpinnerPage
import dev.cofob.design.gallery.pages.SplitPage
import dev.cofob.design.gallery.pages.SplitterPage
import dev.cofob.design.gallery.pages.StackPage
import dev.cofob.design.gallery.pages.StatPage
import dev.cofob.design.gallery.pages.StatusBarPage
import dev.cofob.design.gallery.pages.StatusIndicatorPage
import dev.cofob.design.gallery.pages.StepperPage
import dev.cofob.design.gallery.pages.StickerPage
import dev.cofob.design.gallery.pages.SwatchPage
import dev.cofob.design.gallery.pages.SwitchPage
import dev.cofob.design.gallery.pages.TabNavPage
import dev.cofob.design.gallery.pages.TableCheckboxPage
import dev.cofob.design.gallery.pages.TableEmptyPage
import dev.cofob.design.gallery.pages.TableOfContentsPage
import dev.cofob.design.gallery.pages.TablePage
import dev.cofob.design.gallery.pages.TableSelectionPage
import dev.cofob.design.gallery.pages.TableSkeletonPage
import dev.cofob.design.gallery.pages.TableSortHeaderPage
import dev.cofob.design.gallery.pages.TabsPage
import dev.cofob.design.gallery.pages.TagPage
import dev.cofob.design.gallery.pages.TagsInputPage
import dev.cofob.design.gallery.pages.TerminalCodeBlockPage
import dev.cofob.design.gallery.pages.TextFieldPage
import dev.cofob.design.gallery.pages.TextPage
import dev.cofob.design.gallery.pages.TextareaPage
import dev.cofob.design.gallery.pages.ThemeTogglePage
import dev.cofob.design.gallery.pages.TimeFieldPage
import dev.cofob.design.gallery.pages.TimelinePage
import dev.cofob.design.gallery.pages.ToastPage
import dev.cofob.design.gallery.pages.ToggleGroupPage
import dev.cofob.design.gallery.pages.TooltipPage
import dev.cofob.design.gallery.pages.TreePage
import dev.cofob.design.gallery.pages.UptimeBarPage
import dev.cofob.design.gallery.pages.VideoPlayerPage
import dev.cofob.design.gallery.pages.VoiceRecorderPage

/**
 * The examples of one component.
 *
 * @param control the component has its own sizes and drawing, so it gets more screenshots.
 * @param loadsImages the screenshot waits for the images.
 */
class Page(
    val title: String,
    val examples: List<Example>,
    val control: Boolean = false,
    val loadsImages: Boolean = false,
) {
    override fun toString() = title
}

class Example(val title: String, val content: @Composable () -> Unit)

/** The name of a size in the examples. */
val CfSize.label: String
    get() = when (this) {
        CfSize.Sm -> "Small"
        CfSize.Md -> "Medium"
        CfSize.Lg -> "Large"
    }

val pages = listOf(
    ThemeTogglePage,
    AppShellPage,
    HeadingPage,
    TextPage,
    LinkPage,
    CodePage,
    HighlightPage,
    ContainerPage,
    SectionPage,
    StackPage,
    InlinePage,
    GridPage,
    SplitPage,
    SeparatorPage,
    ButtonPage,
    IconButtonPage,
    ButtonGroupPage,
    CopyButtonPage,
    TextFieldPage,
    TextareaPage,
    PasswordInputPage,
    SearchFieldPage,
    FormPage,
    FieldPage,
    FieldsetPage,
    FieldLayoutPage,
    FieldRowPage,
    FieldListPage,
    SelectPage,
    ComboboxPage,
    TagsInputPage,
    NumberFieldPage,
    SliderPage,
    DateFieldPage,
    TimeFieldPage,
    ColorFieldPage,
    FileUploadPage,
    SwitchPage,
    CheckboxPage,
    CheckboxGroupPage,
    RadioPage,
    RadioGroupPage,
    SegmentedControlPage,
    ToggleGroupPage,
    ListboxPage,
    BlueLinePage,
    BadgePage,
    StatusIndicatorPage,
    TagPage,
    AlertPage,
    CardPage,
    EmptyStatePage,
    KbdPage,
    StatPage,
    SwatchPage,
    DescriptionListPage,
    TablePage,
    TableSortHeaderPage,
    TableSelectionPage,
    TableCheckboxPage,
    TableSkeletonPage,
    TableEmptyPage,
    ListPage,
    TreePage,
    LogPage,
    SparklinePage,
    LineChartPage,
    UptimeBarPage,
    CalendarPage,
    BoardPage,
    ProsePage,
    CodeBlockPage,
    TerminalCodeBlockPage,
    AsciinemaPlayerPage,
    MarkdownPage,
    RichTextEditorPage,
    PostCardPage,
    LatestPostCardPage,
    SearchResultCardPage,
    MediaGridPage,
    LightboxPage,
    MessageQuotePage,
    ReactionsPage,
    PollPage,
    LinkPreviewPage,
    AttachmentListPage,
    EmojiPickerPage,
    StickerPage,
    InlineEmojiPage,
    AnimatedStickerPage,
    AnimatedEmojiPage,
    AnimatedStickerTogglePage,
    ChatThreadPage,
    MessageComposerPage,
    AudioPlayerPage,
    VideoPlayerPage,
    VoiceRecorderPage,
    TableOfContentsPage,
    FigurePage,
    FormatNumberPage,
    FormatBytesPage,
    RelativeTimePage,
    ProgressPage,
    MeterPage,
    CircularProgressPage,
    SkeletonPage,
    AvatarPage,
    ResponsiveImagePage,
    TimelinePage,
    AccordionPage,
    DisclosurePage,
    StepperPage,
    PaginationPage,
    PageLinksPage,
    BreadcrumbsPage,
    NavbarPage,
    SidebarPage,
    TabsPage,
    TabNavPage,
    SplitterPage,
    PanelPage,
    StatusBarPage,
    ActionBarPage,
    DialogPage,
    ConfirmDialogPage,
    DrawerPage,
    PopoverPage,
    DropdownMenuPage,
    ContextMenuPage,
    TooltipPage,
    CommandPalettePage,
    ToastPage,
    SpinnerPage,
)
