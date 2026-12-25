import XCTest

// One test for each page of the gallery. Each class can run in its own simulator.

final class FoundationsPageTests: PageTestCase {
  func testThemeProvider() throws { try check("ThemeProvider") }
  func testThemeToggle() throws { try check("ThemeToggle") }
  func testHeading() throws { try check("Heading") }
  func testText() throws { try check("Text") }
  func testLink() throws { try check("Link") }
  func testCode() throws { try check("Code") }
  func testHighlight() throws { try check("Highlight") }
  func testBlueLine() throws { try check("BlueLine") }
}

final class LayoutPageTests: PageTestCase {
  func testContainer() throws { try check("Container") }
  func testSection() throws { try check("Section") }
  func testStack() throws { try check("Stack") }
  func testInline() throws { try check("Inline") }
  func testGrid() throws { try check("Grid") }
  func testSplit() throws { try check("Split") }
  func testSeparator() throws { try check("Separator") }
  func testSplitter() throws { try check("Splitter") }
}

final class ActionsPageTests: PageTestCase {
  func testButton() throws { try check("Button") }
  func testIconButton() throws { try check("IconButton") }
  func testButtonGroup() throws { try check("ButtonGroup") }
  func testCopyButton() throws { try check("CopyButton") }
  func testSpinner() throws { try check("Spinner") }
  func testToggleGroup() throws { try check("ToggleGroup") }
}

final class FormsPageTests: PageTestCase {
  func testTextField() throws { try check("TextField") }
  func testTextarea() throws { try check("Textarea") }
  func testPasswordInput() throws { try check("PasswordInput") }
  func testSearchField() throws { try check("SearchField") }
  func testNumberField() throws { try check("NumberField") }
  func testSegmentedControl() throws { try check("SegmentedControl") }
  func testSlider() throws { try check("Slider") }
  func testSwitch() throws { try check("Switch") }
}

final class FieldsPageTests: PageTestCase {
  func testDateField() throws { try check("DateField") }
  func testTimeField() throws { try check("TimeField") }
  func testSelect() throws { try check("Select") }
  func testCombobox() throws { try check("Combobox") }
  func testListbox() throws { try check("Listbox") }
  func testTagsInput() throws { try check("TagsInput") }
  func testFileUpload() throws { try check("FileUpload") }
  func testColorField() throws { try check("ColorField") }
}

final class GroupsPageTests: PageTestCase {
  func testForm() throws { try check("Form") }
  func testField() throws { try check("Field") }
  func testFieldset() throws { try check("Fieldset") }
  func testFieldLayout() throws { try check("FieldLayout") }
  func testFieldRow() throws { try check("FieldRow") }
  func testFieldList() throws { try check("FieldList") }
  func testCheckbox() throws { try check("Checkbox") }
  func testCheckboxGroup() throws { try check("CheckboxGroup") }
  func testRadio() throws { try check("Radio") }
  func testRadioGroup() throws { try check("RadioGroup") }
}

final class StatusPageTests: PageTestCase {
  func testBadge() throws { try check("Badge") }
  func testStatusIndicator() throws { try check("StatusIndicator") }
  func testTag() throws { try check("Tag") }
  func testAlert() throws { try check("Alert") }
  func testEmptyState() throws { try check("EmptyState") }
  func testProgress() throws { try check("Progress") }
  func testCircularProgress() throws { try check("CircularProgress") }
  func testMeter() throws { try check("Meter") }
  func testSkeleton() throws { try check("Skeleton") }
  func testToastProvider() throws { try check("ToastProvider") }
  func testToastViewport() throws { try check("ToastViewport") }
}

final class ContentPageTests: PageTestCase {
  func testCard() throws { try check("Card") }
  func testAvatar() throws { try check("Avatar") }
  func testResponsiveImage() throws { try check("ResponsiveImage") }
  func testStat() throws { try check("Stat") }
  func testSwatch() throws { try check("Swatch") }
  func testTimeline() throws { try check("Timeline") }
  func testFormatNumber() throws { try check("FormatNumber") }
  func testFormatBytes() throws { try check("FormatBytes") }
  func testRelativeTime() throws { try check("RelativeTime") }
  func testLog() throws { try check("Log") }
}

final class TabsPageTests: PageTestCase {
  func testTabs() throws { try check("Tabs") }
  func testTabNav() throws { try check("TabNav") }
  func testStepper() throws { try check("Stepper") }
  func testPagination() throws { try check("Pagination") }
  func testPageLinks() throws { try check("PageLinks") }
}

final class MediaPageTests: PageTestCase {
  func testFigure() throws { try check("Figure") }
  func testMediaGrid() throws { try check("MediaGrid") }
  func testLightbox() throws { try check("Lightbox") }
  func testSticker() throws { try check("Sticker") }
  func testAnimatedSticker() throws { try check("AnimatedSticker") }
  func testAnimatedEmoji() throws { try check("AnimatedEmoji") }
  func testAnimatedStickerToggle() throws { try check("AnimatedStickerToggle") }
  func testInlineEmoji() throws { try check("InlineEmoji") }
}

final class ChatPageTests: PageTestCase {
  // The page is long, and a test has a limit of time.
  func testChatThread() throws { try checkNormalText("ChatThread", style: "cofob") }
  func testChatThreadSystem() throws { try checkNormalText("ChatThread", style: "system") }
  func testChatThreadLargestText() throws { try checkLargestText("ChatThread", style: "cofob") }
  func testChatThreadSystemLargestText() throws { try checkLargestText("ChatThread", style: "system") }
  func testMessageComposer() throws { try check("MessageComposer") }
  func testMessageQuote() throws { try check("MessageQuote") }
  func testReactions() throws { try check("Reactions") }
  func testPoll() throws { try check("Poll") }
  func testLinkPreview() throws { try check("LinkPreview") }
  func testAttachmentList() throws { try check("AttachmentList") }
  func testEmojiPicker() throws { try check("EmojiPicker") }
  func testVoiceRecorder() throws { try check("VoiceRecorder") }
}
