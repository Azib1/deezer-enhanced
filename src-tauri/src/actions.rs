//! What the icon next to the clock and the global shortcuts can do.

use tauri::{AppHandle, Emitter};

use crate::tray;

const VOLUME_STEP: f64 = 0.05;
/// The page spreads the payload: it must be a list, even without content.
const NOTHING: [(); 0] = [];

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Action {
    PlayPause,
    Next,
    Previous,
    VolumeUp,
    VolumeDown,
    Mute,
    Favorite,
    ShowHide,
}

impl Action {
    pub const ALL: [Self; 8] = [
        Self::PlayPause,
        Self::Next,
        Self::Previous,
        Self::VolumeUp,
        Self::VolumeDown,
        Self::Mute,
        Self::Favorite,
        Self::ShowHide,
    ];

    /// Name in the settings and in the tray menu.
    pub fn name(self) -> &'static str {
        match self {
            Self::PlayPause => "playPause",
            Self::Next => "next",
            Self::Previous => "previous",
            Self::VolumeUp => "volumeUp",
            Self::VolumeDown => "volumeDown",
            Self::Mute => "mute",
            Self::Favorite => "favorite",
            Self::ShowHide => "showHide",
        }
    }

    pub fn from_name(name: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|action| action.name() == name)
    }
}

pub fn run(app: &AppHandle, action: Action) {
    let sent = match action {
        Action::PlayPause => app.emit("mpris:toggle-status", NOTHING),
        Action::Next => app.emit("mpris:next-song", NOTHING),
        Action::Previous => app.emit("mpris:prev-song", NOTHING),
        Action::VolumeUp => app.emit("tray:add-volume", [VOLUME_STEP]),
        Action::VolumeDown => app.emit("tray:add-volume", [-VOLUME_STEP]),
        Action::Mute => app.emit("tray:mute", NOTHING),
        Action::Favorite => app.emit("tray:favorite", NOTHING),
        Action::ShowHide => {
            tray::toggle_window(app);
            Ok(())
        }
    };
    if let Err(e) = sent {
        eprintln!("Unable to run {}: {e}", action.name());
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_round_trip() {
        for action in Action::ALL {
            assert_eq!(Action::from_name(action.name()), Some(action));
        }
        assert_eq!(Action::from_name("quit"), None);
    }

    #[test]
    fn empty_payload_is_a_list() {
        assert_eq!(serde_json::to_string(&NOTHING).unwrap(), "[]");
    }
}
