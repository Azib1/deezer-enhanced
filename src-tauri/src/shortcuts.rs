//! Global keyboard shortcuts, written as in version 1 (Electron accelerators).

use std::{
    collections::BTreeMap,
    sync::{
        atomic::{AtomicBool, AtomicU32, Ordering},
        mpsc, Mutex,
    },
    thread,
    time::Duration,
};

use serde::Serialize;
use tauri::{AppHandle, Manager};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

use crate::{
    actions::{self, Action},
    tray, AppState,
};

/// The shortcuts come back by themselves if the page never asks for them.
const MAX_SUSPENSION: Duration = Duration::from_secs(60);

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Status {
    Ok,
    /// Taken by another application, or refused by Windows.
    Failed,
    None,
}

#[derive(Default)]
pub struct Shortcuts {
    registered: Mutex<Vec<Shortcut>>,
    status: Mutex<BTreeMap<&'static str, Status>>,
    /// While the user records a new shortcut in the settings.
    suspended: AtomicBool,
    /// Counts the changes above, so an old delay does not end a new pause.
    suspensions: AtomicU32,
}

impl Shortcuts {
    pub fn status(&self) -> BTreeMap<&'static str, Status> {
        self.status.lock().unwrap().clone()
    }
}

/// Names of Electron that the plugin does not know.
fn translate(token: &str) -> &str {
    match token.to_ascii_lowercase().as_str() {
        "medianexttrack" => "MediaTrackNext",
        "mediaprevioustrack" => "MediaTrackPrevious",
        "return" => "Enter",
        "plus" => "Equal",
        "meta" => "Super",
        "numadd" => "NumpadAdd",
        "numsub" => "NumpadSubtract",
        "nummult" => "NumpadMultiply",
        "numdiv" => "NumpadDivide",
        "numdec" => "NumpadDecimal",
        _ => token,
    }
}

/// Keys that may be used without Ctrl, Alt or Shift.
fn stands_alone(key: Code) -> bool {
    let name = key.to_string();
    name.starts_with("Media")
        || name.starts_with("AudioVolume")
        || name
            .strip_prefix('F')
            .is_some_and(|number| number.parse::<u8>().is_ok())
}

fn parse(accelerator: &str) -> Option<Shortcut> {
    let translated: Vec<_> = accelerator.split('+').map(translate).collect();
    let shortcut: Shortcut = translated.join("+").parse().ok()?;
    // These would be swallowed in every other application: a key alone, or the
    // capital letters.
    let blocks_typing = if shortcut.mods.is_empty() {
        !stands_alone(shortcut.key)
    } else {
        shortcut.mods == Modifiers::SHIFT && is_letter_or_digit(shortcut.key)
    };
    (!blocks_typing).then_some(shortcut)
}

fn is_letter_or_digit(key: Code) -> bool {
    let name = key.to_string();
    ["Key", "Digit", "Numpad"]
        .iter()
        .any(|kind| name.strip_prefix(kind).is_some_and(|rest| rest.len() == 1))
}

/// Refuses unknown actions and shortcuts that mean nothing.
pub fn check(shortcuts: &BTreeMap<String, String>) -> Result<(), String> {
    for (action, accelerator) in shortcuts {
        if Action::from_name(action).is_none() {
            return Err(format!("unknown shortcut action: {action}"));
        }
        if !accelerator.is_empty() && parse(accelerator).is_none() {
            return Err(format!("invalid shortcut: {accelerator}"));
        }
    }
    Ok(())
}

fn run(app: &AppHandle, action: Action) {
    // Unlike a click on the tray icon, a shortcut leaves the focus where it
    // is: a window behind others is brought forward, not hidden.
    if action == Action::ShowHide {
        let focused = app
            .get_webview_window("main")
            .is_some_and(|window| window.is_focused().unwrap_or(false));
        if !focused {
            return tray::show_window(app);
        }
    }
    actions::run(app, action);
}

fn register(app: &AppHandle) {
    let state = app.state::<AppState>();
    let plugin = app.global_shortcut();
    let mut registered = state.shortcuts.registered.lock().unwrap();
    for shortcut in registered.drain(..) {
        if let Err(e) = plugin.unregister(shortcut) {
            eprintln!("Unable to free the shortcut {shortcut}: {e}");
        }
    }
    if state.shortcuts.suspended.load(Ordering::SeqCst) {
        return;
    }

    let wanted = state.settings.lock().unwrap().shortcuts.clone();
    let mut status = BTreeMap::new();
    for action in Action::ALL {
        let accelerator = wanted.get(action.name()).map_or("", String::as_str);
        let result = if accelerator.is_empty() {
            Status::None
        } else {
            match parse(accelerator) {
                // The same keys for two actions: the first one keeps them.
                Some(shortcut) if !registered.contains(&shortcut) => {
                    let done = plugin.on_shortcut(shortcut, move |app, _, event| {
                        if event.state == ShortcutState::Pressed {
                            run(app, action);
                        }
                    });
                    if done.is_ok() {
                        registered.push(shortcut);
                        Status::Ok
                    } else {
                        Status::Failed
                    }
                }
                _ => Status::Failed,
            }
        };
        status.insert(action.name(), result);
    }
    *state.shortcuts.status.lock().unwrap() = status;
}

