import SwiftUI
import WebKit

@main
struct FertizApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .background(Color("Paper").ignoresSafeArea())
                .statusBarHidden()
                .persistentSystemOverlays(.hidden)
                .defersSystemGestures(on: .bottom)
        }
    }
}

/// Shows the bundled game full screen. The build copies it from two folders up into `game`.
struct GameView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.applicationNameForUserAgent = "OneInAMillionApp"
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        // iPhones have no navigator.vibrate, so the game's buzzes go to the haptic engine.
        config.userContentController.add(context.coordinator, name: "buzz")
        config.userContentController.addUserScript(WKUserScript(
            source: "Object.defineProperty(navigator, 'vibrate', { value: n => { webkit.messageHandlers.buzz.postMessage(Math.max(...[n].flat())); return true; } });",
            injectionTime: .atDocumentStart, forMainFrameOnly: true))

        let web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = context.coordinator
        web.isOpaque = false
        web.backgroundColor = UIColor(named: "Paper")
        web.scrollView.backgroundColor = UIColor(named: "Paper")
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.allowsLinkPreview = false
        #if DEBUG
        if #available(iOS 16.4, *) { web.isInspectable = true }
        #endif
        UIApplication.shared.isIdleTimerDisabled = true
        context.coordinator.load(web)
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {}

    @MainActor
    final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
        private let light = UIImpactFeedbackGenerator(style: .light)
        private let heavy = UIImpactFeedbackGenerator(style: .heavy)

        func load(_ web: WKWebView) {
            guard let folder = Bundle.main.resourceURL?.appendingPathComponent("game") else { return }
            web.loadFileURL(folder.appendingPathComponent("index.html"), allowingReadAccessTo: folder)
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let length = message.body as? Double else { return }
            (length > 40 ? heavy : light).impactOccurred()
        }

        // The system may stop the page while the app is in the background; progress is already saved.
        func webViewWebContentProcessDidTerminate(_ web: WKWebView) { load(web) }

        func webView(_ web: WKWebView, didFinish navigation: WKNavigation!) {
            web.scrollView.pinchGestureRecognizer?.isEnabled = false
            #if DEBUG
            // Lets the automatic check drive the game: see .github/workflows/fertiz-ios.yml
            guard let script = ProcessInfo.processInfo.environment["FERTIZ_TEST"] else { return }
            web.callAsyncJavaScript(script, arguments: [:], in: nil, in: .page) { result in
                switch result {
                case .success(let value): print("FERTIZ_RESULT \(value)")
                case .failure(let error): print("FERTIZ_ERROR \(error)")
                }
                fflush(stdout)
            }
            #endif
        }
    }
}
