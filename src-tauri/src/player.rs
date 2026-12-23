//! What the page says about the music, passed on to Discord and to the
//! notifications.

use std::time::Instant;

use serde_json::Value;
use tauri::{AppHandle, Manager};
use tauri_plugin_notification::NotificationExt;

use crate::{tray, AppState};

const COVERS: &str = "https://e-cdns-images.dzcdn.net/images";
const COVER_SIZE: &str = "512x512-000000-80-0-0.jpg";
const MAX_TEXT: usize = 128;

#[derive(Clone, Debug, PartialEq)]
pub struct Track {
    pub title: String,
    pub artist: String,
    pub album: String,
    pub cover: String,
    pub duration_ms: i64,
    pub url: String,
}

/// Deezer writes its numbers as text, but not always.
fn text(song: &Value, key: &str) -> String {
    match &song[key] {
        Value::String(text) => text.chars().take(MAX_TEXT).collect(),
        Value::Number(number) => number.to_string(),
        _ => String::new(),
    }
}

impl Track {
    /// A song or a podcast episode. Comes from the page: ids and picture names
    /// end up in addresses, so only their usual characters are accepted.
    fn from_page(song: &Value) -> Option<Self> {
        let is_song = !text(song, "SNG_ID").is_empty();
        let [id, title, album, picture] = if is_song {
            ["SNG_ID", "SNG_TITLE", "ALB_TITLE", "ALB_PICTURE"]
        } else {
            ["EPISODE_ID", "EPISODE_TITLE", "SHOW_NAME", "SHOW_ART_MD5"]
        }
        .map(|key| text(song, key));
        // Songs sent in by the user have a negative id.
        id.parse::<i64>().ok()?;

        let artist = match &song["ARTISTS"] {
            _ if !is_song => album.clone(),
            Value::Array(artists) if !artists.is_empty() => {
                let names: Vec<_> = artists.iter().map(|a| text(a, "ART_NAME")).collect();
                names.join(", ").chars().take(MAX_TEXT).collect()
            }
            _ => text(song, "ART_NAME"),
        };
        let (kind, covers) = if is_song {
            ("track", "cover")
        } else {
            ("episode", "talk")
        };
        let cover = if !picture.is_empty() && picture.chars().all(|c| c.is_ascii_alphanumeric()) {
            format!("{COVERS}/{covers}/{picture}/{COVER_SIZE}")
        } else {
            String::new()
        };
        Some(Self {
            title,
            artist,
            album,
            cover,
            duration_ms: milliseconds(text(song, "DURATION").parse().unwrap_or(0.0)),
            url: format!("https://www.deezer.com/{kind}/{id}"),
        })
    }
}

fn milliseconds(seconds: f64) -> i64 {
    // At most a day, and 0 for anything that is not a number.
    (seconds.clamp(0.0, 86_400.0) * 1_000.0) as i64
}

/// The player at one moment.
#[derive(Clone, Debug)]
pub struct Playback {
    pub track: Option<Track>,
    pub playing: bool,
    position_ms: i64,
    since: Instant,
}

impl Playback {
    pub fn new() -> Self {
        Self {
            track: None,
            playing: false,
            position_ms: 0,
            since: Instant::now(),
        }
    }

    pub fn position_ms(&self, now: Instant) -> i64 {
        let elapsed = now.saturating_duration_since(self.since).as_millis() as i64;
        self.position_ms + if self.playing { elapsed } else { 0 }
    }

    fn move_to(&mut self, position_ms: i64) {
        self.position_ms = position_ms;
        self.since = Instant::now();
    }
}

pub struct Player {
    playback: Playback,
    /// Address of the last title notified, or that needs no notification.
    announced: Option<String>,
}

impl Player {
    pub fn new() -> Self {
        Self {
            playback: Playback::new(),
            announced: None,
        }
    }

    /// Takes a message of the page in. False when it means nothing.
    fn read(&mut self, channel: &str, value: &Value) -> bool {
        match channel {
            "mpris:read-song" => match Track::from_page(value) {
                Some(track) => self.playback.track = Some(track),
                None => return false,
            },
            "mpris:read-status" => {
                let position = self.playback.position_ms(Instant::now());
                self.playback.move_to(position);
                self.playback.playing = value.as_bool().unwrap_or(false);
            }
            "mpris:read-position" => {
                let position = milliseconds(value.as_f64().unwrap_or(0.0));
                self.playback.move_to(position);
            }
            _ => return false,
        }
        true
    }

