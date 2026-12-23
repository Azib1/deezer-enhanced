//! Downloads with Deemix, a separate program the user installs.
//!
//! The page only gives an address. It is checked and written again from its
//! parts, then passed as one argument: no shell ever reads it.

use std::{
    io,
    process::{Command, Output, Stdio},
    sync::atomic::{AtomicUsize, Ordering},
    thread,
};

use tauri::{AppHandle, Emitter, Url};

const KINDS: [&str; 4] = ["track", "album", "playlist", "artist"];
const MAX_RUNNING: usize = 3;

/// Same list as version 1: Deemix says these without failing.
const WARNINGS: [&str; 14] = [
    "Track not available on Deezer!",
    "Track not yet encoded!",
    "Track not yet encoded and no alternative found!",
    "Track not found at desired bitrate.",
    "Track not found at desired bitrate and no alternative found!",
    "Your account can't stream the track at the desired bitrate.",
    "Track is not available in Reality Audio 360.",
    "Track not available on deezer's servers!",
    "Track not available on deezer's servers and no alternative found!",
    "No space left on target drive, clean up some space for the tracks",
    "Track's album does not exsist, failed to gather info.",
    "You need to login to download tracks.",
    "Your account can't stream the track from your current country.",
    "Your account can't stream the track from your current country and no alternative found.",
];

static RUNNING: AtomicUsize = AtomicUsize::new(0);

/// Gives its place back however the download ends.
struct Place;

impl Place {
    fn take() -> Option<Self> {
        let place = Self;
        // Given back at once when there was none left.
        (RUNNING.fetch_add(1, Ordering::SeqCst) < MAX_RUNNING).then_some(place)
    }
}

impl Drop for Place {
    fn drop(&mut self) {
        RUNNING.fetch_sub(1, Ordering::SeqCst);
    }
}

fn is_language(part: &str) -> bool {
    let is_code = |code: &str| code.len() == 2 && code.bytes().all(|b| b.is_ascii_lowercase());
    part.split('-').count() <= 2 && part.split('-').all(is_code)
}

/// The address without its language and parameters, if Deemix may have it.
fn clean(url: &str) -> Option<String> {
    let url = Url::parse(url).ok()?;
    let is_deezer = url.scheme() == "https"
        && url.host_str() == Some("www.deezer.com")
        && url.port().is_none()
        && url.username().is_empty()
        && url.password().is_none();
    if !is_deezer {
        return None;
    }
    let mut parts: Vec<_> = url.path_segments()?.collect();
    if parts.first().is_some_and(|part| is_language(part)) {
        parts.remove(0);
    }
    match parts[..] {
        [kind, id]
            if KINDS.contains(&kind)
                && (1..=20).contains(&id.len())
                && id.bytes().all(|b| b.is_ascii_digit()) =>
        {
            Some(format!("https://www.deezer.com/{kind}/{id}"))
        }
        _ => None,
    }
}

fn status(output: &io::Result<Output>) -> &'static str {
    let Ok(output) = output else {
        return "Error";
    };
    let said = String::from_utf8_lossy(&output.stdout);
    if !output.status.success() || !output.stderr.is_empty() {
        "Error"
    } else if said
        .lines()
        .any(|line| WARNINGS.iter().any(|w| line.ends_with(w)))
    {
        "Warning"
    } else {
        "Success"
    }
}

/// Answers as soon as Deemix has started. The page then receives
/// `deemix:finished` with "Success", "Warning" or "Error", and the address.
pub fn download(app: &AppHandle, url: &str) -> Result<(), String> {
    let url = clean(url).ok_or("Cette page ne peut pas être téléchargée.")?;
    let place = Place::take().ok_or("Trop de téléchargements en cours.")?;

    let mut command = Command::new("deemix");
    command
        .arg(&url)
        // Deemix is written in Python, which fails on some titles otherwise.
        .env("PYTHONIOENCODING", "utf-8")
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        command.creation_flags(CREATE_NO_WINDOW);
    }
    let child = command.spawn().map_err(|e| match e.kind() {
        io::ErrorKind::NotFound => "Deemix est introuvable sur cet ordinateur.".to_string(),
        _ => format!("Deemix n'a pas pu démarrer : {e}"),
    })?;

    let app = app.clone();
    thread::spawn(move || {
        let output = child.wait_with_output();
        drop(place);
        let _ = app.emit("deemix:finished", [status(&output), url.as_str()]);
    });
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_deezer_addresses() {
        for (url, expected) in [
            ("https://www.deezer.com/track/1", "track/1"),
            ("https://www.deezer.com/fr/album/302127", "album/302127"),
            ("https://www.deezer.com/pt-br/artist/27", "artist/27"),
            ("https://www.deezer.com/en/playlist/9?a=b#c", "playlist/9"),
        ] {
            assert_eq!(
                clean(url),
                Some(format!("https://www.deezer.com/{expected}")),
                "{url}"
            );
        }
    }

    #[test]
    fn refuses_everything_else() {
        for url in [
            "",
            "--help",
            "http://www.deezer.com/track/1",
            "https://deezer.com/track/1",
            "https://www.deezer.com.example.net/track/1",
            "https://user@www.deezer.com/track/1",
            "https://www.deezer.com:8443/track/1",
            "https://www.deezer.com/",
            "https://www.deezer.com/fr/",
            "https://www.deezer.com/profile/1",
            "https://www.deezer.com/fr/en/track/1",
            "https://www.deezer.com/track/1/lyrics",
            "https://www.deezer.com/track/1&calc",
            "https://www.deezer.com/track/-1",
            "https://www.deezer.com/track/",
            "file:///C:/Windows/notepad.exe",
        ] {
            assert_eq!(clean(url), None, "{url}");
        }
    }

    #[test]
    fn limits_the_downloads() {
        let places: Vec<_> = (0..MAX_RUNNING).map(|_| Place::take()).collect();
        assert!(places.iter().all(Option::is_some));
        assert!(Place::take().is_none());
        drop(places);
        assert!(Place::take().is_some());
    }
}
