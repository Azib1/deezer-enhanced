//! User settings, same names and values as preferences.json of version 1.

use std::{collections::BTreeMap, fs, io, path::Path};

use serde::{Deserialize, Serialize};

use crate::{actions::Action, shortcuts};

pub const FILE_NAME: &str = "preferences.json";

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub enable_tray: bool,
    pub close_to_tray: bool,
    pub start_in_tray: bool,
    pub enable_notifications: bool,
    pub deemix_integration: bool,
    pub volume_power: f64,
    #[serde(rename = "discordRPC")]
    pub discord_rpc: bool,
    pub adblock: bool,
    pub theme: String,
    pub menu_layout: String,
    pub background: String,
    pub solid_glass: bool,
    pub reduce_motion: bool,
    pub shortcuts: BTreeMap<String, String>,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            enable_tray: false,
            close_to_tray: false,
            start_in_tray: false,
            enable_notifications: false,
            deemix_integration: false,
            volume_power: 4.0,
            discord_rpc: false,
            adblock: false,
            theme: "verre-neutre".into(),
            menu_layout: "auto".into(),
            background: "auto".into(),
            solid_glass: false,
            reduce_motion: false,
            shortcuts: default_shortcuts(),
        }
    }
}

fn default_shortcuts() -> BTreeMap<String, String> {
    [
        ("playPause", "MediaPlayPause"),
        ("next", "MediaNextTrack"),
        ("previous", "MediaPreviousTrack"),
        ("volumeUp", ""),
        ("volumeDown", ""),
        ("mute", ""),
        ("favorite", ""),
        ("showHide", ""),
    ]
    .into_iter()
    .map(|(action, keys)| (action.to_string(), keys.to_string()))
    .collect()
}

const THEMES: [&str; 10] = [
    "deezer",
    "nuit-urbaine",
    "foret-de-minuit",
    "studio-1974",
    "aurore-boreale",
    "vice-city",
    "vice-city-complet",
    "verre-neutre",
    "verre-teinte",
    "foret-de-minuit-complet",
];

const MENU_LAYOUTS: [&str; 5] = ["auto", "column", "center", "left", "rail"];

const BACKGROUNDS: [&str; 9] = [
    "auto",
    "neutre",
    "pochette",
    "nuit-urbaine",
    "foret-de-minuit",
    "studio-1974",
    "aurore-boreale",
    "vice-city",
    "image",
];

impl Settings {
    /// The same settings with one changed. Comes from the page: unknown names
    /// and values of the wrong kind are refused.
    pub fn with(&self, key: &str, value: serde_json::Value) -> Result<Self, String> {
        let mut all = serde_json::to_value(self).map_err(|e| e.to_string())?;
        *all.get_mut(key)
            .ok_or_else(|| format!("unknown setting: {key}"))? = value;
        let mut next: Self = serde_json::from_value(all).map_err(|e| e.to_string())?;
        // Only when they change: an old file must not block the other settings.
        if key == "shortcuts" {
            shortcuts::check(&next.shortcuts)?;
            for (action, keys) in &self.shortcuts {
                next.shortcuts
                    .entry(action.clone())
                    .or_insert_with(|| keys.clone());
            }
        }
        if !THEMES.contains(&next.theme.as_str()) {
            return Err(format!("unknown theme: {}", next.theme));
        }
        if !MENU_LAYOUTS.contains(&next.menu_layout.as_str()) {
            return Err(format!("unknown menu layout: {}", next.menu_layout));
        }
        if !BACKGROUNDS.contains(&next.background.as_str()) {
            return Err(format!("unknown background: {}", next.background));
        }
        if !(0.0..=10.0).contains(&next.volume_power) {
            return Err("volumePower must be between 0 and 10".into());
        }
        Ok(next)
    }
}

fn parse(text: &str) -> serde_json::Result<Settings> {
    let mut settings: Settings = serde_json::from_str(text)?;
    settings
        .shortcuts
        .retain(|action, _| Action::from_name(action).is_some());
    // Actions added after the file was written keep their default.
    for (action, keys) in default_shortcuts() {
        settings.shortcuts.entry(action).or_insert(keys);
    }
    Ok(settings)
}