/// Registers the shortcuts of the settings again, and waits for the result.
pub fn apply(app: &AppHandle) -> Result<(), String> {
    // All of it on the main thread: from another one, the plugin could wait
    // for the main thread while a key press waits for the plugin.
    let (done, wait) = mpsc::channel();
    let handle = app.clone();
    app.run_on_main_thread(move || {
        register(&handle);
        let _ = done.send(());
    })
    .map_err(|e| e.to_string())?;
    wait.recv().map_err(|e| e.to_string())
}

/// Frees the shortcuts while the user records a new one, or takes them back.
pub fn suspend(app: &AppHandle, suspended: bool) -> Result<(), String> {
    let state = app.state::<AppState>();
    let shortcuts = &state.shortcuts;
    let current = shortcuts.suspensions.fetch_add(1, Ordering::SeqCst) + 1;
    shortcuts.suspended.store(suspended, Ordering::SeqCst);
    if suspended {
        let app = app.clone();
        thread::spawn(move || {
            thread::sleep(MAX_SUSPENSION);
            let state = app.state::<AppState>();
            if state.shortcuts.suspensions.load(Ordering::SeqCst) == current {
                resume(&app);
            }
        });
    }
    apply(app)
}

/// Ends a pause the page can no longer end, if there is one.
pub fn resume(app: &AppHandle) {
    let suspended = app
        .try_state::<AppState>()
        .is_some_and(|state| state.shortcuts.suspended.load(Ordering::SeqCst));
    if suspended {
        if let Err(e) = suspend(app, false) {
            eprintln!("Unable to take the shortcuts back: {e}");
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_format_of_version_1() {
        let keys = |text: &str| parse(text).map(|s| (s.mods, s.key));
        let none = Modifiers::empty();
        assert_eq!(keys("MediaPlayPause"), Some((none, Code::MediaPlayPause)));
        assert_eq!(keys("MediaNextTrack"), Some((none, Code::MediaTrackNext)));
        assert_eq!(
            keys("MediaPreviousTrack"),
            Some((none, Code::MediaTrackPrevious))
        );
        assert_eq!(keys("F5"), Some((none, Code::F5)));
        assert_eq!(
            keys("Ctrl+Alt+Up"),
            Some((Modifiers::CONTROL | Modifiers::ALT, Code::ArrowUp))
        );
        assert_eq!(
            keys("Shift+Super+numadd"),
            Some((Modifiers::SHIFT | Modifiers::SUPER, Code::NumpadAdd))
        );
    }

    #[test]
    fn every_key_of_the_settings_panel_is_known() {
        for key in [
            "Space",
            "Enter",
            "Tab",
            "Home",
            "End",
            "PageUp",
            "PageDown",
            "Insert",
            "Up",
            "Down",
            "Left",
            "Right",
            "-",
            "=",
            "[",
            "]",
            "\\",
            ";",
            "'",
            ",",
            ".",
            "/",
            "`",
            "numadd",
            "numsub",
            "nummult",
            "numdiv",
            "numdec",
            "num0",
            "num9",
            "A",
            "7",
            "F24",
            "VolumeUp",
            "VolumeDown",
            "VolumeMute",
            "MediaStop",
        ] {
            assert!(parse(&format!("Ctrl+{key}")).is_some(), "{key}");
        }
    }

    #[test]
    fn refuses_what_is_not_a_shortcut() {
        for text in [
            "A",
            "Space",
            "Up",
            "Ctrl",
            "Ctrl+",
            "Ctrl+A+B",
            "+",
            "Ctrl+Nope",
        ] {
            assert!(parse(text).is_none(), "{text}");
        }
        for text in ["Shift+A", "Shift+7", "Shift+num7"] {
            assert!(parse(text).is_none(), "{text}");
        }
        for text in ["Ctrl+Shift+A", "Alt+Shift+7", "Shift+F5", "Shift+Up"] {
            assert!(parse(text).is_some(), "{text}");
        }
        let one = |action: &str, keys: &str| BTreeMap::from([(action.into(), keys.into())]);
        assert!(check(&one("mute", "")).is_ok());
        assert!(check(&one("mute", "Ctrl+M")).is_ok());
        assert!(check(&one("mute", "M")).is_err());
        assert!(check(&one("format", "Ctrl+M")).is_err());
    }

    #[test]
    fn status_names_the_page_expects() {
        let json = serde_json::to_value([Status::Ok, Status::Failed, Status::None]).unwrap();
        assert_eq!(json, serde_json::json!(["ok", "failed", "none"]));
    }
}
