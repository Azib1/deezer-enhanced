//! Blocks every request to a host that Deezer or its login does not need.
//! Same list as version 1. Podcasts are hosted elsewhere, so they stop too.

use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc,
};

use tauri::{Url, WebviewWindow};

const ALLOWED_HOSTS: [&str; 15] = [
    "deezer.com",
    "dzcdn.net",
    "edgecastcdn.net",
    // Login captcha
    "google.com",
    "gstatic.com",
    // Social logins
    "appleid.cdn-apple.com",
    "connect.facebook.net",
    "apple.com",
    "facebook.com",
    "accounts.youtube.com",
    // Pictures of the social pages
    "static.xx.fbcdn.net",
    "lh3.googleusercontent.com",
    "is1-ssl.mzstatic.com",
    // Tauri's own messages
    "ipc.localhost",
    "tauri.localhost",
];

fn is_allowed(url: &str) -> bool {
    let Ok(url) = Url::parse(url) else {
        return true;
    };
    // data:, blob:, about: never leave the computer.
    if !matches!(url.scheme(), "http" | "https" | "ws" | "wss") {
        return true;
    }
    let host = url.host_str().unwrap_or_default();
    ALLOWED_HOSTS.iter().any(|allowed| {
        host.strip_suffix(allowed)
            .is_some_and(|rest| rest.is_empty() || rest.ends_with('.'))
    })
}

#[cfg(windows)]
pub fn install(window: &WebviewWindow, enabled: Arc<AtomicBool>) -> tauri::Result<()> {
    window.with_webview(move |webview| {
        if let Err(e) = unsafe { attach(&webview, enabled) } {
            eprintln!("Unable to block adverts: {e}");
        }
    })
}

#[cfg(windows)]
unsafe fn attach(
    webview: &tauri::webview::PlatformWebview,
    enabled: Arc<AtomicBool>,
) -> windows::core::Result<()> {
    use webview2_com::{
        take_pwstr, Microsoft::Web::WebView2::Win32::*, WebResourceRequestedEventHandler,
    };
    use windows::core::{w, Interface, PWSTR};

    let environment = webview.environment();
    let core = webview.controller().CoreWebView2()?;

    // The recent API also sees the requests of frames and workers.
    match core.cast::<ICoreWebView2_22>() {
        Ok(core) => core.AddWebResourceRequestedFilterWithRequestSourceKinds(
            w!("*"),
            COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL,
            COREWEBVIEW2_WEB_RESOURCE_REQUEST_SOURCE_KINDS_ALL,
        )?,
        Err(_) => {
            core.AddWebResourceRequestedFilter(w!("*"), COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL)?
        }
    }

    let mut token = 0;
    core.add_WebResourceRequested(
        &WebResourceRequestedEventHandler::create(Box::new(move |_, args| {
            let Some(args) = args else {
                return Ok(());
            };
            if !enabled.load(Ordering::Relaxed) {
                return Ok(());
            }
            let mut uri = PWSTR::null();
            args.Request()?.Uri(&mut uri)?;
            let uri = take_pwstr(uri);
            if !is_allowed(&uri) {
                #[cfg(debug_assertions)]
                eprintln!("[adblock] {}", uri.chars().take(120).collect::<String>());
                let refused =
                    environment.CreateWebResourceResponse(None, 403, w!("Blocked"), w!(""))?;
                args.SetResponse(&refused)?;
            }
            Ok(())
        })),
        &mut token,
    )
}

#[cfg(not(windows))]
pub fn install(_: &WebviewWindow, _: Arc<AtomicBool>) -> tauri::Result<()> {
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::is_allowed;

    #[test]
    fn keeps_deezer_and_the_login() {
        for url in [
            "https://www.deezer.com/fr/",
            "https://deezer.com/",
            "https://cdn-images.dzcdn.net/images/cover/x.jpg",
            "https://appleid.apple.com/auth",
            "http://ipc.localhost/view_call",
            "data:image/png;base64,AAAA",
            "blob:https://www.deezer.com/1",
        ] {
            assert!(is_allowed(url), "{url}");
        }
    }

    #[test]
    fn refuses_the_rest() {
        for url in [
            "https://securepubads.g.doubleclick.net/tag/js/gpt.js",
            "https://ads.example.com/?from=deezer.com",
            "https://notdeezer.com/",
            "https://deezer.com.example.net/",
        ] {
            assert!(!is_allowed(url), "{url}");
        }
    }
}