/// Reads the settings, or imports those of version 1 on the first start.
/// The version 1 file is only read, never changed.
pub fn load(dir: &Path, version_1_dir: Option<&Path>) -> Settings {
    let file = dir.join(FILE_NAME);
    match fs::read_to_string(&file) {
        Ok(text) => parse(&text).unwrap_or_else(|e| {
            eprintln!("Unreadable settings, using the defaults: {e}");
            // Kept aside, so the user's choices are not lost.
            let _ = fs::copy(&file, dir.join("preferences.broken.json"));
            Settings::default()
        }),
        Err(_) => {
            let settings = version_1_dir
                .and_then(|d| fs::read_to_string(d.join(FILE_NAME)).ok())
                .and_then(|text| parse(&text).ok())
                .unwrap_or_default();
            if let Err(e) = save(dir, &settings) {
                eprintln!("Unable to save the settings: {e}");
            }
            settings
        }
    }
}

pub fn save(dir: &Path, settings: &Settings) -> io::Result<()> {
    write_json(dir, FILE_NAME, settings)
}

/// Written aside then renamed: a crash never leaves half a file.
pub fn write_json(dir: &Path, name: &str, content: &impl Serialize) -> io::Result<()> {
    fs::create_dir_all(dir)?;
    let temporary = dir.join(name).with_extension("tmp");
    fs::write(&temporary, serde_json::to_string_pretty(content)?)?;
    fs::rename(temporary, dir.join(name))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir(name: &str) -> std::path::PathBuf {
        let dir = std::env::temp_dir().join(format!("de-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn imports_version_1_without_touching_it() {
        let (old, new) = (temp_dir("old"), temp_dir("new"));
        let text = r#"{"enableTray":true,"discordRPC":true,"volumePower":4,"theme":"vice-city","shortcuts":{"mute":"Ctrl+M"}}"#;
        fs::write(old.join(FILE_NAME), text).unwrap();

        let settings = load(&new, Some(&old));
        assert!(settings.enable_tray && settings.discord_rpc && !settings.adblock);
        assert_eq!(settings.theme, "vice-city");
        assert_eq!(settings.shortcuts["mute"], "Ctrl+M");
        assert_eq!(settings.shortcuts["next"], "MediaNextTrack");

        assert_eq!(fs::read_to_string(old.join(FILE_NAME)).unwrap(), text);
        assert_eq!(load(&new, None), settings);
    }

    #[test]
    fn broken_file_is_kept_aside() {
        let dir = temp_dir("broken");
        fs::write(dir.join(FILE_NAME), "{oops").unwrap();
        assert_eq!(load(&dir, None), Settings::default());
        assert!(dir.join("preferences.broken.json").exists());
    }

    #[test]
    fn changes_only_valid_settings() {
        let settings = Settings::default();
        assert!(settings.with("adblock", true.into()).unwrap().adblock);
        assert!(settings.with("adblock", "yes".into()).is_err());
        assert!(settings.with("theme", "../x".into()).is_err());
        assert!(settings.with("menuLayout", "rail".into()).is_ok());
        assert!(settings.with("menuLayout", "top".into()).is_err());
        assert!(settings.with("background", "image".into()).is_ok());
        assert!(settings.with("background", "../x".into()).is_err());
        assert!(settings.with("volumePower", 99.into()).is_err());
        assert!(settings.with("unknown", true.into()).is_err());
    }

    #[test]
    fn changes_only_valid_shortcuts() {
        let settings = Settings::default();
        let change = |value| settings.with("shortcuts", value);
        let next = change(serde_json::json!({ "mute": "Ctrl+Alt+M" })).unwrap();
        assert_eq!(next.shortcuts["mute"], "Ctrl+Alt+M");
        assert_eq!(next.shortcuts["next"], "MediaNextTrack");
        assert!(change(serde_json::json!({ "mute": "M" })).is_err());
        assert!(change(serde_json::json!({ "shutdown": "Ctrl+M" })).is_err());
        assert!(change(serde_json::json!({ "mute": 5 })).is_err());
    }

    #[test]
    fn unusable_shortcuts_of_a_file_do_not_block_the_rest() {
        let settings = parse(r#"{"shortcuts":{"mute":"???","gone":"F5"}}"#).unwrap();
        assert!(!settings.shortcuts.contains_key("gone"));
        assert!(settings.with("adblock", true.into()).is_ok());
    }

    #[test]
    fn keeps_the_names_the_page_expects() {
        let json = serde_json::to_value(Settings::default()).unwrap();
        for key in [
            "enableTray",
            "discordRPC",
            "volumePower",
            "deemixIntegration",
        ] {
            assert!(json.get(key).is_some(), "{key}");
        }
    }
}
