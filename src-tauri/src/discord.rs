//! Shows the current title on the user's Discord profile.
//!
//! A thread of its own does all the talking: Discord can be closed, slow or
//! restarted without the application noticing.

use std::{
    collections::VecDeque,
    sync::{
        atomic::{AtomicBool, AtomicU32, Ordering},
        mpsc::{self, Receiver, RecvTimeoutError, Sender},
        Arc, Mutex,
    },
    thread,
    time::{Duration, Instant, SystemTime},
};

use serde::Serialize;
use serde_json::{json, Value};

use crate::player::{Playback, Track};

/// Same Discord application as version 1.
const CLIENT_ID: &str = "1029062131326386256";

const RETRY_DELAY: Duration = Duration::from_secs(20);
const LOGIN_TIMEOUT: Duration = Duration::from_secs(10);
/// How often to check that Discord is still there.
const CHECK_DELAY: Duration = Duration::from_secs(2);

/// One skip makes Deezer send a burst of messages. Wait for it to settle and
/// show only the final state.
const SETTLE_DELAY: Duration = Duration::from_millis(700);
/// Discord silently drops updates beyond 5 per 20 s and then shows an old
/// title. Stay under it; the latest state goes out once there is room.
const RATE_MAX: usize = 5;
const RATE_WINDOW: Duration = Duration::from_secs(20);
/// A position off by less than this is not worth an update, in ms.
const DRIFT_TOLERANCE: i64 = 3_000;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Status {
    Disabled,
    Connecting,
    Connected,
    /// Discord is not running: another try comes later.
    Unavailable,
}

enum Message {
    /// The setting changed.
    Wake,
    Update(Playback),
}

struct Shared {
    enabled: AtomicBool,
    status: Mutex<Status>,
}

pub struct Discord {
    shared: Arc<Shared>,
    messages: Sender<Message>,
}

impl Discord {
    pub fn start(enabled: bool) -> Self {
        let shared = Arc::new(Shared {
            enabled: AtomicBool::new(enabled),
            status: Mutex::new(Status::Connecting),
        });
        let (messages, receiver) = mpsc::channel();
        let worker = shared.clone();
        thread::spawn(move || run(&worker, &receiver));
        Self { shared, messages }
    }

    pub fn set_enabled(&self, enabled: bool) {
        self.shared.enabled.store(enabled, Ordering::SeqCst);
        let _ = self.messages.send(Message::Wake);
    }

    pub fn update(&self, playback: Playback) {
        let _ = self.messages.send(Message::Update(playback));
    }

    pub fn status(&self) -> Status {
        if self.shared.enabled.load(Ordering::SeqCst) {
            *self.shared.status.lock().unwrap()
        } else {
            Status::Disabled
        }
    }
}

/// What Discord currently shows.
#[derive(Debug, PartialEq)]
enum Shown {
    /// New connection: Discord forgot everything.
    Unknown,
    Nothing,
    Title {
        url: String,
        start: i64,
    },
}

/// Decides what to send, and when.
struct Presence {
    playback: Playback,
    shown: Shown,
    sent_at: VecDeque<Instant>,
    /// When to look at the state again.
    due: Option<Instant>,
}

impl Presence {
    fn new() -> Self {
        Self {
            playback: Playback::new(),
            shown: Shown::Unknown,
            sent_at: VecDeque::new(),
            due: None,
        }
    }

    fn update(&mut self, playback: Playback, now: Instant) {
        self.playback = playback;
        self.due = Some(now + SETTLE_DELAY);
    }

    fn connected(&mut self, now: Instant) {
        self.shown = Shown::Unknown;
        self.due = Some(now);
    }

    /// The activity to send now, if there is one: null clears it.
    /// `unix_now` is the time of day in ms, for the progress bar.
    fn next(&mut self, now: Instant, unix_now: i64) -> Option<Value> {
        if self.due.is_none_or(|due| due > now) {
            return None;
        }
        self.due = None;

        let start = unix_now - self.playback.position_ms(now);
        let track = self.playback.track.as_ref();
        let track = track.filter(|_| self.playback.playing);
        let unchanged = match (track, &self.shown) {
            (None, Shown::Nothing) => true,
            (Some(track), Shown::Title { url, start: shown }) => {
                *url == track.url && (shown - start).abs() < DRIFT_TOLERANCE
            }
            _ => false,
        };
        if unchanged {
            return None;
        }

        while let Some(first) = self.sent_at.front() {
            if now.saturating_duration_since(*first) < RATE_WINDOW {
                break;
            }
            self.sent_at.pop_front();
        }
        if self.sent_at.len() >= RATE_MAX {
            self.due = Some(self.sent_at[0] + RATE_WINDOW);
            return None;
        }
        self.sent_at.push_back(now);

        let (shown, activity) = match track {
            Some(track) => (
                Shown::Title {
                    url: track.url.clone(),
                    start,
                },
                activity(track, start),
            ),
            None => (Shown::Nothing, Value::Null),
        };
        self.shown = shown;
        Some(activity)
    }
}

