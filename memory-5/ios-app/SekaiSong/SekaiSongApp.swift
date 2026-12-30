import SwiftUI
import WebKit
import Combine

@main
struct SekaiSongApp: App {
    var body: some Scene { WindowGroup { SongView() } }
}

@MainActor
final class SongBrowser: ObservableObject {
    let webView: WKWebView
    @Published var progress: Double = 0
    @Published var error: String?
    private var resourcesReady = false
    private var pendingPath = "/playlists"
    private var progressObservation: NSKeyValueObservation?
    init() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.defaultWebpagePreferences.preferredContentMode = .mobile
        config.mediaTypesRequiringUserActionForPlayback = .all
        webView = WKWebView(frame: .zero, configuration: config)
        webView.customUserAgent = nil
        webView.allowsBackForwardNavigationGestures = true
        guard let runtimeURL = Bundle.main.url(forResource: "mobile-runtime", withExtension: "js", subdirectory: "MobileAssets"),
              let clientsURL = Bundle.main.url(forResource: "mobile-clients", withExtension: "js", subdirectory: "MobileAssets"),
              let rulesURL = Bundle.main.url(forResource: "rules", withExtension: "json", subdirectory: "MobileAssets"),
              let runtime = try? String(contentsOf: runtimeURL, encoding: .utf8),
              let clients = try? String(contentsOf: clientsURL, encoding: .utf8),
              let rules = try? String(contentsOf: rulesURL, encoding: .utf8) else {
            error = "本机播放资源缺失，请重新安装。"
            return
        }
        config.userContentController.addUserScript(WKUserScript(source: runtime, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController.addUserScript(WKUserScript(source: clients, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "SekaiMobileLite02", encodedContentRuleList: rules) { [weak self] list, failure in
            DispatchQueue.main.async {
                guard let self else { return }
                guard failure == nil, let list else {
                    self.error = "轻量播放资源初始化失败，请重新打开。"
                    return
                }
                self.webView.configuration.userContentController.add(list)
                self.resourcesReady = true
                self.open(self.pendingPath)
            }
        }
        progressObservation = webView.observe(\.estimatedProgress, options: [.new]) { [weak self] view, _ in
            DispatchQueue.main.async { self?.progress = view.estimatedProgress }
        }
    }
    func open(_ path: String) {
        pendingPath = path
        guard resourcesReady else { return }
        error = nil
        webView.load(URLRequest(url: URL(string: "https://sekaisong.com" + path)!))
    }
}

struct SongView: View {
    @StateObject private var browser = SongBrowser()
    var body: some View {
        VStack(spacing: 0) {
            if let error = browser.error {
                Text(error).font(.footnote).padding(10).frame(maxWidth: .infinity)
            }
            if browser.progress < 1 { ProgressView(value: browser.progress).tint(.teal) }
            SongWebView(browser: browser)
            HStack {
                Button { browser.open("/playlists") } label: { Label("歌单", systemImage: "music.note.list") }
                Spacer()
                Button { browser.open("/local-player") } label: { Label("本地文件", systemImage: "folder") }
                Spacer()
                Button { if browser.webView.canGoBack { browser.webView.goBack() } } label: { Image(systemName: "chevron.left").accessibilityLabel("返回") }
                Button { browser.webView.reload() } label: { Image(systemName: "arrow.clockwise").accessibilityLabel("刷新") }
            }.font(.subheadline).padding().background(.regularMaterial)
        }.tint(.teal)
    }
}

struct SongWebView: UIViewRepresentable {
    @ObservedObject var browser: SongBrowser
    func makeCoordinator() -> Coordinator { Coordinator(browser) }
    func makeUIView(context: Context) -> WKWebView {
        browser.webView.navigationDelegate = context.coordinator
        browser.webView.uiDelegate = context.coordinator
        browser.open("/playlists")
        return browser.webView
    }
    func updateUIView(_ view: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        let browser: SongBrowser
        init(_ browser: SongBrowser) { self.browser = browser }
        func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = action.request.url else { decisionHandler(.cancel); return }
            let trusted = url.scheme == "https" && ["sekaisong.com", "www.sekaisong.com"].contains(url.host ?? "")
            if trusted || url.absoluteString.hasPrefix("blob:https://sekaisong.com/") || url.absoluteString == "about:blank" {
                decisionHandler(.allow)
            } else {
                if ["https", "http"].contains(url.scheme ?? "") { UIApplication.shared.open(url) }
                decisionHandler(.cancel)
            }
        }
        func webView(_ view: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) { browser.error = nil }
        func webView(_ view: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            if (error as NSError).code != NSURLErrorCancelled { browser.error = "网页暂时无法连接，请检查网络后刷新。" }
        }
        func webView(_ view: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if action.targetFrame == nil, let url = action.request.url {
                if url.scheme == "https", ["sekaisong.com", "www.sekaisong.com"].contains(url.host ?? "") { view.load(action.request) }
                else if ["https", "http"].contains(url.scheme ?? "") { UIApplication.shared.open(url) }
            }
            return nil
        }
        private func present(_ view: WKWebView, message: String, confirm: Bool, completion: @escaping (Bool) -> Void) {
            let alert = UIAlertController(title: "Sekai Song", message: message, preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "确定", style: .default) { _ in completion(true) })
            if confirm { alert.addAction(UIAlertAction(title: "取消", style: .cancel) { _ in completion(false) }) }
            var presenter = view.window?.rootViewController
            while let next = presenter?.presentedViewController { presenter = next }
            guard let presenter else { completion(false); return }
            presenter.present(alert, animated: true)
        }
        func webView(_ view: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
            present(view, message: message, confirm: false) { _ in completionHandler() }
        }
        func webView(_ view: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
            present(view, message: message, confirm: true, completion: completionHandler)
        }
    }
}