    /// The title that just started, once. The one Deezer restores at startup
    /// is not news, and a skip can send the new title before it plays.
    fn announce(&mut self) -> Option<Track> {
        let track = self.playback.track.as_ref()?;
        if self.announced.as_ref() == Some(&track.url) {
            return None;
        }
        if !self.playback.playing && self.announced.is_some() {
            return None;
        }
        self.announced = Some(track.url.clone());
        self.playback.playing.then(|| track.clone())
    }
}

pub fn read(app: &AppHandle, channel: &str, value: &Value) {
    let state = app.state::<AppState>();
    let (started, playback) = {
        let mut player = state.player.lock().unwrap();
        if !player.read(channel, value) {
            return;
        }
        state.discord.update(player.playback.clone());
        (player.announce(), player.playback.clone())
    };
    // The lock is free: the menu waits for the main thread.
    if channel != "mpris:read-position" {
        tray::show_playback(app, &playback);
    }
    if let Some(track) = started {
        if state.settings.lock().unwrap().enable_notifications {
            notify(app, &track);
        }
    }
}

fn notify(app: &AppHandle, track: &Track) {
    let shown = app
        .notification()
        .builder()
        .title(&track.title)
        .body(&track.artist)
        .show();
    if let Err(e) = shown {
        eprintln!("Unable to show the notification: {e}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use std::time::Duration;

    fn song(id: &str) -> Value {
        json!({
            "SNG_ID": id, "SNG_TITLE": "Titre", "ALB_TITLE": "Album", "ALB_PICTURE": "abc123",
            "ART_NAME": "Une", "ARTISTS": [{"ART_NAME": "Une"}, {"ART_NAME": "Deux"}],
            "DURATION": "215"
        })
    }

    #[test]
    fn reads_a_song() {
        let track = Track::from_page(&song("42")).unwrap();
        assert_eq!(track.artist, "Une, Deux");
        assert_eq!(track.duration_ms, 215_000);
        assert_eq!(track.url, "https://www.deezer.com/track/42");
        assert_eq!(
            track.cover,
            "https://e-cdns-images.dzcdn.net/images/cover/abc123/512x512-000000-80-0-0.jpg"
        );
        assert!(Track::from_page(&song("-7")).is_some());
    }

    #[test]
    fn reads_an_episode() {
        let track = Track::from_page(&json!({
            "EPISODE_ID": "9", "EPISODE_TITLE": "Un", "SHOW_NAME": "Émission",
            "SHOW_ART_MD5": "ff00", "DURATION": 60
        }))
        .unwrap();
        assert_eq!(track.artist, "Émission");
        assert_eq!(track.duration_ms, 60_000);
        assert_eq!(track.url, "https://www.deezer.com/episode/9");
        assert!(track.cover.contains("/images/talk/ff00/"));
    }

    #[test]
    fn refuses_odd_data() {
        assert!(Track::from_page(&Value::Null).is_none());
        assert!(Track::from_page(&json!({})).is_none());
        assert!(Track::from_page(&song("1/../../x")).is_none());
        let mut odd = song("1");
        odd["ALB_PICTURE"] = json!("../../x");
        odd["DURATION"] = json!("NaN");
        let track = Track::from_page(&odd).unwrap();
        assert_eq!((track.cover.as_str(), track.duration_ms), ("", 0));
    }

    #[test]
    fn the_position_moves_only_while_playing() {
        let mut player = Player::new();
        player.read("mpris:read-position", &json!(10));
        let later = player.playback.since + Duration::from_secs(5);
        assert_eq!(player.playback.position_ms(later), 10_000);
        player.playback.playing = true;
        assert_eq!(player.playback.position_ms(later), 15_000);
    }

    #[test]
    fn announces_each_title_once() {
        let mut player = Player::new();
        let mut send = |channel: &str, value: Value| {
            player.read(channel, &value);
            player.announce().is_some()
        };
        // Restored at startup, then started by the user.
        assert!(!send("mpris:read-song", song("1")));
        assert!(!send("mpris:read-status", json!(true)));
        // Next title, sent several times.
        assert!(send("mpris:read-song", song("2")));
        assert!(!send("mpris:read-song", song("2")));
        assert!(!send("mpris:read-status", json!(false)));
        assert!(!send("mpris:read-status", json!(true)));
        // A skip that pauses first.
        assert!(!send("mpris:read-status", json!(false)));
        assert!(!send("mpris:read-song", song("3")));
        assert!(send("mpris:read-status", json!(true)));
    }

    #[test]
    fn announces_the_first_title_when_it_plays() {
        let mut player = Player::new();
        player.read("mpris:read-status", &json!(true));
        player.read("mpris:read-song", &song("1"));
        assert!(player.announce().is_some());
    }
}