/// Discord refuses texts of a single character: an invisible one is added.
fn padded(text: &str) -> String {
    let missing = 2_usize.saturating_sub(text.chars().count());
    text.to_string() + &"\u{3164}".repeat(missing)
}

fn activity(track: &Track, start: i64) -> Value {
    let mut activity = json!({
        // "Listening to", and the artist in the list of members.
        "type": 2,
        "status_display_type": 1,
        "details": padded(&track.title),
        "state": padded(&track.artist),
        "timestamps": { "start": start },
        "assets": { "large_text": padded(&track.album) },
        "buttons": [{ "label": "Écouter sur Deezer", "url": track.url }],
    });
    if track.duration_ms > 0 {
        activity["timestamps"]["end"] = json!(start + track.duration_ms);
    }
    if !track.cover.is_empty() {
        activity["assets"]["large_image"] = json!(track.cover);
    }
    activity
}

fn command(activity: &Value) -> Value {
    static NONCE: AtomicU32 = AtomicU32::new(0);
    json!({
        "cmd": "SET_ACTIVITY",
        "args": { "pid": std::process::id(), "activity": activity },
        "nonce": NONCE.fetch_add(1, Ordering::Relaxed).to_string(),
    })
}

fn unix_now() -> i64 {
    SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .map_or(0, |time| time.as_millis() as i64)
}

#[cfg(windows)]
use crate::discord_ipc::Pipe;

/// Only the Windows pipe is written for now.
#[cfg(not(windows))]
struct Pipe;

#[cfg(not(windows))]
impl Pipe {
    fn open() -> std::io::Result<Self> {
        Err(std::io::ErrorKind::Unsupported.into())
    }

    fn login(&mut self, _: &str, _: Duration, _: impl Fn() -> bool) -> std::io::Result<()> {
        Ok(())
    }

    fn send(&mut self, _: &Value) -> std::io::Result<()> {
        Ok(())
    }

    fn read(&mut self) -> std::io::Result<Option<Value>> {
        Ok(None)
    }
}

fn connect(shared: &Shared) -> std::io::Result<Pipe> {
    let mut pipe = Pipe::open()?;
    pipe.login(CLIENT_ID, LOGIN_TIMEOUT, || {
        shared.enabled.load(Ordering::SeqCst)
    })?;
    Ok(pipe)
}

/// Reads the answers, then sends what is due. Fails once Discord is gone.
fn exchange(pipe: &mut Pipe, presence: &mut Presence) -> std::io::Result<()> {
    while let Some(answer) = pipe.read()? {
        if answer["evt"] == "ERROR" {
            eprintln!("[Discord] update refused: {}", answer["data"]);
            // Sent again with the next message of the player.
            presence.shown = Shown::Unknown;
        }
    }
    match presence.next(Instant::now(), unix_now()) {
        Some(activity) => pipe.send(&command(&activity)),
        None => Ok(()),
    }
}

