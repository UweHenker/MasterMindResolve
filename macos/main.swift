import AppKit
import WebKit

// Native Hülle: zeigt den unveränderten Web-Build aus dem App-Bundle im WebKit
// des Systems. Netzwerkzugriffe sind nicht vorgesehen.
//
// `--smoke-test <skript.js>` führt ein Skript in der geladenen Seite aus und
// beendet die App mit 0 oder 1. So lässt sich genau das ausgelieferte Paket prüfen.

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate {
  private var window: NSWindow!
  private var webView: WKWebView!
  private let page: URL
  private let smokeTest: String?

  init(page: URL, smokeTest: String?) {
    self.page = page
    self.smokeTest = smokeTest
  }

  func applicationDidFinishLaunching(_ notification: Notification) {
    let configuration = WKWebViewConfiguration()
    configuration.websiteDataStore = .nonPersistent()
    webView = WKWebView(frame: .zero, configuration: configuration)
    webView.navigationDelegate = self

    window = NSWindow(
      contentRect: NSRect(x: 0, y: 0, width: 1120, height: 780),
      styleMask: [.titled, .closable, .miniaturizable, .resizable],
      backing: .buffered,
      defer: false
    )
    window.title = appName
    window.contentMinSize = NSSize(width: 380, height: 480)
    // Die Oberfläche ist hell gestaltet; Titelleiste passend dazu.
    window.appearance = NSAppearance(named: .aqua)
    window.contentView = webView
    window.center()
    if smokeTest == nil { window.setFrameAutosaveName("Hauptfenster") }
    window.makeKeyAndOrderFront(nil)
    window.makeFirstResponder(webView)
    NSApp.activate(ignoringOtherApps: true)

    webView.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
  }

  func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

  func webView(
    _ webView: WKWebView,
    decidePolicyFor action: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    decisionHandler(action.request.url?.isFileURL == true ? .allow : .cancel)
  }

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    guard let smokeTest else { return }
    webView.callAsyncJavaScript(smokeTest, arguments: [:], in: nil, in: .page) { result in
      switch result {
      case .success(let value):
        print("Smoke-Test bestanden: \(value)")
        exit(0)
      case .failure(let error):
        fail("Smoke-Test fehlgeschlagen: \((error as NSError).userInfo)")
      }
    }
  }

  // Nach einem Absturz des WebKit-Prozesses bliebe das Fenster sonst leer.
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
    webView.reload()
  }
}

func fail(_ message: String) -> Never {
  FileHandle.standardError.write(Data((message + "\n").utf8))
  exit(1)
}

func makeMenu() -> NSMenu {
  func submenu(_ title: String, _ items: [NSMenuItem]) -> NSMenuItem {
    let menu = NSMenu(title: title)
    items.forEach(menu.addItem)
    let item = NSMenuItem(title: title, action: nil, keyEquivalent: "")
    item.submenu = menu
    return item
  }
  let hideOthers = NSMenuItem(
    title: "Andere ausblenden",
    action: #selector(NSApplication.hideOtherApplications(_:)),
    keyEquivalent: "h"
  )
  hideOthers.keyEquivalentModifierMask = [.command, .option]

  let menu = NSMenu()
  menu.addItem(submenu(appName, [
    NSMenuItem(title: "Über \(appName)", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: ""),
    .separator(),
    NSMenuItem(title: "\(appName) ausblenden", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h"),
    hideOthers,
    NSMenuItem(title: "Alle einblenden", action: #selector(NSApplication.unhideAllApplications(_:)), keyEquivalent: ""),
    .separator(),
    NSMenuItem(title: "\(appName) beenden", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"),
  ]))
  menu.addItem(submenu("Fenster", [
    NSMenuItem(title: "Schließen", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w"),
    NSMenuItem(title: "Im Dock ablegen", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m"),
    NSMenuItem(title: "Zoomen", action: #selector(NSWindow.performZoom(_:)), keyEquivalent: ""),
  ]))
  return menu
}

let appName = "Farbcode-Löser"

guard let page = Bundle.main.url(forResource: "index", withExtension: "html") else {
  fail("index.html fehlt im App-Bundle.")
}

var smokeTest: String?
let arguments = CommandLine.arguments
if let flag = arguments.firstIndex(of: "--smoke-test") {
  guard flag + 1 < arguments.count,
    let script = try? String(contentsOfFile: arguments[flag + 1], encoding: .utf8)
  else { fail("--smoke-test benötigt ein lesbares Skript.") }
  smokeTest = script
  DispatchQueue.main.asyncAfter(deadline: .now() + 60) { fail("Smoke-Test: Zeitüberschreitung.") }
}

let app = NSApplication.shared
let delegate = AppDelegate(page: page, smokeTest: smokeTest)
app.setActivationPolicy(.regular)
app.delegate = delegate
app.mainMenu = makeMenu()
app.run()
