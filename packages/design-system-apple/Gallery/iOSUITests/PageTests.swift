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
