import CofobDesign
import SwiftUI
import WebKit

/// The theme and the density of the page.
struct CfAsciinemaStyle: Equatable {
  let isDark: Bool
  let density: CfDensity

  var values: [String: String] { ["theme": isDark ? "dark" : "light", "density": density.rawValue] }
}

/// A web view that shows only the files of this module and the recording. It opens no links and has no network.
///
/// The page and the app talk through a message port that only the script of this module has.
final class CfAsciinemaPage: WKWebView, WKNavigationDelegate, WKScriptMessageHandler {
  /// The scripts of the app and those of the page do not see each other.
  private static let world = WKContentWorld.world(name: "cofob-asciinema")

  private let state: CfAsciinemaPlayerState
  private let start: [String: Any]
  private var style: CfAsciinemaStyle

  init(
    state: CfAsciinemaPlayerState, recording: String, label: String, options: CfAsciinemaOptions,
    style: CfAsciinemaStyle
  ) {
    self.state = state
    self.style = style
    start = ["label": label, "options": options.values, "style": style.values]
    let configuration = WKWebViewConfiguration()
    configuration.websiteDataStore = .nonPersistent()
    configuration.preferences.isElementFullscreenEnabled = true
    configuration.setURLSchemeHandler(
      CfAsciinemaFiles(recording: recording), forURLScheme: CfAsciinemaFiles.scheme)
    super.init(frame: .zero, configuration: configuration)
    configuration.userContentController.add(CfWeakHandler(self), contentWorld: Self.world, name: "cofob")
    navigationDelegate = self
    #if os(iOS)
      isOpaque = false
      backgroundColor = .clear
      scrollView.isScrollEnabled = false
    #endif
    state.page = self
    load(URLRequest(url: CfAsciinemaFiles.page))
  }

  required init?(coder: NSCoder) { nil }

  #if os(macOS)
    /// The page does not scroll, so the wheel is for the view around it.
    override func scrollWheel(with event: NSEvent) { nextResponder?.scrollWheel(with: event) }
  #endif

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation?) {
    run(
      """
      const channel = new MessageChannel();
      channel.port1.onmessage = ({ data }) => webkit.messageHandlers.cofob.postMessage(data);
      globalThis.port = channel.port1;
      window.postMessage(message, "*", [channel.port2]);
      """, start)
  }

  func webView(
    _ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation?, withError: any Error
  ) {
    state.fail()
  }

  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { state.fail() }

  func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async
    -> WKNavigationActionPolicy
  {
    action.request.url == CfAsciinemaFiles.page ? .allow : .cancel
  }

  func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
    guard let text = message.body as? String,
      let data = try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any]
    else { return }
    switch data["event"] as? String {
    case "ready": state.status = .ready
    case "error": state.fail()
    case "playing": state.isPlaying = data["value"] as? Bool ?? false
    case "height": state.height = data["value"] as? Double ?? 0
    default: break
    }
  }

  func send(_ command: String, _ value: Any? = nil) {
    var message: [String: Any] = ["command": command]
    message["value"] = value
    run("globalThis.port?.postMessage(message)", message)
  }

  func setStyle(_ style: CfAsciinemaStyle) {
    if style == self.style { return }
    self.style = style
    send("style", style.values)
  }

  private func run(_ script: String, _ message: [String: Any]) {
    guard let data = try? JSONSerialization.data(withJSONObject: message) else { return }
    let text = String(decoding: data, as: UTF8.self)
    callAsyncJavaScript(script, arguments: ["message": text], in: nil, in: Self.world) { [weak self] result in
      if case .failure = result { self?.state.fail() }
    }
  }
}

/// The web view keeps its message handler, so it must not be the web view.
private final class CfWeakHandler: NSObject, WKScriptMessageHandler {
  private weak var target: (any WKScriptMessageHandler)?

  init(_ target: any WKScriptMessageHandler) { self.target = target }

  func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
    target?.userContentController(controller, didReceive: message)
  }
}

/// The files of the module and the recording. Everything else does not exist.
final class CfAsciinemaFiles: NSObject, WKURLSchemeHandler {
  static let scheme = "cofob-asciinema"
  static let page = URL(string: "\(scheme)://player/index.html")!
  private static let types = [
    "index.html": "text/html", "player.css": "text/css", "player.js": "text/javascript",
  ]

  private let recording: String

  init(recording: String) { self.recording = recording }

  func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
    guard let url = task.request.url, let file = file(url),
      let response = HTTPURLResponse(
        url: url, statusCode: 200, httpVersion: nil,
        headerFields: ["Content-Type": "\(file.type); charset=utf-8", "Content-Length": "\(file.data.count)"])
    else {
      task.didFailWithError(URLError(.fileDoesNotExist))
      return
    }
    task.didReceive(response)
    task.didReceive(file.data)
    task.didFinish()
  }

  func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}

  func file(_ url: URL) -> (type: String, data: Data)? {
    guard url.scheme == Self.scheme, url.host() == Self.page.host() else { return nil }
    let name = String(url.path().dropFirst())
    if name == "recording" { return ("text/plain", Data(recording.utf8)) }
    guard let type = Self.types[name],
      let file = Bundle.module.url(forResource: "Page/\(name)", withExtension: nil),
      let data = try? Data(contentsOf: file)
    else { return nil }
    return (type, data)
  }
}
