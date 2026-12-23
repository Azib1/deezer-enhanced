//! Messages from the code injected into Deezer's page (v3/web/src/bridge.ts).
//!
//! Deezer's own scripts can send them too: a message must never give access to
//! files or run something chosen by the page.

use std::sync::atomic::Ordering;

use serde_json::{json, Value};
use tauri::{Emitter, Manager, State, WebviewWindow};

use crate::{
    deemix, player,
    settings::{self, Settings},
    shortcuts, themes, tray, AppState,
};

const ZOOM_STEPS: [f64; 15] = [
    0.25,
    1.0 / 3.0,
    0.5,
    2.0 / 3.0,
    0.75,
    0.8,
    0.9,
    1.0,
    1.1,
    1.25,
    1.5,
    1.75,
    2.0,
    2.5,
    3.0,
];

fn next_zoom(current: f64, action: &str) -> Option<f64> {
    let index = ZOOM_STEPS
        .iter()
        .position(|z| (z - current).abs() < 0.001)
        .unwrap_or(7);
    Some(match action {
        "zoom-in" => ZOOM_STEPS[(index + 1).min(ZOOM_STEPS.len() - 1)],
        "zoom-out" => ZOOM_STEPS[index.saturating_sub(1)],
        "zoom-reset" => 1.0,
        _ => return None,
    })
}

/// Saves the new settings, applies them, and tells the page what changed.
fn change_settings(
    window: &WebviewWindow,
    state: &AppState,
    change: impl FnOnce(&Settings) -> Result<Settings, String>,
) -> Result<(), String> {
    let (before, after) = {
        let mut current = state.settings.lock().unwrap();
        let next = change(&current)?;
        settings::save(&state.dir, &next).map_err(|e| e.to_string())?;
        (std::mem::replace(&mut *current, next.clone()), next)
    };

    state.adblock.store(after.adblock, Ordering::Relaxed);
    if before.enable_tray != after.enable_tray {
        tray::set_visible(window.app_handle(), after.enable_tray).map_err(|e| e.to_string())?;
    }

    if before.discord_rpc != after.discord_rpc {
        state.discord.set_enabled(after.discord_rpc);
    }
    if before.shortcuts != after.shortcuts {
        shortcuts::apply(window.app_handle())?;
    }

    let (before, after) = (json!(before), json!(after));
    for (key, value) in after.as_object().into_iter().flatten() {
        if before.get(key) != Some(value) {
            window
                .emit("settings:set-property", json!([key, value]))
                .map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

#[tauri::command]
pub async fn view_call(
    window: WebviewWindow,
    state: State<'_, AppState>,
    channel: String,
    args: Vec<Value>,
) -> Result<Value, String> {
    let text = |i: usize| args.get(i).and_then(Value::as_str).unwrap_or_default();
    match channel.as_str() {
        "settings:get-settings" => Ok(json!(*state.settings.lock().unwrap())),
        "settings:set-property" => {
            let value = args.get(1).cloned().unwrap_or_default();
            change_settings(&window, &state, |s| s.with(text(0), value))?;
            Ok(json!(*state.settings.lock().unwrap()))
        }
        "settings:reset" => {
            change_settings(&window, &state, |_| Ok(Settings::default()))?;
            Ok(json!(*state.settings.lock().unwrap()))
        }
        "themes:get-wallpaper" => Ok(json!(themes::wallpaper(&state.dir, text(0)))),
        "backgrounds:get" => Ok(json!(themes::background(&state.dir, text(0)))),
        "backgrounds:save" => {
            themes::save_background(&state.dir, text(0))?;
            Ok(Value::Null)
        }
        "themes:initialize-custom-style" => {
            // style.css is optional.
            if let Ok(css) = std::fs::read_to_string(state.dir.join("style.css")) {
                window
                    .emit("themes:inject-custom-style", [css])
                    .map_err(|e| e.to_string())?;
            }
            Ok(Value::Null)
        }
        "zoom:set" => {
            let mut zoom = state.zoom.lock().unwrap();
            if let Some(next) = next_zoom(*zoom, text(0)) {
                window.set_zoom(next).map_err(|e| e.to_string())?;
                *zoom = next;
            }
            Ok(Value::Null)
        }
        "health:report" => {
            let message: String = text(0).chars().take(500).collect();
            eprintln!("[Deezer] {message}");
            Ok(Value::Null)
        }
        // Colours for the menu bar of version 1, which no longer exists.
        "themes:set-style" => Ok(Value::Null),
        "shortcuts:get-status" => Ok(json!(state.shortcuts.status())),
        "shortcuts:suspend" => {
            let suspended = args.first().and_then(Value::as_bool).unwrap_or(false);
            shortcuts::suspend(window.app_handle(), suspended)?;
            Ok(Value::Null)
        }
        "discord:get-status" => Ok(json!(state.discord.status())),
        "deemix:download" => {
            if !state.settings.lock().unwrap().deemix_integration {
                return Err("Deemix est désactivé dans les réglages.".into());
            }
            deemix::download(window.app_handle(), text(0))?;
            Ok(json!("ok"))
        }
        "tray:read-state" => {
            let is = |key: &str| args.first().is_some_and(|state| state[key] == true);
            tray::show_state(window.app_handle(), is("favorite"), is("muted"));
            Ok(Value::Null)
        }
        // Volume, shuffle and repeat were only used on Linux: ignored there.
        c if c.starts_with("mpris:read-") => {
            let value = args.first().unwrap_or(&Value::Null);
            player::read(window.app_handle(), c, value);
            Ok(Value::Null)
        }
        _ => Err(format!("unknown message: {channel}")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn zoom_steps() {
        assert_eq!(next_zoom(1.0, "zoom-in"), Some(1.1));
        assert_eq!(next_zoom(1.0, "zoom-out"), Some(0.9));
        assert_eq!(next_zoom(3.0, "zoom-in"), Some(3.0));
        assert_eq!(next_zoom(0.25, "zoom-out"), Some(0.25));
        assert_eq!(next_zoom(2.0, "zoom-reset"), Some(1.0));
        assert_eq!(next_zoom(1.0, "other"), None);
    }
}
