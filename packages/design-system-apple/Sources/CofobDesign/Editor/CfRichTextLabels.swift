import SwiftUI

/// The texts of a `CfRichTextEditor`. The default texts follow the language of the app.
public struct CfRichTextLabels {
  let toolbar, undo, redo, heading, paragraph: Text
  let headingLevel: (Int) -> Text
  let bold, italic, code, link, bulletList, orderedList: Text
  let linkTitle, url: LocalizedStringResource
  let apply, remove, open: Text
  let invalidUrl: LocalizedStringResource

  public init(
    toolbar: LocalizedStringResource? = nil, undo: LocalizedStringResource? = nil,
    redo: LocalizedStringResource? = nil, heading: LocalizedStringResource? = nil,
    paragraph: LocalizedStringResource? = nil,
    headingLevel: ((_ level: Int) -> LocalizedStringResource)? = nil,
    bold: LocalizedStringResource? = nil, italic: LocalizedStringResource? = nil,
    code: LocalizedStringResource? = nil, link: LocalizedStringResource? = nil,
    bulletList: LocalizedStringResource? = nil, orderedList: LocalizedStringResource? = nil,
    url: LocalizedStringResource? = nil, apply: LocalizedStringResource? = nil,
    remove: LocalizedStringResource? = nil, open: LocalizedStringResource? = nil,
    invalidUrl: LocalizedStringResource? = nil
  ) {
    let own = { (key: String.LocalizationValue) in
      LocalizedStringResource(key, bundle: .atURL(Bundle.module.bundleURL))
    }
    self.toolbar = Text(toolbar ?? own("Formatting"))
    self.undo = Text(undo ?? own("Undo"))
    self.redo = Text(redo ?? own("Redo"))
    self.heading = Text(heading ?? own("Text style"))
    self.paragraph = Text(paragraph ?? own("Text"))
    self.headingLevel = { Text(headingLevel?($0) ?? own("Heading \($0)")) }
    self.bold = Text(bold ?? own("Bold"))
    self.italic = Text(italic ?? own("Italic"))
    self.code = Text(code ?? own("Code"))
    linkTitle = link ?? own("Link")
    self.link = Text(linkTitle)
    self.bulletList = Text(bulletList ?? own("Bulleted list"))
    self.orderedList = Text(orderedList ?? own("Numbered list"))
    self.url = url ?? own("URL")
    self.apply = Text(apply ?? own("Apply"))
    self.remove = Text(remove ?? own("Remove"))
    self.open = Text(open ?? own("Open"))
    self.invalidUrl = invalidUrl ?? own("Enter a valid URL.")
  }
}
