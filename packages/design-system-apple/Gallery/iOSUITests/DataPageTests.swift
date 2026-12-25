import XCTest

final class DataPageTests: PageTestCase {
  func testKbd() throws { try check("Kbd") }
  func testDescriptionList() throws { try check("DescriptionList") }
  func testList() throws { try check("List") }
  func testDisclosure() throws { try check("Disclosure") }
  func testAccordion() throws { try check("Accordion") }
  /// With a hardware keyboard, the selected row of an iPad has the color of the tint.
  func testTable() throws {
    show("Table")
    app.typeKey(.downArrow, modifierFlags: [])
    try check("Table")
  }
  func testTableSortHeader() throws { try check("TableSortHeader") }
  func testTableSelection() throws { try check("TableSelection") }
  func testTableCheckbox() throws { try check("TableCheckbox") }
  func testTableSkeleton() throws { try check("TableSkeleton") }
  func testTableEmpty() throws { try check("TableEmpty") }
  func testTree() throws { try check("Tree") }
}

final class NavigationPageTests: PageTestCase {
  func testBreadcrumbs() throws { try check("Breadcrumbs") }
  func testSidebar() throws { try check("Sidebar") }
  func testNavbar() throws { try check("Navbar") }
  func testMenuBar() throws { try check("MenuBar") }
  func testPanel() throws { try check("Panel") }
  func testStatusBar() throws { try check("StatusBar") }
  func testActionBar() throws { try check("ActionBar") }
}

final class OverlayPageTests: PageTestCase {
  func testPopover() throws { try check("Popover") }
  func testTooltip() throws { try check("Tooltip") }
  func testDialog() throws { try check("Dialog") }
  func testConfirmDialog() throws { try check("ConfirmDialog") }
  func testDrawer() throws { try check("Drawer") }
  func testDropdownMenu() throws { try check("DropdownMenu") }
  func testContextMenu() throws { try check("ContextMenu") }
  func testCommandPalette() throws { try check("CommandPalette") }
}
