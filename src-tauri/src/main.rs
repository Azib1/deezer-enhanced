#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod actions;
mod adblock;
mod bounds;
mod deemix;
mod discord;
#[cfg(windows)]
mod discord_ipc;
mod player;
mod settings;
mod shortcuts;
mod themes;
mod tray;
mod view;

use std::{
    path::PathBuf,
    sync::{atomic::AtomicBool, Arc, Mutex},
};

use tauri::{
    utils::config::Color, webview::PageLoadEvent, Manager, RunEvent, WebviewUrl,
    WebviewWindowBuilder, WindowEvent,
};

use discord::Discord;
use player::Player;
use settings::Settings;
use shortcuts::Shortcuts;

const DEEZER_URL: &str = "https://www.deezer.com/";
const INJECT: &str = include_str!("../../web/dist/inject.js");

pub struct AppState {
    dir: PathBuf,
    settings: Mutex<Settings>,
    zoom: Mutex<f64>,
    /// Copy of the setting, read on every request of the page.
    adblock: Arc<AtomicBool>,
    bounds: bounds::Tracker,
    discord: Discord,
    player: Mutex<Player>,
    shortcuts: Shortcuts,
}

/// What wry asks for by default, which these arguments replace, and more.
///
/// WebView2 also listens to the media keys of the keyboard: without the last
/// two features, one press would act twice, here and in our shortcuts.
fn browser_args(debug_port: Option<&str>) -> String {
    let mut args = "--autoplay-policy=no-user-gesture-required \
        --disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,\
        HardwareMediaKeyHandling,MediaSessionService"
        .to_string();
    if let Some(port) = debug_port {
        // Same list: a second --disable-features would replace the first.
        args +=
            &format!(",CalculateNativeWinOcclusion --mute-audio --remote-debugging-port={port}");
    }
    args
}

/// Runs in the page before Deezer's own code: the settings, then our script.
fn page_script(settings: &Settings) -> String {
    let boot = serde_json::json!({ "settings": settings });
    format!("if (window.top === window) window.__DE_BOOT__ = {boot};\n{INJECT}")
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            tray::show_window(app);
        }))
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_notification::init())
        .on_window_event(|window, event| {
            let Some(state) = window.try_state::<AppState>() else {
                return;
            };
            if let WindowEvent::Moved(_) | WindowEvent::Resized(_) = event {
                let _ = state.bounds.follow(window);
            }
            if let WindowEvent::CloseRequested { api, .. } = event {
                bounds::save(window);
                let to_tray = {
                    let settings = state.settings.lock().unwrap();
                    settings.enable_tray && settings.close_to_tray
                };
                if to_tray {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![view::view_call])
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            let version_1 = app.path().data_dir()?.join("deezer-enhanced");
            let settings = settings::load(&dir, Some(&version_1));

            let bounds = bounds::load(&dir);
            let visible = !(settings.enable_tray && settings.start_in_tray);

            let window =
                WebviewWindowBuilder::new(app, "main", WebviewUrl::External(DEEZER_URL.parse()?))
                    .title("Deezer Enhanced")
                    .inner_size(1280.0, 800.0)
                    .min_inner_size(480.0, 400.0)
                    // Shown further down when it has a place to go back to.
                    .visible(visible && bounds.is_none())
                    // Dark from the first frame, no white flash.
                    .background_color(Color(10, 8, 18, 255))
                    .initialization_script(page_script(&settings))
                    .on_page_load(|window, page| {
                        if page.event() == PageLoadEvent::Started {
                            shortcuts::resume(window.app_handle());
                        }
                    })
                    .additional_browser_args(&browser_args(None));

            // Development only: lets the test scripts look into the page, and
            // keeps that window out of the user's way.
            #[cfg(debug_assertions)]
            let window = match std::env::var("DE_DEBUG_PORT") {
                Ok(port) => window
                    .title("Deezer Enhanced (essai)")
                    .position(-4000.0, 0.0)
                    .focused(false)
                    .skip_taskbar(true)
                    .additional_browser_args(&browser_args(Some(&port))),
                Err(_) => window,
            };

            let adblock = Arc::new(AtomicBool::new(settings.adblock));
            tray::create(app.handle(), settings.enable_tray && !bounds::is_test())?;
            app.manage(AppState {
                dir,
                adblock: adblock.clone(),
                bounds: bounds::Tracker::new(bounds),
                discord: Discord::start(settings.discord_rpc),
                player: Mutex::new(Player::new()),
                shortcuts: Shortcuts::default(),
                settings: Mutex::new(settings),
                zoom: Mutex::new(bounds.map_or(1.0, |b| b.zoom)),
            });
            let window = window.build()?;
            // Asked again: Windows can bring a new window back on the screen.
            if bounds::is_test() {
                window.set_position(tauri::PhysicalPosition::new(-4000, 0))?;
            }
            adblock::install(&window, adblock)?;
            if let Some(bounds) = bounds {
                if let Err(e) = bounds::restore(&window, &bounds) {
                    eprintln!("Unable to restore the window: {e}");
                }
                if visible {
                    window.show()?;
                    window.set_focus()?;
                }
            }
            // The application is still useful without its shortcuts.
            if !bounds::is_test() {
                if let Err(e) = shortcuts::apply(app.handle()) {
                    eprintln!("Unable to register the shortcuts: {e}");
                }
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("unable to start Deezer Enhanced")
        .run(|app, event| {
            if let RunEvent::Exit = event {
                bounds::save(app);
            }
        });
}

#[cfg(test)]
mod tests {
    use super::browser_args;

    #[test]
    fn one_list_of_disabled_features() {
        for args in [browser_args(None), browser_args(Some("9333"))] {
            assert_eq!(args.matches("--disable-features=").count(), 1);
            // No space inside the list.
            assert!(args.split(' ').all(|arg| arg.starts_with("--")), "{args}");
            assert!(args.contains("msSmartScreenProtection,HardwareMediaKeyHandling"));
        }
        assert!(browser_args(Some("9333")).ends_with("--remote-debugging-port=9333"));
    }
}
