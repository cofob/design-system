import SwiftUI

/// Different fields that belong together. With the style `system` it is a stock `GroupBox`.
public struct CfFieldset<Content: View>: View {
  let label: LocalizedStringResource
  let description: LocalizedStringResource?
  @CfFieldError var error: LocalizedStringResource?
  let content: Content

  @Environment(\.cofobTheme) private var theme
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.cfFieldColumns) private var columns

  public init(
    _ label: LocalizedStringResource, description: LocalizedStringResource? = nil,
    error: LocalizedStringResource? = nil, @ViewBuilder content: () -> Content
  ) {
    self.label = label
    self.description = description
    _error = CfFieldError(error)
    self.content = content()
  }

  public var body: some View {
    Group {
      // A box moves its fields out of the columns around it.
      if theme.style == .system && columns == nil {
        GroupBox {
          fields.padding(metrics.space2)
        } label: {
          VStack(alignment: .leading, spacing: metrics.space1) { legend }.padding(.bottom, metrics.space1)
        }
      } else {
        VStack(alignment: .leading, spacing: metrics.space2) {
          legend
          fields.padding(.top, metrics.space1)
        }
      }
    }
    .layoutValue(key: CfFillsColumns.self, value: true)
    .cfGroupAccessibility(label)
    .cfAnnounces(error)
  }

  @ViewBuilder private var legend: some View {
    CfLegend(label: label, description: description, error: error)
  }

  @ViewBuilder private var fields: some View {
    Group {
      if columns == nil {
        VStack(alignment: .leading, spacing: metrics.space4) { content }
      } else {
        CfFieldStack { content }
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .environment(\.cfFormError, nil)
  }
}

/// The texts above the fields of a group.
struct CfLegend: View {
  let label: LocalizedStringResource?
  let description: LocalizedStringResource?
  let error: LocalizedStringResource?

  var body: some View {
    if let label { CfFieldLabel(text: label) }
    if let description { CfFieldMessage(description, isError: false) }
    if let error { CfFieldMessage(error, isError: true) }
  }
}

extension View {
  /// Speaks a new error.
  func cfAnnounces(_ error: LocalizedStringResource?) -> some View {
    onChange(of: error) {
      if let error { AccessibilityNotification.Announcement(String(localized: error)).post() }
    }
  }
}