fn run(shared: &Shared, messages: &Receiver<Message>) {
    let set_status = |status| *shared.status.lock().unwrap() = status;
    let mut presence = Presence::new();
    let mut pipe: Option<Pipe> = None;
    let mut retry_at = Instant::now();

    loop {
        let now = Instant::now();
        if !shared.enabled.load(Ordering::SeqCst) {
            if let Some(mut pipe) = pipe.take() {
                let _ = pipe.send(&command(&Value::Null));
            }
            set_status(Status::Connecting);
            // Enabled again: try at once.
            retry_at = now;
        } else if pipe.is_none() && now >= retry_at {
            set_status(Status::Connecting);
            match connect(shared) {
                Ok(connected) => {
                    pipe = Some(connected);
                    presence.connected(Instant::now());
                    set_status(Status::Connected);
                }
                Err(_) => {
                    retry_at = Instant::now() + RETRY_DELAY;
                    set_status(Status::Unavailable);
                }
            }
        }
        if let Some(connected) = &mut pipe {
            if let Err(e) = exchange(connected, &mut presence) {
                eprintln!("[Discord] connection lost, trying again later: {e}");
                pipe = None;
                retry_at = Instant::now() + RETRY_DELAY;
                set_status(Status::Unavailable);
            }
        }

        let now = Instant::now();
        let received = if !shared.enabled.load(Ordering::SeqCst) && pipe.is_none() {
            messages.recv().map_err(|_| RecvTimeoutError::Disconnected)
        } else if pipe.is_some() {
            let due = presence
                .due
                .map_or(CHECK_DELAY, |due| due.saturating_duration_since(now));
            messages.recv_timeout(due.min(CHECK_DELAY))
        } else {
            messages.recv_timeout(retry_at.saturating_duration_since(now))
        };
        match received {
            Ok(Message::Update(playback)) => presence.update(playback, Instant::now()),
            Ok(Message::Wake) | Err(RecvTimeoutError::Timeout) => {}
            Err(RecvTimeoutError::Disconnected) => return,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const UNIX: i64 = 1_700_000_000_000;

    fn playback(title: &str, playing: bool) -> Playback {
        let mut playback = Playback::new();
        playback.playing = playing;
        playback.track = Some(Track {
            title: title.into(),
            artist: "Artiste".into(),
            album: "Album".into(),
            cover: String::new(),
            duration_ms: 200_000,
            url: format!("https://www.deezer.com/track/{title}"),
        });
        playback
    }

    /// Looks at the state at `after` ms, like the thread does.
    fn at(presence: &mut Presence, start: Instant, after: u64) -> Option<Value> {
        presence.next(start + Duration::from_millis(after), UNIX + after as i64)
    }

    #[test]
    fn sends_only_the_end_of_a_burst() {
        let start = Instant::now();
        let mut presence = Presence::new();
        presence.update(playback("old", false), start);
        presence.update(playback("new", true), start + Duration::from_millis(100));
        assert_eq!(at(&mut presence, start, 700), None);
        let sent = at(&mut presence, start, 800).unwrap();
        assert_eq!(sent["details"], "new");
        assert_eq!(at(&mut presence, start, 5_000), None);
    }

    #[test]
    fn skips_what_changes_nothing() {
        let start = Instant::now();
        let mut presence = Presence::new();
        let state = playback("a", true);
        presence.update(state.clone(), start);
        assert!(at(&mut presence, start, 1_000).is_some());
        presence.update(state, start + Duration::from_secs(2));
        assert_eq!(at(&mut presence, start, 3_000), None);
        // Paused: cleared, once.
        presence.update(playback("a", false), start + Duration::from_secs(4));
        assert_eq!(at(&mut presence, start, 5_000), Some(Value::Null));
        presence.update(playback("a", false), start + Duration::from_secs(6));
        assert_eq!(at(&mut presence, start, 7_000), None);
        // A new connection needs everything again.
        presence.connected(start + Duration::from_secs(8));
        assert_eq!(at(&mut presence, start, 8_000), Some(Value::Null));
    }

    #[test]
    fn stays_under_the_limit_of_discord() {
        let start = Instant::now();
        let mut presence = Presence::new();
        for i in 0..5 {
            presence.update(
                playback(&i.to_string(), true),
                start + Duration::from_secs(i),
            );
            assert!(at(&mut presence, start, i * 1_000 + 700).is_some());
        }
        presence.update(playback("last", true), start + Duration::from_secs(5));
        assert_eq!(at(&mut presence, start, 5_700), None);
        assert_eq!(at(&mut presence, start, 20_699), None);
        let sent = at(&mut presence, start, 20_700).unwrap();
        assert_eq!(sent["details"], "last");
    }

    #[test]
    fn describes_the_title() {
        let mut track = playback("a", true).track.unwrap();
        let shown = activity(&track, UNIX);
        assert_eq!(shown["details"], "a\u{3164}");
        assert_eq!(shown["timestamps"]["end"], UNIX + 200_000);
        assert!(shown["assets"].get("large_image").is_none());
        track.duration_ms = 0;
        track.cover = "https://x/y.jpg".into();
        let shown = activity(&track, UNIX);
        assert!(shown["timestamps"].get("end").is_none());
        assert_eq!(shown["assets"]["large_image"], "https://x/y.jpg");
    }

    #[test]
    fn status_names_the_page_expects() {
        let json = serde_json::to_value([
            Status::Disabled,
            Status::Connecting,
            Status::Connected,
            Status::Unavailable,
        ])
        .unwrap();
        assert_eq!(
            json,
            json!(["disabled", "connecting", "connected", "unavailable"])
        );
    }
}
