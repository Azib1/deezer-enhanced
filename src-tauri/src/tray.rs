//! Icon next to the clock.

use tauri::{
    image::Image,
    menu::{IconMenuItem, Menu, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, Wry,
};

use crate::{
    actions::{self, Action},
    player::Playback,
};

const ID: &str = "main";
const MAX_TITLE: usize = 42;

/// Drawn by v3/web/tools/tray-icons.mjs.
macro_rules! icon {
    ($name:literal) => {
        Image::from_bytes(include_bytes!(concat!("../icons/tray/", $name, ".png"))).ok()
    };
}

/// The lines of the menu that follow the music.
struct Lines {
    title: IconMenuItem<Wry>,
    play: IconMenuItem<Wry>,
    favorite: IconMenuItem<Wry>,
    mute: IconMenuItem<Wry>,
}

/// One line of a menu: cut when too long, and "&" is a sign of its own there.
fn title_line(title: &str, artist: &str) -> String {
    let full = if artist.is_empty() {
        title.to_string()
    } else {
        format!("{title} · {artist}")
    };
    let mut line: String = full.chars().take(MAX_TITLE).collect();
    if full.chars().count() > MAX_TITLE {
        line = format!("{}…", line.trim_end());
    }
    line.replace('&', "&&")
}

fn change(line: &IconMenuItem<Wry>, text: &str, icon: Option<Image<'_>>) {
    if let Err(e) = line.set_text(text).and_then(|()| line.set_icon(icon)) {
        eprintln!("Unable to change the tray menu: {e}");
    }
}

/// Shows the title, and what a press on play would do.
pub fn show_playback(app: &AppHandle, playback: &Playback) {
    let Some(lines) = app.try_state::<Lines>() else {
        return;
    };
    if let Some(track) = &playback.track {
        let _ = lines
            .title
            .set_text(title_line(&track.title, &track.artist));
    }
    if playback.playing {
        change(&lines.play, "Pause", icon!("pause"));
    } else {
        change(&lines.play, "Lecture", icon!("play"));
    }
}

/// Whether the title is a favourite, and the sound off.
pub fn show_state(app: &AppHandle, favorite: bool, muted: bool) {
    let Some(lines) = app.try_state::<Lines>() else {
        return;
    };
    if favorite {
        change(&lines.favorite, "Retirer des coups de cœur", icon!("liked"));
    } else {
        change(&lines.favorite, "Ajouter aux coups de cœur", icon!("like"));
    }
    if muted {
        change(&lines.mute, "Remettre le son", icon!("sound"));
    } else {
        change(&lines.mute, "Couper le son", icon!("mute"));
    }
}

pub fn show_window(app: &AppHandle) {
    if crate::bounds::is_test() {
        return;
    }
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

pub fn toggle_window(app: &AppHandle) {
    let Some(window) = app.get_webview_window("main") else {
        return;
    };
    if window.is_visible().unwrap_or(false) && !window.is_minimized().unwrap_or(false) {
        let _ = window.hide();
    } else {
        show_window(app);
    }
}

pub fn create(app: &AppHandle, visible: bool) -> tauri::Result<()> {
    let item = |id: &str, label: &str, icon: Option<Image<'_>>| {
        IconMenuItem::with_id(app, id, label, true, icon, None::<&str>)
    };
    let action = |action: Action, label: &str, icon| item(action.name(), label, icon);
    let line = || PredefinedMenuItem::separator(app);

    let lines = Lines {
        title: item(
            "open",
            "Deezer Enhanced",
            app.default_window_icon().cloned(),
        )?,
        play: action(Action::PlayPause, "Lecture", icon!("play"))?,
        favorite: action(Action::Favorite, "Ajouter aux coups de cœur", icon!("like"))?,
        mute: action(Action::Mute, "Couper le son", icon!("mute"))?,
    };
    let menu = Menu::with_items(
        app,
        &[
            &lines.title,
            &line()?,
            &lines.play,
            &action(Action::Next, "Titre suivant", icon!("next"))?,
            &action(Action::Previous, "Titre précédent", icon!("previous"))?,
            &line()?,
            &lines.favorite,
            &lines.mute,
            &line()?,
            &item("open", "Ouvrir Deezer", icon!("open"))?,
            &item("settings", "Réglages", icon!("settings"))?,
            &item("quit", "Quitter", icon!("quit"))?,
        ],
    )?;
    app.manage(lines);

    let mut tray = TrayIconBuilder::with_id(ID)
        .tooltip("Deezer Enhanced")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "quit" => app.exit(0),
            "open" => show_window(app),
            "settings" => {
                show_window(app);
                let _ = app.emit("tray:settings", [(); 0]);
            }
            id => {
                if let Some(action) = Action::from_name(id) {
                    actions::run(app, action);
                }
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                toggle_window(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?.set_visible(visible)
}

pub fn set_visible(app: &AppHandle, visible: bool) -> tauri::Result<()> {
    match app.tray_by_id(ID) {
        Some(tray) => tray.set_visible(visible),
        None => Ok(()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_title_fits_in_the_menu() {
        assert_eq!(title_line("Nouméa", "Jok'air"), "Nouméa · Jok'air");
        assert_eq!(title_line("Épisode", ""), "Épisode");
        assert_eq!(title_line("You & Me", "A"), "You && Me · A");
        let long = title_line(&"é".repeat(80), "A");
        assert_eq!(long.chars().count(), MAX_TITLE + 1);
        assert!(long.ends_with('…'));
    }

    #[test]
    fn the_icons_can_be_read() {
        for icon in [
            icon!("play"),
            icon!("pause"),
            icon!("next"),
            icon!("previous"),
            icon!("like"),
            icon!("liked"),
            icon!("mute"),
            icon!("sound"),
            icon!("open"),
            icon!("settings"),
            icon!("quit"),
        ] {
            assert_eq!(icon.unwrap().width(), 16);
        }
    }
}
